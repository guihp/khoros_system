import { SITE_URL } from "@/lib/hosts";

export const siteConfig = {
  name: "KHOROS",
  tagline: "Psicologia online com profissionais verificados",
  description:
    "Plataforma digital de conexão e organização para atendimento psicológico online com profissionais inscritos no CRP. Conteúdo sobre saúde mental baseado em evidências.",
  /** Texto institucional do rodapé (definido pelo cliente). */
  footerText:
    "KHOROS Tecnologia — Plataforma digital de conexão e organização para atendimento psicológico online com profissionais inscritos no CRP, em conformidade com a LGPD e as normas éticas aplicáveis.",
  url: SITE_URL,
  locale: "pt_BR",
  author: {
    name: "Equipe KHOROS",
    role: "Conteúdo em saúde mental",
  },
  reviewer: {
    name: "Dra. Ana Paula Mendes",
    crp: "06/123456",
    role: "Psicóloga clínica — revisão científica",
  },
  crisisResources: {
    cvv: { label: "CVV — 188", phone: "188", url: "https://cvv.org.br" },
    samu: { label: "SAMU — 192", phone: "192" },
    caps: { label: "CAPS — rede pública de saúde mental" },
    emergency: { label: "Emergência — 190/192", phone: "190" },
  },
  disclaimer:
    "Este conteúdo é informativo e educativo, não substitui avaliação, diagnóstico ou acompanhamento profissional.",
  goldenRule:
    "Toda funcionalidade nasce de uma hipótese, toda hipótese deve ser validada por dados, e o conteúdo entrega valor real antes de qualquer oferta. Acolher sempre vem antes de converter.",
} as const;
