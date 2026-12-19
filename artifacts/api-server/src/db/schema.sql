-- FinGuard AI (Stage 2 & Stage 3) PostgreSQL Schema
-- Safe to run repeatedly (IF NOT EXISTS). Never run automatically at app startup.
-- Ownership intentionally remains on the default database role (neondb_owner).

CREATE TABLE IF NOT EXISTS purchase_orders (
  po_number VARCHAR(64) PRIMARY KEY,
  vendor_name VARCHAR(255) NOT NULL,
  authorized_amount NUMERIC(14, 2) NOT NULL CHECK (authorized_amount > 0),
  department VARCHAR(100) NOT NULL DEFAULT 'General',
  status VARCHAR(32) NOT NULL DEFAULT 'open',
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY,
  invoice_number VARCHAR(64) NOT NULL,
  vendor_name VARCHAR(255) NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  po_number VARCHAR(64),
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  vendor_status VARCHAR(32) NOT NULL CHECK (vendor_status IN ('verified', 'new_vendor', 'under_review', 'watchlist')),
  department VARCHAR(100) NOT NULL DEFAULT 'Accounts Payable',
  risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  risk_level VARCHAR(16) NOT NULL CHECK (risk_level IN ('low', 'medium', 'high')),
  risk_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendation VARCHAR(40) NOT NULL CHECK (recommendation IN ('recommend_standard_approval', 'recommend_manager_review', 'recommend_escalate_hold')),
  status VARCHAR(32) NOT NULL CHECK (status IN ('approved', 'pending_approval', 'in_review', 'flagged', 'rejected')),
  po_match_status VARCHAR(32) NOT NULL DEFAULT 'not_provided' CHECK (po_match_status IN ('matched', 'amount_mismatch', 'vendor_mismatch', 'not_found', 'not_provided')),
  is_duplicate BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  ai_summary TEXT,
  ai_suggestions JSONB,
  ai_model VARCHAR(100),
  ai_generated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Non-destructive Stage 3 column additions for existing databases
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS ai_summary TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS ai_suggestions JSONB;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS ai_model VARCHAR(100);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS ai_generated_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_invoices_lower_number ON invoices (LOWER(invoice_number));
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices (created_at DESC);
