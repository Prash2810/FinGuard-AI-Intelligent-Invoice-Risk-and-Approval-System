import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  Scale,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  XCircle,
} from "lucide-react";
import type {
  ApprovalRecommendation,
  ApprovalStatus,
  PoMatchStatus,
  RiskLevel,
  VendorStatus,
} from "@/types/invoice";
import {
  APPROVAL_STATUS_LABELS,
  PO_MATCH_LABELS,
  RECOMMENDATION_LABELS,
  RISK_LEVEL_LABELS,
  VENDOR_STATUS_LABELS,
} from "@/utils/formatters";

export function RiskBadge({
  level,
  score,
}: {
  level: RiskLevel;
  score?: number;
}) {
  const styles: Record<RiskLevel, string> = {
    low: "border-emerald-200 bg-emerald-50 text-emerald-800",
    medium: "border-amber-200 bg-amber-50 text-amber-800",
    high: "border-rose-200 bg-rose-50 text-rose-800",
  };

  const Icon =
    level === "low"
      ? ShieldCheck
      : level === "medium"
        ? ShieldQuestion
        : ShieldAlert;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles[level]}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{RISK_LEVEL_LABELS[level]}</span>
      {typeof score === "number" && (
        <span className="tabular-nums opacity-75">({score})</span>
      )}
    </span>
  );
}

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  const styles: Record<ApprovalStatus, string> = {
    approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
    pending_approval: "border-blue-200 bg-blue-50 text-blue-800",
    in_review: "border-indigo-200 bg-indigo-50 text-indigo-800",
    flagged: "border-rose-200 bg-rose-50 text-rose-800",
    rejected: "border-slate-200 bg-slate-100 text-slate-700",
  };

  const Icon =
    status === "approved"
      ? CheckCircle2
      : status === "pending_approval"
        ? Clock
        : status === "in_review"
          ? Eye
          : status === "flagged"
            ? Flag
            : XCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles[status]}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{APPROVAL_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function VendorStatusBadge({ status }: { status: VendorStatus }) {
  const styles: Record<VendorStatus, string> = {
    verified: "border-slate-200 bg-slate-50 text-slate-700",
    new_vendor: "border-sky-200 bg-sky-50 text-sky-800",
    under_review: "border-amber-200 bg-amber-50 text-amber-800",
    watchlist: "border-rose-200 bg-rose-50 text-rose-800",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${styles[status]}`}
    >
      {status === "watchlist" && (
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{VENDOR_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function RecommendationBadge({
  recommendation,
}: {
  recommendation: ApprovalRecommendation;
}) {
  const styles: Record<ApprovalRecommendation, string> = {
    recommend_standard_approval:
      "border-emerald-200 bg-emerald-50 text-emerald-800",
    recommend_manager_review: "border-amber-200 bg-amber-50 text-amber-800",
    recommend_escalate_hold: "border-rose-200 bg-rose-50 text-rose-800",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles[recommendation]}`}
    >
      <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{RECOMMENDATION_LABELS[recommendation]}</span>
    </span>
  );
}

export function PoMatchBadge({ status }: { status: PoMatchStatus }) {
  const styles: Record<PoMatchStatus, string> = {
    matched: "border-emerald-200 bg-emerald-50 text-emerald-800",
    amount_mismatch: "border-rose-200 bg-rose-50 text-rose-800",
    vendor_mismatch: "border-rose-200 bg-rose-50 text-rose-800",
    not_found: "border-amber-200 bg-amber-50 text-amber-800",
    not_provided: "border-slate-200 bg-slate-100 text-slate-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${styles[status]}`}
    >
      {PO_MATCH_LABELS[status]}
    </span>
  );
}
