import { z } from "zod";

/**
 * Agenda do psicólogo. Horários em hora de Brasília (UTC−3 fixo: o Brasil
 * não tem horário de verão desde 2019). O servidor calcula os horários livres
 * a partir das janelas semanais — o cliente nunca decide o que está livre.
 */

export const BRT_OFFSET_HOURS = 3; // UTC = BRT + 3h
export const APPOINTMENT_JOIN_EARLY_MINUTES = 10;
export const SLOTS_WINDOW_DAYS = 21;
export const MAX_FUTURE_APPOINTMENTS_PER_PATIENT = 4;

const hhmm = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use o formato HH:MM");

export const scheduleWindowSchema = z
  .object({
    dia: z.number().int().min(0).max(6),
    inicio: hhmm,
    fim: hhmm,
  })
  .refine((w) => toMinutes(w.fim) > toMinutes(w.inicio), { message: "O fim precisa ser depois do início." });

export const scheduleUpdateSchema = z.object({
  duracaoMinutos: z.number().int().min(20).max(120),
  intervaloMinutos: z.number().int().min(0).max(60),
  antecedenciaHoras: z.number().int().min(0).max(72),
  janelas: z.array(scheduleWindowSchema).max(42),
});
export type ScheduleConfig = z.infer<typeof scheduleUpdateSchema>;
export type ScheduleWindow = z.infer<typeof scheduleWindowSchema>;

export const DEFAULT_SCHEDULE: ScheduleConfig = {
  duracaoMinutos: 50,
  intervaloMinutos: 10,
  antecedenciaHoras: 2,
  janelas: [],
};

export const createAppointmentSchema = z.object({
  psychologistId: z.string().uuid(),
  startsAt: z.string().datetime({ offset: true }),
});

export const cancelAppointmentSchema = z.object({
  motivo: z.string().trim().max(300).optional(),
});

export const appointmentsQuerySchema = z.object({
  scope: z.enum(["upcoming", "past"]).default("upcoming"),
});

export const WEEKDAY_LABELS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

export function toMinutes(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export interface Slot {
  startsAt: string; // ISO UTC
  endsAt: string;
}

/** Data local (BRT) de um instante, como {y, m, d} com m 0-based. */
function brtDate(instant: Date): { y: number; m: number; d: number } {
  const shifted = new Date(instant.getTime() - BRT_OFFSET_HOURS * 3600_000);
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth(), d: shifted.getUTCDate() };
}

/**
 * Horários livres de `days` dias a partir de hoje (BRT). Remove os que já
 * começaram, os que violam a antecedência mínima e os já ocupados
 * (`takenStarts` = ISO de starts_at com consulta SCHEDULED).
 */
export function computeSlots(
  config: ScheduleConfig,
  now: Date,
  days: number,
  takenStarts: ReadonlySet<string> = new Set(),
): Slot[] {
  const out: Slot[] = [];
  const minStart = now.getTime() + config.antecedenciaHoras * 3600_000;
  const step = config.duracaoMinutos + config.intervaloMinutos;
  const today = brtDate(now);
  const windows = [...config.janelas].sort((a, b) => a.dia - b.dia || toMinutes(a.inicio) - toMinutes(b.inicio));

  for (let i = 0; i < days; i++) {
    const dayUtcMidnight = Date.UTC(today.y, today.m, today.d + i);
    const weekday = new Date(dayUtcMidnight).getUTCDay();
    for (const w of windows) {
      if (w.dia !== weekday) continue;
      const end = toMinutes(w.fim);
      for (let t = toMinutes(w.inicio); t + config.duracaoMinutos <= end; t += step) {
        const start = dayUtcMidnight + (t + BRT_OFFSET_HOURS * 60) * 60_000;
        if (start < minStart) continue;
        const startsAt = new Date(start).toISOString();
        if (takenStarts.has(startsAt)) continue;
        out.push({ startsAt, endsAt: new Date(start + config.duracaoMinutos * 60_000).toISOString() });
      }
    }
  }
  return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Pode entrar na sala: de 10 min antes do início até o fim da consulta. */
export function isAppointmentJoinable(startsAt: string, endsAt: string, now: Date = new Date()): boolean {
  const t = now.getTime();
  return t >= new Date(startsAt).getTime() - APPOINTMENT_JOIN_EARLY_MINUTES * 60_000 && t <= new Date(endsAt).getTime();
}
