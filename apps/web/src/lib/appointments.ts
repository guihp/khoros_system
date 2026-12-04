import type { ScheduleConfig, Slot } from "@khoros/shared";

export type { ScheduleConfig, Slot };

/** GET /psychologists/:id/slots */
export interface SlotsResponse {
  duracaoMinutos: number;
  temAgenda: boolean;
  slots: Slot[];
}

/** Item de GET /appointments (campos dependem de quem vê). */
export interface AppointmentItem {
  id: string;
  psychologistId: string;
  startsAt: string;
  endsAt: string;
  status: "SCHEDULED" | "CANCELLED";
  canceladoPeloOutroLado: boolean;
  motivoCancelamento: string | null;
  sessionStatus: string | null;
  patientNickname?: string | null;
  psychologistName?: string | null;
  crpNumero?: string | null;
  crpRegiao?: string | null;
  psychologistFotoUrl?: string | null;
}

const TZ = "America/Sao_Paulo";

/** "segunda, 7 de dez." */
export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "long", day: "numeric", month: "short" }).format(
    new Date(iso),
  );
}

/** "08:00" */
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** Chave de agrupamento por dia em Brasília (AAAA-MM-DD). */
export function dayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(iso),
  );
}

export function groupByDay<T extends { startsAt: string }>(items: T[]): { key: string; label: string; items: T[] }[] {
  const map = new Map<string, { key: string; label: string; items: T[] }>();
  for (const it of items) {
    const key = dayKey(it.startsAt);
    if (!map.has(key)) map.set(key, { key, label: formatDay(it.startsAt), items: [] });
    map.get(key)!.items.push(it);
  }
  return [...map.values()];
}

/** Situação legível de uma consulta passada/cancelada. */
export function appointmentOutcome(a: AppointmentItem): string {
  if (a.status === "CANCELLED") return a.canceladoPeloOutroLado ? "Cancelada pela outra parte" : "Cancelada por você";
  if (a.sessionStatus === "ENDED") return "Realizada";
  return "Não realizada";
}
