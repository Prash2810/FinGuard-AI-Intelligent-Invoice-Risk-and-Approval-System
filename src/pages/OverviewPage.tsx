import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  DollarSign,
  FilePlus2,
  FileText,
  RefreshCw,
  Search,
} from "lucide-react";
import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { OverviewLoadingSkeleton } from "@/components/common/LoadingSkeleton";
import {
  ApprovalStatusBadge,
  RiskBadge,
} from "@/components/common/StatusBadge";
import {
  DEMO_INVOICES,
  computeOverviewMetrics,
  computeRiskDistribution,
} from "@/data/demoInvoices";
import type { NavigationRoute, RiskLevel } from "@/types/invoice";
import { formatCurrency, formatDate } from "@/utils/formatters";

interface OverviewPageProps {
  onNavigate: (route: NavigationRoute) => void;
}

export function OverviewPage({ onNavigate }: OverviewPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskLevel | "all">("all");
  const [isSimulatingLoad, setIsSimulatingLoad] = useState(false);

  const metrics = useMemo(() => computeOverviewMetrics(DEMO_INVOICES), []);
  const riskDistribution = useMemo(
    () => computeRiskDistribution(DEMO_INVOICES),
    []
  );

  const recentInvoices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return DEMO_INVOICES.filter((inv) => {
      const matchesRisk = riskFilter === "all" || inv.riskLevel === riskFilter;
      const matchesQuery =
        !query ||
        inv.invoiceNumber.toLowerCase().includes(query) ||
        inv.vendorName.toLowerCase().includes(query) ||
        inv.poNumber.toLowerCase().includes(query);
      return matchesRisk && matchesQuery;
    }).slice(0, 6);
  }, [searchQuery, riskFilter]);

  const handleSimulateRefresh = () => {
    setIsSimulatingLoad(true);
    window.setTimeout(() => {
      setIsSimulatingLoad(false);
    }, 650);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setRiskFilter("all");
  };

  return (
    <div className="space-y-6">
      <DemoBanner />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Accounts Payable Risk Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Summary of invoice volume, approval queue, and sample risk exposure.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSimulateRefresh}
            disabled={isSimulatingLoad}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <RefreshCw
              className={`h-4 w-4 ${isSimulatingLoad ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Preview Loading State</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("submit-invoice")}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>Submit Invoice</span>
          </button>
        </div>
      </div>

      {isSimulatingLoad ? (
        <OverviewLoadingSkeleton />
      ) : (
        <>
          {/* KPI Cards */}
          <section aria-label="Key performance indicators">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {/* Total Invoices */}
              <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">
                    Total Invoices
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {metrics.totalInvoices}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Sample register &middot; Dec 2026 period
                </p>
              </article>

              {/* Total Value */}
              <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">
                    Total Value
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                    <DollarSign className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {formatCurrency(metrics.totalValue)}
                </div>
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                  Avg. {formatCurrency(metrics.averageValue, true)} per sample invoice
                </p>
              </article>

              {/* Pending Approval */}
              <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">
                    Pending Approval
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  {metrics.pendingApprovalCount}
                </div>
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                  {formatCurrency(metrics.pendingApprovalValue)} awaiting sign-off
                </p>
              </article>

              {/* High Risk */}
              <article className="rounded-xl border border-rose-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">
                    High Risk
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tracking-tight text-rose-700 tabular-nums">
                    {metrics.highRiskCount}
                  </span>
                  <span className="text-xs font-medium text-rose-600 tabular-nums">
                    ({metrics.highRiskShare}% of sample)
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                  {formatCurrency(metrics.highRiskValue)} flagged exposure
                </p>
              </article>
            </div>
          </section>

          {/* Main Grid: Recent Invoices + Risk Distribution Summary */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Recent Invoices Table */}
            <section
              aria-labelledby="recent-invoices-heading"
              className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-2"
            >
              <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3
                    id="recent-invoices-heading"
                    className="text-base font-semibold text-slate-900"
                  >
                    Recent Invoices
                  </h3>
                  <p className="text-xs text-slate-500">
                    Sample invoice activity across departments
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("invoice-register")}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <span>View full register</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Quick Filter Bar */}
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-xs">
                  <label htmlFor="overview-invoice-search" className="sr-only">
                    Search recent invoices
                  </label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="overview-invoice-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by invoice #, vendor, or PO..."
                    className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none"
                  />
                </div>

                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label="Filter recent invoices by risk level"
                >
                  {(["all", "high", "medium", "low"] as const).map((level) => {
                    const active = riskFilter === level;
                    const label =
                      level === "all"
                        ? "All"
                        : level === "high"
                          ? "High"
                          : level === "medium"
                            ? "Medium"
                            : "Low";
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setRiskFilter(level)}
                        aria-pressed={active}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                          active
                            ? "bg-slate-900 text-white"
                            : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {recentInvoices.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No matching sample invoices"
                    description="No invoices in the demo dataset match your current search or risk level filter."
                    actionLabel="Clear filters"
                    onAction={resetFilters}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      <tr>
                        <th scope="col" className="py-3 pr-3 pl-5">
                          Invoice / PO
                        </th>
                        <th scope="col" className="px-3 py-3">
                          Vendor
                        </th>
                        <th scope="col" className="px-3 py-3 text-right">
                          Amount / Due
                        </th>
                        <th scope="col" className="py-3 pr-5 pl-3">
                          Risk &amp; Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {recentInvoices.map((invoice) => (
                        <tr
                          key={invoice.id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="py-3.5 pr-3 pl-5 whitespace-nowrap">
                            <div className="font-mono-code text-xs font-semibold text-slate-900">
                              {invoice.invoiceNumber}
                            </div>
                            <div className="font-mono-code mt-0.5 text-[11px] text-slate-500">
                              {invoice.poNumber}
                            </div>
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="max-w-[180px] truncate font-medium text-slate-900">
                              {invoice.vendorName}
                            </div>
                            <div className="text-xs text-slate-500">
                              {invoice.department}
                            </div>
                          </td>
                          <td className="px-3 py-3.5 text-right whitespace-nowrap tabular-nums">
                            <div className="font-semibold text-slate-900">
                              {formatCurrency(invoice.amount)}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              Due {formatDate(invoice.dueDate)}
                            </div>
                          </td>
                          <td className="py-3.5 pr-5 pl-3 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1.5">
                              <RiskBadge level={invoice.riskLevel} />
                              <ApprovalStatusBadge status={invoice.status} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Risk Distribution Summary */}
            <section
              aria-labelledby="risk-distribution-heading"
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3
                    id="risk-distribution-heading"
                    className="text-base font-semibold text-slate-900"
                  >
                    Risk Distribution Summary
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Illustrative risk tiers across {metrics.totalInvoices} sample
                    invoices
                  </p>
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Demo
                </span>
              </div>

              {/* Stacked Horizontal Bar */}
              <div className="mt-5">
                <div
                  className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
                  role="img"
                  aria-label={riskDistribution
                    .map((b) => `${b.label}: ${b.percentage}%`)
                    .join(", ")}
                >
                  {riskDistribution.map((bucket) => {
                    const barColor =
                      bucket.level === "low"
                        ? "bg-emerald-500"
                        : bucket.level === "medium"
                          ? "bg-amber-500"
                          : "bg-rose-500";
                    return (
                      <div
                        key={bucket.level}
                        style={{ width: `${bucket.percentage}%` }}
                        className={`${barColor} transition-all`}
                        title={`${bucket.label}: ${bucket.count} invoices (${bucket.percentage}%)`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Breakdown List */}
              <div className="mt-5 flex-1 space-y-3.5">
                {riskDistribution.map((bucket) => {
                  const dotColor =
                    bucket.level === "low"
                      ? "bg-emerald-500"
                      : bucket.level === "medium"
                        ? "bg-amber-500"
                        : "bg-rose-500";
                  const barBg =
                    bucket.level === "low"
                      ? "bg-emerald-500"
                      : bucket.level === "medium"
                        ? "bg-amber-500"
                        : "bg-rose-500";

                  return (
                    <div
                      key={bucket.level}
                      className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${dotColor}`}
                            aria-hidden="true"
                          />
                          <span className="text-sm font-semibold text-slate-900">
                            {bucket.label}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-slate-700 tabular-nums">
                          {bucket.count} ({bucket.percentage}%)
                        </span>
                      </div>

                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className={`h-full rounded-full ${barBg}`}
                          style={{ width: `${bucket.percentage}%` }}
                        />
                      </div>

                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>Exposure</span>
                        <span className="font-medium text-slate-700 tabular-nums">
                          {formatCurrency(bucket.totalValue)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        {bucket.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                Scores shown are static sample figures. Live AI risk evaluation
                will be introduced in a future stage.
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
