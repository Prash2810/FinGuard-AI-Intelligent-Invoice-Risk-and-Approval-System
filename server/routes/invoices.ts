import { Router } from "express";
import type { Request, Response } from "express";
import {
  AiExplainerError,
  generateInvoiceExplanation,
} from "../aiExplainer.ts";
import type {
  AiExplanationOutput,
  ExplainableInvoice,
  MatchedPoContext,
} from "../aiExplainer.ts";
import { checkDatabaseHealth, pool } from "../db.ts";
import { evaluateInvoiceRisk } from "../riskEngine.ts";
import type { ReferencePurchaseOrder } from "../riskEngine.ts";
import { createInvoiceSchema } from "../validation.ts";

interface InvoiceDbRow {
  id: number;
  invoice_number: string;
  vendor_name: string;
  amount: string;
  po_number: string | null;
  invoice_date: string;
  due_date: string;
  vendor_status: string;
  department: string;
  risk_score: number;
  risk_level: "low" | "medium" | "high";
  risk_reasons: string[];
  recommendation: string;
  status: string;
  po_match_status: string;
  is_duplicate: boolean;
  is_demo: boolean;
  ai_summary: string | null;
  ai_suggestions: string[] | null;
  ai_model: string | null;
  ai_generated_at: string | null;
  created_at: string;
}

function serializeInvoice(row: InvoiceDbRow) {
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    vendorName: row.vendor_name,
    amount: Number(row.amount),
    poNumber: row.po_number,
    invoiceDate: row.invoice_date,
    dueDate: row.due_date,
    vendorStatus: row.vendor_status,
    department: row.department,
    riskScore: row.risk_score,
    riskLevel: row.risk_level,
    riskReasons: Array.isArray(row.risk_reasons) ? row.risk_reasons : [],
    recommendation: row.recommendation,
    status: row.status,
    poMatchStatus: row.po_match_status,
    isDuplicate: row.is_duplicate,
    isDemo: row.is_demo,
    aiSummary: row.ai_summary ?? null,
    aiSuggestions: Array.isArray(row.ai_suggestions) ? row.ai_suggestions : null,
    aiModel: row.ai_model ?? null,
    aiGeneratedAt: row.ai_generated_at ?? null,
    createdAt: row.created_at,
  };
}

const INVOICE_SELECT_COLUMNS = `
  id,
  invoice_number,
  vendor_name,
  amount,
  po_number,
  TO_CHAR(invoice_date, 'YYYY-MM-DD') AS invoice_date,
  TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
  vendor_status,
  department,
  risk_score,
  risk_level,
  risk_reasons,
  recommendation,
  status,
  po_match_status,
  is_duplicate,
  is_demo,
  ai_summary,
  ai_suggestions,
  ai_model,
  ai_generated_at,
  created_at
`;

const ALLOWED_RISK_LEVELS = new Set(["low", "medium", "high"]);
const ALLOWED_STATUSES = new Set([
  "approved",
  "pending_approval",
  "in_review",
  "flagged",
  "rejected",
]);
const SORT_COLUMNS: Record<string, string> = {
  createdAt: "created_at",
  dueDate: "due_date",
  amount: "amount",
  riskScore: "risk_score",
};

export interface ApiRouterDeps {
  explainInvoice?: (
    invoice: ExplainableInvoice,
    purchaseOrder: MatchedPoContext | null
  ) => Promise<AiExplanationOutput>;
}

async function lookupPurchaseOrder(poNumber: string | null) {
  if (!poNumber) return null;
  const poRes = await pool.query(
    `SELECT po_number, vendor_name, authorized_amount, department, status
     FROM purchase_orders
     WHERE LOWER(po_number) = LOWER($1)
     LIMIT 1`,
    [poNumber]
  );
  if (poRes.rows.length === 0) return null;
  const row = poRes.rows[0];
  return {
    poNumber: String(row.po_number),
    vendorName: String(row.vendor_name),
    authorizedAmount: Number(row.authorized_amount),
    department: String(row.department),
    status: String(row.status),
  };
}

