import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  CopyCheck,
  DollarSign,
  FileSearch,
  GitBranch,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { DemoBanner } from "@/components/common/DemoBanner";
import {
  ApprovalStatusBadge,
  RecommendationBadge,
  RiskBadge,
  VendorStatusBadge,
} from "@/components/common/StatusBadge";
import type {
  ApprovalRecommendation,
  ApprovalStatus,
  RiskLevel,
  VendorStatus,
} from "@/types/invoice";

interface ScoreBand {
  level: RiskLevel;
  range: string;
  recommendation: ApprovalRecommendation;
  initialStatus: ApprovalStatus;
  summary: string;
}

const SCORE_BANDS: ScoreBand[] = [
  {
    level: "low",
    range: "0 – 34",
    recommendation: "recommend_standard_approval",
    initialStatus: "pending_approval",
    summary:
      "No elevated risk indicators. Routed as pending approval with an advisory standard-approval recommendation.",
  },
  {
    level: "medium",
    range: "35 – 69",
    recommendation: "recommend_manager_review",
    initialStatus: "pending_approval",
    summary:
      "Moderate risk signals detected. Held as pending approval with an advisory manager-review recommendation.",
  },
  {
    level: "high",
    range: "70 – 100",
    recommendation: "recommend_escalate_hold",
    initialStatus: "flagged",
    summary:
      "High risk or duplicate detected. Immediately flagged with an advisory escalation-and-hold recommendation.",
  },
];

interface RuleGroup {
  id: string;
  title: string;
  icon: typeof CopyCheck;
  behaviorNote: string;
  rules: Array<{ condition: string; points: string }>;
}

const ACTIVE_RULE_GROUPS: RuleGroup[] = [
  {
    id: "duplicate",
    title: "Duplicate Invoice Detection",
    icon: CopyCheck,
    behaviorNote: "Case-insensitive check against persisted invoices",
    rules: [
      {
        condition:
          "Invoice number matches an existing persisted record (enforces a minimum final score of 70)",
        points: "+45 (min 70)",
      },
    ],
  },
  {
    id: "po",
    title: "Purchase Order (PO) Presence & Variance",
    icon: FileSearch,
    behaviorNote: "One matching branch applies per invoice",
    rules: [
      { condition: "No PO number provided", points: "+20" },
      {
        condition: "PO number not found in reference PO register",
        points: "+12",
      },
      {
        condition: "PO found, but invoice vendor name differs from PO vendor",
        points: "+25",
      },
      {
        condition:
          "PO found with matching vendor, amount more than 5% and up to 15% above authorized PO limit",
        points: "+20",
      },
      {
        condition:
          "PO found with matching vendor, amount more than 15% above authorized PO limit",
        points: "+30",
      },
      {
        condition:
          "PO found with matching vendor, amount within 5% above, equal to, or below authorized PO limit",
        points: "0",
      },
    ],
  },
  {
    id: "amount",
    title: "General Invoice Amount Thresholds",
    icon: DollarSign,
    behaviorNote:
      "Highest matching tier only; evaluated separately from PO variance",
    rules: [
      { condition: "Invoice amount under $25,000", points: "0" },
      {
        condition: "Invoice amount at least $25,000 and under $50,000",
        points: "+8",
      },
      {
        condition: "Invoice amount at least $50,000 and under $100,000",
        points: "+15",
      },
      { condition: "Invoice amount at least $100,000", points: "+25" },
    ],
  },
  {
    id: "dates",
    title: "Date & Payment-Term Checks",
    icon: CalendarClock,
    behaviorNote: "Independent checks that can stack on the same invoice",
    rules: [
      {
        condition: "Due within 7 days of invoice date (0 to 7 days)",
        points: "+12",
      },
      {
        condition: "Overdue (due date strictly before today UTC)",
        points: "+10",
      },
      {
        condition: "Invoice date more than 3 days in the future (UTC)",
        points: "+10",
      },
    ],
  },
];

interface VendorClassification {
  status: VendorStatus;
  points: string;
  explanation: string;
}

