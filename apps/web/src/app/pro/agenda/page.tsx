"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { roleHomePath } from "@/lib/complete-registration";
import { useAppointments } from "@/lib/use-appointments";
import { AppointmentList } from "@/components/agenda/AppointmentList";
import { ScheduleEditor } from "@/components/agenda/ScheduleEditor";

export default function ProAgendaPage() {
  const { session, me, loading } = useAuth();
  const router = useRouter();
  const token = session?.access_token;
  const { upcoming, past, error, reload } = useAppointments(token);

  useEffect(() => {
    if (loading) return;
    if (!session) router.replace("/entrar");
    else if (me?.registered && me.role !== "PSYCHOLOGIST") router.replace(roleHomePath(me.role));
  }, [loading, session, me, router]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-semibold text-calm-900">Agenda</h1>
      <p className="mt-1 text-sm text-calm-600">
        Defina quando você atende (horário de Brasília). Os pacientes só conseguem marcar nos horários livres dessa grade.
      </p>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}

      <section className="mt-6 rounded-card border border-calm-200 bg-white p-5 shadow-soft">
        <h2 className="text-base font-semibold text-calm-900">Próximas consultas</h2>
        <p className="mt-1 text-xs text-calm-500">
          No horário, deixe o <strong>Painel</strong> aberto: quando o paciente entrar, a chamada aparece para você aceitar.
        </p>
        <div className="mt-2">
          {upcoming === null || !token ? (
            <p className="text-sm text-calm-600">Carregando…</p>
          ) : (
            <AppointmentList items={upcoming} viewer="PSYCHOLOGIST" token={token} onChanged={reload} emptyText="Nenhuma consulta marcada." />
          )}
        </div>
      </section>

      <section className="mt-6 rounded-card border border-calm-200 bg-white p-5 shadow-soft">
        <h2 className="text-base font-semibold text-calm-900">Horários de atendimento</h2>
        <div className="mt-4">{token ? <ScheduleEditor token={token} /> : null}</div>
      </section>

      {past && past.length > 0 && token && (
        <section className="mt-6 rounded-card border border-calm-200 bg-white p-5 shadow-soft">
          <h2 className="text-base font-semibold text-calm-900">Anteriores e canceladas</h2>
          <div className="mt-2">
            <AppointmentList items={past} viewer="PSYCHOLOGIST" token={token} past onChanged={reload} emptyText="" />
          </div>
        </section>
      )}
    </main>
  );
}