export function createApiRouter(deps: ApiRouterDeps = {}) {
  const router = Router();
  const explainInvoice =
    deps.explainInvoice ??
    ((invoice: ExplainableInvoice, po: MatchedPoContext | null) =>
      generateInvoiceExplanation(invoice, po));

  // GET /api/health
  router.get("/health", async (_req: Request, res: Response) => {
    try {
      const dbOk = await checkDatabaseHealth();
      res.json({
        status: dbOk ? "ok" : "degraded",
        database: dbOk ? "connected" : "unreachable",
        stage: "stage-3-deterministic-plus-advisory-ai",
        aiConfigured: Boolean(
          process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()
        ),
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Health check failed:", error);
      res.status(503).json({
        status: "error",
        database: "disconnected",
        error: "Database health check failed.",
        timestamp: new Date().toISOString(),
      });
    }
  });

  // GET /api/purchase-orders
  router.get("/purchase-orders", async (_req: Request, res: Response) => {
    try {
      const result = await pool.query(
        `SELECT po_number, vendor_name, authorized_amount, department, status, is_demo
         FROM purchase_orders
         ORDER BY po_number ASC`
      );
      res.json({
        purchaseOrders: result.rows.map((r) => ({
          poNumber: r.po_number,
          vendorName: r.vendor_name,
          authorizedAmount: Number(r.authorized_amount),
          department: r.department,
          status: r.status,
          isDemo: r.is_demo,
        })),
      });
    } catch (error) {
      console.error("Failed to list purchase orders:", error);
      res.status(500).json({ error: "Failed to load purchase orders." });
    }
  });

  // GET /api/overview
  router.get("/overview", async (_req: Request, res: Response) => {
    try {
      const [kpiResult, distributionResult, recentResult] = await Promise.all([
        pool.query(`
          SELECT
            COUNT(*)::int AS total_invoices,
            COALESCE(SUM(amount), 0)::numeric AS total_value,
            COUNT(*) FILTER (WHERE status IN ('pending_approval', 'in_review'))::int AS pending_approval_count,
            COALESCE(SUM(amount) FILTER (WHERE status IN ('pending_approval', 'in_review')), 0)::numeric AS pending_approval_value,
            COUNT(*) FILTER (WHERE risk_level = 'high')::int AS high_risk_count,
            COALESCE(SUM(amount) FILTER (WHERE risk_level = 'high'), 0)::numeric AS high_risk_value,
            COUNT(*) FILTER (WHERE is_demo = TRUE)::int AS demo_count
          FROM invoices
        `),
        pool.query(`
          SELECT
            risk_level,
            COUNT(*)::int AS count,
            COALESCE(SUM(amount), 0)::numeric AS total_value
          FROM invoices
          GROUP BY risk_level
        `),
        pool.query<InvoiceDbRow>(`
          SELECT ${INVOICE_SELECT_COLUMNS}
          FROM invoices
          ORDER BY created_at DESC, id DESC
          LIMIT 6
        `),
      ]);

      const kpi = kpiResult.rows[0];
      const totalInvoices = Number(kpi.total_invoices) || 0;
      const totalValue = Number(kpi.total_value) || 0;
      const highRiskCount = Number(kpi.high_risk_count) || 0;

      const distMap = new Map<string, { count: number; totalValue: number }>();
      for (const row of distributionResult.rows) {
        distMap.set(row.risk_level, {
          count: Number(row.count),
          totalValue: Number(row.total_value),
        });
      }

      const bucketDefs = [
        {
          level: "low" as const,
          label: "Low Risk",
          description: "Verified vendors, PO-matched, standard payment terms",
        },
        {
          level: "medium" as const,
          label: "Medium Risk",
          description:
            "New vendors, minor variances, or secondary review needed",
        },
        {
          level: "high" as const,
          label: "High Risk",
          description:
            "Watchlist vendors, duplicates, large variances, or urgent anomalies",
        },
      ];

      const riskDistribution = bucketDefs.map((bucket) => {
        const entry = distMap.get(bucket.level) ?? { count: 0, totalValue: 0 };
        return {
          ...bucket,
          count: entry.count,
          percentage:
            totalInvoices > 0
              ? Math.round((entry.count / totalInvoices) * 100)
              : 0,
          totalValue: entry.totalValue,
        };
      });

      res.json({
        metrics: {
          totalInvoices,
          totalValue,
          averageValue: totalInvoices > 0 ? totalValue / totalInvoices : 0,
          pendingApprovalCount: Number(kpi.pending_approval_count) || 0,
          pendingApprovalValue: Number(kpi.pending_approval_value) || 0,
          highRiskCount,
          highRiskValue: Number(kpi.high_risk_value) || 0,
          highRiskShare:
            totalInvoices > 0
              ? Math.round((highRiskCount / totalInvoices) * 100)
              : 0,
          demoCount: Number(kpi.demo_count) || 0,
        },
        riskDistribution,
        recentInvoices: recentResult.rows.map(serializeInvoice),
      });
    } catch (error) {
      console.error("Failed to compute overview:", error);
      res.status(500).json({ error: "Failed to load overview metrics." });
    }
  });

  // GET /api/invoices
  router.get("/invoices", async (req: Request, res: Response) => {
    try {
      const conditions: string[] = [];
      const params: unknown[] = [];

      const search =
        typeof req.query.search === "string" ? req.query.search.trim() : "";
      if (search) {
        params.push(`%${search}%`);
        const idx = params.length;
        conditions.push(
          `(invoice_number ILIKE $${idx} OR vendor_name ILIKE $${idx} OR COALESCE(po_number, '') ILIKE $${idx} OR department ILIKE $${idx})`
        );
      }

      const riskLevel =
        typeof req.query.riskLevel === "string" ? req.query.riskLevel : "";
      if (riskLevel && riskLevel !== "all") {
        if (!ALLOWED_RISK_LEVELS.has(riskLevel)) {
          res.status(400).json({ error: "Invalid riskLevel filter." });
          return;
        }
        params.push(riskLevel);
        conditions.push(`risk_level = $${params.length}`);
      }

      const status =
        typeof req.query.status === "string" ? req.query.status : "";
      if (status && status !== "all") {
        if (!ALLOWED_STATUSES.has(status)) {
          res.status(400).json({ error: "Invalid status filter." });
          return;
        }
        params.push(status);
        conditions.push(`status = $${params.length}`);
      }

      const sortByRaw =
        typeof req.query.sortBy === "string" ? req.query.sortBy : "createdAt";
      const sortColumn = SORT_COLUMNS[sortByRaw] ?? "created_at";
      const sortDir = req.query.sortDir === "asc" ? "ASC" : "DESC";

      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const query = `
        SELECT ${INVOICE_SELECT_COLUMNS}
        FROM invoices
        ${whereClause}
        ORDER BY ${sortColumn} ${sortDir}, id DESC
      `;

      const result = await pool.query<InvoiceDbRow>(query, params);
      res.json({
        invoices: result.rows.map(serializeInvoice),
        total: result.rows.length,
      });
    } catch (error) {
      console.error("Failed to list invoices:", error);
      res.status(500).json({ error: "Failed to load invoices." });
    }
  });

  // GET /api/invoices/:id
  router.get("/invoices/:id", async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid invoice ID." });
      return;
    }

    try {
      const result = await pool.query<InvoiceDbRow>(
        `SELECT ${INVOICE_SELECT_COLUMNS} FROM invoices WHERE id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: "Invoice not found." });
        return;
      }

      const invoice = serializeInvoice(result.rows[0]);
      const purchaseOrder = await lookupPurchaseOrder(invoice.poNumber);

      res.json({ invoice, purchaseOrder });
    } catch (error) {
      console.error("Failed to fetch invoice detail:", error);
      res.status(500).json({ error: "Failed to load invoice details." });
    }
  });

  // POST /api/invoices (strictly deterministic — never calls Gemini automatically)
  router.post("/invoices", async (req: Request, res: Response) => {
    const parsed = createInvoiceSchema.safeParse(req.body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] ? String(issue.path[0]) : "form";
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      res.status(400).json({
        error: "Validation failed. Please review the highlighted fields.",
        fieldErrors,
      });
      return;
    }

    const input = parsed.data;

    try {
      const dupRes = await pool.query(
        `SELECT id, invoice_number, vendor_name
         FROM invoices
         WHERE LOWER(invoice_number) = LOWER($1)
         ORDER BY id ASC
         LIMIT 1`,
        [input.invoiceNumber]
      );
      const duplicateMatch =
        dupRes.rows.length > 0
          ? {
              id: Number(dupRes.rows[0].id),
              invoiceNumber: String(dupRes.rows[0].invoice_number),
              vendorName: String(dupRes.rows[0].vendor_name),
            }
          : null;

      let purchaseOrder: ReferencePurchaseOrder | null = null;
      if (input.poNumber) {
        const po = await lookupPurchaseOrder(input.poNumber);
        if (po) {
          purchaseOrder = {
            poNumber: po.poNumber,
            vendorName: po.vendorName,
            authorizedAmount: po.authorizedAmount,
            department: po.department,
          };
        }
      }

      const evaluation = evaluateInvoiceRisk(input, {
        duplicateMatch,
        purchaseOrder,
      });

      const insertRes = await pool.query<InvoiceDbRow>(
        `INSERT INTO invoices (
          invoice_number,
          vendor_name,
          amount,
          po_number,
          invoice_date,
          due_date,
          vendor_status,
          department,
          risk_score,
          risk_level,
          risk_reasons,
          recommendation,
          status,
          po_match_status,
          is_duplicate,
          is_demo
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14, $15, FALSE)
        RETURNING ${INVOICE_SELECT_COLUMNS}`,
        [
          input.invoiceNumber,
          input.vendorName,
          input.amount,
          input.poNumber,
          input.invoiceDate,
          input.dueDate,
          input.vendorStatus,
          purchaseOrder?.department ?? input.department,
          evaluation.riskScore,
          evaluation.riskLevel,
          JSON.stringify(evaluation.riskReasons),
          evaluation.recommendation,
          evaluation.initialStatus,
          evaluation.poMatchStatus,
          evaluation.isDuplicate,
        ]
      );

      const createdInvoice = serializeInvoice(insertRes.rows[0]);

      res.status(201).json({
        invoice: createdInvoice,
        purchaseOrder,
      });
    } catch (error) {
      console.error("Failed to create invoice:", error);
      res.status(500).json({
        error: "Failed to evaluate and save the invoice. Please try again.",
      });
    }
  });

  // POST /api/invoices/:id/explain (on-demand advisory AI explanation + PostgreSQL cache)
  router.post("/invoices/:id/explain", async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid invoice ID." });
      return;
    }

    const regenerate = Boolean(req.body?.regenerate === true);

    try {
      const result = await pool.query<InvoiceDbRow>(
        `SELECT ${INVOICE_SELECT_COLUMNS} FROM invoices WHERE id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: "Invoice not found." });
        return;
      }

      const invoice = serializeInvoice(result.rows[0]);

      // Return cached explanation unless regeneration was explicitly requested
      if (
        !regenerate &&
        invoice.aiSummary &&
        Array.isArray(invoice.aiSuggestions) &&
        invoice.aiSuggestions.length >= 2 &&
        invoice.aiModel &&
        invoice.aiGeneratedAt
      ) {
        res.json({
          explanation: {
            summary: invoice.aiSummary,
            suggestions: invoice.aiSuggestions,
            model: invoice.aiModel,
            generatedAt: invoice.aiGeneratedAt,
          },
          cached: true,
          invoice,
        });
        return;
      }

      const purchaseOrder = await lookupPurchaseOrder(invoice.poNumber);

      // Call Gemini (or injected mock); failures throw before any DB write
      const aiOutput = await explainInvoice(invoice, purchaseOrder);

      // Persist ONLY the 4 nullable AI cache columns — never touch deterministic columns
      const updateRes = await pool.query<InvoiceDbRow>(
        `UPDATE invoices
         SET
           ai_summary = $1,
           ai_suggestions = $2::jsonb,
           ai_model = $3,
           ai_generated_at = NOW()
         WHERE id = $4
         RETURNING ${INVOICE_SELECT_COLUMNS}`,
        [
          aiOutput.summary,
          JSON.stringify(aiOutput.suggestions),
          aiOutput.model,
          id,
        ]
      );

      const updatedInvoice = serializeInvoice(updateRes.rows[0]);

      res.json({
        explanation: {
          summary: updatedInvoice.aiSummary,
          suggestions: updatedInvoice.aiSuggestions,
          model: updatedInvoice.aiModel,
          generatedAt: updatedInvoice.aiGeneratedAt,
        },
        cached: false,
        invoice: updatedInvoice,
      });
    } catch (error) {
      if (error instanceof AiExplainerError) {
        console.warn(
          `AI explanation failed for invoice #${id} (${error.code})`
        );
        res.status(error.httpStatus).json({
          error: error.message,
          code: error.code,
        });
        return;
      }

      console.error(`Unexpected error explaining invoice #${id}:`, error);
      res.status(500).json({
        error:
          "Failed to generate AI explanation. Deterministic risk results remain unchanged.",
        code: "AI_UPSTREAM_ERROR",
      });
    }
  });

  return router;
}

export const apiRouter = createApiRouter();
