import { GoogleGenAI } from "@google/genai";
import { z } from "zod/v4";

/**
 * Verified accessible on the configured Google AI Studio free-tier key
 * (15 RPM, 250K TPM, 500 RPD). Override via GEMINI_MODEL env var if desired.
 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_AI_TIMEOUT_MS = 15_000;

export type AiErrorCode =
  | "AI_NOT_CONFIGURED"
  | "AI_AUTH_ERROR"
  | "AI_RATE_LIMITED"
  | "AI_TEMPORARILY_UNAVAILABLE"
  | "AI_TIMEOUT"
  | "AI_INVALID_RESPONSE"
  | "AI_UPSTREAM_ERROR";

export class AiExplainerError extends Error {
  code: AiErrorCode;
  httpStatus: number;

  constructor(code: AiErrorCode, httpStatus: number, message: string) {
    super(message);
    this.name = "AiExplainerError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export interface ExplainableInvoice {
  id: number;
  invoiceNumber: string;
  vendorName: string;
  amount: number;
  poNumber: string | null;
  invoiceDate: string;
  dueDate: string;
  vendorStatus: string;
  department: string;
  riskScore: number;
  riskLevel: string;
  riskReasons: string[];
  recommendation: string;
  status: string;
  poMatchStatus: string;
  isDuplicate: boolean;
}

export interface MatchedPoContext {
  poNumber: string;
  vendorName: string;
  authorizedAmount: number;
  department: string;
  status?: string;
}

export interface AiExplanationOutput {
  summary: string;
  suggestions: string[];
  model: string;
}

const aiResponseSchema = z.object({
  summary: z
    .string()
    .trim()
    .min(10, "AI summary was unexpectedly short.")
    .max(1500, "AI summary exceeded maximum length."),
  suggestions: z
    .array(z.string().trim().min(5).max(400))
    .min(2, "AI must provide at least 2 investigation suggestions.")
    .max(4, "AI must provide at most 4 investigation suggestions."),
});

export function resolveGeminiModel(envModel = process.env.GEMINI_MODEL): string {
  const trimmed = envModel?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_GEMINI_MODEL;
}

export function buildExplanationPrompt(
  invoice: ExplainableInvoice,
  purchaseOrder: MatchedPoContext | null
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = [
    "You are an advisory financial risk analyst assistant for FinGuard AI.",
    "STRICT AUTHORITY RULE: The deterministic riskScore, riskLevel, riskReasons, status, and recommendation provided in the input are FINAL and AUTHORITATIVE.",
    "You MUST NOT change, override, recalculate, question, or contradict the deterministic riskScore, riskLevel, riskReasons, status, or recommendation.",
    "TONE AND EVIDENCE RULE: Use neutral, objective, evidence-based language.",
    "Describe observed risk indicators and policy exceptions factually (for example, 'multiple risk indicators' or the specific observed variance) without asserting misconduct, fraud, violations, or wrongdoing unless the supplied data explicitly establishes that fact.",
    "Explain ONLY the supplied deterministic risk reasons and input fields; never invent facts, speculate about intent, or introduce unstated findings.",
    "Your output is strictly advisory: write a concise plain-English explanation of why the deterministic rules produced this outcome, plus 2 to 4 practical, specific verification steps for the finance reviewer.",
    'Return ONLY valid JSON matching this exact shape: {"summary": string, "suggestions": string[]}.',
    "Do not include markdown formatting or extra keys.",
  ].join(" ");

  const contextPayload = {
    invoice: {
      invoiceNumber: invoice.invoiceNumber,
      vendorName: invoice.vendorName,
      amountUsd: invoice.amount,
      poNumber: invoice.poNumber,
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate,
      vendorStatus: invoice.vendorStatus,
      department: invoice.department,
    },
    matchedPurchaseOrder: purchaseOrder
      ? {
          poNumber: purchaseOrder.poNumber,
          vendorName: purchaseOrder.vendorName,
          authorizedAmountUsd: purchaseOrder.authorizedAmount,
          department: purchaseOrder.department,
        }
      : null,
    authoritativeDeterministicEvaluation: {
      riskScore: invoice.riskScore,
      riskLevel: invoice.riskLevel,
      recommendation: invoice.recommendation,
      status: invoice.status,
      poMatchStatus: invoice.poMatchStatus,
      isDuplicate: invoice.isDuplicate,
      riskReasons: invoice.riskReasons,
    },
  };

  const userPrompt = `Explain this already-evaluated invoice and suggest 2 to 4 concrete verification steps for the reviewer.\n\n${JSON.stringify(contextPayload, null, 2)}`;

  return { systemInstruction, userPrompt };
}

export function parseExplanationJson(rawText: string | undefined): {
  summary: string;
  suggestions: string[];
} {
  if (!rawText || !rawText.trim()) {
    throw new AiExplainerError(
      "AI_INVALID_RESPONSE",
      502,
      "The AI service returned an empty response. Deterministic risk results remain unchanged."
    );
  }

  let cleaned = rawText.trim();
  // Strip optional markdown JSON fences if the model included them
  const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new AiExplainerError(
      "AI_INVALID_RESPONSE",
      502,
      "The AI service returned malformed JSON. Deterministic risk results remain unchanged."
    );
  }

  const validated = aiResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AiExplainerError(
      "AI_INVALID_RESPONSE",
      502,
      "The AI service returned an unexpected response structure. Deterministic risk results remain unchanged."
    );
  }

  return validated.data;
}

const SAFE_PROVIDER_CODES = [
  "API_KEY_INVALID",
  "UNAUTHENTICATED",
  "PERMISSION_DENIED",
  "RESOURCE_EXHAUSTED",
  "UNAVAILABLE",
  "DEADLINE_EXCEEDED",
  "INVALID_ARGUMENT",
  "NOT_FOUND",
  "INTERNAL",
  "ABORT_ERR",
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "ENOTFOUND",
] as const;

export interface SafeUpstreamMetadata {
  upstreamStatus: number | "unknown";
  providerCode: string;
  errorName: string;
}

export function extractSafeUpstreamMetadata(error: unknown): SafeUpstreamMetadata {
  const errObj = error as {
    status?: unknown;
    code?: unknown;
    name?: unknown;
    message?: unknown;
    cause?: { code?: unknown; name?: unknown };
  };

  const upstreamStatus =
    typeof errObj?.status === "number" && Number.isInteger(errObj.status)
      ? errObj.status
      : "unknown";

  const rawName =
    typeof errObj?.name === "string" && /^[A-Za-z0-9_.-]{1,40}$/.test(errObj.name)
      ? errObj.name
      : "Error";

  const rawCodeCandidate =
    typeof errObj?.code === "string" || typeof errObj?.code === "number"
      ? String(errObj.code)
      : typeof errObj?.cause?.code === "string"
        ? errObj.cause.code
        : "";

  const messageText = typeof errObj?.message === "string" ? errObj.message : "";

  let providerCode = "unknown";
  if (/^[A-Z0-9_]{2,40}$/.test(rawCodeCandidate)) {
    providerCode = rawCodeCandidate;
  } else {
    for (const known of SAFE_PROVIDER_CODES) {
      if (messageText.includes(known)) {
        providerCode = known;
        break;
      }
    }
  }

  return {
    upstreamStatus,
    providerCode,
    errorName: rawName,
  };
}

function classifyUpstreamError(error: unknown): AiExplainerError {
  if (error instanceof AiExplainerError) {
    return error;
  }

  const errObj = error as {
    status?: number;
    code?: number | string;
    message?: string;
    cause?: { code?: string };
  };
  const status = typeof errObj?.status === "number" ? errObj.status : undefined;
  const message = typeof errObj?.message === "string" ? errObj.message : "";
  const meta = extractSafeUpstreamMetadata(error);

  let classified: AiExplainerError;

  if (
    status === 429 ||
    /\b429\b|RESOURCE_EXHAUSTED|rate.?limit|quota/i.test(message)
  ) {
    classified = new AiExplainerError(
      "AI_RATE_LIMITED",
      429,
      "Gemini free-tier rate limit reached. Please wait a minute and try again; deterministic risk results are unaffected."
    );
  } else if (
    errObj?.code === "ABORT_ERR" ||
    errObj?.cause?.code === "ETIMEDOUT" ||
    /timeout|timed out|aborted|DEADLINE_EXCEEDED/i.test(message)
  ) {
    classified = new AiExplainerError(
      "AI_TIMEOUT",
      504,
      "The AI explanation request timed out. Please try again; deterministic risk results are unaffected."
    );
  } else if (
    status === 503 ||
    /\b503\b|UNAVAILABLE|overloaded|high demand|temporarily unavailable/i.test(
      message
    )
  ) {
    classified = new AiExplainerError(
      "AI_TEMPORARILY_UNAVAILABLE",
      503,
      "Google Gemini is temporarily busy or unavailable. Please try again in a moment; deterministic risk results remain authoritative and unaffected."
    );
  } else if (
    status === 401 ||
    status === 403 ||
    (status === 400 &&
      /API_KEY_INVALID|API key|PERMISSION_DENIED|UNAUTHENTICATED|unauthorized|forbidden|invalid.*key/i.test(
        message
      )) ||
    /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|UNAUTHENTICATED/i.test(
      message
    )
  ) {
    classified = new AiExplainerError(
      "AI_AUTH_ERROR",
      502,
      "AI service authentication or configuration error on the server. Deterministic risk results remain authoritative and unaffected."
    );
  } else {
    classified = new AiExplainerError(
      "AI_UPSTREAM_ERROR",
      502,
      "Unable to generate an AI explanation right now. Deterministic risk results remain authoritative and unaffected."
    );
  }

  // Log only safe metadata — never API keys, headers, prompts, or raw provider bodies
  console.warn(
    `[FinGuard AI] Upstream Gemini error classified as ${classified.code} (httpStatus=${classified.httpStatus}, upstreamStatus=${meta.upstreamStatus}, providerCode=${meta.providerCode}, errorName=${meta.errorName})`
  );

  return classified;
}

export interface GenerateExplanationOptions {
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
  /** Optional injection hook for quota-free unit tests. */
  callModel?: (params: {
    model: string;
    systemInstruction: string;
    userPrompt: string;
  }) => Promise<string | undefined>;
}

