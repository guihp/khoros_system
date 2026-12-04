import type { Metadata } from "next";
import { SectionRenderer } from "@/components/cms/SectionRenderer";
import { fetchCmsPage } from "@/lib/cms/client";

export const metadata: Metadata = {
  title: "Sobre a KHOROS",
  description:
    "Conheça a KHOROS: plataforma digital de conexão e organização para atendimento psicológico online, em conformidade com a LGPD e as normas éticas aplicáveis.",
};

// Conteúdo vem do CMS: renderiza a cada request (a API não existe no docker
// build). `fetchCache` mantém o Data Cache + revalidateTag funcionando.
export const dynamic = "force-dynamic";
export const fetchCache = "default-cache";

export default async function SobrePage() {
  const page = await fetchCmsPage("sobre");
  return <SectionRenderer sections={page.sections} pageSlug="sobre" />;
}
