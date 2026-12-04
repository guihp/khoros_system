import { SectionRenderer } from "@/components/cms/SectionRenderer";
import { AudienceCards } from "@/components/marketing/AudienceCards";
import { fetchCmsPage } from "@/lib/cms/client";

// Conteúdo vem do CMS: renderiza a cada request (a API não existe no docker
// build). `fetchCache` mantém o Data Cache + revalidateTag funcionando.
export const dynamic = "force-dynamic";
export const fetchCache = "default-cache";

export default async function HomePage() {
  const page = await fetchCmsPage("home");
  // Os 3 cards de público entram logo depois do hero (ou no topo, se não houver hero).
  const heroIdx = page.sections.findIndex((s) => s.type === "hero");
  const cut = heroIdx + 1;
  return (
    <>
      <SectionRenderer sections={page.sections.slice(0, cut)} />
      <AudienceCards />
      <SectionRenderer sections={page.sections.slice(cut)} pageSlug="home" />
    </>
  );
}
