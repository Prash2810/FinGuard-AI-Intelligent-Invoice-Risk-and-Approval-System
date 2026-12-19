import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createInvoiceSchema } from "../validation.ts";

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    invoiceNumber: "INV-2026-7777",
    vendorName: "Summit Cloud Services Inc.",
    amount: "1250.50",
    poNumber: "PO-88502",
    invoiceDate: "2026-12-18",
    dueDate: "2027-01-17",
    vendorStatus: "verified",
    ...overrides,
  };
}

describe("createInvoiceSchema validation", () => {
  it("accepts a valid payload and coerces numeric string amounts", () => {
    const parsed = createInvoiceSchema.safeParse(validPayload());
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.amount, 1250.5);
      assert.equal(parsed.data.department, "Accounts Payable");
      assert.equal(parsed.data.poNumber, "PO-88502");
    }
  });

  it("transforms blank optional poNumber to null", () => {
    const parsed = createInvoiceSchema.safeParse(validPayload({ poNumber: "   " }));
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.poNumber, null);
    }
  });

  it("accepts dueDate equal to invoiceDate", () => {
    const parsed = createInvoiceSchema.safeParse(
      validPayload({ invoiceDate: "2026-12-18", dueDate: "2026-12-18" })
    );
    assert.equal(parsed.success, true);
  });

  it("rejects dueDate earlier than invoiceDate with error on dueDate", () => {
    const parsed = createInvoiceSchema.safeParse(
      validPayload({ invoiceDate: "2026-12-18", dueDate: "2026-12-17" })
    );
    assert.equal(parsed.success, false);
    if (!parsed.success) {
      const dueIssue = parsed.error.issues.find((i) => i.path[0] === "dueDate");
      assert.ok(dueIssue, "expected error on dueDate");
    }
  });

  it("rejects invalid calendar dates such as 2026-02-30 and wrong formats", () => {
    for (const badDate of ["2026-02-30", "2026-04-31", "12/18/2026", "not-a-date"]) {
      const resInv = createInvoiceSchema.safeParse(
        validPayload({ invoiceDate: badDate })
      );
      assert.equal(resInv.success, false, `invoiceDate ${badDate} should fail`);

      const resDue = createInvoiceSchema.safeParse(
        validPayload({ dueDate: badDate })
      );
      assert.equal(resDue.success, false, `dueDate ${badDate} should fail`);
    }
  });

  it("rejects non-positive, non-numeric, or over-limit amounts", () => {
    for (const badAmount of [0, -100, "abc", 100_000_001]) {
      const parsed = createInvoiceSchema.safeParse(
        validPayload({ amount: badAmount })
      );
      assert.equal(parsed.success, false, `amount ${String(badAmount)} should fail`);
    }
  });

  it("rejects short invoice numbers, short vendor names, and invalid vendor statuses", () => {
    assert.equal(
      createInvoiceSchema.safeParse(validPayload({ invoiceNumber: "AB" })).success,
      false
    );
    assert.equal(
      createInvoiceSchema.safeParse(validPayload({ vendorName: "X" })).success,
      false
    );
    assert.equal(
      createInvoiceSchema.safeParse(validPayload({ vendorStatus: "inactive" })).success,
      false
    );
  });
});
