import { Info } from "lucide-react";

interface DemoBannerProps {
  message?: string;
}

export function DemoBanner({
  message = "Stage 1 Frontend Preview — Displaying static sample data. Backend APIs, database persistence, authentication, and live AI risk scoring will be connected in later stages.",
}: DemoBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-start gap-3 rounded-xl border border-amber-200/90 bg-amber-50/80 px-4 py-3 text-sm text-amber-950"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
      <p className="leading-relaxed">
        <span className="font-semibold">Sample / Demo Mode:</span>{" "}
        <span className="text-amber-900">{message}</span>
      </p>
    </div>
  );
}
