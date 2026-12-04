"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchApi, ApiError } from "@/lib/api";
import { formatDay, formatTime, groupByDay, type AppointmentItem, type SlotsResponse } from "@/lib/appointments";

interface BookingPanelProps {
  psychologistId: string;
  psychologistName: string;
  token: string;
}

/** Escolha de horário no perfil do profissional (paciente). */
export function BookingPanel({ psychologistId, psychologistName, token }: BookingPanelProps) {
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dayIdx, setDayIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [booked, setBooked] = useState<AppointmentItem | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await fetchApi<SlotsResponse>(`/psychologists/${psychologistId}/slots`, { token }));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar os horários.");
    }
  }, [psychologistId, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const days = useMemo(() => groupByDay(data?.slots ?? []), [data]);
  const day = days[Math.min(dayIdx, Math.max(days.length - 1, 0))];

  async function confirm() {
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      const appt = await fetchApi<AppointmentItem>("/appointments", {
        method: "POST",
        token,
        body: { psychologistId, startsAt: selected },
      });
      setBooked(appt);
      setSelected(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível agendar.");
      setSelected(null);
      void load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="agenda" className="scroll-mt-24 rounded-card border border-calm-200 bg-white/90 p-5 sm:p-6">
      <h2 className="font-display text-xl tracking-tight text-calm-900">Agendar consulta</h2>
      <p className="mt-1 text-sm text-calm-600">
        Horários de Brasília{data ? ` · sessões de ${data.duracaoMinutos} min` : ""}. O valor da sessão é combinado
        diretamente com o(a) profissional.
      </p>

      {booked ? (
        <div className="mt-5 rounded-xl border border-sage-100 bg-sage-100/50 p-4 text-sm text-calm-800">
          <p className="font-medium text-calm-900">Consulta marcada!</p>
          <p className="mt-1">
            {psychologistName} · {formatDay(booked.startsAt)}, às {formatTime(booked.startsAt)}. A sala abre 10 minutos
            antes, em <strong>Minhas consultas</strong>.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/paciente/consultas" className="btn-primary !py-2 text-sm">
              Ver minhas consultas
            </Link>
            <button type="button" onClick={() => { setBooked(null); void load(); }} className="btn-secondary !py-2 text-sm">
              Marcar outro horário
            </button>
          </div>
        </div>
      ) : !data && !error ? (
        <p className="mt-5 text-sm text-calm-600">Carregando horários…</p>
      ) : data && days.length === 0 ? (
        <p className="mt-5 rounded-xl bg-calm-50 p-4 text-sm text-calm-700">
          {data.temAgenda
            ? "Todos os horários das próximas semanas já estão ocupados."
            : "Este(a) profissional ainda não abriu horários na agenda."}
        </p>
      ) : day ? (
        <>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Dias">
            {days.map((d, i) => (
              <button
                key={d.key}
                type="button"
                role="tab"
                aria-selected={d.key === day.key}
                onClick={() => { setDayIdx(i); setSelected(null); }}
                className={`shrink-0 rounded-xl border px-3 py-2 text-left text-xs capitalize ${
                  d.key === day.key ? "border-brand-400 bg-brand-50 text-brand-800" : "border-calm-200 text-calm-700 hover:bg-calm-50"
                }`}
              >
                <span className="block font-medium">{d.label}</span>
                <span className="text-calm-500">{d.items.length} horário{d.items.length > 1 ? "s" : ""}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {day.items.map((s) => (
              <button
                key={s.startsAt}
                type="button"
                onClick={() => setSelected(s.startsAt)}
                aria-pressed={selected === s.startsAt}
                className={`rounded-lg border px-2 py-2 text-sm font-medium ${
                  selected === s.startsAt ? "border-brand-600 bg-brand-600 text-white" : "border-calm-200 text-calm-800 hover:border-brand-300"
                }`}
              >
                {formatTime(s.startsAt)}
              </button>
            ))}
          </div>
          {selected && (
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-brand-100 bg-brand-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-calm-800">
                <span className="capitalize">{formatDay(selected)}</span>, às <strong>{formatTime(selected)}</strong> com {psychologistName}
              </p>
              <button type="button" disabled={saving} onClick={confirm} className="btn-primary !py-2 text-sm disabled:opacity-60">
                {saving ? "Agendando…" : "Confirmar agendamento"}
              </button>
            </div>
          )}
        </>
      ) : null}

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
