import type { Availability } from "@khoros/shared";

interface ProAvailabilityCardProps {
  availability: Availability;
  saving: boolean;
  onToggle: () => void;
}

export function ProAvailabilityCard({ availability, saving, onToggle }: ProAvailabilityCardProps) {
  const isAvailable = availability === "AVAILABLE";

  return (
    <section className="rounded-card border border-calm-200 bg-white/90 p-5 shadow-sm shadow-calm-200/40 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-calm-600">Atendimento online</p>
          <p
            className={`mt-1 font-display text-2xl tracking-tight ${
              isAvailable ? "text-sage-600" : "text-calm-800"
            }`}
          >
            {isAvailable ? "Online para atendimento" : "Offline"}
          </p>
          <p className="mt-1 max-w-md text-sm text-calm-600">
            {isAvailable
              ? "Pacientes que já combinaram com você podem iniciar o atendimento por vídeo agora."
              : "Fique online no horário combinado com o paciente para abrir a sala de vídeo."}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggle}
          disabled={saving}
          className={`shrink-0 rounded-full px-6 py-2.5 text-sm font-medium transition disabled:opacity-60 ${
            isAvailable
              ? "border border-calm-200 text-calm-800 hover:bg-calm-100"
              : "bg-brand-600 text-white hover:bg-brand-700"
          }`}
        >
          {saving ? "Atualizando…" : isAvailable ? "Ficar offline" : "Ficar online"}
        </button>
      </div>
    </section>
  );
}
