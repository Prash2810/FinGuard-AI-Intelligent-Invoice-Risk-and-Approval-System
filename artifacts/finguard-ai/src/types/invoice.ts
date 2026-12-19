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

export type ApprovalRecommendation =
  | "recommend_standard_approval"
  | "recommend_manager_review"
  | "recommend_escalate_hold";

export type PoMatchStatus =
  | "matched"
  | "amount_mismatch"
  | "vendor_mismatch"
  | "not_found"
  | "not_provided";

export interface Invoice {
  id: number;
  invoiceNumber: string;
  vendorName: string;
  amount: number;
  poNumber: string | null;
  invoiceDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  vendorStatus: VendorStatus;
  department: string;
  riskScore: number; // 0-100 deterministic score
  riskLevel: RiskLevel;
  riskReasons: string[];
  recommendation: ApprovalRecommendation;
  status: ApprovalStatus;
  poMatchStatus: PoMatchStatus;
  isDuplicate: boolean;
  isDemo: boolean;
  aiSummary: string | null;
  aiSuggestions: string[] | null;
  aiModel: string | null;
  aiGeneratedAt: string | null;
  createdAt: string;
}

export interface AiExplanation {
  summary: string;
  suggestions: string[];
  model: string;
  generatedAt: string;
}

export interface AiExplanationResponse {
  explanation: AiExplanation;
  cached: boolean;
  invoice: Invoice;
}

export interface PurchaseOrder {
  poNumber: string;
  vendorName: string;
  authorizedAmount: number;
  department: string;
  status: string;
  isDemo?: boolean;
}

export interface OverviewMetrics {
  totalInvoices: number;
  totalValue: number;
  averageValue: number;
  pendingApprovalCount: number;
  pendingApprovalValue: number;
  highRiskCount: number;
  highRiskValue: number;
  highRiskShare: number;
  demoCount: number;
}

export interface RiskDistributionItem {
  level: RiskLevel;
  label: string;
  count: number;
  percentage: number;
  totalValue: number;
  description: string;
}

export interface OverviewResponse {
  metrics: OverviewMetrics;
  riskDistribution: RiskDistributionItem[];
  recentInvoices: Invoice[];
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
