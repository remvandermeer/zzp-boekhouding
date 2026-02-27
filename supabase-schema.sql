-- ZZP Boekhouding Database Schema
-- Run this in Supabase SQL Editor (SQL Editor -> New Query)

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT,
  address TEXT,
  postal_code TEXT,
  city TEXT,
  phone TEXT,
  email TEXT,
  kvk_number TEXT,
  vat_number TEXT,
  iban TEXT,
  logo TEXT,
  website TEXT,
  payment_term_days INTEGER DEFAULT 14,
  tagline TEXT,
  terms_and_conditions TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Clients table
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  postal_code TEXT,
  city TEXT,
  kvk_number TEXT,
  vat_number TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number TEXT NOT NULL,
  client_id UUID REFERENCES clients(id),
  client TEXT NOT NULL,
  subject TEXT,
  description TEXT,
  amount DECIMAL(10,2) NOT NULL,
  vat_rate INTEGER DEFAULT 21,
  vat_amount DECIMAL(10,2),
  total DECIMAL(10,2) NOT NULL,
  date DATE NOT NULL,
  due_date DATE,
  paid BOOLEAN DEFAULT FALSE,
  lines JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description TEXT NOT NULL,
  category TEXT,
  amount DECIMAL(10,2) NOT NULL,
  vat_rate INTEGER DEFAULT 21,
  vat_amount DECIMAL(10,2),
  total DECIMAL(10,2) NOT NULL,
  date DATE NOT NULL,
  receipt TEXT,
  receipt_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Time entries table
CREATE TABLE IF NOT EXISTS time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id),
  client_name TEXT,
  project_id UUID,
  project_name TEXT,
  description TEXT,
  date DATE NOT NULL,
  hours DECIMAL(5,2) NOT NULL,
  hourly_rate DECIMAL(10,2),
  total DECIMAL(10,2),
  invoiced BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  client_id UUID REFERENCES clients(id),
  client_name TEXT,
  description TEXT,
  hourly_rate DECIMAL(10,2),
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quotes table
CREATE TABLE IF NOT EXISTS quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number TEXT NOT NULL,
  client_id UUID REFERENCES clients(id),
  client TEXT NOT NULL,
  subject TEXT,
  lines JSONB,
  amount DECIMAL(10,2),
  vat_amount DECIMAL(10,2),
  total DECIMAL(10,2),
  date DATE NOT NULL,
  valid_until DATE,
  status TEXT DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tax assessments table
CREATE TABLE IF NOT EXISTS tax_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year INTEGER NOT NULL,
  type TEXT NOT NULL,
  category TEXT DEFAULT 'inkomstenbelasting',
  is_refund BOOLEAN DEFAULT FALSE,
  is_recalculation BOOLEAN DEFAULT FALSE,
  assessment_number TEXT,
  date_issued DATE,
  total_amount DECIMAL(10,2),
  income_tax DECIMAL(10,2),
  social_premiums DECIMAL(10,2),
  health_insurance_contribution DECIMAL(10,2) DEFAULT 0,
  tax_credits DECIMAL(10,2),
  estimated_profit DECIMAL(10,2),
  due_date DATE,
  paid_amount DECIMAL(10,2) DEFAULT 0,
  status TEXT DEFAULT 'open',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mileage entries table
CREATE TABLE IF NOT EXISTS mileage_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  client_id UUID REFERENCES clients(id),
  client_name TEXT,
  destination TEXT,
  purpose TEXT,
  kilometers DECIMAL(10,2),
  rate_per_km DECIMAL(5,2) DEFAULT 0.23,
  total DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Recurring invoices table
CREATE TABLE IF NOT EXISTS recurring_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES clients(id),
  client TEXT NOT NULL,
  subject TEXT,
  lines JSONB,
  amount DECIMAL(10,2),
  vat_amount DECIMAL(10,2),
  total DECIMAL(10,2),
  frequency TEXT DEFAULT 'monthly',
  next_date DATE,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (but allow all for now - no auth)
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE mileage_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_invoices ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations (no auth required for now)
CREATE POLICY "Allow all" ON settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON clients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON invoices FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON expenses FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON time_entries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON projects FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON quotes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON tax_assessments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON mileage_entries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON recurring_invoices FOR ALL USING (true) WITH CHECK (true);

-- Lease contracts table (auto's)
CREATE TABLE IF NOT EXISTS lease_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_brand TEXT NOT NULL,
  vehicle_model TEXT NOT NULL,
  license_plate TEXT NOT NULL,
  monthly_amount DECIMAL(10,2) NOT NULL,
  vat_rate INTEGER DEFAULT 21,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  supplier TEXT,
  notes TEXT,
  active BOOLEAN DEFAULT TRUE,
  is_electric BOOLEAN DEFAULT FALSE,
  catalog_value DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE lease_contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON lease_contracts FOR ALL USING (true) WITH CHECK (true);

-- Documents table (bonnen en facturen)
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'bon' or 'factuur'
  file_data TEXT, -- base64 encoded file
  file_type TEXT, -- 'image/jpeg', 'application/pdf', etc.
  date DATE NOT NULL,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  linked_expense_id UUID REFERENCES expenses(id),
  linked_invoice_id UUID REFERENCES invoices(id),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON documents FOR ALL USING (true) WITH CHECK (true);

-- Bank transactions table
CREATE TABLE IF NOT EXISTS bank_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  description TEXT,
  amount DECIMAL(10,2) NOT NULL,
  counterparty TEXT,
  type TEXT DEFAULT 'expense',
  matched BOOLEAN DEFAULT FALSE,
  matched_to_id UUID,
  matched_to_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON bank_transactions FOR ALL USING (true) WITH CHECK (true);

-- Insert default settings row
INSERT INTO settings (company_name, address, postal_code, city, phone, email, kvk_number, vat_number, iban, website, tagline)
VALUES ('REMMAC', 'Dorpsdijk 15', '4156AK', 'Rumpt', '0682454210', 'remmac@me.com', '27352161', 'NL002115801B31', 'NL51INGB0005578930', 'www.remmac.nl', 'content creator');
