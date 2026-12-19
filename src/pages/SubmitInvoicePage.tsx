import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  ApiRequestError,
  fetchPurchaseOrders,
  submitInvoice,
} from "@/api/invoices";
import { AiExplanationPanel } from "@/components/common/AiExplanationPanel";
import {
  ApprovalStatusBadge,
  PoMatchBadge,
  RecommendationBadge,
  RiskBadge,
} from "@/components/common/StatusBadge";
import type {
  Invoice,
  InvoiceFormErrors,
  InvoiceFormValues,
  NavigationRoute,
  PurchaseOrder,
  VendorStatus,
} from "@/types/invoice";
import {
  VENDOR_STATUS_LABELS,
  formatCurrency,
  formatDate,
  validateInvoiceForm,
} from "@/utils/formatters";

interface SubmitInvoicePageProps {
  onNavigate: (route: NavigationRoute) => void;
}

const INITIAL_FORM_VALUES: InvoiceFormValues = {
  invoiceNumber: "",
  vendorName: "",
  amount: "",
  poNumber: "",
  invoiceDate: "",
  dueDate: "",
  vendorStatus: "",
};

const SAMPLE_FORM_VALUES: InvoiceFormValues = {
  invoiceNumber: "INV-2026-0435",
  vendorName: "Summit Cloud Services Inc.",
  amount: "34850.00",
  poNumber: "PO-88502",
  invoiceDate: "2026-12-18",
  dueDate: "2027-01-17",
  vendorStatus: "verified",
};

const VENDOR_STATUS_OPTIONS: Array<{ value: VendorStatus; label: string }> = [
  { value: "verified", label: "Verified — Existing approved vendor" },
  { value: "new_vendor", label: "New Vendor — First-time submission" },
  { value: "under_review", label: "Under Review — Pending compliance check" },
  { value: "watchlist", label: "Watchlist — Elevated monitoring required" },
];