export async function generateInvoiceExplanation(
  invoice: ExplainableInvoice,
  purchaseOrder: MatchedPoContext | null,
  options: GenerateExplanationOptions = {}
): Promise<AiExplanationOutput> {
  const model = options.model ?? resolveGeminiModel();
  const timeoutMs = options.timeoutMs ?? DEFAULT_AI_TIMEOUT_MS;
  const { systemInstruction, userPrompt } = buildExplanationPrompt(
    invoice,
    purchaseOrder
  );

  let rawText: string | undefined;

  if (options.callModel) {
    rawText = await runWithTimeout(
      options.callModel({ model, systemInstruction, userPrompt }),
      timeoutMs
    ).catch((err) => {
      throw classifyUpstreamError(err);
    });
  } else {
    const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      throw new AiExplainerError(
        "AI_NOT_CONFIGURED",
        503,
        "AI explanations are not configured on the server (GEMINI_API_KEY is missing). Deterministic risk evaluation is still active."
      );
    }

    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
    rawText = await runWithTimeout(
      ai.models
        .generateContent({
          model,
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        })
        .then((res) => res.text),
      timeoutMs
    ).catch((err) => {
      throw classifyUpstreamError(err);
    });
  }

  const parsed = parseExplanationJson(rawText);
  return {
    summary: parsed.summary,
    suggestions: parsed.suggestions,
    model,
  };
}

function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(
        new AiExplainerError(
          "AI_TIMEOUT",
          504,
          "The AI explanation request timed out. Please try again; deterministic risk results are unaffected."
        )
      );
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}
