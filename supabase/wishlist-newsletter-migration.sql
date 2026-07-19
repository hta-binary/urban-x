-- =====================================================================
-- Migration: Wishlist + Newsletter
-- Run once in Supabase SQL Editor
-- Idempotent (safe to re-run)
-- =====================================================================

-- ===== Wishlist =====
CREATE TABLE IF NOT EXISTS wishlist (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlist_user ON wishlist (user_id, created_at DESC);

ALTER TABLE wishlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own wishlist" ON wishlist;
CREATE POLICY "Users can view own wishlist" ON wishlist
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert into wishlist" ON wishlist;
CREATE POLICY "Users can insert into wishlist" ON wishlist
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete from wishlist" ON wishlist;
CREATE POLICY "Users can delete from wishlist" ON wishlist
  FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins manage wishlist" ON wishlist;
CREATE POLICY "Admins manage wishlist" ON wishlist
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== Newsletter Subscribers =====
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  source TEXT DEFAULT 'footer',
  subscribed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  unsubscribed_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Anyone can subscribe (no auth required)
DROP POLICY IF EXISTS "Public can subscribe" ON newsletter_subscribers;
CREATE POLICY "Public can subscribe" ON newsletter_subscribers
  FOR INSERT WITH CHECK (true);

-- Only admins can view subscribers
DROP POLICY IF EXISTS "Admins view subscribers" ON newsletter_subscribers;
CREATE POLICY "Admins view subscribers" ON newsletter_subscribers
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins manage subscribers" ON newsletter_subscribers;
CREATE POLICY "Admins manage subscribers" ON newsletter_subscribers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
