"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AVATAR_MAX_BYTES, BIO_MAX_LENGTH, formatCrp, PROFESSIONAL_TITLE, PUBLICOS_ATENDIDOS } from "@khoros/shared";
import { useAuth } from "@/lib/auth-context";
import { fetchApi, uploadApiFile, ApiError } from "@/lib/api";
import type { AvatarUploadResponse, PatientProfileApi, PsychologistProfileApi } from "@/lib/api-types";
import { PatientPerfilView } from "@/components/paciente/PatientPerfilView";

export default function PerfilPage() {
  const { session, me, loading: authLoading, refresh } = useAuth();

  if (authLoading) {
    return <main className="mx-auto max-w-lg px-4 py-16 text-calm-600">Carregando…</main>;
  }

  if (!session) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-calm-800">Entre na sua conta para ver seu perfil.</p>
        <Link href="/entrar" className="mt-4 inline-block text-brand-700 underline">
          Ir para o login
        </Link>
      </main>
    );
  }

  if (!me?.registered) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-calm-800">Complete seu cadastro para configurar seu perfil.</p>
        <Link href="/cadastro" className="mt-4 inline-block text-brand-700 underline">
          Completar cadastro
        </Link>
      </main>
    );
  }

  const isPsychologist = me.role === "PSYCHOLOGIST";
  const isPatient = me.role === "PATIENT";

  if (isPatient) {
    return (
      <main className="atmosphere-panel min-h-[calc(100vh-4rem)]">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-12">
          <PatientPerfilView
            token={session.access_token}
            email={me.email}
            fullName={me.full_name}
            nickname={me.public_nickname}
            profile={(me.profile as PatientProfileApi | undefined) ?? null}
            onSaved={refresh}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8">
        <h1 className="font-display text-2xl tracking-tight text-calm-900 sm:text-3xl">
          {isPsychologist ? "Perfil profissional" : "Seu perfil"}
        </h1>
        <p className="mt-1.5 text-sm text-calm-600">{me.email}</p>
        {isPsychologist && (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-calm-600">
            Atualize como você aparece para pacientes. O preview à esquerda reflete as alterações
            antes de salvar.
          </p>
        )}
      </header>

      {isPsychologist && (
        <PsychologistProfileForm
          token={session.access_token}
          userId={me.id}
          fullName={me.full_name}
          profile={(me.profile as PsychologistProfileApi | undefined) ?? null}
          onSaved={refresh}
        />
      )}

      {me.role === "ADMIN" && (
        <div className="mt-6 rounded-card border border-calm-200 bg-white p-5">
          <p className="text-sm font-medium text-calm-900">{me.full_name}</p>
          <p className="mt-1 text-sm text-calm-600">
            Conta de administrador — sem campos editáveis aqui.
          </p>
        </div>
      )}
    </main>
  );
}

function psychologistInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function PsychologistProfileForm({
  token,
  userId,
  fullName,
  profile,
  onSaved,
}: {
  token: string;
  userId: string;
  fullName: string;
  profile: PsychologistProfileApi | null;
  onSaved: () => Promise<void>;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [abordagens, setAbordagens] = useState((profile?.abordagens ?? []).join(", "));
  const [especialidades, setEspecialidades] = useState((profile?.especialidades ?? []).join(", "));
  const [publico, setPublico] = useState<string[]>(profile?.publico_atendido ?? []);
  const [atendeEmpresas, setAtendeEmpresas] = useState(Boolean(profile?.atende_empresas));
  const [fotoUrl, setFotoUrl] = useState(profile?.foto_url ?? null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => setBio(profile?.bio ?? ""), [profile?.bio]);
  useEffect(() => setAbordagens((profile?.abordagens ?? []).join(", ")), [profile?.abordagens]);
  useEffect(
    () => setEspecialidades((profile?.especialidades ?? []).join(", ")),
    [profile?.especialidades],
  );
  useEffect(() => setPublico(profile?.publico_atendido ?? []), [profile?.publico_atendido]);
  useEffect(() => setAtendeEmpresas(Boolean(profile?.atende_empresas)), [profile?.atende_empresas]);
  useEffect(() => setFotoUrl(profile?.foto_url ?? null), [profile?.foto_url]);

  const abordagensList = splitList(abordagens);
  const especialidadesList = splitList(especialidades);
  const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
  // Alterações não salvas → aviso ao sair da página.
  const dirty =
    Boolean(profile) &&
    (bio !== (profile?.bio ?? "") ||
      !sameList(abordagensList, profile?.abordagens ?? []) ||
      !sameList(especialidadesList, profile?.especialidades ?? []) ||
      !sameList([...publico].sort(), [...(profile?.publico_atendido ?? [])].sort()) ||
      atendeEmpresas !== Boolean(profile?.atende_empresas));
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
  function confirmLeave(e: React.MouseEvent) {
    if (dirty && !window.confirm("Você tem alterações não salvas. Sair mesmo assim?")) e.preventDefault();
  }
  const previewTags = [...especialidadesList, ...abordagensList, ...publico].slice(0, 3);
  const crpVerified = profile?.crp_status === "VERIFIED";
  const bioOverLimit = bio.length > BIO_MAX_LENGTH;

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Use uma imagem JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setError("A imagem deve ter no máximo 2 MB.");
      return;
    }

    setError(null);
    setNotice(null);
    setUploading(true);
    try {
      const result = await uploadApiFile<AvatarUploadResponse>("/pro/avatar", file, token);
      setFotoUrl(result.foto_url);
      await onSaved();
      setNotice("Foto atualizada com sucesso.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível enviar a foto.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (bioOverLimit) {
      setError(`A bio pode ter no máximo ${BIO_MAX_LENGTH} caracteres.`);
      return;
    }

    setSaving(true);
    try {
      await fetchApi("/pro/profile", {
        method: "PATCH",
        token,
        body: {
          bio: bio || undefined,
          abordagens: abordagensList,
          especialidades: especialidadesList,
          publicoAtendido: publico,
          atendeEmpresas,
        },
      });
      await onSaved();
      setNotice("Perfil profissional salvo. As alterações já estão no seu card público.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível salvar seu perfil.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      {/* Public card preview */}
      <aside className="lg:sticky lg:top-24">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-calm-600">
          Como pacientes veem
        </p>
        {/* Mesmo cartão da lista de profissionais (sem preço, nota ou avaliações). */}
        <article className="overflow-hidden rounded-card border border-calm-200 bg-white shadow-sm">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-50">
            {fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fotoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <span
                  aria-hidden
                  className="flex h-20 w-20 items-center justify-center rounded-full bg-white/80 text-xl font-semibold text-brand-700 shadow-sm ring-1 ring-brand-100"
                >
                  {psychologistInitials(fullName)}
                </span>
              </div>
            )}
          </div>

          <div className="p-4">
            <p className="text-base font-semibold leading-snug text-calm-900">{fullName}</p>
            {profile && (
              <p className="mt-0.5 text-xs text-calm-600">
                {PROFESSIONAL_TITLE}
                {formatCrp(profile.crp_regiao, profile.crp_numero) ? ` · ${formatCrp(profile.crp_regiao, profile.crp_numero)}` : ""}
              </p>
            )}
            {atendeEmpresas && (
              <p className="mt-1.5 inline-flex w-fit rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-800">
                Empresas e sindicatos (NR-1)
              </p>
            )}
            {previewTags.length > 0 && <p className="mt-2 line-clamp-1 text-xs text-calm-600">{previewTags.join(" · ")}</p>}
            {bio.trim() ? (
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-calm-600">{bio}</p>
            ) : (
              <p className="mt-1.5 text-sm italic text-calm-400">Sua bio aparecerá aqui para os pacientes.</p>
            )}
            <span className="mt-4 flex w-full items-center justify-center rounded-full bg-brand-600 px-3 py-2.5 text-sm font-medium text-white">
              Ver perfil
            </span>
          </div>
        </article>
        {profile && !crpVerified && (
          <p className="mt-3 text-xs text-warn-700">
            Seu perfil aparece para os pacientes depois que a equipe verificar sua inscrição no CRP.
          </p>
        )}
        <Link
          href={`/profissional/${userId}`}
          onClick={confirmLeave}
          className="mt-3 inline-block text-sm font-medium text-brand-700 underline hover:text-brand-800"
        >
          Abrir perfil público completo
        </Link>
      </aside>

      {/* Edit form */}
      <section className="rounded-card border border-calm-200 bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg tracking-tight text-calm-900">Editar perfil</h2>
        <p className="mt-1 text-sm text-calm-600">
          Foto, bio, abordagens, especialidades e públicos atendidos. O valor das sessões é combinado
          diretamente com cada paciente e não aparece na plataforma.
        </p>

        <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
          {fotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fotoUrl}
              alt="Sua foto de perfil"
              className="h-28 w-28 shrink-0 rounded-full object-cover ring-2 ring-brand-100 sm:h-32 sm:w-32"
            />
          ) : (
            <div
              aria-hidden
              className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-brand-50 text-2xl font-semibold text-brand-700 ring-2 ring-brand-100 sm:h-32 sm:w-32"
            >
              {psychologistInitials(fullName)}
            </div>
          )}
          <div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full border border-calm-200 bg-white px-4 py-2.5 text-sm font-medium text-calm-800 hover:border-calm-300 hover:bg-calm-50 disabled:opacity-60"
            >
              {uploading ? "Enviando…" : fotoUrl ? "Trocar foto" : "Adicionar foto"}
            </button>
            <p className="mt-2 text-xs leading-relaxed text-calm-600">
              JPEG, PNG ou WebP · até 2 MB. A foto é enviada na hora.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleAvatarChange}
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-2 text-sm font-medium text-calm-800">
              Bio
              <span
                className={`text-xs font-normal tabular-nums ${
                  bioOverLimit ? "text-red-700" : bio.length > BIO_MAX_LENGTH * 0.9 ? "text-warn-700" : "text-calm-500"
                }`}
              >
                {bio.length}/{BIO_MAX_LENGTH}
              </span>
            </span>
            <textarea
              rows={5}
              maxLength={BIO_MAX_LENGTH}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Conte brevemente sua formação e como você acompanha as pessoas…"
              className="rounded-md border border-calm-200 px-3 py-2.5 text-calm-900 outline-none placeholder:text-calm-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-calm-800">
              Abordagens{" "}
              <span className="font-normal text-calm-400">— separadas por vírgula</span>
            </span>
            <input
              value={abordagens}
              onChange={(e) => setAbordagens(e.target.value)}
              placeholder="TCC, Psicanálise"
              className="rounded-md border border-calm-200 px-3 py-2.5 text-calm-900 outline-none placeholder:text-calm-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
            />
            {abordagensList.length > 0 && (
              <ul className="mt-1 flex flex-wrap gap-1.5" aria-hidden>
                {abordagensList.map((tag) => (
                  <li
                    key={`form-ab-${tag}`}
                    className="rounded-full border border-brand-100 bg-brand-50 px-2.5 py-0.5 text-xs text-brand-800"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-calm-800">
              Especialidades{" "}
              <span className="font-normal text-calm-400">— separadas por vírgula</span>
            </span>
            <input
              value={especialidades}
              onChange={(e) => setEspecialidades(e.target.value)}
              placeholder="Ansiedade, Luto"
              className="rounded-md border border-calm-200 px-3 py-2.5 text-calm-900 outline-none placeholder:text-calm-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
            />
            {especialidadesList.length > 0 && (
              <ul className="mt-1 flex flex-wrap gap-1.5" aria-hidden>
                {especialidadesList.map((tag) => (
                  <li
                    key={`form-esp-${tag}`}
                    className="rounded-full border border-calm-200 bg-calm-50 px-2.5 py-0.5 text-xs text-calm-800"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-calm-800">Público atendido</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {PUBLICOS_ATENDIDOS.map((opt) => {
                const on = publico.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPublico((prev) => (on ? prev.filter((p) => p !== opt) : [...prev, opt]))}
                    className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                      on ? "border-brand-600/30 bg-brand-50 font-medium text-brand-800" : "border-calm-200 text-calm-700 hover:bg-calm-50"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="flex items-start gap-3 rounded-xl border border-calm-200 p-4">
            <input
              type="checkbox"
              checked={atendeEmpresas}
              onChange={(e) => setAtendeEmpresas(e.target.checked)}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium text-calm-800">
                Aceito atendimentos via empresas (NR-1), sindicatos e convênios
              </span>
              <span className="mt-0.5 block text-xs text-calm-600">
                Seu perfil aparece no filtro de empresas e sindicatos parceiros da KHOROS.
              </span>
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="rounded-md border border-sage-100 bg-sage-100/70 px-3 py-2.5 text-sm font-medium text-sage-600"
            >
              {notice}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-brand-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? "Salvando…" : "Salvar alterações"}
            </button>
            <Link
              href="/pro"
              onClick={confirmLeave}
              className="text-sm font-medium text-calm-600 underline hover:text-calm-800"
            >
              Voltar ao painel
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
