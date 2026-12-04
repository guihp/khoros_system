"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthLayout } from "@/components/AuthLayout";

const inputClass =
  "rounded-md border border-calm-200 px-3 py-2.5 text-calm-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200";

/**
 * Destino do link de "Esqueci a senha". O cliente Supabase troca o código do
 * link por uma sessão de recuperação; aqui a pessoa define a nova senha.
 */
export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const code = new URLSearchParams(window.location.search).get("code");
    (async () => {
      if (code) await supabase.auth.exchangeCodeForSession(code).catch(() => undefined);
      const { data } = await supabase.auth.getSession();
      setReady(Boolean(data.session));
    })();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não conferem.");
      return;
    }
    setLoading(true);
    const { error: err } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (err) {
      setError("Não foi possível salvar a nova senha. Peça um novo link e tente de novo.");
      return;
    }
    setDone(true);
    setTimeout(() => router.push("/entrar"), 2500);
  }

  return (
    <AuthLayout title="Criar nova senha">
      {ready === null ? (
        <p className="text-sm text-calm-600">Verificando o link…</p>
      ) : !ready ? (
        <div className="text-sm text-calm-700">
          <p>Este link expirou ou já foi usado.</p>
          <Link href="/esqueci-senha" className="mt-3 inline-block text-brand-700 underline">
            Pedir um novo link
          </Link>
        </div>
      ) : done ? (
        <p className="rounded-xl border border-sage-100 bg-sage-100/50 p-4 text-sm text-calm-800">
          Senha alterada. Levando você para o login…
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-calm-800">Nova senha</span>
            <input type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-calm-800">Repita a nova senha</span>
            <input type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <button type="submit" disabled={loading} className="mt-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
            {loading ? "Salvando…" : "Salvar nova senha"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
