import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateInvoiceRisk } from "../riskEngine.ts";
import type { CreateInvoiceInput } from "../validation.ts";

const TODAY = "2026-12-18";

function baseInput(overrides: Partial<CreateInvoiceInput> = {}): CreateInvoiceInput {
  return {
    invoiceNumber: "INV-2026-9001",
    vendorName: "Apex Cloud Infrastructure Ltd.",
    amount: 10_000,
    poNumber: "PO-88412",
    invoiceDate: "2026-12-18",
    dueDate: "2027-01-17",
    vendorStatus: "verified",
    department: "Engineering",
    ...overrides,
  };
}

const MATCHING_PO = {
  poNumber: "PO-88412",
  vendorName: "Apex Cloud Infrastructure Ltd.",
  authorizedAmount: 100_000,
  department: "Engineering",
};

describe("evaluateInvoiceRisk — baseline & vendor status rules", () => {
  it("scores 0 (low / recommend_standard_approval / pending_approval) for a clean invoice", () => {
    const res = evaluateInvoiceRisk(baseInput(), {
      duplicateMatch: null,
      purchaseOrder: MATCHING_PO,
      todayIso: TODAY,
    });
    assert.equal(res.riskScore, 0);
    assert.equal(res.riskLevel, "low");
    assert.equal(res.recommendation, "recommend_standard_approval");
    assert.equal(res.initialStatus, "pending_approval");
    assert.equal(res.poMatchStatus, "matched");
    assert.equal(res.isDuplicate, false);
  });

  it("applies exact vendor status penalties: verified=0, new_vendor=+15, under_review=+20, watchlist=+35", () => {
    const cases: Array<[CreateInvoiceInput["vendorStatus"], number, "low" | "medium"]> = [
      ["verified", 0, "low"],
      ["new_vendor", 15, "low"],
      ["under_review", 20, "low"],
      ["watchlist", 35, "medium"],
    ];

    for (const [vendorStatus, expectedScore, expectedLevel] of cases) {
      const res = evaluateInvoiceRisk(baseInput({ vendorStatus }), {
        duplicateMatch: null,
        purchaseOrder: MATCHING_PO,
        todayIso: TODAY,
      });
      assert.equal(res.riskScore, expectedScore, `status ${vendorStatus}`);
      assert.equal(res.riskLevel, expectedLevel, `level for ${vendorStatus}`);
    }
  });
});

describe("evaluateInvoiceRisk — PO presence, vendor match & variance boundaries", () => {
  it("adds +20 when no PO number is provided", () => {
    const res = evaluateInvoiceRisk(baseInput({ poNumber: null }), {
      duplicateMatch: null,
      purchaseOrder: null,
      todayIso: TODAY,
    });
    assert.equal(res.riskScore, 20);
    assert.equal(res.poMatchStatus, "not_provided");
  });

  it("adds +12 when PO number is not found in reference POs", () => {
    const res = evaluateInvoiceRisk(baseInput({ poNumber: "PO-UNKNOWN" }), {
      duplicateMatch: null,
      purchaseOrder: null,
      todayIso: TODAY,
    });
    assert.equal(res.riskScore, 12);
    assert.equal(res.poMatchStatus, "not_found");
  });

  it("adds +25 for PO vendor mismatch and skips amount variance penalty", () => {
    const res = evaluateInvoiceRisk(
      baseInput({ vendorName: "Different Vendor LLC", amount: 20_000 }),
      {
        duplicateMatch: null,
        purchaseOrder: { ...MATCHING_PO, authorizedAmount: 10_000 },
        todayIso: TODAY,
      }
    );
    assert.equal(res.riskScore, 25);
    assert.equal(res.poMatchStatus, "vendor_mismatch");
  });

  it("normalizes whitespace and casing when comparing vendor names", () => {
    const res = evaluateInvoiceRisk(
      baseInput({ vendorName: "  apex   cloud infrastructure ltd. " }),
      {
        duplicateMatch: null,
        purchaseOrder: MATCHING_PO,
        todayIso: TODAY,
      }
    );
    assert.equal(res.poMatchStatus, "matched");
    assert.equal(res.riskScore, 0);
  });

  it("enforces exact PO variance boundaries: <=5% (+0), >5%..<=15% (+20), >15% (+30)", () => {
    const po = { ...MATCHING_PO, authorizedAmount: 10_000 };

    // Exactly +5.0% -> +0 (matched)
    const at5 = evaluateInvoiceRisk(baseInput({ amount: 10_500 }), {
      duplicateMatch: null,
      purchaseOrder: po,
      todayIso: TODAY,
    });
    assert.equal(at5.riskScore, 0);
    assert.equal(at5.poMatchStatus, "matched");

    // Just over +5% -> +20 (amount_mismatch)
    const over5 = evaluateInvoiceRisk(baseInput({ amount: 10_501 }), {
      duplicateMatch: null,
      purchaseOrder: po,
      todayIso: TODAY,
    });
    assert.equal(over5.riskScore, 20);
    assert.equal(over5.poMatchStatus, "amount_mismatch");

    // Exactly +15.0% -> +20 (amount_mismatch)
    const at15 = evaluateInvoiceRisk(baseInput({ amount: 11_500 }), {
      duplicateMatch: null,
      purchaseOrder: po,
      todayIso: TODAY,
    });
    assert.equal(at15.riskScore, 20);
    assert.equal(at15.poMatchStatus, "amount_mismatch");

    // Strictly over +15% -> +30 (amount_mismatch)
    const over15 = evaluateInvoiceRisk(baseInput({ amount: 11_501 }), {
      duplicateMatch: null,
      purchaseOrder: po,
      todayIso: TODAY,
    });
    assert.equal(over15.riskScore, 30);
    assert.equal(over15.poMatchStatus, "amount_mismatch");
  });
});

