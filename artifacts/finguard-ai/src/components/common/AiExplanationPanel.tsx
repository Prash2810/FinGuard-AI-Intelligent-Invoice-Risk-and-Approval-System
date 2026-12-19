import { useEffect, useState } from "react";
import {
  AlertCircle,
  Clock,
  Database,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { ApiRequestError, requestInvoiceExplanation } from "@/api/invoices";
import type { Invoice } from "@/types/invoice";

interface AiExplanationPanelProps {
  invoice: Invoice;
  onInvoiceUpdated?: (updated: Invoice) => void;
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function AiExplanationPanel({
  invoice,
  onInvoiceUpdated,
}: AiExplanationPanelProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{
    message: string;
    isRateLimit?: boolean;
  } | null>(null);
  const [servedFromCache, setServedFromCache] = useState<boolean>(
    Boolean(invoice.aiSummary && invoice.aiSuggestions?.length)
  );

  // Reset transient panel state when switching to a different invoice
  useEffect(() => {
    setError(null);
    setLoading(false);
    setServedFromCache(
      Boolean(invoice.aiSummary && invoice.aiSuggestions?.length)
    );
  }, [invoice.id, invoice.aiSummary, invoice.aiSuggestions]);

  const hasExplanation = Boolean(
    invoice.aiSummary &&
      Array.isArray(invoice.aiSuggestions) &&
      invoice.aiSuggestions.length > 0
  );

  const handleExplain = async (regenerate = false) => {
    setLoading(true);
    setError(null);
    try {
      const response = await requestInvoiceExplanation(invoice.id, {
        regenerate,
      });
      setServedFromCache(response.cached);
      onInvoiceUpdated?.(response.invoice);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError({
          message: err.message,
          isRateLimit: err.status === 429 || err.code === "AI_RATE_LIMITED",
        });
      } else {
        setError({
          message:
            "Unable to generate an AI explanation right now. Deterministic risk results remain unchanged.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="AI-generated advisory explanation"
      className="mt-5 rounded-xl border border-violet-200/90 bg-violet-50/40 p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Sparkles
                className="h-4 w-4 text-violet-600"
                aria-hidden="true"
              />
              <span>AI Explanation &amp; Investigation Suggestions</span>
            </span>
            <span className="rounded-full border border-violet-200 bg-violet-100/80 px-2 py-0.5 text-[11px] font-medium text-violet-800">
              AI-Generated Advisory Content
            </span>
            {hasExplanation && servedFromCache && (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                <Database className="h-3 w-3 text-slate-400" aria-hidden="true" />
                <span>Cached</span>
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Advisory narrative only &mdash; does not change or override the
            authoritative deterministic risk score, tier, or recommendation
            above.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {hasExplanation ? (
            <button
              type="button"
              onClick={() => void handleExplain(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-white px-3 py-1.5 text-xs font-medium text-violet-800 shadow-2xs transition hover:bg-violet-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-violet-600"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{loading ? "Regenerating..." : "Regenerate"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleExplain(false)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-violet-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {loading ? "Generating..." : "Generate AI Explanation"}
              </span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className={`mt-3 flex flex-col gap-2 rounded-lg border px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between ${
            error.isRateLimit
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <div className="flex items-start gap-2">
            {error.isRateLimit ? (
              <Clock
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600"
                aria-hidden="true"
              />
            )}
            <span>{error.message}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleExplain(hasExplanation)}
            disabled={loading}
            className="self-start rounded-md border border-current/20 bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50 sm:self-auto"
          >
            Try Again
          </button>
        </div>
      )}

      {loading && !hasExplanation && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex items-center gap-2.5 rounded-lg border border-violet-200/70 bg-white/80 px-3.5 py-3 text-xs text-slate-600"
        >
          <Loader2
            className="h-4 w-4 animate-spin text-violet-600"
            aria-hidden="true"
          />
          <span>
            Requesting on-demand advisory explanation from Google Gemini...
          </span>
        </div>
      )}

      {hasExplanation && (
        <div className="mt-3 space-y-3 rounded-lg border border-violet-200/70 bg-white p-4 text-xs">
          <div>
            <h5 className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Plain-English Summary
            </h5>
            <p className="mt-1 leading-relaxed text-slate-800">
              {invoice.aiSummary}
            </p>
          </div>

          <div>
            <h5 className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Suggested Investigation Steps
            </h5>
            <ul className="mt-1.5 space-y-1.5 text-slate-700">
              {invoice.aiSuggestions?.map((suggestion, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[10px] font-semibold text-violet-800">
                    {idx + 1}
                  </span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
            <span>
              Model:{" "}
              <span className="font-mono-code font-medium text-slate-700">
                {invoice.aiModel}
              </span>
            </span>
            {invoice.aiGeneratedAt && (
              <span>Generated {formatTimestamp(invoice.aiGeneratedAt)}</span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
