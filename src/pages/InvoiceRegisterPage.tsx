import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowUpDown, RefreshCw, Search, X } from "lucide-react";
import { fetchInvoiceDetail, fetchInvoices } from "@/api/invoices";
import { AiExplanationPanel } from "@/components/common/AiExplanationPanel";
import { EmptyState } from "@/components/common/EmptyState";
import { TableLoadingSkeleton } from "@/components/common/LoadingSkeleton";
import {
  ApprovalStatusBadge,
  PoMatchBadge,
  RecommendationBadge,
  RiskBadge,
  VendorStatusBadge,
} from "@/components/common/StatusBadge";
import type {
  ApprovalStatus,
  Invoice,
  PurchaseOrder,
  RiskLevel,
} from "@/types/invoice";
import { formatCurrency, formatDate } from "@/utils/formatters";

type SortKey = "createdAt" | "dueDate" | "amount" | "riskScore";

export function InvoiceRegisterPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskLevel | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | "all">(
    "all"
  );
  const [sortBy, setSortBy] = useState<SortKey>("createdAt");
  const [sortDesc, setSortDesc] = useState(true);

  const [selectedDetail, setSelectedDetail] = useState<{
    invoice: Invoice;
    purchaseOrder: PurchaseOrder | null;
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchInvoices({
        search: searchQuery,
        riskLevel: riskFilter,
        status: statusFilter,
        sortBy,
        sortDir: sortDesc ? "desc" : "asc",
      });
      setInvoices(result.invoices);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load invoices from the server."
      );
    } finally {
      setLoading(false);
    }
  }, [searchQuery, riskFilter, statusFilter, sortBy, sortDesc]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadInvoices();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadInvoices]);

  const handleSelectRow = async (invoice: Invoice) => {
    setSelectedDetail({ invoice, purchaseOrder: null });
    setDetailLoading(true);
    try {
      const detail = await fetchInvoiceDetail(invoice.id);
      setSelectedDetail(detail);
    } catch {
      // Keep row data if detail lookup fails
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDesc((prev) => !prev);
    } else {
      setSortBy(key);
      setSortDesc(true);
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setRiskFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Invoice Register
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Showing {invoices.length} persisted invoice
            {invoices.length === 1 ? "" : "s"} from PostgreSQL. Select any row
            to inspect its deterministic risk reasons and recommendation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadInvoices()}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadInvoices()}
            className="self-start rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-50 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-4">
        <div className="relative md:col-span-2">
          <label htmlFor="register-search" className="sr-only">
            Search invoice register
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="register-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoice #, vendor, PO #, or department..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="register-risk-filter" className="sr-only">
            Filter by risk level
          </label>
          <select
            id="register-risk-filter"
            value={riskFilter}
            onChange={(e) =>
              setRiskFilter(e.target.value as RiskLevel | "all")
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none"
          >
            <option value="all">All Risk Levels</option>
            <option value="high">High Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="low">Low Risk</option>
          </select>
        </div>

        <div>
          <label htmlFor="register-status-filter" className="sr-only">
            Filter by approval status
          </label>
          <select
            id="register-status-filter"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ApprovalStatus | "all")
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none"
          >
            <option value="all">All Approval Statuses</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="in_review">In Review</option>
            <option value="flagged">Flagged</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Register Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {loading && invoices.length === 0 ? (
          <TableLoadingSkeleton rows={6} />
        ) : invoices.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No invoices match your filters"
              description="Try clearing your search query or selecting a broader risk level or approval status."
              actionLabel="Reset all filters"
              onAction={resetFilters}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3.5">
                    Invoice / PO
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Vendor
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Vendor Status
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort("amount")}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-slate-900"
                    >
                      <span>Amount</span>
                      <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort("dueDate")}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-slate-900"
                    >
                      <span>Due Date</span>
                      <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort("riskScore")}
                      className="inline-flex items-center gap-1 font-semibold uppercase hover:text-slate-900"
                    >
                      <span>Risk Score</span>
                      <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {invoices.map((invoice) => {
                  const isSelected =
                    selectedDetail?.invoice.id === invoice.id;
                  return (
                    <tr
                      key={invoice.id}
                      onClick={() => void handleSelectRow(invoice)}
                      className={`cursor-pointer transition ${
                        isSelected ? "bg-indigo-50/60" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-code text-xs font-semibold text-slate-900">
                            {invoice.invoiceNumber}
                          </span>
                          {invoice.isDemo ? (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              Demo
                            </span>
                          ) : (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                              Submitted
                            </span>
                          )}
                        </div>
                        <div className="font-mono-code mt-0.5 text-[11px] text-slate-500">
                          {invoice.poNumber ?? "No PO"}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900">
                          {invoice.vendorName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {invoice.department}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <VendorStatusBadge status={invoice.vendorStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                        {formatCurrency(invoice.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDate(invoice.dueDate)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <RiskBadge
                          level={invoice.riskLevel}
                          score={invoice.riskScore}
                        />
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <ApprovalStatusBadge status={invoice.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Invoice Inspector */}
      {selectedDetail && (
        <section
          aria-labelledby="selected-invoice-heading"
          className="rounded-xl border border-indigo-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  id="selected-invoice-heading"
                  className="font-mono-code text-base font-semibold text-slate-900"
                >
                  {selectedDetail.invoice.invoiceNumber}
                </h3>
                <RiskBadge
                  level={selectedDetail.invoice.riskLevel}
                  score={selectedDetail.invoice.riskScore}
                />
                <RecommendationBadge
                  recommendation={selectedDetail.invoice.recommendation}
                />
                <ApprovalStatusBadge status={selectedDetail.invoice.status} />
                <PoMatchBadge status={selectedDetail.invoice.poMatchStatus} />
                {selectedDetail.invoice.isDuplicate && (
                  <span className="rounded-md border border-rose-200 bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
                    Duplicate
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {selectedDetail.invoice.vendorName} &middot;{" "}
                {selectedDetail.invoice.department} &middot; Record #
                {selectedDetail.invoice.id}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDetail(null)}
              aria-label="Close invoice details"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500">Amount</dt>
              <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                {formatCurrency(selectedDetail.invoice.amount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">PO Number</dt>
              <dd className="font-mono-code mt-0.5 font-medium text-slate-900">
                {selectedDetail.invoice.poNumber ?? "None provided"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Invoice Date</dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {formatDate(selectedDetail.invoice.invoiceDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Due Date</dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {formatDate(selectedDetail.invoice.dueDate)}
              </dd>
            </div>
          </dl>

          {selectedDetail.purchaseOrder && (
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">
                Matched Reference PO ({selectedDetail.purchaseOrder.poNumber}):{" "}
              </span>
              {selectedDetail.purchaseOrder.vendorName} &middot; Authorized{" "}
              <span className="font-semibold tabular-nums">
                {formatCurrency(selectedDetail.purchaseOrder.authorizedAmount)}
              </span>
            </div>
          )}

          <div className="mt-4">
            <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Deterministic Risk Reasons
            </h4>
            {detailLoading ? (
              <p className="mt-2 text-xs text-slate-500">Loading details...</p>
            ) : (
              <ul className="mt-2 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                {selectedDetail.invoice.riskReasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <AiExplanationPanel
            invoice={selectedDetail.invoice}
            onInvoiceUpdated={(updated) => {
              setSelectedDetail((prev) =>
                prev ? { ...prev, invoice: updated } : prev
              );
              setInvoices((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item))
              );
            }}
          />

          <p className="mt-4 text-xs text-slate-500">
            Stage 3 note: Deterministic scores and recommendations remain
            authoritative. Approval/rejection actions and role-based audit
            trails will be added in a later stage.
          </p>
        </section>
      )}
    </div>
  );
}
