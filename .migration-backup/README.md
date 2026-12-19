# FinGuard AI — Intelligent Invoice Risk & Approval System

FinGuard AI is a full-stack Accounts Payable invoice intake, deterministic risk-scoring, and advisory review application. It evaluates submitted invoices against transparent server-side financial risk rules, persists records and reference purchase orders in PostgreSQL, and provides on-demand, cached plain-English explanations and verification steps powered by Google Gemini.

---

## Architecture Overview (Three-Stage Design)

1. **Stage 1 — Frontend Workspace (React 19, TypeScript, Vite 6, Tailwind CSS 4)**
   - Four-page single-page workspace (`src/`): **Overview**, **Submit Invoice**, **Invoice Register**, and **Admin Dashboard**.
   - Responsive layout with keyboard-accessible tables, shared `InvoiceDetailPanel`, and visually separated `AiExplanationPanel`.
2. **Stage 2 — Backend API, PostgreSQL Persistence & Deterministic Risk Engine (Express 5, `pg`, Zod)**
   - Express server (`server/index.ts`, `server/routes/invoices.ts`) serving both the `/api/*` REST endpoints and Vite dev middleware (or static `dist/` in production).
   - Server-side Zod validation (`server/validation.ts`) rejects invalid amounts, invalid calendar dates, and due dates earlier than the invoice date before scoring.
   - Deterministic risk engine (`server/riskEngine.ts`) computes `riskScore` (0–100), `riskLevel` (`low`, `medium`, `high`), `riskReasons`, `recommendation`, `poMatchStatus`, and `isDuplicate` against PostgreSQL records and reference purchase orders.
3. **Stage 3 — Server-Side Advisory AI Explanations (`@google/genai`)**
   - Isolated server-side explainer (`server/aiExplainer.ts`) calls Google Gemini strictly on demand via `POST /api/invoices/:id/explain` (never automatically on page load or during `POST /api/invoices`).
   - Returns structured JSON (`summary` plus 2–4 concrete verification suggestions), validates it with Zod, caches successful results in nullable PostgreSQL columns (`ai_summary`, `ai_suggestions`, `ai_model`, `ai_generated_at`), and logs only sanitized metadata on upstream errors.

---

## Authoritative Rules vs. Advisory AI

- **Deterministic risk scoring is authoritative:** `riskScore`, `riskLevel`, `riskReasons`, `status`, and `recommendation` are computed exclusively by `server/riskEngine.ts` using explicit rules (duplicate invoice detection, PO presence/vendor/amount variance, general amount thresholds, vendor compliance status, and payment-term/date checks).
- **Gemini output is strictly advisory:** The AI prompt instructs Gemini to use neutral, evidence-based language grounded solely in the supplied deterministic reasons without inventing facts or asserting misconduct. Schema validation strips any unexpected fields, and `POST /api/invoices/:id/explain` writes only the 4 nullable `ai_*` columns — never altering deterministic evaluation fields or storing partial/failed AI output.

---

## Key Pages & Features

- **Overview (`src/pages/OverviewPage.tsx`):** Live PostgreSQL KPIs (total invoices, total value, pending approval, high-risk exposure), risk distribution summary, filterable **Recent Invoices** table, and interactive row selection opening the shared `InvoiceDetailPanel`.
- **Submit Invoice (`src/pages/SubmitInvoicePage.tsx`):** Validated intake form with reference PO lookup, immediate deterministic risk evaluation on submit, and an optional on-demand **Generate AI Explanation** panel on the saved result card.
- **Invoice Register (`src/pages/InvoiceRegisterPage.tsx`):** Full persisted ledger with server-backed search, risk-level and status filters, sortable columns, and the shared `InvoiceDetailPanel` supporting cached AI display, **Generate AI Explanation**, and **Regenerate**.
- **Admin Dashboard (`src/pages/AdminDashboardPage.tsx`):** Read-only policy reference documenting active backend scoring bands, deterministic rule weights, vendor compliance classifications, and future-stage governance policies.

---

## Environment Variables

