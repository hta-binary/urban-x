-- =====================================================================
-- Migration: Order Tracking + Customer Loyalty Management
-- Run once in Supabase SQL Editor
-- Idempotent (safe to re-run)
-- =====================================================================

-- ===== Order tracking events (status history) =====
CREATE TABLE IF NOT EXISTS order_tracking_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  location TEXT,
  courier TEXT,
  tracking_number TEXT,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracking_events_order
  ON order_tracking_events (order_id, created_at DESC);

ALTER TABLE order_tracking_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read tracking" ON order_tracking_events;
CREATE POLICY "Public can read tracking" ON order_tracking_events
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage tracking" ON order_tracking_events;
CREATE POLICY "Admins manage tracking" ON order_tracking_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== Orders: courier + tracking number columns =====
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS courier TEXT,
  ADD COLUMN IF NOT EXISTS tracking_number TEXT,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE;

-- ===== Customer profiles: more fields =====
ALTER TABLE customer_profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS default_address TEXT,
  ADD COLUMN IF NOT EXISTS default_city TEXT,
  ADD COLUMN IF NOT EXISTS default_postal_code TEXT;

-- ===== RLS: users can view own loyalty transactions (already done in feature-migration.sql) =====

-- ===== Add customer_profiles insert-on-signup trigger =====
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.customer_profiles (user_id, full_name, email)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.email)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
