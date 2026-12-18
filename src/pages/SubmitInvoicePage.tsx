import { useState } from "react";
import type { FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Info,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { DemoBanner } from "@/components/common/DemoBanner";
import type {
  InvoiceFormErrors,
  InvoiceFormValues,
  NavigationRoute,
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
  const [submittedDemo, setSubmittedDemo] = useState<InvoiceFormValues | null>(
    null
  );

  const handleChange = <K extends keyof InvoiceFormValues>(
    field: K,
    value: InvoiceFormValues[K]
  ) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);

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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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

    setSubmittedDemo({ ...values });
  };

  const handleReset = () => {
    setValues(INITIAL_FORM_VALUES);
    setErrors({});
    setTouched({});
    setSubmittedDemo(null);
  };

  const handleLoadSample = () => {
    setValues(SAMPLE_FORM_VALUES);
    setErrors({});
    setTouched({});
    setSubmittedDemo(null);
  };

  const inputBaseClass =
    "mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 focus:ring-2 focus:outline-none";

  const getFieldClass = (field: keyof InvoiceFormValues) =>
    errors[field]
      ? `${inputBaseClass} border-rose-400 focus:border-rose-500 focus:ring-rose-500/15`
      : `${inputBaseClass} border-slate-300 focus:border-indigo-600 focus:ring-indigo-600/15`;

  return (
    <div className="space-y-6">
      <DemoBanner message="Stage 1 Intake Form — Validates required fields in your browser and displays a demo confirmation. Invoices are not saved to a database or evaluated by an AI risk model yet." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Submit Invoice
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Capture vendor billing details for future risk scoring and approval
            routing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <span>Fill Sample Values</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Form or Demo Confirmation */}
        <div className="lg:col-span-2">
          {submittedDemo ? (
            <section
              aria-labelledby="demo-confirmation-heading"
              className="rounded-xl border border-emerald-200 bg-white p-6 shadow-xs"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      id="demo-confirmation-heading"
                      className="text-base font-semibold text-slate-900"
                    >
                      Demo Form Validated Successfully
                    </h3>
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                      Demo Confirmation Only
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    All required fields passed client-side validation.{" "}
                    <strong className="font-semibold text-slate-800">
                      This record has not been saved to a database or
                      risk-assessed by AI yet.
                    </strong>
                  </p>
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Invoice Number
                  </dt>
                  <dd className="font-mono-code mt-1 text-sm font-semibold text-slate-900">
                    {submittedDemo.invoiceNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Vendor Name
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">
                    {submittedDemo.vendorName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Invoice Amount
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(Number(submittedDemo.amount))}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    PO Number
                  </dt>
                  <dd className="font-mono-code mt-1 text-sm font-semibold text-slate-900">
                    {submittedDemo.poNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Invoice Date
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
                    {formatDate(submittedDemo.invoiceDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Due Date
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
                    {formatDate(submittedDemo.dueDate)}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-slate-500">
                    Vendor Status
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-900">
                    {submittedDemo.vendorStatus
                      ? VENDOR_STATUS_LABELS[submittedDemo.vendorStatus]
                      : "—"}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  Submit Another Demo Invoice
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
              onSubmit={handleSubmit}
              noValidate
              aria-label="Submit invoice demo form"
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Invoice Details
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  All fields marked with <span className="text-rose-600">*</span>{" "}
                  are required for validation.
                </p>
              </div>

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
                    PO Number <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="po-number"
                    name="poNumber"
                    type="text"
                    required
                    value={values.poNumber}
                    onChange={(e) => handleChange("poNumber", e.target.value)}
                    onBlur={() => handleBlur("poNumber")}
                    placeholder="e.g., PO-88502"
                    aria-invalid={Boolean(errors.poNumber)}
                    aria-describedby={
                      errors.poNumber ? "po-number-error" : undefined
                    }
                    className={`${getFieldClass("poNumber")} font-mono-code`}
                  />
                  {errors.poNumber && (
                    <p
                      id="po-number-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1 text-xs text-rose-600"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{errors.poNumber}</span>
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
                  Submitting validates fields locally and shows a demo
                  confirmation only.
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Validate &amp; Preview Demo Submission</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Side Guidance Panel */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                Stage 1 Scope
              </h3>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>
                  <strong className="font-medium text-slate-800">
                    Active now:
                  </strong>{" "}
                  Required field checks, positive amount validation, and due
                  date ordering.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
                <span>
                  <strong className="font-medium text-slate-800">
                    Planned later:
                  </strong>{" "}
                  PostgreSQL persistence, duplicate invoice detection, PO
                  matching, and AI risk scoring.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-900 p-5 text-white shadow-xs">
            <h3 className="text-sm font-semibold">Planned Approval Pipeline</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              In later stages, validated invoices will move through automated
              controls before payment release:
            </p>
            <ol className="mt-3.5 space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[11px] font-semibold text-indigo-300">
                  1
                </span>
                <span>Persist record &amp; check duplicate invoice numbers</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[11px] font-semibold text-indigo-300">
                  2
                </span>
                <span>Run AI risk scoring &amp; PO variance checks</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[11px] font-semibold text-indigo-300">
                  3
                </span>
                <span>Route to finance approvers by risk tier</span>
              </li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
