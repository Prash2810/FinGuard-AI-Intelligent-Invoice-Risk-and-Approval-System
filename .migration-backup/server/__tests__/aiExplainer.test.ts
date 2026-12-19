import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AiExplainerError,
  DEFAULT_GEMINI_MODEL,
  buildExplanationPrompt,
  extractSafeUpstreamMetadata,
  generateInvoiceExplanation,
  parseExplanationJson,
  resolveGeminiModel,
} from "../aiExplainer.ts";
import type { ExplainableInvoice } from "../aiExplainer.ts";

const SAMPLE_INVOICE: ExplainableInvoice = {
  id: 14,
  invoiceNumber: "INV-2026-0502",
  vendorName: "Summit Cloud Services Inc.",
  amount: 48_000,
  poNumber: "PO-88502",
  invoiceDate: "2026-12-18",
  dueDate: "2026-12-22",
  vendorStatus: "watchlist",
  department: "Engineering",
  riskScore: 85,
  riskLevel: "high",
  riskReasons: [
    "Amount exceeds PO-88502 authorized limit ($35,000.00) by 37.1% (+30)",
    "Vendor is on the compliance watchlist (+35)",
    "Invoice amount ($48,000.00) exceeds $25,000 manager threshold (+8)",
    "Accelerated payment window of 4 days (<= 7 days) (+12)",
  ],
  recommendation: "recommend_escalate_hold",
  status: "flagged",
  poMatchStatus: "amount_mismatch",
  isDuplicate: false,
};

const SAMPLE_PO = {
  poNumber: "PO-88502",
  vendorName: "Summit Cloud Services Inc.",
  authorizedAmount: 35_000,
  department: "Engineering",
};

describe("aiExplainer — model resolution & prompt construction", () => {
  it("defaults to verified gemini-3.5-flash-lite and honors GEMINI_MODEL override", () => {
    assert.equal(DEFAULT_GEMINI_MODEL, "gemini-3.5-flash-lite");
    assert.equal(resolveGeminiModel(undefined), "gemini-3.5-flash-lite");
    assert.equal(resolveGeminiModel("   "), "gemini-3.5-flash-lite");
    assert.equal(resolveGeminiModel("gemini-3.5-flash"), "gemini-3.5-flash");
  });

  it("embeds authoritative deterministic rules and neutral evidence-based tone instructions in prompt", () => {
    const { systemInstruction, userPrompt } = buildExplanationPrompt(
      SAMPLE_INVOICE,
      SAMPLE_PO
    );
    assert.match(systemInstruction, /FINAL and AUTHORITATIVE/i);
    assert.match(systemInstruction, /MUST NOT change, override, recalculate/i);
    assert.match(systemInstruction, /neutral, objective, evidence-based/i);
    assert.match(
      systemInstruction,
      /without asserting misconduct, fraud, violations, or wrongdoing/i
    );
    assert.match(
      systemInstruction,
      /Explain ONLY the supplied deterministic risk reasons/i
    );
    assert.match(systemInstruction, /never invent facts/i);
    assert.match(userPrompt, /INV-2026-0502/);
    assert.match(userPrompt, /"riskScore": 85/);
    assert.match(userPrompt, /recommend_escalate_hold/);
    assert.match(userPrompt, /"authorizedAmountUsd": 35000/);
  });
});

