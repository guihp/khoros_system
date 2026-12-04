import { fetchApi } from "@/lib/api";
import type { ConsentStatusResponse } from "@/lib/api-types";

/** Termos vigentes aceitos (inclui responsável legal para menores). */
export async function hasRequiredConsents(token: string): Promise<boolean> {
  try {
    const s = await fetchApi<ConsentStatusResponse>("/consents/status", { token });
    return s.termoOk && s.lgpdOk && s.responsavelLegalOk;
  } catch {
    return false;
  }
}
