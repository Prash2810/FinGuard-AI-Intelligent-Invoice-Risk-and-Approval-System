import { pool } from "../db.ts";

/**
 * Repeat-safe Stage 2 demo seed script.
 * - Inserts only missing demo purchase orders and missing demo invoices.
 * - Never truncates, deletes, overwrites, or resets existing rows.
 */

const DEMO_PURCHASE_ORDERS = [
  {
    poNumber: "PO-88412",
    vendorName: "Apex Cloud Infrastructure Ltd.",
    authorizedAmount: 50000.0,
    department: "Engineering",
    status: "open",
  },
  {
    poNumber: "PO-88419",
    vendorName: "Meridian Global Logistics Corp.",
    authorizedAmount: 105000.0,
    department: "Operations",
    status: "open",
  },
  {
    poNumber: "PO-88425",
    vendorName: "Northstar Cyber Assurance LLC",
    authorizedAmount: 32000.0,
    department: "Security",
    status: "open",
  },
  {
    poNumber: "PO-88430",
    vendorName: "Vanguard Office Systems Inc.",
    authorizedAmount: 10000.0,
    department: "Workplace",
    status: "open",
  },
  {
    poNumber: "PO-88398",
    vendorName: "Helios Precision Components SA",
    authorizedAmount: 85000.0,
    department: "Supply Chain",
    status: "open",
  },
  {
    poNumber: "PO-88441",
    vendorName: "Clearwater Advisory Partners",
    authorizedAmount: 20000.0,
    department: "Finance",
    status: "open",
  },
  {
    poNumber: "PO-88502",
    vendorName: "Summit Cloud Services Inc.",
    authorizedAmount: 35000.0,
    department: "Engineering",
    status: "open",
  },
];

const DEMO_INVOICES = [
  {
    invoiceNumber: "INV-2026-0419",
    vendorName: "Apex Cloud Infrastructure Ltd.",
    amount: 48250.0,
    poNumber: "PO-88412",
    invoiceDate: "2026-12-12",
    dueDate: "2027-01-11",
    vendorStatus: "verified",
    department: "Engineering",
    riskScore: 8,
    riskLevel: "low",
    riskReasons: [
      "Invoice amount ($48,250.00) exceeds $25,000 manager threshold (+8)",
      "Matched PO-88412 within authorized amount ($50,000.00)",
    ],
    recommendation: "recommend_standard_approval",
    status: "approved",
    poMatchStatus: "matched",
    isDuplicate: false,
  },
  {
    invoiceNumber: "INV-2026-0420",
    vendorName: "Meridian Global Logistics Corp.",
    amount: 124900.0,
    poNumber: "PO-88419",
    invoiceDate: "2026-12-14",
    dueDate: "2026-12-29",
    vendorStatus: "under_review",
    department: "Operations",
    riskScore: 75,
    riskLevel: "high",
    riskReasons: [
      "Invoice amount ($124,900.00) exceeds $100,000 executive threshold (+25)",
      "Vendor status is under compliance review (+20)",
      "Amount exceeds PO-88419 authorized limit ($105,000.00) by 19.0% (+30)",
    ],
    recommendation: "recommend_escalate_hold",
    status: "flagged",
    poMatchStatus: "amount_mismatch",
    isDuplicate: false,
  },
  {
    invoiceNumber: "INV-2026-0421",
    vendorName: "Northstar Cyber Assurance LLC",
    amount: 31500.0,
    poNumber: "PO-88425",
    invoiceDate: "2026-12-15",
    dueDate: "2027-01-14",
    vendorStatus: "new_vendor",
    department: "Security",
    riskScore: 23,
    riskLevel: "low",
    riskReasons: [
      "New vendor requires onboarding verification (+15)",
      "Invoice amount ($31,500.00) exceeds $25,000 manager threshold (+8)",
      "Matched PO-88425 within authorized amount ($32,000.00)",
    ],
    recommendation: "recommend_standard_approval",
    status: "pending_approval",
    poMatchStatus: "matched",
    isDuplicate: false,
  },
  {
    invoiceNumber: "INV-2026-0422",
    vendorName: "Vanguard Office Systems Inc.",
    amount: 9420.5,
    poNumber: "PO-88430",
    invoiceDate: "2026-12-15",
    dueDate: "2027-01-15",
    vendorStatus: "verified",
    department: "Workplace",
    riskScore: 0,
    riskLevel: "low",
    riskReasons: [
      "All deterministic checks passed with no elevated risk indicators",
      "Matched PO-88430 within authorized amount ($10,000.00)",
    ],
    recommendation: "recommend_standard_approval",
    status: "approved",
    poMatchStatus: "matched",
    isDuplicate: false,
  },
  {
    invoiceNumber: "INV-2026-0423",
    vendorName: "Helios Precision Components SA",
    amount: 87600.0,
    poNumber: "PO-88398",
    invoiceDate: "2026-12-16",
    dueDate: "2026-12-22",
    vendorStatus: "watchlist",
    department: "Supply Chain",
    riskScore: 62,
    riskLevel: "medium",
    riskReasons: [
      "Vendor is on the compliance watchlist (+35)",
      "Invoice amount ($87,600.00) exceeds $50,000 controller threshold (+15)",
      "Accelerated payment window of 6 days (+12)",
    ],
    recommendation: "recommend_manager_review",
    status: "pending_approval",
    poMatchStatus: "matched",
    isDuplicate: false,
  },
  {
    invoiceNumber: "INV-2026-0424",
    vendorName: "Clearwater Advisory Partners",
    amount: 22800.0,
    poNumber: "PO-88441",
    invoiceDate: "2026-12-16",
    dueDate: "2027-01-15",
    vendorStatus: "verified",
    department: "Finance",
    riskScore: 20,
    riskLevel: "low",
    riskReasons: [
      "Amount exceeds PO-88441 authorized limit ($20,000.00) by 14.0% (+20)",
    ],
    recommendation: "recommend_standard_approval",
    status: "in_review",
    poMatchStatus: "amount_mismatch",
    isDuplicate: false,
  },
  {
    invoiceNumber: "INV-2026-0426",
    vendorName: "Stratos Freight & Customs Ltd.",
    amount: 64350.0,
    poNumber: null,
    invoiceDate: "2026-12-17",
    dueDate: "2026-12-23",
    vendorStatus: "new_vendor",
    department: "Logistics",
    riskScore: 62,
    riskLevel: "medium",
    riskReasons: [
      "No Purchase Order (PO) number provided (+20)",
      "New vendor requires onboarding verification (+15)",
      "Invoice amount ($64,350.00) exceeds $50,000 controller threshold (+15)",
      "Accelerated payment window of 6 days (+12)",
    ],
    recommendation: "recommend_manager_review",
    status: "pending_approval",
    poMatchStatus: "not_provided",
    isDuplicate: false,
  },
  {
    invoiceNumber: "INV-2026-0428",
    vendorName: "Redwood Facilities Maintenance",
    amount: 14200.0,
    poNumber: "PO-99999",
    invoiceDate: "2026-12-18",
    dueDate: "2027-01-10",
    vendorStatus: "under_review",
    department: "Facilities",
    riskScore: 32,
    riskLevel: "low",
    riskReasons: [
      "Vendor status is under compliance review (+20)",
      "PO-99999 was not found in the reference PO register (+12)",
    ],
    recommendation: "recommend_standard_approval",
    status: "pending_approval",
    poMatchStatus: "not_found",
    isDuplicate: false,
  },
];

