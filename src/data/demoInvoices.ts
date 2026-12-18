import type { DemoInvoice, RiskDistributionItem } from "@/types/invoice";

/**
 * Sample / demo dataset for Stage 1 frontend foundation.
 * No backend persistence or real AI scoring is active yet; this array is
 * structured to match the future API response shape for easy Stage 2 swap-in.
 */
export const DEMO_INVOICES: DemoInvoice[] = [
  {
    id: "demo-101",
    invoiceNumber: "INV-2026-0419",
    vendorName: "Apex Cloud Infrastructure Ltd.",
    amount: 48250.0,
    poNumber: "PO-88412",
    invoiceDate: "2026-12-12",
    dueDate: "2027-01-11",
    vendorStatus: "verified",
    riskLevel: "low",
    riskScore: 14,
    status: "approved",
    department: "Engineering",
    sampleRiskNote: "Sample demo note: PO matched, recurring verified vendor.",
  },
  {
    id: "demo-102",
    invoiceNumber: "INV-2026-0420",
    vendorName: "Meridian Global Logistics Corp.",
    amount: 124900.0,
    poNumber: "PO-88419",
    invoiceDate: "2026-12-14",
    dueDate: "2026-12-29",
    vendorStatus: "under_review",
    riskLevel: "high",
    riskScore: 86,
    status: "flagged",
    department: "Operations",
    sampleRiskNote: "Sample demo note: Amount exceeds PO variance threshold (+18%).",
  },
  {
    id: "demo-103",
    invoiceNumber: "INV-2026-0421",
    vendorName: "Northstar Cyber Assurance LLC",
    amount: 31500.0,
    poNumber: "PO-88425",
    invoiceDate: "2026-12-15",
    dueDate: "2027-01-14",
    vendorStatus: "new_vendor",
    riskLevel: "medium",
    riskScore: 54,
    status: "pending_approval",
    department: "Security",
    sampleRiskNote: "Sample demo note: First invoice from newly onboarded vendor.",
  },
  {
    id: "demo-104",
    invoiceNumber: "INV-2026-0422",
    vendorName: "Vanguard Office Systems Inc.",
    amount: 9420.5,
    poNumber: "PO-88430",
    invoiceDate: "2026-12-15",
    dueDate: "2027-01-15",
    vendorStatus: "verified",
    riskLevel: "low",
    riskScore: 11,
    status: "approved",
    department: "Workplace",
    sampleRiskNote: "Sample demo note: Standard recurring monthly billing.",
  },
  {
    id: "demo-105",
    invoiceNumber: "INV-2026-0423",
    vendorName: "Helios Precision Components SA",
    amount: 87600.0,
    poNumber: "PO-88398",
    invoiceDate: "2026-12-16",
    dueDate: "2026-12-26",
    vendorStatus: "watchlist",
    riskLevel: "high",
    riskScore: 91,
    status: "pending_approval",
    department: "Supply Chain",
    sampleRiskNote: "Sample demo note: Vendor on watchlist; accelerated due window.",
  },
  {
    id: "demo-106",
    invoiceNumber: "INV-2026-0424",
    vendorName: "Clearwater Advisory Partners",
    amount: 22000.0,
    poNumber: "PO-88441",
    invoiceDate: "2026-12-16",
    dueDate: "2027-01-15",
    vendorStatus: "verified",
    riskLevel: "medium",
    riskScore: 47,
    status: "in_review",
    department: "Finance",
    sampleRiskNote: "Sample demo note: Retainer overage requires controller sign-off.",
  },
  {
    id: "demo-107",
    invoiceNumber: "INV-2026-0425",
    vendorName: "BluePeak Analytics Software",
    amount: 16800.0,
    poNumber: "PO-88448",
    invoiceDate: "2026-12-17",
    dueDate: "2027-01-16",
    vendorStatus: "verified",
    riskLevel: "low",
    riskScore: 18,
    status: "pending_approval",
    department: "Data",
    sampleRiskNote: "Sample demo note: Annual license renewal aligned with contract.",
  },
  {
    id: "demo-108",
    invoiceNumber: "INV-2026-0426",
    vendorName: "Stratos Freight & Customs Ltd.",
    amount: 64350.0,
    poNumber: "PO-88450",
    invoiceDate: "2026-12-17",
    dueDate: "2026-12-24",
    vendorStatus: "new_vendor",
    riskLevel: "high",
    riskScore: 79,
    status: "flagged",
    department: "Logistics",
    sampleRiskNote: "Sample demo note: High-value first invoice with urgent payment terms.",
  },
  {
    id: "demo-109",
    invoiceNumber: "INV-2026-0427",
    vendorName: "Kestrel Legal Group LLP",
    amount: 19750.0,
    poNumber: "PO-88453",
    invoiceDate: "2026-12-18",
    dueDate: "2027-01-17",
    vendorStatus: "verified",
    riskLevel: "low",
    riskScore: 16,
    status: "approved",
    department: "Legal",
    sampleRiskNote: "Sample demo note: Matches approved legal counsel rate card.",
  },
  {
    id: "demo-110",
    invoiceNumber: "INV-2026-0428",
    vendorName: "Redwood Facilities Maintenance",
    amount: 14200.0,
    poNumber: "PO-88459",
    invoiceDate: "2026-12-18",
    dueDate: "2027-01-10",
    vendorStatus: "under_review",
    riskLevel: "medium",
    riskScore: 52,
    status: "pending_approval",
    department: "Facilities",
    sampleRiskNote: "Sample demo note: Updated bank routing details pending verification.",
  },
];

export function computeOverviewMetrics(invoices: DemoInvoice[]) {
  const totalInvoices = invoices.length;
  const totalValue = invoices.reduce((sum, inv) => sum + inv.amount, 0);
  const pendingInvoices = invoices.filter(
    (inv) => inv.status === "pending_approval" || inv.status === "in_review"
  );
  const pendingApprovalCount = pendingInvoices.length;
  const pendingApprovalValue = pendingInvoices.reduce((sum, inv) => sum + inv.amount, 0);

  const highRiskInvoices = invoices.filter((inv) => inv.riskLevel === "high");
  const highRiskCount = highRiskInvoices.length;
  const highRiskValue = highRiskInvoices.reduce((sum, inv) => sum + inv.amount, 0);

  return {
    totalInvoices,
    totalValue,
    averageValue: totalInvoices > 0 ? totalValue / totalInvoices : 0,
    pendingApprovalCount,
    pendingApprovalValue,
    highRiskCount,
    highRiskValue,
    highRiskShare: totalInvoices > 0 ? Math.round((highRiskCount / totalInvoices) * 100) : 0,
  };
}

export function computeRiskDistribution(invoices: DemoInvoice[]): RiskDistributionItem[] {
  const total = invoices.length || 1;
  const buckets: Array<{
    level: RiskDistributionItem["level"];
    label: string;
    description: string;
  }> = [
    {
      level: "low",
      label: "Low Risk",
      description: "Verified vendors, PO-matched, standard payment terms",
    },
    {
      level: "medium",
      label: "Medium Risk",
      description: "New vendors, minor variances, or secondary review needed",
    },
    {
      level: "high",
      label: "High Risk",
      description: "Watchlist vendors, large variances, or urgent anomalies",
    },
  ];

  return buckets.map((bucket) => {
    const items = invoices.filter((inv) => inv.riskLevel === bucket.level);
    const totalValue = items.reduce((sum, inv) => sum + inv.amount, 0);
    return {
      ...bucket,
      count: items.length,
      percentage: Math.round((items.length / total) * 100),
      totalValue,
    };
  });
}
