"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchApi, ApiError } from "@/lib/api";
import type { AppointmentItem } from "@/lib/appointments";

/** Próximas + anteriores; recarrega a cada minuto para abrir o botão da sala na hora. */
export function useAppointments(token: string | undefined) {
  const [upcoming, setUpcoming] = useState<AppointmentItem[] | null>(null);
  const [past, setPast] = useState<AppointmentItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const reload = useCallback(async () => {
    if (!token) return;
    try {
      const [u, p] = await Promise.all([
        fetchApi<{ items: AppointmentItem[] }>("/appointments?scope=upcoming", { token }),
        fetchApi<{ items: AppointmentItem[] }>("/appointments?scope=past", { token }),
      ]);
      setUpcoming(u.items);
      setPast(p.items);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível carregar as consultas.");
    }
  }, [token]);

  useEffect(() => {
    void reload();
    const id = setInterval(() => {
      setTick((t) => t + 1);
      void reload();
    }, 60_000);
    return () => clearInterval(id);
  }, [reload]);

  return { upcoming, past, error, reload };
}
