"use client";

import { useState } from "react";
import { isAppointmentJoinable } from "@khoros/shared";
import { fetchApi, ApiError } from "@/lib/api";
import { appointmentOutcome, formatDay, formatTime, type AppointmentItem } from "@/lib/appointments";

interface AppointmentListProps {
  items: AppointmentItem[];
  viewer: "PATIENT" | "PSYCHOLOGIST";
  token: string;
  past?: boolean;
  /** Paciente: entrar na sala (triagem → sessão). */
  onJoin?: (a: AppointmentItem) => void;
  onChanged: () => void;
  emptyText: string;
}

export function AppointmentList({ items, viewer, token, past, onJoin, onChanged, emptyText }: AppointmentListProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cancel(a: AppointmentItem) {
    const who = viewer === "PATIENT" ? a.psychologistName ?? "o(a) profissional" : a.patientNickname ?? "o paciente";
    if (!window.confirm(`Cancelar a consulta de ${formatDay(a.startsAt)} às ${formatTime(a.startsAt)} com ${who}?`)) return;
    const motivo = window.prompt("Motivo (opcional, a outra parte verá):") ?? undefined;
    setBusyId(a.id);
    setError(null);
    try {
      await fetchApi(`/appointments/${a.id}/cancel`, { method: "POST", token, body: { motivo } });
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível cancelar.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) return <p className="text-sm text-calm-600">{emptyText}</p>;

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <ul className="divide-y divide-calm-100">
        {items.map((a) => {
          const joinable = !past && a.status === "SCHEDULED" && isAppointmentJoinable(a.startsAt, a.endsAt);
          const title =
            viewer === "PATIENT"
              ? `${a.psychologistName ?? "Profissional"}${a.crpNumero ? ` · CRP ${a.crpRegiao}/${a.crpNumero}` : ""}`
              : a.patientNickname ?? "Paciente";
          return (
            <li key={a.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium capitalize text-calm-900">
                  {formatDay(a.startsAt)} · {formatTime(a.startsAt)}–{formatTime(a.endsAt)}
                </p>
                <p className="text-sm text-calm-700">{title}</p>
                {past && <p className="mt-0.5 text-xs text-calm-500">{appointmentOutcome(a)}</p>}
                {a.status === "CANCELLED" && a.motivoCancelamento && (
                  <p className="mt-0.5 text-xs text-calm-500">Motivo: {a.motivoCancelamento}</p>
                )}
              </div>
              {!past && a.status === "SCHEDULED" && (
                <div className="flex flex-wrap gap-2">
                  {viewer === "PATIENT" && joinable && onJoin && (
                    <button type="button" onClick={() => onJoin(a)} className="btn-primary !py-2 text-sm">
                      Entrar na consulta
                    </button>
                  )}
                  {viewer === "PSYCHOLOGIST" && joinable && (
                    <span className="rounded-full bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
                      Sala aberta: aguarde o paciente entrar
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={busyId === a.id}
                    onClick={() => cancel(a)}
                    className="rounded-full border border-calm-200 px-4 py-2 text-sm text-calm-700 hover:bg-calm-100 disabled:opacity-60"
                  >
                    {busyId === a.id ? "Cancelando…" : "Cancelar"}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
