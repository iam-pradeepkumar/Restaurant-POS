-- ==============================================================================
-- Vaa Nanba Restaurant POS - Supabase Database Schema & Migration (Idempotent)
-- ==============================================================================
-- Non-destructive migration: Preserves all existing rows, adds versioning,
-- updated_at triggers, soft-deletes, dedicated reporting columns, and enables RLS
-- with ZERO public policies (backend service-role access only).
-- ==============================================================================

-- 1. Helper function for auto-updating updated_at timestamp
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Base tables creation (if not exists)
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS bills (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS tables (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS stock (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS menu (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS staff (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS settings (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS expenses (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS cancellations (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS consumptions (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS restock_records (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS activities (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb);

-- 3. Non-destructive ALTER to add versioning, timestamps, and soft-delete columns
DO $$
DECLARE
  tbl TEXT;
  tbls TEXT[] := ARRAY[
    'orders', 'bills', 'tables', 'payments', 'stock', 'menu', 
    'staff', 'settings', 'expenses', 'cancellations', 'consumptions', 
    'restock_records', 'activities'
  ];
BEGIN
  FOREACH tbl IN ARRAY tbls LOOP
    -- Add version column
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;', tbl);
    -- Add updated_at column
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();', tbl);
    -- Add deleted_at column (for soft deletes)
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;', tbl);
    
    -- Create indexes on updated_at and deleted_at for fast delta queries
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I(updated_at);', 'idx_' || tbl || '_updated_at', tbl);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I(deleted_at);', 'idx_' || tbl || '_deleted_at', tbl);

    -- Attach auto-update trigger on updated_at
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I;', 'trg_' || tbl || '_updated_at', tbl);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();', 'trg_' || tbl || '_updated_at', tbl);

    -- Enable Row Level Security (RLS)
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);

    -- Drop any existing public / permissive policies to resolve security advisories
    EXECUTE format('DROP POLICY IF EXISTS "Allow all access on %I" ON %I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Allow public read on %I" ON %I;', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Allow public write on %I" ON %I;', tbl, tbl);
  END LOOP;
END $$;

-- 4. Add structured columns for money-critical tables for financial reporting & analytics
-- Orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS table_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS status TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12,2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

-- Bills table
ALTER TABLE bills ADD COLUMN IF NOT EXISTS bill_number TEXT;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS table_id TEXT;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS status TEXT;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS subtotal NUMERIC(12,2) DEFAULT 0;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(12,2) DEFAULT 0;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12,2) DEFAULT 0;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12,2) DEFAULT 0;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_bills_status ON bills(status);
CREATE INDEX IF NOT EXISTS idx_bills_created_at ON bills(created_at);

-- Payments table
ALTER TABLE payments ADD COLUMN IF NOT EXISTS bill_id TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS payment_mode TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS amount NUMERIC(12,2) DEFAULT 0;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_payments_bill_id ON payments(bill_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);

-- 5. Safe type cast helper functions (cannot fail the migration on bad/missing data)
CREATE OR REPLACE FUNCTION safe_cast_numeric(val text, fallback numeric DEFAULT 0)
RETURNS numeric AS $$
BEGIN
  IF val IS NULL OR val !~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    RETURN fallback;
  END IF;
  RETURN val::numeric;
EXCEPTION WHEN OTHERS THEN
  RETURN fallback;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION safe_cast_timestamptz(val text, fallback timestamptz DEFAULT NOW())
RETURNS timestamptz AS $$
BEGIN
  IF val IS NULL OR val !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN
    RETURN fallback;
  END IF;
  RETURN val::timestamptz;
EXCEPTION WHEN OTHERS THEN
  RETURN fallback;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION extract_bill_timestamp(bill_id text, fallback timestamptz DEFAULT NOW())
RETURNS timestamptz AS $$
DECLARE
  ts_text text;
BEGIN
  IF bill_id ~ '^bill-[0-9]{10,13}' THEN
    ts_text := substring(bill_id from '^bill-([0-9]{10,13})');
    RETURN to_timestamp(ts_text::numeric / 1000.0);
  END IF;
  RETURN fallback;
EXCEPTION WHEN OTHERS THEN
  RETURN fallback;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 6. Unconditional backfill of structured columns from data JSONB
-- Overwrites default column values with genuine JSON properties; safe to run repeatedly.

-- Orders backfill (JSON fields: orderNumber, tableId, status, total/totalAmount, createdAt)
UPDATE orders SET
  order_number = COALESCE(data->>'orderNumber', order_number),
  table_id     = COALESCE(data->>'tableId', table_id),
  status       = COALESCE(data->>'status', status),
  total_amount = safe_cast_numeric(COALESCE(data->>'total', data->>'totalAmount'), total_amount),
  created_at   = safe_cast_timestamptz(data->>'createdAt', created_at);

-- Bills backfill (JSON fields: billNumber, tableId, status, subtotal, taxAmount, discountAmount, total/totalAmount, createdAt/paidAt, id timestamp)
UPDATE bills SET
  bill_number     = COALESCE(data->>'billNumber', bill_number),
  table_id        = COALESCE(data->>'tableId', table_id),
  status          = COALESCE(data->>'status', status),
  subtotal        = safe_cast_numeric(data->>'subtotal', subtotal),
  tax_amount      = safe_cast_numeric(data->>'taxAmount', tax_amount),
  discount_amount = safe_cast_numeric(data->>'discountAmount', discount_amount),
  total_amount    = safe_cast_numeric(COALESCE(data->>'total', data->>'totalAmount'), total_amount),
  created_at      = CASE
                      WHEN data->>'createdAt' IS NOT NULL THEN safe_cast_timestamptz(data->>'createdAt', created_at)
                      WHEN data->>'paidAt' IS NOT NULL THEN safe_cast_timestamptz(data->>'paidAt', created_at)
                      ELSE extract_bill_timestamp(id, created_at)
                    END;

-- Ensure data.createdAt is populated in JSONB for bills that only had id timestamp
UPDATE bills SET
  data = jsonb_set(
    data,
    '{createdAt}',
    to_jsonb(to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
  )
WHERE (data->>'createdAt') IS NULL;

-- Ensure data.paidAt is populated in JSONB for settled bills
UPDATE bills SET
  data = jsonb_set(
    data,
    '{paidAt}',
    data->'createdAt'
  )
WHERE status = 'Paid' AND (data->>'paidAt') IS NULL AND (data->>'createdAt') IS NOT NULL;

-- Payments backfill (JSON fields: billId, paymentMode/mode, amount, timestamp/createdAt)
UPDATE payments SET
  bill_id      = COALESCE(data->>'billId', bill_id),
  payment_mode = COALESCE(data->>'paymentMode', data->>'mode', payment_mode),
  amount       = safe_cast_numeric(data->>'amount', amount),
  created_at   = safe_cast_timestamptz(COALESCE(data->>'timestamp', data->>'createdAt'), created_at);
