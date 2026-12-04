import Link from "next/link";
import { appHref, siteHref } from "@/lib/hosts";

const CARDS = [
  {
    id: "pacientes",
    eyebrow: "Sou Paciente",
    title: "Encontre um(a) psicólogo(a) online",
    points: [
      "Profissionais verificados, com nome completo e CRP",
      "Você escolhe com quem quer conversar",
      "Atendimento online, de onde estiver",
      "Acesso gratuito para o paciente",
    ],
    cta: { label: "Criar conta de paciente", href: appHref("/cadastro?role=PATIENT") },
  },
  {
    id: "profissionais",
    eyebrow: "Sou Psicólogo(a)",
    title: "Atenda online com autonomia",
    points: [
      "Assinatura mensal da plataforma",
      "Autonomia total sobre os seus honorários",
      "Conexão com pacientes, empresas e sindicatos",
    ],
    cta: { label: "Cadastrar como profissional", href: appHref("/cadastro?role=PSYCHOLOGIST") },
  },
  {
    id: "empresas",
    eyebrow: "Para Empresas e Sindicatos (NR-1)",
    title: "Saúde mental para colaboradores e associados",
    points: [
      "Apoio à adequação à NR-1 e à gestão de riscos psicossociais",
      "Canal seguro de psicoterapia online para colaboradores e associados",
    ],
    cta: { label: "Quero saber mais", href: siteHref("/como-funciona#lista-espera") },
  },
] as const;

/** Os 3 públicos da KHOROS, logo abaixo do hero da home. */
export function AudienceCards() {
  return (
    <section className="py-14 sm:py-16" aria-label="Para quem é a KHOROS">
      <div className="mx-auto grid max-w-6xl gap-5 px-4 sm:px-6 md:grid-cols-3">
        {CARDS.map((c) => (
          <article
            key={c.id}
            id={c.id}
            className="flex scroll-mt-24 flex-col rounded-card border border-calm-200 bg-white p-6 shadow-soft"
          >
            <p className="eyebrow mb-2">{c.eyebrow}</p>
            <h2 className="text-xl font-semibold leading-snug text-calm-900">{c.title}</h2>
            <ul className="mt-4 flex-1 space-y-2.5 text-sm text-calm-700">
              {c.points.map((p) => (
                <li key={p} className="flex gap-2">
                  <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  {p}
                </li>
              ))}
            </ul>
            <Link href={c.cta.href} className="btn-primary mt-6 self-start !py-2 text-sm">
              {c.cta.label}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
