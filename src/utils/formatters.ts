import type {
  ApprovalStatus,
  InvoiceFormErrors,
  InvoiceFormValues,
  RiskLevel,
  VendorStatus,
} from "@/types/invoice";

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactUsdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number, compact = false): string {
  return compact ? compactUsdFormatter.format(amount) : usdFormatter.format(amount);
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return "—";
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export const VENDOR_STATUS_LABELS: Record<VendorStatus, string> = {
  verified: "Verified",
  new_vendor: "New Vendor",
  under_review: "Under Review",
  watchlist: "Watchlist",
};

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  low: "Low Risk",
  medium: "Medium Risk",
  high: "High Risk",
};

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  approved: "Approved",
  pending_approval: "Pending Approval",
  in_review: "In Review",
  flagged: "Flagged",
  rejected: "Rejected",
};

export function validateInvoiceForm(values: InvoiceFormValues): InvoiceFormErrors {
  const errors: InvoiceFormErrors = {};

  const trimmedInvoiceNum = values.invoiceNumber.trim();
  if (!trimmedInvoiceNum) {
    errors.invoiceNumber = "Invoice number is required (e.g., INV-2026-0412).";
  } else if (trimmedInvoiceNum.length < 3) {
    errors.invoiceNumber = "Invoice number must be at least 3 characters.";
  }

  const trimmedVendor = values.vendorName.trim();
  if (!trimmedVendor) {
    errors.vendorName = "Vendor name is required.";
  } else if (trimmedVendor.length < 2) {
    errors.vendorName = "Enter a valid vendor name (at least 2 characters).";
  }

  const trimmedAmount = values.amount.trim();
  const parsedAmount = Number(trimmedAmount);
  if (!trimmedAmount) {
    errors.amount = "Invoice amount is required.";
  } else if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
    errors.amount = "Enter a valid positive amount greater than $0.00.";
  } else if (parsedAmount > 100_000_000) {
    errors.amount = "Amount exceeds the single-invoice limit ($100,000,000).";
  }

  const trimmedPo = values.poNumber.trim();
  if (!trimmedPo) {
    errors.poNumber = "PO number is required (e.g., PO-88421).";
  } else if (trimmedPo.length < 3) {
    errors.poNumber = "PO number must be at least 3 characters.";
  }

  if (!values.invoiceDate) {
    errors.invoiceDate = "Invoice date is required.";
  }

  if (!values.dueDate) {
    errors.dueDate = "Due date is required.";
  } else if (values.invoiceDate && values.dueDate < values.invoiceDate) {
    errors.dueDate = "Due date cannot be earlier than the invoice date.";
  }

  if (!values.vendorStatus) {
    errors.vendorStatus = "Please select a vendor status.";
  }

  return errors;
}
