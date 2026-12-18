import { useMemo, useState } from "react";
import { ArrowUpDown, RefreshCw, Search, X } from "lucide-react";
import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { TableLoadingSkeleton } from "@/components/common/LoadingSkeleton";
import {
  ApprovalStatusBadge,
  RiskBadge,
  VendorStatusBadge,
} from "@/components/common/StatusBadge";
import { DEMO_INVOICES } from "@/data/demoInvoices";
import type {
  ApprovalStatus,
  DemoInvoice,
  RiskLevel,
} from "@/types/invoice";
import { formatCurrency, formatDate } from "@/utils/formatters";

type SortKey = "dueDate" | "amount" | "riskScore";

export function InvoiceRegisterPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskLevel | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | "all">(
    "all"
  );
  const [sortBy, setSortBy] = useState<SortKey>("riskScore");
  const [sortDesc, setSortDesc] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<DemoInvoice | null>(
    null
  );
  const [isSimulatingLoad, setIsSimulatingLoad] = useState(false);

  const filteredInvoices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return DEMO_INVOICES.filter((inv) => {
      const matchesRisk = riskFilter === "all" || inv.riskLevel === riskFilter;
      const matchesStatus =
        statusFilter === "all" || inv.status === statusFilter;
      const matchesQuery =
        !query ||
        inv.invoiceNumber.toLowerCase().includes(query) ||
        inv.vendorName.toLowerCase().includes(query) ||
        inv.poNumber.toLowerCase().includes(query) ||
        inv.department.toLowerCase().includes(query);
      return matchesRisk && matchesStatus && matchesQuery;
    }).sort((a, b) => {
      const modifier = sortDesc ? -1 : 1;
      if (sortBy === "amount") return (a.amount - b.amount) * modifier;
      if (sortBy === "riskScore") return (a.riskScore - b.riskScore) * modifier;
      return a.dueDate.localeCompare(b.dueDate) * modifier;
    });
  }, [searchQuery, riskFilter, statusFilter, sortBy, sortDesc]);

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

  const handleSimulateLoad = () => {
    setIsSimulatingLoad(true);
    window.setTimeout(() => setIsSimulatingLoad(false), 600);
  };

  return (
    <div className="space-y-6">
      <DemoBanner message="Stage 1 Invoice Register — Search, filter, and inspect static sample invoices. Live database queries and approval actions will be added in later stages." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Invoice Register
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Showing {filteredInvoices.length} of {DEMO_INVOICES.length} sample
            invoices. Select a row to inspect sample metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSimulateLoad}
          disabled={isSimulatingLoad}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          <RefreshCw
            className={`h-4 w-4 ${isSimulatingLoad ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Preview Loading State</span>
        </button>
      </div>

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
        {isSimulatingLoad ? (
          <TableLoadingSkeleton rows={6} />
        ) : filteredInvoices.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No sample invoices match your filters"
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
                      <span>Sample Risk</span>
                      <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredInvoices.map((invoice) => {
                  const isSelected = selectedInvoice?.id === invoice.id;
                  return (
                    <tr
                      key={invoice.id}
                      onClick={() => setSelectedInvoice(invoice)}
                      className={`cursor-pointer transition ${
                        isSelected ? "bg-indigo-50/60" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-mono-code text-xs font-semibold text-slate-900">
                          {invoice.invoiceNumber}
                        </div>
                        <div className="font-mono-code mt-0.5 text-[11px] text-slate-500">
                          {invoice.poNumber}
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

      {/* Selected Sample Invoice Inspector */}
      {selectedInvoice && (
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
                  {selectedInvoice.invoiceNumber}
                </h3>
                <RiskBadge
                  level={selectedInvoice.riskLevel}
                  score={selectedInvoice.riskScore}
                />
                <ApprovalStatusBadge status={selectedInvoice.status} />
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {selectedInvoice.vendorName} &middot;{" "}
                {selectedInvoice.department}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedInvoice(null)}
              aria-label="Close sample invoice details"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500">Amount</dt>
              <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                {formatCurrency(selectedInvoice.amount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">PO Number</dt>
              <dd className="font-mono-code mt-0.5 font-medium text-slate-900">
                {selectedInvoice.poNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Invoice Date</dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {formatDate(selectedInvoice.invoiceDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Due Date</dt>
              <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                {formatDate(selectedInvoice.dueDate)}
              </dd>
            </div>
          </dl>

          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <span className="font-semibold text-slate-900">
              Sample Risk Note:{" "}
            </span>
            {selectedInvoice.sampleRiskNote}
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Read-only Stage 1 preview: Approve, reject, and audit actions will
            be wired to backend APIs and authentication in future stages.
          </p>
        </section>
      )}
    </div>
  );
}