describe("evaluateInvoiceRisk — general amount thresholds & stacking with PO variance", () => {
  it("applies only the highest matching general amount tier", () => {
    const bigPo = { ...MATCHING_PO, authorizedAmount: 200_000 };
    const cases: Array<[number, number]> = [
      [24_999.99, 0],
      [25_000, 8],
      [49_999.99, 8],
      [50_000, 15],
      [99_999.99, 15],
      [100_000, 25],
    ];

    for (const [amount, expected] of cases) {
      const res = evaluateInvoiceRisk(baseInput({ amount }), {
        duplicateMatch: null,
        purchaseOrder: bigPo,
        todayIso: TODAY,
      });
      assert.equal(res.riskScore, expected, `amount $${amount}`);
    }
  });

  it("stacks PO amount variance (+30) and general amount threshold (+25) independently", () => {
    const res = evaluateInvoiceRisk(baseInput({ amount: 120_000 }), {
      duplicateMatch: null,
      purchaseOrder: { ...MATCHING_PO, authorizedAmount: 100_000 },
      todayIso: TODAY,
    });
    assert.equal(res.riskScore, 55);
    assert.equal(res.riskLevel, "medium");
    assert.equal(res.recommendation, "recommend_manager_review");
    assert.equal(res.poMatchStatus, "amount_mismatch");
  });
});

describe("evaluateInvoiceRisk — date & payment-term rules", () => {
  it("adds +12 for payment window <= 7 days (including 0 days) and +0 for 8 days", () => {
    const sameDay = evaluateInvoiceRisk(
      baseInput({ invoiceDate: "2026-12-18", dueDate: "2026-12-18" }),
      { duplicateMatch: null, purchaseOrder: MATCHING_PO, todayIso: TODAY }
    );
    assert.equal(sameDay.riskScore, 12);

    const sevenDays = evaluateInvoiceRisk(
      baseInput({ invoiceDate: "2026-12-18", dueDate: "2026-12-25" }),
      { duplicateMatch: null, purchaseOrder: MATCHING_PO, todayIso: TODAY }
    );
    assert.equal(sevenDays.riskScore, 12);

    const eightDays = evaluateInvoiceRisk(
      baseInput({ invoiceDate: "2026-12-18", dueDate: "2026-12-26" }),
      { duplicateMatch: null, purchaseOrder: MATCHING_PO, todayIso: TODAY }
    );
    assert.equal(eightDays.riskScore, 0);
  });

  it("adds +10 for overdue due date and stacks with accelerated window (+12)", () => {
    const overdue = evaluateInvoiceRisk(
      baseInput({ invoiceDate: "2026-12-01", dueDate: "2026-12-17" }),
      { duplicateMatch: null, purchaseOrder: MATCHING_PO, todayIso: TODAY }
    );
    assert.equal(overdue.riskScore, 10);

    const overdueAndAccelerated = evaluateInvoiceRisk(
      baseInput({ invoiceDate: "2026-12-15", dueDate: "2026-12-17" }),
      { duplicateMatch: null, purchaseOrder: MATCHING_PO, todayIso: TODAY }
    );
    assert.equal(overdueAndAccelerated.riskScore, 22);
  });

  it("adds +10 for invoice date strictly > 3 days in the future and +0 at 3 days", () => {
    const threeDays = evaluateInvoiceRisk(
      baseInput({ invoiceDate: "2026-12-21", dueDate: "2027-01-20" }),
      { duplicateMatch: null, purchaseOrder: MATCHING_PO, todayIso: TODAY }
    );
    assert.equal(threeDays.riskScore, 0);

    const fourDays = evaluateInvoiceRisk(
      baseInput({ invoiceDate: "2026-12-22", dueDate: "2027-01-21" }),
      { duplicateMatch: null, purchaseOrder: MATCHING_PO, todayIso: TODAY }
    );
    assert.equal(fourDays.riskScore, 10);
  });
});