describe("aiExplainer — structured JSON parsing", () => {
  it("parses valid structured JSON and markdown-fenced JSON", () => {
    const payload = JSON.stringify({
      summary:
        "This invoice was flagged High Risk (85) primarily due to watchlist status and a 37.1% PO overage.",
      suggestions: [
        "Confirm the $13,000 overage against PO-88502 with the Engineering budget owner.",
        "Review the vendor compliance watchlist file before releasing payment.",
      ],
    });

    const direct = parseExplanationJson(payload);
    assert.equal(direct.suggestions.length, 2);

    const fenced = parseExplanationJson(`\`\`\`json\n${payload}\n\`\`\``);
    assert.equal(fenced.summary, direct.summary);
    assert.deepEqual(fenced.suggestions, direct.suggestions);
  });

  it("rejects empty, malformed, or out-of-range suggestion arrays", () => {
    assert.throws(
      () => parseExplanationJson(""),
      (err: unknown) =>
        err instanceof AiExplainerError && err.code === "AI_INVALID_RESPONSE"
    );

    assert.throws(
      () => parseExplanationJson("{not valid json"),
      (err: unknown) =>
        err instanceof AiExplainerError && err.code === "AI_INVALID_RESPONSE"
    );

    // Only 1 suggestion (requires 2–4)
    assert.throws(
      () =>
        parseExplanationJson(
          JSON.stringify({
            summary: "Valid summary text for testing purposes.",
            suggestions: ["Only one suggestion provided."],
          })
        ),
      (err: unknown) =>
        err instanceof AiExplainerError && err.code === "AI_INVALID_RESPONSE"
    );

    // 5 suggestions (max 4)
    assert.throws(
      () =>
        parseExplanationJson(
          JSON.stringify({
            summary: "Valid summary text for testing purposes.",
            suggestions: [
              "Check one item.",
              "Check two items.",
              "Check three items.",
              "Check four items.",
              "Check five items.",
            ],
          })
        ),
      (err: unknown) =>
        err instanceof AiExplainerError && err.code === "AI_INVALID_RESPONSE"
    );
  });
});