export function SubmitInvoicePage({ onNavigate }: SubmitInvoicePageProps) {
  const [values, setValues] = useState<InvoiceFormValues>(INITIAL_FORM_VALUES);
  const [errors, setErrors] = useState<InvoiceFormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof InvoiceFormValues, boolean>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    invoice: Invoice;
    purchaseOrder: PurchaseOrder | null;
  } | null>(null);
  const [referencePos, setReferencePos] = useState<PurchaseOrder[]>([]);

  useEffect(() => {
    fetchPurchaseOrders()
      .then((res) => setReferencePos(res.purchaseOrders))
      .catch(() => {
        // Non-blocking reference panel
      });
  }, []);

  const handleChange = <K extends keyof InvoiceFormValues>(
    field: K,
    value: InvoiceFormValues[K]
  ) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    setSubmitError(null);

    if (touched[field] || errors[field]) {
      const nextErrors = validateInvoiceForm(nextValues);
      setErrors((prev) => ({
        ...prev,
        [field]: nextErrors[field],
        ...(field === "invoiceDate" ? { dueDate: nextErrors.dueDate } : {}),
      }));
    }
  };

  const handleBlur = (field: keyof InvoiceFormValues) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const nextErrors = validateInvoiceForm(values);
    setErrors((prev) => ({ ...prev, [field]: nextErrors[field] }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const validationErrors = validateInvoiceForm(values);
    setErrors(validationErrors);
    setTouched({
      invoiceNumber: true,
      vendorName: true,
      amount: true,
      poNumber: true,
      invoiceDate: true,
      dueDate: true,
      vendorStatus: true,
    });

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitInvoice(values);
      setSavedResult(result);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.fieldErrors) {
          setErrors(err.fieldErrors);
        }
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "An unexpected error occurred while submitting the invoice."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setValues(INITIAL_FORM_VALUES);
    setErrors({});
    setTouched({});
    setSubmitError(null);
    setSavedResult(null);
  };

  const handleLoadSample = () => {
    setValues(SAMPLE_FORM_VALUES);
    setErrors({});
    setTouched({});
    setSubmitError(null);
    setSavedResult(null);
  };

  const inputBaseClass =
    "mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 focus:ring-2 focus:outline-none";

  const getFieldClass = (field: keyof InvoiceFormValues) =>
    errors[field]
      ? `${inputBaseClass} border-rose-400 focus:border-rose-500 focus:ring-rose-500/15`
      : `${inputBaseClass} border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/15`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Submit Invoice
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Server-validated intake with deterministic risk scoring, PO checks,
            and PostgreSQL persistence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleLoadSample}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <span>Fill Sample Values</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Form or Persisted Evaluation Result */}
        <div className="lg:col-span-2">
          {savedResult ? (
            <section
              aria-labelledby="evaluation-result-heading"
              className="rounded-xl border border-emerald-200 bg-white p-6 shadow-xs"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      id="evaluation-result-heading"
                      className="text-base font-semibold text-slate-900"
                    >
                      Invoice Saved &amp; Evaluated
                    </h3>
                    <span className="font-mono-code rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      Record #{savedResult.invoice.id}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Persisted to PostgreSQL and scored using deterministic
                    rules.{" "}
                    <strong className="font-semibold text-slate-800">
                      The recommendation below is advisory only — not an actual
                      approval or rejection.
                    </strong>
                  </p>
                </div>
              </div>

              {/* Risk & Recommendation Summary */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <RiskBadge
                  level={savedResult.invoice.riskLevel}
                  score={savedResult.invoice.riskScore}
                />
                <RecommendationBadge
                  recommendation={savedResult.invoice.recommendation}
                />
                <ApprovalStatusBadge status={savedResult.invoice.status} />
                <PoMatchBadge status={savedResult.invoice.poMatchStatus} />
                {savedResult.invoice.isDuplicate && (
                  <span className="rounded-md border border-rose-200 bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
                    Duplicate Invoice #
                  </span>
                )}
              </div>

              {/* Reason List */}
              <div className="mt-5">
                <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Deterministic Evaluation Reasons
                </h4>
                <ul className="mt-2 space-y-1.5 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
                  {savedResult.invoice.riskReasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* On-Demand Advisory AI Explanation Panel */}
              <AiExplanationPanel
                invoice={savedResult.invoice}
                onInvoiceUpdated={(updated) =>
                  setSavedResult((prev) =>
                    prev ? { ...prev, invoice: updated } : prev
                  )
                }
              />

              {/* Submitted Record Details */}
              <dl className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Invoice Number
                  </dt>
                  <dd className="font-mono-code mt-1 text-sm font-semibold text-slate-900">
                    {savedResult.invoice.invoiceNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Vendor Name
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {savedResult.invoice.vendorName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Invoice Amount
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(savedResult.invoice.amount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    PO Number
                  </dt>
                  <dd className="font-mono-code mt-1 text-sm font-semibold text-slate-900">
                    {savedResult.invoice.poNumber ?? "None provided"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Invoice Date / Due Date
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
                    {formatDate(savedResult.invoice.invoiceDate)} &rarr;{" "}
                    {formatDate(savedResult.invoice.dueDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Vendor Status
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {VENDOR_STATUS_LABELS[savedResult.invoice.vendorStatus]}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  Submit Another Invoice
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("invoice-register")}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  View in Invoice Register
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("overview")}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  Return to Overview
                </button>
              </div>
            </section>
          ) : (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              noValidate
              aria-label="Submit invoice form"
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Invoice Details
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Fields marked with <span className="text-rose-600">*</span>{" "}
                  are required. PO Number is optional, but omitting it adds risk
                  points.
                </p>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Invoice Number */}
                <div>
                  <label
                    htmlFor="invoice-number"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Invoice Number <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="invoice-number"
                    name="invoiceNumber"
                    type="text"
                    required
                    value={values.invoiceNumber}
                    onChange={(e) =>
                      handleChange("invoiceNumber", e.target.value)
                    }
                    onBlur={() => handleBlur("invoiceNumber")}
                    placeholder="e.g., INV-2026-0435"
                    aria-invalid={Boolean(errors.invoiceNumber)}
                    aria-describedby={
                      errors.invoiceNumber ? "invoice-number-error" : undefined
                    }
                    className={`${getFieldClass("invoiceNumber")} font-mono-code`}
                  />
                  {errors.invoiceNumber && (
                    <p
                      id="invoice-number-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.invoiceNumber}</span>
                    </p>
                  )}
                </div>

                {/* PO Number */}
                <div>
                  <label
                    htmlFor="po-number"
                    className="block text-sm font-medium text-slate-700"
                  >
                    PO Number{" "}
                    <span className="text-xs font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="po-number"
                    name="poNumber"
                    type="text"
                    value={values.poNumber}
                    onChange={(e) => handleChange("poNumber", e.target.value)}
                    onBlur={() => handleBlur("poNumber")}
                    placeholder="e.g., PO-88502"
                    aria-invalid={Boolean(errors.poNumber)}
                    aria-describedby={
                      errors.poNumber ? "po-number-error" : "po-number-hint"
                    }
                    className={`${getFieldClass("poNumber")} font-mono-code`}
                  />
                  {errors.poNumber ? (
                    <p
                      id="po-number-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.poNumber}</span>
                    </p>
                  ) : (
                    <p
                      id="po-number-hint"
                      className="mt-1 text-[11px] text-slate-500"
                    >
                      Matched against reference POs for vendor &amp; amount
                      variance.
                    </p>
                  )}
                </div>

                {/* Vendor Name */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="vendor-name"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Vendor Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="vendor-name"
                    name="vendorName"
                    type="text"
                    required
                    value={values.vendorName}
                    onChange={(e) => handleChange("vendorName", e.target.value)}
                    onBlur={() => handleBlur("vendorName")}
                    placeholder="e.g., Summit Cloud Services Inc."
                    aria-invalid={Boolean(errors.vendorName)}
                    aria-describedby={
                      errors.vendorName ? "vendor-name-error" : undefined
                    }
                    className={getFieldClass("vendorName")}
                  />
                  {errors.vendorName && (
                    <p
                      id="vendor-name-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.vendorName}</span>
                    </p>
                  )}
                </div>

                {/* Invoice Amount */}
                <div>
                  <label
                    htmlFor="invoice-amount"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Invoice Amount (USD){" "}
                    <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative mt-1.5">
                    <span
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-slate-400"
                      aria-hidden="true"
                    >
                      $
                    </span>
                    <input
                      id="invoice-amount"
                      name="amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={values.amount}
                      onChange={(e) => handleChange("amount", e.target.value)}
                      onBlur={() => handleBlur("amount")}
                      placeholder="0.00"
                      aria-invalid={Boolean(errors.amount)}
                      aria-describedby={
                        errors.amount ? "invoice-amount-error" : undefined
                      }
                      className={`block w-full rounded-lg border bg-white py-2.5 pr-3.5 pl-8 text-sm text-slate-900 shadow-2xs tabular-nums placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        errors.amount
                          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                          : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/15"
                      }`}
                    />
                  </div>
                  {errors.amount && (
                    <p
                      id="invoice-amount-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.amount}</span>
                    </p>
                  )}
                </div>

                {/* Vendor Status */}
                <div>
                  <label
                    htmlFor="vendor-status"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Vendor Status <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="vendor-status"
                    name="vendorStatus"
                    required
                    value={values.vendorStatus}
                    onChange={(e) =>
                      handleChange(
                        "vendorStatus",
                        e.target.value as VendorStatus | ""
                      )
                    }
                    onBlur={() => handleBlur("vendorStatus")}
                    aria-invalid={Boolean(errors.vendorStatus)}
                    aria-describedby={
                      errors.vendorStatus ? "vendor-status-error" : undefined
                    }
                    className={getFieldClass("vendorStatus")}
                  >
                    <option value="">Select vendor status...</option>
                    {VENDOR_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {errors.vendorStatus && (
                    <p
                      id="vendor-status-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.vendorStatus}</span>
                    </p>
                  )}
                </div>

                {/* Invoice Date */}
                <div>
                  <label
                    htmlFor="invoice-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Invoice Date <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="invoice-date"
                    name="invoiceDate"
                    type="date"
                    required
                    value={values.invoiceDate}
                    onChange={(e) =>
                      handleChange("invoiceDate", e.target.value)
                    }
                    onBlur={() => handleBlur("invoiceDate")}
                    aria-invalid={Boolean(errors.invoiceDate)}
                    aria-describedby={
                      errors.invoiceDate ? "invoice-date-error" : undefined
                    }
                    className={getFieldClass("invoiceDate")}
                  />
                  {errors.invoiceDate && (
                    <p
                      id="invoice-date-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.invoiceDate}</span>
                    </p>
                  )}
                </div>

                {/* Due Date */}
                <div>
                  <label
                    htmlFor="due-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Due Date <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="due-date"
                    name="dueDate"
                    type="date"
                    required
                    value={values.dueDate}
                    onChange={(e) => handleChange("dueDate", e.target.value)}
                    onBlur={() => handleBlur("dueDate")}
                    aria-invalid={Boolean(errors.dueDate)}
                    aria-describedby={
                      errors.dueDate ? "due-date-error" : undefined
                    }
                    className={getFieldClass("dueDate")}
                  />
                  {errors.dueDate && (
                    <p
                      id="due-date-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.dueDate}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Evaluates deterministic risk rules and persists to PostgreSQL.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  {submitting ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? "Evaluating & Saving..."
                      : "Evaluate & Save Invoice"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Side Panel: Deterministic Rules & Reference POs */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                Active Stage 2 Checks
              </h3>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>Duplicate invoice number lookup against PostgreSQL</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>
                  PO presence, vendor match, and authorized amount variance
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>
                  Vendor status, amount thresholds, and payment-window checks
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
                <span>
                  Outputs an advisory recommendation (no auto-approval execution)
                </span>
              </li>
            </ul>
          </div>

          {referencePos.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Reference POs (Seeded Demo)
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Use these PO numbers to test matching, vendor mismatch, or
                amount variance rules:
              </p>
              <ul className="mt-3 divide-y divide-slate-100 text-xs">
                {referencePos.slice(0, 5).map((po) => (
                  <li key={po.poNumber} className="py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code font-semibold text-slate-900">
                        {po.poNumber}
                      </span>
                      <span className="font-medium text-slate-700 tabular-nums">
                        {formatCurrency(po.authorizedAmount, true)}
                      </span>
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {po.vendorName}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
