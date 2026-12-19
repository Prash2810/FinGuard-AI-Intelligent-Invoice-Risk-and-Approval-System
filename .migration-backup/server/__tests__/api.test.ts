import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { AiExplainerError } from "../aiExplainer.ts";
import type {
  AiExplanationOutput,
  ExplainableInvoice,
  MatchedPoContext,
} from "../aiExplainer.ts";
import { pool } from "../db.ts";
import { createApiRouter } from "../routes/invoices.ts";

let server: Server;
let baseUrl = "";
let explainCallCount = 0;
let nextExplainBehavior: (
  invoice: ExplainableInvoice,
  po: MatchedPoContext | null
) => Promise<AiExplanationOutput> = async (invoice) => ({
  summary: `Mocked advisory summary for ${invoice.invoiceNumber} (score ${invoice.riskScore}).`,
  suggestions: [
    "Verify purchase order authorization with department lead.",
    "Confirm vendor banking details match master vendor record.",
  ],
  model: "gemini-3.5-flash-lite",
});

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
  app.use(
    "/api",
    createApiRouter({
      explainInvoice: async (invoice, po) => {
        explainCallCount += 1;
        return nextExplainBehavior(invoice, po);
      },
    })
  );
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

  it("POST /api/invoices/:id/explain returns 400 for invalid ID and 404 for missing ID", async () => {
    const badRes = await fetch(`${baseUrl}/api/invoices/abc/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(badRes.status, 400);

    const missingRes = await fetch(`${baseUrl}/api/invoices/999999/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(missingRes.status, 404);
  });
});

describe("API routes — isolated POST persistence, AI caching & failure isolation", () => {
  it("POST /api/invoices does not call Gemini automatically; /explain caches, regenerates, and preserves deterministic fields", async () => {
    const uniqueInvoiceNumber = `INV-AUTOTEST-${Date.now()}`;
    let createdId: number | null = null;
    explainCallCount = 0;

    try {
      // 1. Submit invoice — must NOT trigger Gemini automatically
      const createRes = await fetch(`${baseUrl}/api/invoices`, {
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
      assert.equal(createRes.status, 201);
      assert.equal(explainCallCount, 0);

      const createdBody = await createRes.json();
      createdId = createdBody.invoice.id;
      assert.equal(createdBody.invoice.riskScore, 0);
      assert.equal(createdBody.invoice.riskLevel, "low");
      assert.equal(
        createdBody.invoice.recommendation,
        "recommend_standard_approval"
      );
      assert.equal(createdBody.invoice.status, "pending_approval");
      assert.equal(createdBody.invoice.aiSummary, null);

      // 2. First on-demand explain call generates & caches in PostgreSQL
      nextExplainBehavior = async (invoice) => ({
        summary: `First mocked summary for ${invoice.invoiceNumber}.`,
        suggestions: [
          "Confirm receipt of goods or services.",
          "Archive PO-88502 match confirmation.",
        ],
        model: "gemini-3.5-flash-lite",
      });

      const firstExplain = await fetch(
        `${baseUrl}/api/invoices/${createdId}/explain`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );
      assert.equal(firstExplain.status, 200);
      const firstBody = await firstExplain.json();
      assert.equal(firstBody.cached, false);
      assert.equal(explainCallCount, 1);
      assert.match(firstBody.explanation.summary, /First mocked summary/);
      // Deterministic fields untouched
      assert.equal(firstBody.invoice.riskScore, 0);
      assert.equal(firstBody.invoice.riskLevel, "low");
      assert.equal(
        firstBody.invoice.recommendation,
        "recommend_standard_approval"
      );
      assert.equal(firstBody.invoice.status, "pending_approval");

      // 3. Second explain call returns cached output without calling Gemini again
      const cachedExplain = await fetch(
        `${baseUrl}/api/invoices/${createdId}/explain`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );
      assert.equal(cachedExplain.status, 200);
      const cachedBody = await cachedExplain.json();
      assert.equal(cachedBody.cached, true);
      assert.equal(explainCallCount, 1);
      assert.equal(
        cachedBody.explanation.summary,
        firstBody.explanation.summary
      );

      // 4. Explicit regenerate: true calls Gemini again and updates cache
      nextExplainBehavior = async (invoice) => ({
        summary: `Regenerated mocked summary for ${invoice.invoiceNumber}.`,
        suggestions: [
          "Double-check vendor invoice date.",
          "Verify engineering cost center tag.",
        ],
        model: "gemini-3.5-flash-lite",
      });

      const regenExplain = await fetch(
        `${baseUrl}/api/invoices/${createdId}/explain`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ regenerate: true }),
        }
      );
      assert.equal(regenExplain.status, 200);
      const regenBody = await regenExplain.json();
      assert.equal(regenBody.cached, false);
      assert.equal(explainCallCount, 2);
      assert.match(regenBody.explanation.summary, /Regenerated mocked summary/);
      // Deterministic fields still untouched
      assert.equal(regenBody.invoice.riskScore, 0);
      assert.equal(regenBody.invoice.riskLevel, "low");
    } finally {
      if (createdId !== null) {
        await pool.query(
          "DELETE FROM invoices WHERE id = $1 AND invoice_number = $2",
          [createdId, uniqueInvoiceNumber]
        );
      }
    }
  });

  it("handles 429 rate-limit failure gracefully without storing partial AI output", async () => {
    const uniqueInvoiceNumber = `INV-AUTOTEST-ERR-${Date.now()}`;
    let createdId: number | null = null;

    try {
      const createRes = await fetch(`${baseUrl}/api/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceNumber: uniqueInvoiceNumber,
          vendorName: "Summit Cloud Services Inc.",
          amount: 15000,
          poNumber: "PO-88502",
          invoiceDate: "2026-12-18",
          dueDate: "2027-01-17",
          vendorStatus: "verified",
        }),
      });
      assert.equal(createRes.status, 201);
      const createdBody = await createRes.json();
      createdId = createdBody.invoice.id;

      nextExplainBehavior = async () => {
        throw new AiExplainerError(
          "AI_RATE_LIMITED",
          429,
          "Gemini free-tier rate limit reached."
        );
      };

      const failRes = await fetch(
        `${baseUrl}/api/invoices/${createdId}/explain`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );
      assert.equal(failRes.status, 429);
      const failBody = await failRes.json();
      assert.equal(failBody.code, "AI_RATE_LIMITED");

      // Verify nothing partial was persisted and deterministic record remains intact
      const detailRes = await fetch(`${baseUrl}/api/invoices/${createdId}`);
      assert.equal(detailRes.status, 200);
      const detailBody = await detailRes.json();
      assert.equal(detailBody.invoice.aiSummary, null);
      assert.equal(detailBody.invoice.aiSuggestions, null);
      assert.equal(detailBody.invoice.aiModel, null);
      assert.equal(detailBody.invoice.riskScore, 0);
      assert.equal(detailBody.invoice.riskLevel, "low");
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
