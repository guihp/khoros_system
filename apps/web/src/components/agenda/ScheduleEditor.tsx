"use client";

import { useEffect, useState } from "react";
import { WEEKDAY_LABELS, scheduleUpdateSchema, toMinutes, type ScheduleConfig, type ScheduleWindow } from "@khoros/shared";
import { fetchApi, ApiError } from "@/lib/api";

const field =
  "rounded-md border border-calm-200 px-2.5 py-2 text-sm text-calm-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200";

// Segunda primeiro (mais natural para agenda de trabalho).
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function slotsIn(w: ScheduleWindow, c: ScheduleConfig): number {
  const len = toMinutes(w.fim) - toMinutes(w.inicio);
  if (len < c.duracaoMinutos) return 0;
  return Math.floor((len - c.duracaoMinutos) / (c.duracaoMinutos + c.intervaloMinutos)) + 1;
}

export function ScheduleEditor({ token }: { token: string }) {
  const [cfg, setCfg] = useState<ScheduleConfig | null>(null);
  const [saved, setSaved] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetchApi<ScheduleConfig>("/pro/schedule", { token })
      .then((c) => {
        setCfg(c);
        setSaved(JSON.stringify(c));
      })
      .catch(() => setMsg({ ok: false, text: "Não foi possível carregar sua agenda." }));
  }, [token]);

  if (!cfg) return <p className="text-sm text-calm-600">{msg?.text ?? "Carregando agenda…"}</p>;
  const dirty = JSON.stringify(cfg) !== saved;

  function setWindows(fn: (w: ScheduleWindow[]) => ScheduleWindow[]) {
    setCfg((c) => (c ? { ...c, janelas: fn(c.janelas) } : c));
    setMsg(null);
  }

  async function save() {
    if (!cfg) return;
    const parsed = scheduleUpdateSchema.safeParse(cfg);
    if (!parsed.success) {
      setMsg({ ok: false, text: parsed.error.issues[0]?.message ?? "Confira os horários." });
      return;
    }
    setSaving(true);
    try {
      const out = await fetchApi<ScheduleConfig>("/pro/schedule", { method: "PUT", token, body: parsed.data });
      setCfg(out);
      setSaved(JSON.stringify(out));
      setMsg({ ok: true, text: "Agenda salva. Os pacientes já veem os novos horários." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof ApiError ? err.message : "Não foi possível salvar." });
    } finally {
      setSaving(false);
    }
  }

  const num = (k: "duracaoMinutos" | "intervaloMinutos" | "antecedenciaHoras", label: string, suffix: string, opts: number[]) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-calm-800">{label}</span>
      <select value={cfg[k]} onChange={(e) => { setCfg({ ...cfg, [k]: Number(e.target.value) }); setMsg(null); }} className={field}>
        {opts.map((o) => (
          <option key={o} value={o}>
            {o} {suffix}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-3">
        {num("duracaoMinutos", "Duração da sessão", "min", [30, 40, 45, 50, 60, 90])}
        {num("intervaloMinutos", "Intervalo entre sessões", "min", [0, 5, 10, 15, 20, 30])}
        {num("antecedenciaHoras", "Antecedência mínima", "h", [0, 1, 2, 4, 12, 24, 48])}
      </div>

      <div className="mt-6 divide-y divide-calm-100 rounded-xl border border-calm-200">
        {DAY_ORDER.map((dia) => {
          const list = cfg.janelas.map((w, idx) => ({ w, idx })).filter(({ w }) => w.dia === dia);
          return (
            <div key={dia} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start">
              <p className="w-24 shrink-0 pt-2 text-sm font-medium text-calm-800">{WEEKDAY_LABELS[dia]}</p>
              <div className="flex flex-1 flex-col gap-2">
                {list.length === 0 && <p className="pt-2 text-sm text-calm-500">Sem atendimento</p>}
                {list.map(({ w, idx }) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      step={300}
                      value={w.inicio}
                      onChange={(e) => setWindows((ws) => ws.map((x, i) => (i === idx ? { ...x, inicio: e.target.value } : x)))}
                      className={field}
                      aria-label={`${WEEKDAY_LABELS[dia]} início`}
                    />
                    <span className="text-sm text-calm-500">até</span>
                    <input
                      type="time"
                      step={300}
                      value={w.fim}
                      onChange={(e) => setWindows((ws) => ws.map((x, i) => (i === idx ? { ...x, fim: e.target.value } : x)))}
                      className={field}
                      aria-label={`${WEEKDAY_LABELS[dia]} fim`}
                    />
                    <span className="text-xs text-calm-500">{slotsIn(w, cfg)} sessões</span>
                    <button
                      type="button"
                      onClick={() => setWindows((ws) => ws.filter((_, i) => i !== idx))}
                      className="text-xs text-red-700 hover:underline"
                    >
                      Remover
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setWindows((ws) => [...ws, { dia, inicio: list.length ? "14:00" : "08:00", fim: list.length ? "18:00" : "12:00" }])}
                className="self-start rounded-full border border-calm-200 px-3 py-1.5 text-xs font-medium text-brand-800 hover:bg-brand-50"
              >
                + Faixa
              </button>
            </div>
          );
        })}
      </div>

      {msg && (
        <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-brand-700" : "text-red-700"}`}>
          {msg.text}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" disabled={saving || !dirty} onClick={save} className="btn-primary !py-2 text-sm disabled:opacity-50">
          {saving ? "Salvando…" : "Salvar agenda"}
        </button>
        <p className="text-xs text-calm-500">Consultas já marcadas continuam valendo se você mudar a grade.</p>
      </div>
    </div>
  );
}
