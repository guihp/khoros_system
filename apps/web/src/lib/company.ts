/**
 * Dados da pessoa jurídica exigidos pelo CFP no rodapé (inscrição da PJ no
 * CRP + Psicólogo(a) Responsável Técnico(a)). Editáveis em /admin/empresa.
 */
export interface CompanyInfo {
  pjCrpInscricao: string;
  responsavelTecnico: string;
}

export const EMPTY_COMPANY: CompanyInfo = { pjCrpInscricao: "", responsavelTecnico: "" };

/** Leitura no servidor (rodapé do site), com cache de 5 min. */
export async function getCompanyInfo(): Promise<CompanyInfo> {
  const base = (process.env.CMS_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/public/company`, { next: { revalidate: 300 } });
    if (!res.ok) return EMPTY_COMPANY;
    const data = (await res.json()) as Partial<CompanyInfo>;
    return { pjCrpInscricao: data.pjCrpInscricao ?? "", responsavelTecnico: data.responsavelTecnico ?? "" };
  } catch {
    return EMPTY_COMPANY;
  }
}

/** Linhas a exibir; vazio enquanto o admin não preencher (nada de "a definir"). */
export function companyLines(info: CompanyInfo): string[] {
  const lines: string[] = [];
  if (info.pjCrpInscricao) lines.push(`Inscrição da pessoa jurídica no CRP: ${info.pjCrpInscricao}`);
  if (info.responsavelTecnico) lines.push(`Psicólogo(a) Responsável Técnico(a): ${info.responsavelTecnico}`);
  return lines;
}
