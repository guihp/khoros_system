"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { roleHomePath } from "@/lib/complete-registration";
import { hasRequiredConsents } from "@/lib/consent-gate";
import { useAppointments } from "@/lib/use-appointments";
import { AppointmentList } from "@/components/agenda/AppointmentList";
import type { AppointmentItem } from "@/lib/appointments";

export default function PacienteConsultasPage() {
  const { session, me, loading } = useAuth();
  const router = useRouter();
  const token = session?.access_token;
  const { upcoming, past, error, reload } = useAppointments(token);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!session) router.replace("/entrar");
    else if (me?.registered && me.role !== "PATIENT") router.replace(roleHomePath(me.role));
  }, [loading, session, me, router]);

  async function join(a: AppointmentItem) {
    if (!token || joining) return;
    setJoining(true);
    if (!(await hasRequiredConsents(token))) {
      router.push("/consentimentos");
      return;
    }
    router.push(`/triagem?psy=${a.psychologistId}&appt=${a.id}`);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-semibold text-calm-900">Minhas consultas</h1>
      <p className="mt-1 text-sm text-calm-600">
        Horários de Brasília. A sala abre 10 minutos antes do horário marcado: entre por aqui.
      </p>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}

      <section className="mt-6 rounded-card border border-calm-200 bg-white p-5 shadow-soft">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-calm-900">Próximas</h2>
          <Link href="/paciente" className="text-sm font-medium text-brand-700 hover:underline">
            Agendar nova consulta
          </Link>
        </div>
        <div className="mt-2">
          {upcoming === null || !token ? (
            <p className="text-sm text-calm-600">Carregando…</p>
          ) : (
            <AppointmentList
              items={upcoming}
              viewer="PATIENT"
              token={token}
              onJoin={join}
              onChanged={reload}
              emptyText="Nenhuma consulta marcada. Escolha um(a) profissional para agendar."
            />
          )}
        </div>
      </section>

      {past && past.length > 0 && token && (
        <section className="mt-6 rounded-card border border-calm-200 bg-white p-5 shadow-soft">
          <h2 className="text-base font-semibold text-calm-900">Anteriores e canceladas</h2>
          <div className="mt-2">
            <AppointmentList items={past} viewer="PATIENT" token={token} past onChanged={reload} emptyText="" />
          </div>
        </section>
      )}
    </main>
  );
}
