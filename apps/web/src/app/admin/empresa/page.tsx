"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminGate, useAdminToken } from "@/components/admin/AdminGate";
import { fetchApi, ApiError } from "@/lib/api";
import { EMPTY_COMPANY, type CompanyInfo } from "@/lib/company";

const inputClass =
  "w-full rounded-md border border-calm-200 px-3 py-2.5 text-calm-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200";

function CompanyAdmin() {
  const token = useAdminToken();
  const [form, setForm] = useState<CompanyInfo>(EMPTY_COMPANY);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetchApi<CompanyInfo>("/public/company")
      .then((d) => setForm(d))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setMsg(null);
    try {
      const saved = await fetchApi<CompanyInfo>("/admin/company", { method: "PUT", token, body: form });
      setForm(saved);
      setMsg({ ok: true, text: "Salvo. O rodapé atualiza em até 5 minutos." });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof ApiError ? err.message : "Não foi possível salvar." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/admin" className="text-sm text-brand-700 hover:underline">
        ← Administração
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-calm-900">Dados da empresa</h1>
      <p className="mt-2 text-sm text-calm-600">
        O CFP exige que o rodapé mostre a inscrição da pessoa jurídica no CRP e o(a) psicólogo(a) responsável
        técnico(a). Enquanto um campo estiver vazio, ele não aparece no site.
      </p>
      {!loaded ? (
        <p className="mt-6 text-sm text-calm-600">Carregando…</p>
      ) : (
        <form onSubmit={save} className="mt-6 flex flex-col gap-4 rounded-card border border-calm-200 bg-white p-5 shadow-soft">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-calm-800">Inscrição da PJ no CRP</span>
            <input
              value={form.pjCrpInscricao}
              onChange={(e) => setForm((f) => ({ ...f, pjCrpInscricao: e.target.value }))}
              placeholder="Ex.: CRP 06/PJ-12345"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-calm-800">Responsável Técnico(a)</span>
            <input
              value={form.responsavelTecnico}
              onChange={(e) => setForm((f) => ({ ...f, responsavelTecnico: e.target.value }))}
              placeholder="Ex.: Nome Completo — CRP 06/123456"
              className={inputClass}
            />
          </label>
          {msg && (
            <p role="status" className={`text-sm ${msg.ok ? "text-brand-700" : "text-red-700"}`}>
              {msg.text}
            </p>
          )}
          <button type="submit" disabled={saving} className="btn-primary self-start !py-2 text-sm disabled:opacity-50">
            {saving ? "Salvando…" : "Salvar"}
          </button>
        </form>
      )}
    </main>
  );
}

export default function AdminCompanyPage() {
  return (
    <AdminGate>
      <CompanyAdmin />
    </AdminGate>
  );
}
