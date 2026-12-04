import { formatCrp } from "@khoros/shared";
import type { CrpStatus } from "@khoros/shared";
import { firstName, greetingForNow } from "./format-pro";

interface ProHeaderProps {
  fullName: string | null | undefined;
  crpNumero: string | undefined;
  crpRegiao: string | undefined;
  crpStatus: CrpStatus | undefined;
}

export function ProHeader({
  fullName,
  crpNumero,
  crpRegiao,
  crpStatus,
}: ProHeaderProps) {
  const name = firstName(fullName);
  const verified = crpStatus === "VERIFIED";

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p className="text-sm text-calm-600">{greetingForNow()}{name ? "," : ""}</p>
        <h1 className="font-display text-3xl tracking-tight text-calm-900 sm:text-4xl">
          {name || "Seu painel"}
        </h1>
        {crpNumero && crpRegiao && (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-calm-600">
            <span>{formatCrp(crpRegiao, crpNumero)}</span>
            {verified ? (
              <span className="inline-flex items-center rounded-md bg-sage-100 px-2 py-0.5 text-xs font-medium text-sage-600">
                Verificado
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md bg-warn-100 px-2 py-0.5 text-xs font-medium text-warn-700">
                {crpStatus === "PENDING" ? "Em análise" : "Pendência"}
              </span>
            )}
          </p>
        )}
      </div>

    </header>
  );
}
