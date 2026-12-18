import {
  FileCheck2,
  GitBranch,
  Lock,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { DemoBanner } from "@/components/common/DemoBanner";

const PLANNED_POLICY_CARDS = [
  {
    title: "Risk Score Thresholds",
    icon: SlidersHorizontal,
    status: "Read-only preview",
    summary:
      "Configure score cutoffs separating Low (0–34), Medium (35–69), and High (70–100) risk tiers.",
    sampleConfig: [
      { label: "Auto-approve ceiling", value: "Score <= 20 & Amount <= $15,000" },
      { label: "High-risk escalation", value: "Score >= 70 (Controller + VP)" },
    ],
  },
  {
    title: "Approval Routing Matrix",
    icon: GitBranch,
    status: "Read-only preview",
    summary:
      "Define multi-step approval chains by department, dollar threshold, and vendor status.",
    sampleConfig: [
      { label: "Standard Tier (< $25k)", value: "Department Manager" },
      { label: "Executive Tier (>= $50k)", value: "Finance Controller + CFO" },
    ],
  },
  {
    title: "Vendor Watchlist & Compliance",
    icon: ShieldAlert,
    status: "Read-only preview",
    summary:
      "Manage onboarding verification rules, bank detail change alerts, and watchlist overrides.",
    sampleConfig: [
      { label: "New vendor hold", value: "Mandatory manual review" },
      { label: "PO variance tolerance", value: "+/- 5% before flagging" },
    ],
  },
  {
    title: "Audit Log & Role Permissions",
    icon: FileCheck2,
    status: "Planned (Auth stage)",
    summary:
      "Immutable log of invoice submissions, AI evaluations, and approver sign-offs with role-based access.",
    sampleConfig: [
      { label: "Access model", value: "Submitter / Approver / Admin roles" },
      { label: "Retention policy", value: "7-year financial audit trail" },
    ],
  },
];

export function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <DemoBanner message="Stage 2 Admin Dashboard Preview — Read-only structural preview of governance controls. Policy editing, role-based access, and audit persistence are not part of Stage 2." />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Admin Dashboard
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Governance framework for risk thresholds, approval routing, and
            compliance controls.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-2xs">
          <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>Read-only preview (Stage 2)</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {PLANNED_POLICY_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <section
              key={card.title}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-semibold text-slate-900">
                    {card.title}
                  </h3>
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 whitespace-nowrap">
                  {card.status}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {card.summary}
              </p>

              <dl className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-1 text-xs">
                {card.sampleConfig.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-2.5"
                  >
                    <dt className="text-slate-500">{row.label}</dt>
                    <dd className="text-right font-medium text-slate-800">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
    </div>
  );
}
