export type NavigationRoute =
  | "overview"
  | "submit-invoice"
  | "invoice-register"
  | "admin-dashboard";

export type RiskLevel = "low" | "medium" | "high";

export type ApprovalStatus =
  | "approved"
  | "pending_approval"
  | "in_review"
  | "flagged"
  | "rejected";

export type VendorStatus =
  | "verified"
  | "new_vendor"
  | "under_review"
  | "watchlist";

export interface DemoInvoice {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  amount: number;
  poNumber: string;
  invoiceDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  vendorStatus: VendorStatus;
  riskLevel: RiskLevel;
  riskScore: number; // 0-100 sample score for Stage 1 display
  status: ApprovalStatus;
  department: string;
  sampleRiskNote: string;
}

export interface InvoiceFormValues {
  invoiceNumber: string;
  vendorName: string;
  amount: string;
  poNumber: string;
  invoiceDate: string;
  dueDate: string;
  vendorStatus: VendorStatus | "";
}

export interface InvoiceFormErrors {
  invoiceNumber?: string;
  vendorName?: string;
  amount?: string;
  poNumber?: string;
  invoiceDate?: string;
  dueDate?: string;
  vendorStatus?: string;
}

export interface RiskDistributionItem {
  level: RiskLevel;
  label: string;
  count: number;
  percentage: number;
  totalValue: number;
  description: string;
}
