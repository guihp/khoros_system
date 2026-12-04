/**
 * Agenda: horários semanais do psicólogo, horários livres, agendamento e
 * cancelamento. O servidor recalcula os horários livres em toda reserva —
 * o cliente nunca decide o que está livre. Corrida entre pacientes pelo mesmo
 * horário é resolvida pelo índice único parcial (appointments_psy_slot_uniq).
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  DEFAULT_SCHEDULE,
  MAX_FUTURE_APPOINTMENTS_PER_PATIENT,
  SLOTS_WINDOW_DAYS,
  appointmentsQuerySchema,
  cancelAppointmentSchema,
  computeSlots,
  createAppointmentSchema,
  scheduleUpdateSchema,
  type ScheduleConfig,
} from "@khoros/shared";

interface ScheduleRow {
  duracao_minutos: number;
  intervalo_minutos: number;
  antecedencia_horas: number;
  janelas: ScheduleConfig["janelas"];
}

function rowToConfig(row: ScheduleRow | null): ScheduleConfig {
  if (!row) return DEFAULT_SCHEDULE;
  return {
    duracaoMinutos: row.duracao_minutos,
    intervaloMinutos: row.intervalo_minutos,
    antecedenciaHoras: row.antecedencia_horas,
    janelas: Array.isArray(row.janelas) ? row.janelas : [],
  };
}

type Joined<T> = T | T[] | null;
const one = <T>(v: Joined<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

interface AppointmentRow {
  id: string;
  patient_id: string;
  psychologist_id: string;
  starts_at: string;
  ends_at: string;
  status: "SCHEDULED" | "CANCELLED";
  cancelado_por: string | null;
  motivo_cancelamento: string | null;
  session_id: string | null;
  patient: Joined<{ public_nickname: string | null }>;
  psychologist: Joined<{
    full_name: string;
    psychologist_profiles: Joined<{ crp_numero: string; crp_regiao: string; foto_url: string | null }>;
  }>;
  session: Joined<{ status: string }>;
}

const APPOINTMENT_SELECT =
  "id, patient_id, psychologist_id, starts_at, ends_at, status, cancelado_por, motivo_cancelamento, session_id, " +
  "patient:patient_id(public_nickname), " +
  "psychologist:psychologist_id(full_name, psychologist_profiles!user_id(crp_numero, crp_regiao, foto_url)), " +
  "session:session_id(status)";

export async function registerAppointmentRoutes(app: FastifyInstance): Promise<void> {
  const db = app.supabase;

  async function loadSchedule(psychologistId: string): Promise<ScheduleConfig> {
    const { data } = await db
      .from("psychologist_schedule")
      .select("duracao_minutos, intervalo_minutos, antecedencia_horas, janelas")
      .eq("psychologist_id", psychologistId)
      .maybeSingle();
    return rowToConfig(data as ScheduleRow | null);
  }

  async function takenStarts(psychologistId: string, now: Date): Promise<Set<string>> {
    const { data } = await db
      .from("appointments")
      .select("starts_at")
      .eq("psychologist_id", psychologistId)
      .eq("status", "SCHEDULED")
      .gte("starts_at", now.toISOString());
    return new Set((data ?? []).map((r: { starts_at: string }) => new Date(r.starts_at).toISOString()));
  }

  function mapAppointment(r: AppointmentRow, viewer: "PATIENT" | "PSYCHOLOGIST") {
    const psy = one(r.psychologist);
    const prof = one(psy?.psychologist_profiles ?? null);
    const sess = one(r.session);
    return {
      id: r.id,
      psychologistId: r.psychologist_id,
      startsAt: r.starts_at,
      endsAt: r.ends_at,
      status: r.status,
      canceladoPeloOutroLado: r.status === "CANCELLED" && r.cancelado_por !== null && r.cancelado_por !== (viewer === "PATIENT" ? r.patient_id : r.psychologist_id),
      motivoCancelamento: r.motivo_cancelamento,
      sessionStatus: sess?.status ?? null,
      // Psicólogo vê só o apelido do paciente (LGPD); paciente vê nome + CRP.
      ...(viewer === "PSYCHOLOGIST"
        ? { patientNickname: one(r.patient)?.public_nickname ?? null }
        : {
            psychologistName: psy?.full_name ?? null,
            crpNumero: prof?.crp_numero ?? null,
            crpRegiao: prof?.crp_regiao ?? null,
            psychologistFotoUrl: prof?.foto_url ?? null,
          }),
    };
  }

  /* ---------- Psicólogo: horários de atendimento ---------- */

  app.get("/pro/schedule", { preHandler: app.requireRole("PSYCHOLOGIST") }, async (req, reply) => {
    if (!req.authUser) return reply.code(401).send({ error: "UNAUTHENTICATED" });
    return reply.send(await loadSchedule(req.authUser.id));
  });

  app.put("/pro/schedule", { preHandler: app.requireRole("PSYCHOLOGIST") }, async (req, reply) => {
    if (!req.authUser) return reply.code(401).send({ error: "UNAUTHENTICATED" });
    const parsed = scheduleUpdateSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: "VALIDATION", issues: parsed.error.issues });
    const c = parsed.data;
    const { error } = await db.from("psychologist_schedule").upsert(
      {
        psychologist_id: req.authUser.id,
        duracao_minutos: c.duracaoMinutos,
        intervalo_minutos: c.intervaloMinutos,
        antecedencia_horas: c.antecedenciaHoras,
        janelas: c.janelas,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "psychologist_id" },
    );
    if (error) return reply.code(500).send({ error: "UPDATE_FAILED", message: error.message });
    // Consultas já marcadas continuam valendo mesmo que saiam da nova grade.
    return reply.send(c);
  });

  /* ---------- Horários livres (paciente escolhendo) ---------- */

  app.get("/psychologists/:id/slots", { preHandler: app.requireAuth }, async (req, reply) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
    const { data: psy } = await db.from("psychologist_profiles").select("crp_status").eq("user_id", id).maybeSingle();
    if (!psy || psy.crp_status !== "VERIFIED") return reply.code(404).send({ error: "PSYCHOLOGIST_NOT_FOUND" });
    const now = new Date();
    const config = await loadSchedule(id);
    const slots = computeSlots(config, now, SLOTS_WINDOW_DAYS, await takenStarts(id, now));
    return reply.send({ duracaoMinutos: config.duracaoMinutos, temAgenda: config.janelas.length > 0, slots });
  });

  /* ---------- Agendar ---------- */

  app.post("/appointments", { preHandler: app.requireRole("PATIENT") }, async (req, reply) => {
    if (!req.authUser) return reply.code(401).send({ error: "UNAUTHENTICATED" });
    const parsed = createAppointmentSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ error: "VALIDATION", issues: parsed.error.issues });
    const patientId = req.authUser.id;
    const { psychologistId } = parsed.data;
    const startsAt = new Date(parsed.data.startsAt).toISOString();
    const now = new Date();

    const { data: psy } = await db
      .from("psychologist_profiles")
      .select("crp_status")
      .eq("user_id", psychologistId)
      .maybeSingle();
    if (!psy || psy.crp_status !== "VERIFIED") {
      return reply.code(404).send({ error: "PSYCHOLOGIST_NOT_FOUND", message: "Profissional não encontrado." });
    }

    const config = await loadSchedule(psychologistId);
    const slot = computeSlots(config, now, SLOTS_WINDOW_DAYS, await takenStarts(psychologistId, now)).find(
      (s) => s.startsAt === startsAt,
    );
    if (!slot) {
      return reply.code(409).send({ error: "SLOT_UNAVAILABLE", message: "Este horário não está mais disponível. Escolha outro." });
    }

    const { data: mine } = await db
      .from("appointments")
      .select("starts_at, ends_at")
      .eq("patient_id", patientId)
      .eq("status", "SCHEDULED")
      .gte("ends_at", now.toISOString());
    const future = mine ?? [];
    if (future.length >= MAX_FUTURE_APPOINTMENTS_PER_PATIENT) {
      return reply.code(409).send({
        error: "TOO_MANY_APPOINTMENTS",
        message: `Você já tem ${future.length} consultas marcadas. Cancele uma ou aguarde para marcar outra.`,
      });
    }
    const s = new Date(slot.startsAt).getTime();
    const e = new Date(slot.endsAt).getTime();
    if (future.some((a) => new Date(a.starts_at).getTime() < e && new Date(a.ends_at).getTime() > s)) {
      return reply.code(409).send({ error: "PATIENT_OVERLAP", message: "Você já tem uma consulta nesse horário." });
    }

    const { data: created, error } = await db
      .from("appointments")
      .insert({ patient_id: patientId, psychologist_id: psychologistId, starts_at: slot.startsAt, ends_at: slot.endsAt })
      .select(APPOINTMENT_SELECT)
      .single();
    if (error) {
      if (error.code === "23505") {
        return reply.code(409).send({ error: "SLOT_UNAVAILABLE", message: "Alguém acabou de reservar este horário. Escolha outro." });
      }
      return reply.code(500).send({ error: "CREATE_FAILED", message: error.message });
    }
    await db.from("audit_log").insert({
      actor_id: patientId,
      acao: "APPOINTMENT_CREATED",
      entidade: "appointments",
      entidade_id: (created as unknown as AppointmentRow).id,
      ip: req.ip,
      metadata: { psychologistId, startsAt: slot.startsAt },
    });
    return reply.code(201).send(mapAppointment(created as unknown as AppointmentRow, "PATIENT"));
  });

  /* ---------- Listar (paciente ou psicólogo) ---------- */

  app.get("/appointments", { preHandler: app.requireAuth }, async (req, reply) => {
    const user = req.authUser;
    if (!user) return reply.code(401).send({ error: "UNAUTHENTICATED" });
    const { data: me } = await db.from("users").select("role").eq("id", user.id).maybeSingle();
    const role = me?.role;
    if (role !== "PATIENT" && role !== "PSYCHOLOGIST") return reply.code(403).send({ error: "FORBIDDEN" });
    const { scope } = appointmentsQuerySchema.parse(req.query);
    const nowIso = new Date().toISOString();

    let q = db
      .from("appointments")
      .select(APPOINTMENT_SELECT)
      .eq(role === "PATIENT" ? "patient_id" : "psychologist_id", user.id);
    q =
      scope === "upcoming"
        ? q.eq("status", "SCHEDULED").gte("ends_at", nowIso).order("starts_at", { ascending: true }).limit(50)
        : q.or(`status.eq.CANCELLED,ends_at.lt.${nowIso}`).order("starts_at", { ascending: false }).limit(30);
    const { data, error } = await q;
    if (error) return reply.code(500).send({ error: "LIST_FAILED", message: error.message });
    return reply.send({ items: ((data ?? []) as unknown as AppointmentRow[]).map((r) => mapAppointment(r, role)) });
  });

  /* ---------- Cancelar (qualquer um dos dois) ---------- */

  app.post("/appointments/:id/cancel", { preHandler: app.requireAuth }, async (req, reply) => {
    const user = req.authUser;
    if (!user) return reply.code(401).send({ error: "UNAUTHENTICATED" });
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
    const parsed = cancelAppointmentSchema.safeParse(req.body ?? {});
    if (!parsed.success) return reply.code(400).send({ error: "VALIDATION", issues: parsed.error.issues });

    const { data: appt } = await db
      .from("appointments")
      .select("id, patient_id, psychologist_id, status, ends_at")
      .eq("id", id)
      .maybeSingle();
    if (!appt || (appt.patient_id !== user.id && appt.psychologist_id !== user.id)) {
      return reply.code(404).send({ error: "NOT_FOUND", message: "Consulta não encontrada." });
    }
    if (appt.status !== "SCHEDULED" || new Date(appt.ends_at).getTime() < Date.now()) {
      return reply.code(409).send({ error: "NOT_CANCELLABLE", message: "Esta consulta não pode mais ser cancelada." });
    }
    const { error } = await db
      .from("appointments")
      .update({
        status: "CANCELLED",
        cancelado_por: user.id,
        cancelado_em: new Date().toISOString(),
        motivo_cancelamento: parsed.data.motivo || null,
      })
      .eq("id", id)
      .eq("status", "SCHEDULED");
    if (error) return reply.code(500).send({ error: "CANCEL_FAILED", message: error.message });
    await db.from("audit_log").insert({
      actor_id: user.id,
      acao: "APPOINTMENT_CANCELLED",
      entidade: "appointments",
      entidade_id: id,
      ip: req.ip,
      metadata: {},
    });
    return reply.send({ id, status: "CANCELLED" });
  });
}
