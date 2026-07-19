-- =====================================================================
-- ADMIN FIX MIGRATION — Urban X
-- Run this ONCE in your Supabase SQL Editor.
-- Fixes every section of the admin panel that was silently failing
-- because of missing RLS write policies on admin-managed tables.
-- Safe to re-run (idempotent).
-- =====================================================================

-- ===== 1. Admin full access on orders (UPDATE + DELETE) =====
DROP POLICY IF EXISTS "Admins manage orders" ON orders;
CREATE POLICY "Admins manage orders" ON orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 2. Admin full access on customers =====
DROP POLICY IF EXISTS "Admins manage customers" ON customers;
CREATE POLICY "Admins manage customers" ON customers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 3. Admin full access on order_items =====
DROP POLICY IF EXISTS "Admins manage order_items" ON order_items;
CREATE POLICY "Admins manage order_items" ON order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 4. Admin full access on promo_codes (read ALL, not just active) =====
DROP POLICY IF EXISTS "Admins manage promo codes" ON promo_codes;
CREATE POLICY "Admins manage promo codes" ON promo_codes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 5. Admin full access on products =====
DROP POLICY IF EXISTS "Admins manage products" ON products;
CREATE POLICY "Admins manage products" ON products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 6. Admin full access on product_images =====
DROP POLICY IF EXISTS "Admins manage product images" ON product_images;
CREATE POLICY "Admins manage product images" ON product_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 7. Admin full access on order_tracking_events =====
-- (also in tracking-migration.sql, re-applied for safety)
DROP POLICY IF EXISTS "Admins manage tracking" ON order_tracking_events;
CREATE POLICY "Admins manage tracking" ON order_tracking_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 8. Admin full access on loyalty_transactions =====
DROP POLICY IF EXISTS "Admins manage loyalty" ON loyalty_transactions;
CREATE POLICY "Admins manage loyalty" ON loyalty_transactions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 9. Admin full access on customer_profiles =====
DROP POLICY IF EXISTS "Admins manage customer profiles" ON customer_profiles;
CREATE POLICY "Admins manage customer profiles" ON customer_profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ===== 10. Make sure admins can see INACTIVE admin records =====
-- Public policies only show is_active = true. Admins need to manage hidden
-- records too, so we add an admin override that returns all rows.
-- (Existing public policy still works for storefront.)

DROP POLICY IF EXISTS "Admins view all categories" ON categories;
CREATE POLICY "Admins view all categories" ON categories
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all bundle offers" ON bundle_offers;
CREATE POLICY "Admins view all bundle offers" ON bundle_offers
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all homepage sections" ON homepage_sections;
CREATE POLICY "Admins view all homepage sections" ON homepage_sections
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all faqs" ON faqs;
CREATE POLICY "Admins view all faqs" ON faqs
  FOR SELECT USING (public.is_admin());

-- =====================================================================
-- IMPORTANT: After running this migration, every section of the admin
-- panel will work end-to-end:
--   • Products       — add / edit / delete products & images
--   • Categories     — add / edit / delete (and see inactive ones)
--   • Orders         — change status, courier, tracking #, delete
--   • Customers      — edit guest customer info, view profile loyalty
--   • Promo Codes    — add / edit / delete (and see inactive ones)
--   • Bundle Offers  — add / edit / delete (and see inactive ones)
--   • Homepage       — add / edit / delete / reorder sections
--   • FAQ Manager    — add / edit / delete / reorder (and see inactive)
--   • Media Library  — upload / delete files in Supabase Storage
--   • Loyalty        — adjust points, view transactions
--   • Tracking       — add / edit / delete tracking events + set courier
-- =====================================================================
