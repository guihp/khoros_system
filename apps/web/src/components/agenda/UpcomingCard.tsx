"use client";

import Link from "next/link";
import { isAppointmentJoinable } from "@khoros/shared";
import { useAppointments } from "@/lib/use-appointments";
import { formatDay, formatTime } from "@/lib/appointments";

/** Resumo das próximas consultas no painel (psicólogo) ou na lista (paciente). */
export function UpcomingCard({ token, viewer }: { token: string | undefined; viewer: "PATIENT" | "PSYCHOLOGIST" }) {
  const { upcoming } = useAppointments(token);
  const href = viewer === "PATIENT" ? "/paciente/consultas" : "/pro/agenda";
  if (!upcoming) return null;
  if (upcoming.length === 0 && viewer === "PATIENT") return null;
  const next = upcoming.slice(0, 3);
  const openNow = upcoming.some((a) => isAppointmentJoinable(a.startsAt, a.endsAt));

  return (
    <section className="rounded-card border border-calm-200 bg-white/90 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg tracking-tight text-calm-900">Próximas consultas</h2>
        <Link href={href} className="text-sm font-medium text-brand-700 hover:underline">
          {viewer === "PATIENT" ? "Ver todas" : "Abrir agenda"}
        </Link>
      </div>
      {openNow && (
        <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">
          {viewer === "PATIENT" ? (
            <>
              Sua consulta já está aberta.{" "}
              <Link href="/paciente/consultas" className="font-medium underline">
                Entrar agora
              </Link>
            </>
          ) : (
            "Há uma consulta no horário: mantenha esta página aberta para receber a chamada do paciente."
          )}
        </p>
      )}
      {next.length === 0 ? (
        <p className="mt-3 text-sm text-calm-600">
          Nenhuma consulta marcada.{" "}
          <Link href="/pro/agenda" className="text-brand-700 underline">
            Configure seus horários
          </Link>{" "}
          para receber agendamentos.
        </p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm">
          {next.map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-2">
              <span className="capitalize text-calm-800">
                {formatDay(a.startsAt)} · {formatTime(a.startsAt)}
              </span>
              <span className="text-calm-600">
                {viewer === "PATIENT" ? a.psychologistName : a.patientNickname ?? "Paciente"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
