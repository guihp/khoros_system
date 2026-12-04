import { redirect } from "next/navigation";

/** Carteira pré-paga desativada: o paciente não paga pela plataforma. */
export default function CarteiraPage() {
  redirect("/paciente");
}
