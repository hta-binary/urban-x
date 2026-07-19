-- URBAN X ADMIN FIX
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS BOOLEAN AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
$$ LANGUAGE sql SECURITY DEFINER STABLE;

DROP POLICY IF EXISTS "Admins manage orders" ON orders;
CREATE POLICY "Admins manage orders" ON orders FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage customers" ON customers;
CREATE POLICY "Admins manage customers" ON customers FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage order_items" ON order_items;
CREATE POLICY "Admins manage order_items" ON order_items FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage promo codes" ON promo_codes;
CREATE POLICY "Admins manage promo codes" ON promo_codes FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage products" ON products;
CREATE POLICY "Admins manage products" ON products FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage product images" ON product_images;
CREATE POLICY "Admins manage product images" ON product_images FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage tracking" ON order_tracking_events;
CREATE POLICY "Admins manage tracking" ON order_tracking_events FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage loyalty" ON loyalty_transactions;
CREATE POLICY "Admins manage loyalty" ON loyalty_transactions FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage customer profiles" ON customer_profiles;
CREATE POLICY "Admins manage customer profiles" ON customer_profiles FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins view all categories" ON categories;
CREATE POLICY "Admins view all categories" ON categories FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all bundle offers" ON bundle_offers;
CREATE POLICY "Admins view all bundle offers" ON bundle_offers FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all homepage sections" ON homepage_sections;
CREATE POLICY "Admins view all homepage sections" ON homepage_sections FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins view all faqs" ON faqs;
CREATE POLICY "Admins view all faqs" ON faqs FOR SELECT USING (public.is_admin());
