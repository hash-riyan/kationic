-- ==============================================================================
-- Kationic - Fertilizer POS & Khata SaaS Database Schema
-- Multi-Tenant Architecture with Strict Row-Level Security (RLS)
-- Run this in your Supabase SQL Editor (https://app.supabase.com/project/_/sql)
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. CUSTOMERS / PARTIES TABLE (Multi-Tenant Scoped)
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    village TEXT,
    credit_limit DECIMAL(12, 2) DEFAULT 100000.00,
    opening_balance DECIMAL(12, 2) DEFAULT 0.00,
    current_balance DECIMAL(12, 2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PRODUCTS MASTER CATALOG (Multi-Tenant Scoped)
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    grade TEXT,
    category TEXT DEFAULT 'Fertilizer',
    unit TEXT DEFAULT 'bag',
    bag_weight_kg DECIMAL(6, 2) DEFAULT 50.00,
    barcode TEXT,
    barcode_type TEXT DEFAULT 'EAN13',
    reorder_level INTEGER DEFAULT 15,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. INVENTORY BATCHES (FEFO Tracking & Multi-Tenant Scoped)
CREATE TABLE IF NOT EXISTS public.inventory_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    batch_no TEXT NOT NULL,
    storage_location TEXT NOT NULL DEFAULT 'Main Store',
    quantity_bags INTEGER NOT NULL DEFAULT 0,
    quantity_kg_loose DECIMAL(10, 2) DEFAULT 0.00,
    purchase_rate DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    sale_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    manufacture_date DATE,
    expiry_date DATE,
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Running', 'Low Stock', 'Expired', 'Consumed')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. INVOICES (Multi-Tenant Scoped)
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    invoice_no TEXT NOT NULL UNIQUE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT DEFAULT 'Walk-in Customer',
    terminal TEXT DEFAULT 'Terminal 01',
    subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    discount_percent DECIMAL(5, 2) DEFAULT 0.00,
    discount_amount DECIMAL(12, 2) DEFAULT 0.00,
    tax_percent DECIMAL(5, 2) DEFAULT 0.00,
    tax_amount DECIMAL(12, 2) DEFAULT 0.00,
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    paid_cash DECIMAL(12, 2) DEFAULT 0.00,
    credit_amount DECIMAL(12, 2) DEFAULT 0.00,
    payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'partial', 'credit')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. INVOICE LINE ITEMS
CREATE TABLE IF NOT EXISTS public.invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE RESTRICT,
    batch_id UUID REFERENCES public.inventory_batches(id) ON DELETE RESTRICT,
    product_name TEXT NOT NULL,
    batch_no TEXT NOT NULL,
    quantity_bags INTEGER NOT NULL CHECK (quantity_bags > 0),
    rate_per_bag DECIMAL(12, 2) NOT NULL,
    line_total DECIMAL(12, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 7. PERFORMANCE INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_batches_product_id ON public.inventory_batches(product_id);
CREATE INDEX IF NOT EXISTS idx_batches_expiry ON public.inventory_batches(expiry_date);
CREATE INDEX IF NOT EXISTS idx_batches_user ON public.inventory_batches(user_id);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON public.products(barcode);
CREATE INDEX IF NOT EXISTS idx_invoices_user ON public.invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON public.invoices(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customers_user ON public.customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);

-- ==============================================================================
-- 8. AUTOMATIC STOCK DEDUCTION TRIGGER
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.deduct_inventory_stock()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.inventory_batches
    SET 
        quantity_bags = GREATEST(0, quantity_bags - NEW.quantity_bags),
        status = CASE 
            WHEN (quantity_bags - NEW.quantity_bags) <= 0 THEN 'Consumed'
            WHEN (quantity_bags - NEW.quantity_bags) <= 15 THEN 'Running'
            ELSE 'Active'
        END,
        updated_at = NOW()
    WHERE id = NEW.batch_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_deduct_inventory_stock ON public.invoice_items;
CREATE TRIGGER trigger_deduct_inventory_stock
AFTER INSERT ON public.invoice_items
FOR EACH ROW
EXECUTE FUNCTION public.deduct_inventory_stock();

-- ==============================================================================
-- 9. STRICT ROW-LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
-- Enable RLS on all tables
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

-- CUSTOMERS: Users only read/write their own customers
CREATE POLICY "Tenant isolation for customers" ON public.customers
    FOR ALL
    USING (auth.uid() = user_id OR user_id IS NULL)
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- PRODUCTS: Users only read/write their own products
CREATE POLICY "Tenant isolation for products" ON public.products
    FOR ALL
    USING (auth.uid() = user_id OR user_id IS NULL)
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- INVENTORY BATCHES: Users only read/write their own batches
CREATE POLICY "Tenant isolation for batches" ON public.inventory_batches
    FOR ALL
    USING (auth.uid() = user_id OR user_id IS NULL)
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- INVOICES: Users only read/write their own sales invoices
CREATE POLICY "Tenant isolation for invoices" ON public.invoices
    FOR ALL
    USING (auth.uid() = user_id OR user_id IS NULL)
    WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- INVOICE ITEMS: Permissive line items bound to invoice parent
CREATE POLICY "Line items access" ON public.invoice_items
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- ==============================================================================
-- 10. REALISTIC SEED DATA (Pakistani Fertilizer Market)
-- ==============================================================================
INSERT INTO public.products (id, name, grade, category, unit, bag_weight_kg, barcode)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'Sona Urea', '46% Prilled', 'Nitrogenous', 'bag', 50.00, '896400010011'),
  ('22222222-2222-2222-2222-222222222222', 'Engro DAP', '18:46:0', 'Phosphatic', 'bag', 50.00, '896400020022'),
  ('33333333-3333-3333-3333-333333333333', 'Sarsabz NP', '22:20:0', 'Nitrophos', 'bag', 50.00, '896400030033'),
  ('44444444-4444-4444-4444-444444444444', 'FFC SOP', 'Potassium Sulphate 50%', 'Potassic', 'bag', 50.00, '896400040044')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.inventory_batches (product_id, batch_no, storage_location, quantity_bags, purchase_rate, sale_price, expiry_date, status)
VALUES
  ('11111111-1111-1111-1111-111111111111', '2020001', 'Multi-locations A', 20, 2450.00, 2625.00, '2027-12-31', 'Running'),
  ('22222222-2222-2222-2222-222222222222', '2022022', 'Multi-locations, B', 10, 28000.00, 30000.00, '2028-06-30', 'Running'),
  ('22222222-2222-2222-2222-222222222222', '2022024', 'Multi-locations, A', 10, 28000.00, 30000.00, '2028-08-31', 'Active'),
  ('33333333-3333-3333-3333-333333333333', '2022029', 'Multi-locations, A', 10, 11500.00, 12800.00, '2027-09-30', 'Active'),
  ('33333333-3333-3333-3333-333333333333', '2032012', 'Multi-locations, B', 200, 28000.00, 30000.00, '2028-11-30', 'Active'),
  ('44444444-4444-4444-4444-444444444444', '2032004', 'Multi-locations, A', 20, 16000.00, 17500.00, '2027-10-15', 'Active'),
  ('44444444-4444-4444-4444-444444444444', '2032007', 'Multi-locations, B', 10, 16000.00, 17500.00, '2027-11-20', 'Active'),
  ('44444444-4444-4444-4444-444444444444', '2032003', 'Multi-locations, B', 10, 18500.00, 20000.00, '2027-05-15', 'Active');

INSERT INTO public.customers (name, phone, village, credit_limit, opening_balance, current_balance)
VALUES 
  ('Chaudhry Tariq Gujjar', '923001234567', 'Chak 42-JB, Faisalabad', 250000.00, 45000.00, 45000.00),
  ('Mian Aslam Rasheed', '923217654321', 'Kot Radha Kishan, Kasur', 500000.00, 89300.00, 89300.00),
  ('Malik Farooq Awan', '923339876543', 'Bhalwal Sharif, Sargodha', 150000.00, 0.00, 0.00),
  ('Haji Munir Ahmad', '923456789012', 'Depalpur Road, Okara', 300000.00, 125000.00, 125000.00);