async function seedDemoData() {
  let poInserted = 0;
  let poSkipped = 0;

  for (const po of DEMO_PURCHASE_ORDERS) {
    const res = await pool.query(
      `INSERT INTO purchase_orders (
        po_number, vendor_name, authorized_amount, department, status, is_demo
      )
      VALUES ($1, $2, $3, $4, $5, TRUE)
      ON CONFLICT (po_number) DO NOTHING`,
      [po.poNumber, po.vendorName, po.authorizedAmount, po.department, po.status]
    );
    if (res.rowCount && res.rowCount > 0) {
      poInserted += 1;
    } else {
      poSkipped += 1;
    }
  }

  let invInserted = 0;
  let invSkipped = 0;

  for (const inv of DEMO_INVOICES) {
    const exists = await pool.query(
      `SELECT 1 FROM invoices WHERE LOWER(invoice_number) = LOWER($1) LIMIT 1`,
      [inv.invoiceNumber]
    );
    if (exists.rows.length > 0) {
      invSkipped += 1;
      continue;
    }

    await pool.query(
      `INSERT INTO invoices (
        invoice_number, vendor_name, amount, po_number, invoice_date, due_date,
        vendor_status, department, risk_score, risk_level, risk_reasons,
        recommendation, status, po_match_status, is_duplicate, is_demo
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14, $15, TRUE)`,
      [
        inv.invoiceNumber,
        inv.vendorName,
        inv.amount,
        inv.poNumber,
        inv.invoiceDate,
        inv.dueDate,
        inv.vendorStatus,
        inv.department,
        inv.riskScore,
        inv.riskLevel,
        JSON.stringify(inv.riskReasons),
        inv.recommendation,
        inv.status,
        inv.poMatchStatus,
        inv.isDuplicate,
      ]
    );
    invInserted += 1;
  }

  console.log(
    `Demo seed complete: purchase_orders (${poInserted} inserted, ${poSkipped} skipped), invoices (${invInserted} inserted, ${invSkipped} skipped).`
  );
}

seedDemoData()
  .catch((error) => {
    console.error("Failed to seed demo data:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
