import type { CreateInvoiceInput } from "./validation.ts";

export type RiskLevel = "low" | "medium" | "high";

export type ApprovalRecommendation =
  | "recommend_standard_approval"
  | "recommend_manager_review"
  | "recommend_escalate_hold";

export type InitialInvoiceStatus = "pending_approval" | "flagged";

export type PoMatchStatus =
  | "matched"
  | "amount_mismatch"
  | "vendor_mismatch"
  | "not_found"
  | "not_provided";

export interface ReferencePurchaseOrder {
  poNumber: string;
  vendorName: string;
  authorizedAmount: number;
  department: string;
}

export interface DuplicateMatch {
  id: number;
  invoiceNumber: string;
  vendorName: string;
}

export interface RiskEvaluationContext {
  duplicateMatch: DuplicateMatch | null;
  purchaseOrder: ReferencePurchaseOrder | null;
  todayIso?: string;
}

export interface RiskEvaluationResult {
  riskScore: number;
  riskLevel: RiskLevel;
  riskReasons: string[];
  recommendation: ApprovalRecommendation;
  initialStatus: InitialInvoiceStatus;
  poMatchStatus: PoMatchStatus;
  isDuplicate: boolean;
}

function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function parseUtcDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function daysBetween(startIso: string, endIso: string): number {
  const msPerDay = 86_400_000;
  return Math.round(
    (parseUtcDate(endIso).getTime() - parseUtcDate(startIso).getTime()) /
      msPerDay
  );
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Pure deterministic invoice risk & recommendation engine (Stage 2).
 * Evaluates duplicate numbers, PO presence/mismatch, vendor status,
 * amount thresholds, and date/payment-term rules with transparent reasons.
 * Produces a recommendation only (never an actual approval or rejection).
 */
export function evaluateInvoiceRisk(
  input: CreateInvoiceInput,
  context: RiskEvaluationContext
): RiskEvaluationResult {
  let score = 0;
  const reasons: string[] = [];
  const todayIso =
    context.todayIso ?? new Date().toISOString().slice(0, 10);

  // 1. Duplicate invoice number check
  const isDuplicate = context.duplicateMatch !== null;
  if (context.duplicateMatch) {
    score += 45;
    reasons.push(
      `Duplicate invoice number detected: matches existing record #${context.duplicateMatch.id} (${context.duplicateMatch.invoiceNumber} — ${context.duplicateMatch.vendorName}) (+45)`
    );
  }

  // 2. PO presence & mismatch check
  let poMatchStatus: PoMatchStatus = "not_provided";
  if (!input.poNumber) {
    poMatchStatus = "not_provided";
    score += 20;
    reasons.push("No Purchase Order (PO) number provided (+20)");
  } else if (!context.purchaseOrder) {
    poMatchStatus = "not_found";
    score += 12;
    reasons.push(
      `${input.poNumber} was not found in the reference PO register (+12)`
    );
  } else {
    const po = context.purchaseOrder;
    const vendorMatches =
      normalizeName(input.vendorName) === normalizeName(po.vendorName);

    if (!vendorMatches) {
      poMatchStatus = "vendor_mismatch";
      score += 25;
      reasons.push(
        `Vendor mismatch: invoice vendor "${input.vendorName}" differs from ${po.poNumber} vendor "${po.vendorName}" (+25)`
      );
    } else {
      const varianceRatio =
        (input.amount - po.authorizedAmount) / po.authorizedAmount;
      if (varianceRatio > 0.15) {
        poMatchStatus = "amount_mismatch";
        score += 30;
        reasons.push(
          `Amount exceeds ${po.poNumber} authorized limit (${formatUsd(po.authorizedAmount)}) by ${(varianceRatio * 100).toFixed(1)}% (+30)`
        );
      } else if (varianceRatio > 0.05) {
        poMatchStatus = "amount_mismatch";
        score += 20;
        reasons.push(
          `Amount exceeds ${po.poNumber} authorized limit (${formatUsd(po.authorizedAmount)}) by ${(varianceRatio * 100).toFixed(1)}% (+20)`
        );
      } else {
        poMatchStatus = "matched";
        reasons.push(
          `Matched ${po.poNumber} within authorized amount (${formatUsd(po.authorizedAmount)}) (+0)`
        );
      }
    }
  }

  // 3. Vendor status rules
  if (input.vendorStatus === "watchlist") {
    score += 35;
    reasons.push("Vendor is on the compliance watchlist (+35)");
  } else if (input.vendorStatus === "under_review") {
    score += 20;
    reasons.push("Vendor status is under compliance review (+20)");
  } else if (input.vendorStatus === "new_vendor") {
    score += 15;
    reasons.push("New vendor requires onboarding verification (+15)");
  }

  // 4. Invoice amount thresholds
  if (input.amount >= 100_000) {
    score += 25;
    reasons.push(
      `Invoice amount (${formatUsd(input.amount)}) exceeds $100,000 executive threshold (+25)`
    );
  } else if (input.amount >= 50_000) {
    score += 15;
    reasons.push(
      `Invoice amount (${formatUsd(input.amount)}) exceeds $50,000 controller threshold (+15)`
    );
  } else if (input.amount >= 25_000) {
    score += 8;
    reasons.push(
      `Invoice amount (${formatUsd(input.amount)}) exceeds $25,000 manager threshold (+8)`
    );
  }

  // 5. Date & payment-term checks
  const paymentWindowDays = daysBetween(input.invoiceDate, input.dueDate);
  if (paymentWindowDays <= 7) {
    score += 12;
    reasons.push(
      `Accelerated payment window of ${paymentWindowDays} day${paymentWindowDays === 1 ? "" : "s"} (<= 7 days) (+12)`
    );
  }

  const daysUntilDue = daysBetween(todayIso, input.dueDate);
  if (daysUntilDue < 0) {
    score += 10;
    reasons.push(
      `Invoice due date is already ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) === 1 ? "" : "s"} past due (+10)`
    );
  }

  const daysAheadOfToday = daysBetween(todayIso, input.invoiceDate);
  if (daysAheadOfToday > 3) {
    score += 10;
    reasons.push(
      `Invoice date is ${daysAheadOfToday} days in the future (+10)`
    );
  }

  if (reasons.length === 0) {
    reasons.push("All deterministic checks passed with no elevated risk indicators");
  }

  // Clamp score to 0..100; duplicates always carry at least High Risk floor (70)
  const clampedScore = Math.min(100, Math.max(0, isDuplicate ? Math.max(score, 70) : score));

  const riskLevel: RiskLevel =
    clampedScore >= 70 ? "high" : clampedScore >= 35 ? "medium" : "low";

  const recommendation: ApprovalRecommendation =
    riskLevel === "high"
      ? "recommend_escalate_hold"
      : riskLevel === "medium"
        ? "recommend_manager_review"
        : "recommend_standard_approval";

  // High-risk records are flagged for review; low/medium stay pending approval
  // (never automatically approved as an actual approval decision).
  const initialStatus: InitialInvoiceStatus =
    riskLevel === "high" ? "flagged" : "pending_approval";

  return {
    riskScore: clampedScore,
    riskLevel,
    riskReasons: reasons,
    recommendation,
    initialStatus,
    poMatchStatus,
    isDuplicate,
  };
}