describe("evaluateInvoiceRisk — duplicate floor, clamping & tier mappings", () => {
  it("enforces duplicate +45 and minimum High Risk floor of 70", () => {
    const res = evaluateInvoiceRisk(baseInput({ amount: 5_000 }), {
      duplicateMatch: {
        id: 11,
        invoiceNumber: "INV-2026-9001",
        vendorName: "Apex Cloud Infrastructure Ltd.",
      },
      purchaseOrder: MATCHING_PO,
      todayIso: TODAY,
    });
    assert.equal(res.isDuplicate, true);
    assert.equal(res.riskScore, 70);
    assert.equal(res.riskLevel, "high");
    assert.equal(res.recommendation, "recommend_escalate_hold");
    assert.equal(res.initialStatus, "flagged");
  });

  it("clamps total score at 100 when combined penalties exceed 100", () => {
    const res = evaluateInvoiceRisk(
      baseInput({
        amount: 150_000,
        poNumber: null,
        vendorStatus: "watchlist",
        invoiceDate: "2026-12-15",
        dueDate: "2026-12-17",
      }),
      {
        duplicateMatch: {
          id: 1,
          invoiceNumber: "INV-2026-9001",
          vendorName: "Apex Cloud Infrastructure Ltd.",
        },
        purchaseOrder: null,
        todayIso: TODAY,
      }
    );
    // 45 (dup) + 20 (no PO) + 35 (watchlist) + 25 (>=100k) + 12 (accel) + 10 (overdue) = 147 -> 100
    assert.equal(res.riskScore, 100);
    assert.equal(res.riskLevel, "high");
  });

  it("maps exact tier boundaries: 34=low, 35=medium, 69=medium, 70=high", () => {
    // 32 (under_review +20 + PO not found +12) -> low
    const lowRes = evaluateInvoiceRisk(
      baseInput({ vendorStatus: "under_review", poNumber: "PO-MISSING" }),
      { duplicateMatch: null, purchaseOrder: null, todayIso: TODAY }
    );
    assert.equal(lowRes.riskScore, 32);
    assert.equal(lowRes.riskLevel, "low");
    assert.equal(lowRes.recommendation, "recommend_standard_approval");
    assert.equal(lowRes.initialStatus, "pending_approval");

    // 35 (watchlist +35) -> medium
    const medLowRes = evaluateInvoiceRisk(
      baseInput({ vendorStatus: "watchlist" }),
      { duplicateMatch: null, purchaseOrder: MATCHING_PO, todayIso: TODAY }
    );
    assert.equal(medLowRes.riskScore, 35);
    assert.equal(medLowRes.riskLevel, "medium");
    assert.equal(medLowRes.recommendation, "recommend_manager_review");
    assert.equal(medLowRes.initialStatus, "pending_approval");

    // 67 (watchlist +35 + no PO +20 + accelerated +12) -> medium
    const medHighRes = evaluateInvoiceRisk(
      baseInput({
        vendorStatus: "watchlist",
        poNumber: null,
        invoiceDate: "2026-12-18",
        dueDate: "2026-12-22",
      }),
      { duplicateMatch: null, purchaseOrder: null, todayIso: TODAY }
    );
    assert.equal(medHighRes.riskScore, 67);
    assert.equal(medHighRes.riskLevel, "medium");
    assert.equal(medHighRes.recommendation, "recommend_manager_review");
    assert.equal(medHighRes.initialStatus, "pending_approval");

    // 85 (Record 14 reproduction: PO >15% +30, watchlist +35, >=$25k +8, 4-day window +12) -> high
    const highRes = evaluateInvoiceRisk(
      baseInput({
        vendorName: "Summit Cloud Services Inc.",
        amount: 48_000,
        poNumber: "PO-88502",
        vendorStatus: "watchlist",
        invoiceDate: "2026-12-18",
        dueDate: "2026-12-22",
      }),
      {
        duplicateMatch: null,
        purchaseOrder: {
          poNumber: "PO-88502",
          vendorName: "Summit Cloud Services Inc.",
          authorizedAmount: 35_000,
          department: "Engineering",
        },
        todayIso: TODAY,
      }
    );
    assert.equal(highRes.riskScore, 85);
    assert.equal(highRes.riskLevel, "high");
    assert.equal(highRes.recommendation, "recommend_escalate_hold");
    assert.equal(highRes.initialStatus, "flagged");
  });
});
