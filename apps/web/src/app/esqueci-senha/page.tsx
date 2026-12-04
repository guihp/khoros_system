"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { AuthLayout } from "@/components/AuthLayout";

const inputClass =
  "rounded-md border border-calm-200 px-3 py-2.5 text-calm-900 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200";

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setLoading(false);
    // Mesma resposta exista ou não a conta (não revela quem é cliente).
    if (err && err.status === 429) {
      setError("Muitas tentativas. Aguarde alguns minutos e tente de novo.");
      return;
    }
    setSent(true);
  }

  return (
    <AuthLayout title="Esqueci a senha" subtitle="Enviamos um link para você criar uma nova senha.">
      {sent ? (
        <div className="rounded-xl border border-sage-100 bg-sage-100/50 p-4 text-sm text-calm-800">
          Se houver uma conta com <strong>{email}</strong>, você vai receber um e-mail com o link para
          redefinir a senha. Confira também a caixa de spam.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-calm-800">E-mail da conta</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="mt-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {loading ? "Enviando…" : "Enviar link"}
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-calm-600">
        <Link href="/entrar" className="text-brand-700 underline hover:text-brand-800">
          Voltar para o login
        </Link>
      </p>
    </AuthLayout>
  );
}