const VENDOR_CLASSIFICATIONS: VendorClassification[] = [
  {
    status: "verified",
    points: "0",
    explanation:
      "Approved, established vendor with completed compliance and payment verification.",
  },
  {
    status: "new_vendor",
    points: "+15",
    explanation:
      "First-time or newly onboarded vendor requiring initial onboarding verification.",
  },
  {
    status: "under_review",
    points: "+20",
    explanation:
      "Vendor currently undergoing compliance, tax, or banking-detail review.",
  },
  {
    status: "watchlist",
    points: "+35",
    explanation:
      "Elevated monitoring status due to prior discrepancies, disputes, or compliance flags.",
  },
];

interface ProposedRoutingRow {
  riskTier: RiskLevel;
  valueBand: string;
  proposedApprovers: string;
  notes: string;
}

const PROPOSED_ROUTING_MATRIX: ProposedRoutingRow[] = [
  {
    riskTier: "low",
    valueBand: "Under $25,000",
    proposedApprovers: "Finance Manager (FM)",
    notes: "Single-step standard sign-off once approval workflow is built.",
  },
  {
    riskTier: "low",
    valueBand: "$25,000 to under $100,000",
    proposedApprovers: "Finance Manager (FM)",
    notes: "Standard review with PO verification.",
  },
  {
    riskTier: "low",
    valueBand: "$100,000 or more",
    proposedApprovers: "Finance Manager (FM) + Finance Controller",
    notes: "Dual sign-off proposed for executive-tier invoice values.",
  },
  {
    riskTier: "medium",
    valueBand: "Under $50,000",
    proposedApprovers: "Finance Manager (FM)",
    notes: "Mandatory review of flagged risk reasons before approval.",
  },
  {
    riskTier: "medium",
    valueBand: "$50,000 or more",
    proposedApprovers: "Finance Manager (FM) + Finance Controller",
    notes: "Escalated dual review for mid-risk high-value invoices.",
  },
  {
    riskTier: "high",
    valueBand: "Any invoice value",
    proposedApprovers: "Finance Controller (Mandatory Hold & Escalation)",
    notes: "Includes duplicate invoices, watchlist escalations, and major PO variances.",
  },
];

