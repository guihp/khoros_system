"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { companyLines, EMPTY_COMPANY, type CompanyInfo } from "@/lib/company";

/** Versão client (rodapé do sistema) das linhas de PJ/RT. */
export function CompanyFooterLines({ className }: { className?: string }) {
  const [info, setInfo] = useState<CompanyInfo>(EMPTY_COMPANY);
  useEffect(() => {
    fetchApi<CompanyInfo>("/public/company").then(setInfo).catch(() => undefined);
  }, []);
  return (
    <>
      {companyLines(info).map((l) => (
        <p key={l} className={className}>
          {l}
        </p>
      ))}
    </>
  );
}