describe("aiExplainer — error handling & mocked execution", () => {
  it("throws AI_NOT_CONFIGURED (503) when GEMINI_API_KEY is missing", async () => {
    await assert.rejects(
      () =>
        generateInvoiceExplanation(SAMPLE_INVOICE, SAMPLE_PO, {
          apiKey: "",
        }),
      (err: unknown) =>
        err instanceof AiExplainerError &&
        err.code === "AI_NOT_CONFIGURED" &&
        err.httpStatus === 503
    );
  });

  it("maps 429 rate-limit errors cleanly to AI_RATE_LIMITED (429)", async () => {
    await assert.rejects(
      () =>
        generateInvoiceExplanation(SAMPLE_INVOICE, SAMPLE_PO, {
          callModel: async () => {
            const err = new Error("429 RESOURCE_EXHAUSTED: quota exceeded") as Error & {
              status?: number;
            };
            err.status = 429;
            throw err;
          },
        }),
      (err: unknown) =>
        err instanceof AiExplainerError &&
        err.code === "AI_RATE_LIMITED" &&
        err.httpStatus === 429
    );
  });

  it("maps 503 / UNAVAILABLE / overloaded errors to AI_TEMPORARILY_UNAVAILABLE (503)", async () => {
    await assert.rejects(
      () =>
        generateInvoiceExplanation(SAMPLE_INVOICE, SAMPLE_PO, {
          callModel: async () => {
            const err = new Error(
              "503 UNAVAILABLE: This model is currently experiencing high demand."
            ) as Error & { status?: number };
            err.name = "ApiError";
            err.status = 503;
            throw err;
          },
        }),
      (err: unknown) =>
        err instanceof AiExplainerError &&
        err.code === "AI_TEMPORARILY_UNAVAILABLE" &&
        err.httpStatus === 503 &&
        /try again/i.test(err.message)
    );
  });

  it("maps 400 API_KEY_INVALID, 401, and 403 errors to AI_AUTH_ERROR (502) without leaking secrets", async () => {
    const fakeSecret = "FAKE_SECRET_KEY_SHOULD_NEVER_LEAK_9999";

    for (const sample of [
      { status: 400, msg: `API_KEY_INVALID for key ${fakeSecret}` },
      { status: 401, msg: `UNAUTHENTICATED request using ${fakeSecret}` },
      { status: 403, msg: `PERMISSION_DENIED for ${fakeSecret}` },
    ]) {
      await assert.rejects(
        () =>
          generateInvoiceExplanation(SAMPLE_INVOICE, SAMPLE_PO, {
            callModel: async () => {
              const err = new Error(sample.msg) as Error & { status?: number };
              err.name = "ApiError";
              err.status = sample.status;
              throw err;
            },
          }),
        (err: unknown) =>
          err instanceof AiExplainerError &&
          err.code === "AI_AUTH_ERROR" &&
          err.httpStatus === 502 &&
          !err.message.includes(fakeSecret)
      );
    }
  });

  it("maps network errors to AI_UPSTREAM_ERROR (502) without leaking secret text and extracts only safe metadata", async () => {
    const fakeSecret = "SUPER_SECRET_TOKEN_XYZ_12345";
    const networkErr = new TypeError(
      `fetch failed while sending ${fakeSecret}`
    ) as TypeError & { cause?: { code?: string } };
    networkErr.cause = { code: "ECONNRESET" };

    const meta = extractSafeUpstreamMetadata(networkErr);
    assert.deepEqual(meta, {
      upstreamStatus: "unknown",
      providerCode: "ECONNRESET",
      errorName: "TypeError",
    });
    assert.equal(JSON.stringify(meta).includes(fakeSecret), false);

    await assert.rejects(
      () =>
        generateInvoiceExplanation(SAMPLE_INVOICE, SAMPLE_PO, {
          callModel: async () => {
            throw networkErr;
          },
        }),
      (err: unknown) =>
        err instanceof AiExplainerError &&
        err.code === "AI_UPSTREAM_ERROR" &&
        err.httpStatus === 502 &&
        !err.message.includes(fakeSecret)
    );
  });

  it("maps slow model responses to AI_TIMEOUT (504)", async () => {
    await assert.rejects(
      () =>
        generateInvoiceExplanation(SAMPLE_INVOICE, SAMPLE_PO, {
          timeoutMs: 25,
          callModel: () =>
            new Promise((resolve) => {
              setTimeout(() => resolve("{}"), 200);
            }),
        }),
      (err: unknown) =>
        err instanceof AiExplainerError &&
        err.code === "AI_TIMEOUT" &&
        err.httpStatus === 504
    );
  });

  it("returns structured advisory output from mocked Gemini call without mutating invoice", async () => {
    const snapshot = structuredClone(SAMPLE_INVOICE);
    const result = await generateInvoiceExplanation(SAMPLE_INVOICE, SAMPLE_PO, {
      model: "gemini-3.5-flash-lite",
      callModel: async () =>
        JSON.stringify({
          summary:
            "Invoice INV-2026-0502 scored 85 (High Risk) because the vendor is on the watchlist, the invoice exceeds PO-88502 by 37.1%, and the payment window is only 4 days.",
          suggestions: [
            "Verify written approval for the $13,000 PO-88502 overage with Engineering leadership.",
            "Review the active compliance watchlist alert for Summit Cloud Services Inc.",
            "Confirm whether the 4-day accelerated due date is contractually required.",
          ],
        }),
    });

    assert.equal(result.model, "gemini-3.5-flash-lite");
    assert.equal(result.suggestions.length, 3);
    assert.deepEqual(SAMPLE_INVOICE, snapshot);
  });

  it("strips extra AI fields so AI output cannot inject or alter deterministic decisions", async () => {
    const snapshot = structuredClone(SAMPLE_INVOICE);
    const result = await generateInvoiceExplanation(SAMPLE_INVOICE, SAMPLE_PO, {
      model: "gemini-3.5-flash-lite",
      callModel: async () =>
        JSON.stringify({
          summary:
            "This invoice triggered multiple risk indicators including a PO variance, watchlist status, and accelerated payment window.",
          suggestions: [
            "Confirm the PO-88502 variance with the Engineering budget owner.",
            "Verify watchlist review notes with compliance before payment.",
          ],
          // Attempted override fields that must be stripped by schema validation
          riskScore: 10,
          riskLevel: "low",
          recommendation: "recommend_standard_approval",
          status: "approved",
        }),
    });

    assert.deepEqual(Object.keys(result).sort(), [
      "model",
      "suggestions",
      "summary",
    ]);
    assert.equal("riskScore" in result, false);
    assert.equal("riskLevel" in result, false);
    assert.equal("recommendation" in result, false);
    assert.equal("status" in result, false);
    assert.deepEqual(SAMPLE_INVOICE, snapshot);
  });
});
