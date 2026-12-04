/** Leitura de `platform_settings` (piso/teto de preço, versões de termos, take rate...). */

import type { SupabaseClient } from "@supabase/supabase-js";

export async function getPlatformSettings<K extends string>(
  supabase: SupabaseClient,
  keys: K[],
): Promise<Partial<Record<K, unknown>>> {
  const { data, error } = await supabase.from("platform_settings").select("key, value").in("key", keys);
  if (error) throw new Error(`platform_settings: ${error.message}`);
  const out: Partial<Record<K, unknown>> = {};
  for (const row of data ?? []) {
    out[row.key as K] = row.value;
  }
  return out;
}

/**
 * Cobrança por minuto (modelo antigo, carteira pré-paga). Desligada por padrão:
 * o modelo atual é assinatura mensal do psicólogo e o valor da sessão é
 * acertado diretamente entre paciente e profissional.
 * Religar: platform_settings.cobranca_por_minuto = true.
 */
export async function isPerMinuteBillingEnabled(supabase: SupabaseClient): Promise<boolean> {
  try {
    const s = await getPlatformSettings(supabase, ["cobranca_por_minuto"]);
    return s.cobranca_por_minuto === true;
  } catch {
    return false;
  }
}
