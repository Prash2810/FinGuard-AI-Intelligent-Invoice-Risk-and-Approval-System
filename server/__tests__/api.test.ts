import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { pool } from "../db.ts";
import { apiRouter } from "../routes/invoices.ts";

let server: Server;
let baseUrl = "";

before(async () => {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use(
    (
      err: Error & { type?: string },
      _req: Request,
      res: Response,
      next: NextFunction
    ) => {
      if (err.type === "entity.parse.failed") {
        res.status(400).json({ error: "Invalid JSON payload." });
        return;
      }
      next(err);
    }
  );
  app.use("/api", apiRouter);
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await pool.end();
});

describe("API routes — read-only & error handling", () => {
  it("GET /api/health returns 200 with connected database", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.database, "connected");
  });

  it("GET /api/overview returns KPI metrics, 3 risk buckets, and recentInvoices", async () => {
    const res = await fetch(`${baseUrl}/api/overview`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(typeof body.metrics.totalInvoices, "number");
    assert.equal(body.riskDistribution.length, 3);
    assert.ok(Array.isArray(body.recentInvoices));
  });

  it("GET /api/invoices supports valid filters and rejects invalid filters with 400", async () => {
    const filtered = await fetch(
      `${baseUrl}/api/invoices?riskLevel=high&status=flagged&sortBy=riskScore&sortDir=desc`
    );
    assert.equal(filtered.status, 200);
    const filteredBody = await filtered.json();
    assert.ok(Array.isArray(filteredBody.invoices));
    for (const inv of filteredBody.invoices) {
      assert.equal(inv.riskLevel, "high");
      assert.equal(inv.status, "flagged");
    }

    const badRisk = await fetch(`${baseUrl}/api/invoices?riskLevel=critical`);
    assert.equal(badRisk.status, 400);

    const badStatus = await fetch(`${baseUrl}/api/invoices?status=unknown`);
    assert.equal(badStatus.status, 400);
  });

  it("GET /api/invoices/:id returns 200 for existing ID, 400 for invalid ID, 404 for missing ID", async () => {
    const okRes = await fetch(`${baseUrl}/api/invoices/1`);
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.invoice.id, 1);

    const badIdRes = await fetch(`${baseUrl}/api/invoices/abc`);
    assert.equal(badIdRes.status, 400);

    const missingRes = await fetch(`${baseUrl}/api/invoices/999999`);
    assert.equal(missingRes.status, 404);
  });

  it("returns 400 on malformed JSON POST body", async () => {
    const res = await fetch(`${baseUrl}/api/invoices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, "Invalid JSON payload.");
  });

  it("returns 400 with fieldErrors on POST /api/invoices validation failure", async () => {
    const res = await fetch(`${baseUrl}/api/invoices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceNumber: "T1",
        vendorName: "X",
        amount: -10,
        invoiceDate: "2026-12-20",
        dueDate: "2026-12-10",
        vendorStatus: "verified",
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.fieldErrors.dueDate);
    assert.ok(body.fieldErrors.amount);
  });

  it("returns 404 JSON on unknown /api/* route", async () => {
    const res = await fetch(`${baseUrl}/api/nonexistent-endpoint`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.error, "API endpoint not found.");
  });
});

describe("API routes — isolated POST persistence with guaranteed cleanup", () => {
  it("POST /api/invoices persists, returns 201, and cleans up only its own created row", async () => {
    const uniqueInvoiceNumber = `INV-AUTOTEST-${Date.now()}`;
    let createdId: number | null = null;

    try {
      const res = await fetch(`${baseUrl}/api/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceNumber: uniqueInvoiceNumber,
          vendorName: "Summit Cloud Services Inc.",
          amount: 12000,
          poNumber: "PO-88502",
          invoiceDate: "2026-12-18",
          dueDate: "2027-01-17",
          vendorStatus: "verified",
        }),
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      createdId = body.invoice.id;
      assert.equal(typeof createdId, "number");
      assert.equal(body.invoice.invoiceNumber, uniqueInvoiceNumber);
      assert.equal(body.invoice.riskScore, 0);
      assert.equal(body.invoice.riskLevel, "low");
      assert.equal(body.invoice.recommendation, "recommend_standard_approval");
      assert.equal(body.invoice.status, "pending_approval");
      assert.equal(body.invoice.poMatchStatus, "matched");
      assert.equal(body.invoice.isDemo, false);
    } finally {
      if (createdId !== null) {
        await pool.query(
          "DELETE FROM invoices WHERE id = $1 AND invoice_number = $2",
          [createdId, uniqueInvoiceNumber]
        );
      }
    }
  });
});