Configure these environment variables before starting the server (never commit secret values to Git):

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by `server/db.ts`, `db:schema`, and `db:seed`. |
| `GEMINI_API_KEY` | Yes (for AI) | Server-side Google AI Studio API key used exclusively inside `server/aiExplainer.ts`. |
| `GEMINI_MODEL` | No | Optional Gemini model override. Defaults to `gemini-3.5-flash-lite`. |
| `PORT` | No | HTTP server port. Defaults to `5000`. |

---

## Local Setup, Database, Build & Test Commands

All commands below match `package.json`:

```bash
# 1. Install dependencies
npm install

# 2. Apply idempotent PostgreSQL schema (safe to re-run; preserves existing data)
npm run db:schema

# 3. Seed demo purchase orders and sample invoices (idempotent; skips existing demo rows)
npm run db:seed

# 4. Run development server (Express API + Vite HMR on port 5000)
npm run dev
```

### Build, Production Start & Automated Tests

```bash
# TypeScript check + production Vite bundle
npm run build

# Run production server (serves built dist/ + /api/*)
npm start

# Run full quota-free automated test suite (node:test via tsx; mocked Gemini SDK)
npm test
```

---

## API Endpoints

- `GET /api/health` — Database connectivity and server-side AI configuration status (`aiConfigured` boolean).
- `GET /api/overview` — Aggregated KPIs, risk distribution buckets, and recent invoices.
- `GET /api/purchase-orders` — Reference purchase orders.
- `GET /api/invoices` — Filterable, sortable invoice list (`search`, `riskLevel`, `status`, `sortBy`, `sortDir`).
- `GET /api/invoices/:id` — Single invoice detail with matched reference PO and cached AI fields.
- `POST /api/invoices` — Validates, evaluates deterministic risk rules, and persists a new invoice (never triggers Gemini automatically).
- `POST /api/invoices/:id/explain` — Returns cached Gemini explanation from PostgreSQL or generates and caches a new one on demand (accepts `{ "regenerate": true }` to refresh).

---

## Project Structure

```text
server/
  index.ts                 # Express 5 + Vite middleware / static production server
  db.ts                    # PostgreSQL connection pool
  validation.ts            # Zod request validation schemas
  riskEngine.ts            # Deterministic invoice risk scoring rules
  aiExplainer.ts           # Server-side @google/genai explainer + sanitized error handling
  routes/invoices.ts       # /api/* REST endpoints
  db/
    schema.sql             # Idempotent PostgreSQL schema (purchase_orders, invoices + ai_* columns)
    applySchema.ts         # CLI runner for npm run db:schema
    seed.ts                # Idempotent demo data seeder for npm run db:seed
  __tests__/
    riskEngine.test.ts     # Deterministic risk engine unit tests
    validation.test.ts     # Zod schema validation unit tests
    aiExplainer.test.ts    # Quota-free mocked Gemini explainer unit tests
    api.test.ts            # API route, persistence, caching, and error-isolation tests
src/
  api/invoices.ts          # Frontend API client
  types/invoice.ts         # Shared TypeScript interfaces
  components/
    layout/AppShell.tsx    # Navigation shell and sidebar status card
    common/                # InvoiceDetailPanel, AiExplanationPanel, StatusBadge, skeletons
  pages/                   # OverviewPage, SubmitInvoicePage, InvoiceRegisterPage, AdminDashboardPage
```

---

## Current Scope & Limitations

- **No authentication or RBAC:** User login and role-based access enforcement (Finance Analyst, Finance Manager, Finance Controller) are not yet implemented and are planned for a future stage.
- **No approval or rejection execution:** Recommendations and initial statuses (`pending_approval`, `flagged`) are persisted, but approve/reject mutations and audit trails are out of scope for Stage 3.
- **Single-invoice PO comparison:** PO amount variance compares each submitted invoice individually against the reference PO's authorized amount rather than tracking cumulative spend across multiple invoices on the same PO.
- **Explicit schema management:** Database DDL is applied explicitly via `npm run db:schema` and is never run automatically on application startup.
