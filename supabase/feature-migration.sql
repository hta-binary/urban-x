-- =====================================================================
-- Migration: Countdown Timer + bKash/Nagad + Loyalty Points
-- Run this ONCE in your Supabase SQL Editor
-- Safe to re-run: every statement uses IF NOT EXISTS / OR REPLACE
-- =====================================================================

-- ===== 1. Countdown / Sale columns on products =====
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS discount_percent DECIMAL(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_starts_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS discount_ends_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS sale_badge_text TEXT DEFAULT 'LIMITED OFFER';

-- Index for active offers
CREATE INDEX IF NOT EXISTS idx_products_discount_window
  ON products (discount_ends_at)
  WHERE discount_percent > 0;

-- ===== 2. customer_profiles table (was missing in some installs) =====
CREATE TABLE IF NOT EXISTS customer_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone_number TEXT,
  email TEXT,
  default_address TEXT,
  default_city TEXT,
  default_postal_code TEXT,
  loyalty_points INTEGER DEFAULT 0,
  total_spent DECIMAL(12,2) DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Make sure loyalty columns exist (idempotent)
ALTER TABLE customer_profiles
  ADD COLUMN IF NOT EXISTS loyalty_points INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_spent DECIMAL(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_orders INTEGER DEFAULT 0;

-- RLS for customer_profiles
ALTER TABLE customer_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON customer_profiles;
CREATE POLICY "Users can view own profile" ON customer_profiles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON customer_profiles;
CREATE POLICY "Users can update own profile" ON customer_profiles
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON customer_profiles;
CREATE POLICY "Users can insert own profile" ON customer_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins manage customer profiles" ON customer_profiles;
CREATE POLICY "Admins manage customer profiles" ON customer_profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 3. loyalty_transactions =====
CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('earn','redeem','adjust','expire')),
  points INTEGER NOT NULL,
  reason TEXT,
  order_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE loyalty_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own loyalty" ON loyalty_transactions;
CREATE POLICY "Users can view own loyalty" ON loyalty_transactions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert loyalty" ON loyalty_transactions;
CREATE POLICY "Users can insert loyalty" ON loyalty_transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins manage loyalty" ON loyalty_transactions;
CREATE POLICY "Admins manage loyalty" ON loyalty_transactions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 4. Order payment + loyalty columns =====
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'cod',
  ADD COLUMN IF NOT EXISTS trx_id TEXT,
  ADD COLUMN IF NOT EXISTS loyalty_points_used INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS loyalty_points_earned INTEGER DEFAULT 0;

-- ===== 5. Site settings: payment gateway config =====
INSERT INTO site_settings (key, value) VALUES
  ('bkash_number',  '"01939866873"'::jsonb),
  ('nagad_number',  '"01939866873"'::jsonb),
  ('bkash_enabled', 'true'::jsonb),
  ('nagad_enabled', 'true'::jsonb),
  ('loyalty_enabled','true'::jsonb),
  ('loyalty_points_per_item','25'::jsonb),
  ('loyalty_redeem_rate','1'::jsonb),
  ('loyalty_min_redeem','50'::jsonb),
  ('loyalty_max_redeem','200'::jsonb),
  ('loyalty_award_on','"delivery"'::jsonb),
  ('loyalty_expire_days','0'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
