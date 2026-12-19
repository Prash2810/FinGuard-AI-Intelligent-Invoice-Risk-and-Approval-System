import { X } from "lucide-react";
import { AiExplanationPanel } from "@/components/common/AiExplanationPanel";
import {
  ApprovalStatusBadge,
  PoMatchBadge,
  RecommendationBadge,
  RiskBadge,
} from "@/components/common/StatusBadge";
import type { Invoice, PurchaseOrder } from "@/types/invoice";
import { formatCurrency, formatDate } from "@/utils/formatters";

interface InvoiceDetailPanelProps {
  invoice: Invoice;
  purchaseOrder: PurchaseOrder | null;
  detailLoading?: boolean;
  onClose: () => void;
  onInvoiceUpdated: (updated: Invoice) => void;
}

export function InvoiceDetailPanel({
  invoice,
  purchaseOrder,
  detailLoading = false,
  onClose,
  onInvoiceUpdated,
}: InvoiceDetailPanelProps) {
  return (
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
              {invoice.invoiceNumber}
            </h3>
            <RiskBadge level={invoice.riskLevel} score={invoice.riskScore} />
            <RecommendationBadge recommendation={invoice.recommendation} />
            <ApprovalStatusBadge status={invoice.status} />
            <PoMatchBadge status={invoice.poMatchStatus} />
            {invoice.isDuplicate && (
              <span className="rounded-md border border-rose-200 bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
                Duplicate
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {invoice.vendorName} &middot; {invoice.department} &middot; Record #
            {invoice.id}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close invoice details"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-slate-500">Amount</dt>
          <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
            {formatCurrency(invoice.amount)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">PO Number</dt>
          <dd className="font-mono-code mt-0.5 font-medium text-slate-900">
            {invoice.poNumber ?? "None provided"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Invoice Date</dt>
          <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
            {formatDate(invoice.invoiceDate)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Due Date</dt>
          <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
            {formatDate(invoice.dueDate)}
          </dd>
        </div>
      </dl>

      {purchaseOrder && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs text-slate-700">
          <span className="font-semibold text-slate-900">
            Matched Reference PO ({purchaseOrder.poNumber}):{" "}
          </span>
          {purchaseOrder.vendorName} &middot; Authorized{" "}
          <span className="font-semibold tabular-nums">
            {formatCurrency(purchaseOrder.authorizedAmount)}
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
            {invoice.riskReasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AiExplanationPanel
        invoice={invoice}
        onInvoiceUpdated={onInvoiceUpdated}
      />

      <p className="mt-4 text-xs text-slate-500">
        Stage 3 note: Deterministic scores and recommendations remain
        authoritative. Approval/rejection actions and role-based audit trails
        will be added in a later stage.
      </p>
    </section>
  );
}