export function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <DemoBanner message="Stage 3 Read-Only Policy Reference — Active deterministic scoring rules below are currently enforced by the backend. Proposed approval routing and administrator role eligibility are reference policies only and are not enforced yet." />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Admin Dashboard
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Read-only reference of active deterministic risk scoring rules and
            future-stage governance policies.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-2xs">
          <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>Read-Only Policy View</span>
        </span>
      </div>

      {/* Section 1: Score Bands & Advisory Outcomes (Active) */}
      <section
        aria-labelledby="score-bands-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3
                id="score-bands-heading"
                className="text-base font-semibold text-slate-900"
              >
                Risk Score Bands &amp; Advisory Outcomes
              </h3>
              <p className="text-xs text-slate-500">
                Final scores are clamped to 0–100. Recommendations are advisory
                only and never execute an approval or rejection.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            Active &middot; Enforced by Backend
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {SCORE_BANDS.map((band) => (
            <div
              key={band.level}
              className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <RiskBadge level={band.level} />
                <span className="font-mono-code text-xs font-semibold text-slate-700 tabular-nums">
                  Score {band.range}
                </span>
              </div>

              <p className="mt-3 flex-1 text-xs leading-relaxed text-slate-600">
                {band.summary}
              </p>

              <div className="mt-4 space-y-2 border-t border-slate-200/80 pt-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    Advisory Recommendation
                  </span>
                  <div>
                    <RecommendationBadge recommendation={band.recommendation} />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    Initial Persisted Status
                  </span>
                  <div>
                    <ApprovalStatusBadge status={band.initialStatus} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Active Deterministic Risk Scoring Rules */}
      <section aria-labelledby="active-rules-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3
              id="active-rules-heading"
              className="text-base font-semibold text-slate-900"
            >
              Deterministic Risk Scoring Rules
            </h3>
            <p className="text-xs text-slate-500">
              Exact point rules currently evaluated on every submitted invoice.
            </p>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            Active &middot; Enforced by Backend
          </span>
        </div>

        {/* Pre-scoring validation callout */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-indigo-950"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600"
            aria-hidden="true"
          />
          <p>
            <span className="font-semibold">Pre-Scoring Validation:</span> A due
            date earlier than the invoice date is rejected during server
            validation (HTTP 400) before risk scoring runs and is never saved.
            Invalid calendar dates and non-positive or out-of-range amounts are
            also rejected before scoring.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {ACTIVE_RULE_GROUPS.map((group) => {
            const Icon = group.icon;
            return (
              <article
                key={group.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {group.title}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {group.behaviorNote}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-1 text-xs">
                  {group.rules.map((rule) => (
                    <div
                      key={rule.condition}
                      className="flex items-start justify-between gap-4 py-2.5"
                    >
                      <dt className="leading-relaxed text-slate-700">
                        {rule.condition}
                      </dt>
                      <dd className="font-mono-code shrink-0 font-semibold text-slate-900 tabular-nums">
                        {rule.points}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Vendor Compliance Classifications (Active Weights) */}
      <section
        aria-labelledby="vendor-classifications-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3
                id="vendor-classifications-heading"
                className="text-base font-semibold text-slate-900"
              >
                Vendor Compliance Classifications
              </h3>
              <p className="text-xs text-slate-500">
                One vendor-status weight applies per invoice during scoring.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            Active &middot; Enforced by Backend
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {VENDOR_CLASSIFICATIONS.map((item) => (
            <div
              key={item.status}
              className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <VendorStatusBadge status={item.status} />
                <span className="font-mono-code text-xs font-semibold text-slate-900 tabular-nums">
                  {item.points} pts
                </span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                {item.explanation}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4 & 5: Proposed Governance Policies (Not Enforced Yet) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Proposed Approval Routing Matrix */}
        <section
          aria-labelledby="routing-matrix-heading"
          className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <GitBranch className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3
                  id="routing-matrix-heading"
                  className="text-base font-semibold text-slate-900"
                >
                  Proposed Approval Routing Matrix
                </h3>
                <p className="text-xs text-slate-500">
                  Target sign-off chain by risk category and invoice value for a
                  future approval stage.
                </p>
              </div>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              Proposed &middot; Not Enforced Yet
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th scope="col" className="py-3 pr-3 pl-5">
                    Risk Category
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Invoice Value
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Proposed Approver(s)
                  </th>
                  <th scope="col" className="py-3 pr-5 pl-3">
                    Guidance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {PROPOSED_ROUTING_MATRIX.map((row) => (
                  <tr key={`${row.riskTier}-${row.valueBand}`}>
                    <td className="py-3 pr-3 pl-5 whitespace-nowrap">
                      <RiskBadge level={row.riskTier} />
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {row.valueBand}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-800">
                      {row.proposedApprovers}
                    </td>
                    <td className="py-3 pr-5 pl-3 text-slate-600">
                      {row.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Administrator Role Eligibility */}
        <section
          aria-labelledby="admin-eligibility-heading"
          className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Users className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h3
                  id="admin-eligibility-heading"
                  className="text-base font-semibold text-slate-900"
                >
                  Administrator Role Eligibility
                </h3>
                <p className="text-xs text-slate-500">
                  Admin Dashboard access policy
                </p>
              </div>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              Proposed &middot; Not Enforced Yet
            </span>
          </div>

          <div className="mt-4 flex-1 space-y-3.5 text-xs">
            <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3.5">
              <div className="flex items-center gap-2 font-semibold text-emerald-900">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>Eligible for Admin Dashboard Access</span>
              </div>
              <ul className="mt-2 space-y-1.5 pl-6 text-emerald-900/90">
                <li className="list-disc font-medium">Finance Manager (FM)</li>
                <li className="list-disc font-medium">Finance Controller</li>
              </ul>
            </div>

            <div className="rounded-lg border border-rose-200/80 bg-rose-50/60 p-3.5">
              <div className="flex items-center gap-2 font-semibold text-rose-900">
                <XCircle
                  className="h-4 w-4 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
                <span>Not Eligible (No Admin Dashboard Access)</span>
              </div>
              <ul className="mt-2 space-y-1.5 pl-6 text-rose-900/90">
                <li className="list-disc font-medium">Finance Analyst</li>
              </ul>
            </div>
          </div>

          <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
            Only Finance Manager (FM) and Finance Controller are eligible
            administrator roles. Authentication and role-based access controls
            are not yet implemented and are planned for a future stage.
          </p>
        </section>
      </div>
    </div>
  );
}
