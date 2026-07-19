-- =====================================================================
-- Urban X — full admin setup
-- =====================================================================

-- ---- 1. Helper: is the current auth user an admin? ----
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ---- 2. New tables ----
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  image_url TEXT,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bundle_offers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  bundle_type TEXT NOT NULL DEFAULT 'tiered',
  min_quantity INTEGER DEFAULT 2,
  discount_type TEXT DEFAULT 'fixed',
  discount_value DECIMAL(10,2) DEFAULT 0,
  bundle_price DECIMAL(10,2),
  is_active BOOLEAN DEFAULT true,
  starts_at TIMESTAMP WITH TIME ZONE,
  ends_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS homepage_sections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  subtitle TEXT,
  section_type TEXT NOT NULL DEFAULT 'featured_products',
  config JSONB DEFAULT '{}'::jsonb,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS faqs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  filename TEXT NOT NULL,
  url TEXT NOT NULL,
  mime_type TEXT,
  size_bytes BIGINT,
  alt_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ---- 3. RLS ----
ALTER TABLE categories        ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_offers     ENABLE ROW LEVEL SECURITY;
ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs              ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings     ENABLE ROW LEVEL SECURITY;
ALTER TABLE media             ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users       ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view categories"              ON categories;
CREATE POLICY "Public can view categories"                     ON categories FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can view active bundle offers"    ON bundle_offers;
CREATE POLICY "Public can view active bundle offers"           ON bundle_offers FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can view active homepage sections" ON homepage_sections;
CREATE POLICY "Public can view active homepage sections"       ON homepage_sections FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can view active faqs"             ON faqs;
CREATE POLICY "Public can view active faqs"                    ON faqs FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can view site settings"           ON site_settings;
CREATE POLICY "Public can view site settings"                  ON site_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public can view media"                   ON media;
CREATE POLICY "Public can view media"                          ON media FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins manage categories"        ON categories;
CREATE POLICY "Admins manage categories"               ON categories        FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins manage bundle offers"     ON bundle_offers;
CREATE POLICY "Admins manage bundle offers"            ON bundle_offers     FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins manage homepage sections" ON homepage_sections;
CREATE POLICY "Admins manage homepage sections"        ON homepage_sections FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins manage faqs"              ON faqs;
CREATE POLICY "Admins manage faqs"                     ON faqs              FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins manage site settings"     ON site_settings;
CREATE POLICY "Admins manage site settings"            ON site_settings     FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins manage media"             ON media;
CREATE POLICY "Admins manage media"                    ON media             FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can view admin users"     ON admin_users;
CREATE POLICY "Admins can view admin users"            ON admin_users       FOR SELECT USING (public.is_admin());

-- ---- 4. Storage bucket ----
INSERT INTO storage.buckets (id, name, public) VALUES ('media', 'media', true) ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "Public can read media bucket"       ON storage.objects;
CREATE POLICY "Public can read media bucket"              ON storage.objects FOR SELECT USING (bucket_id = 'media');
DROP POLICY IF EXISTS "Admins can upload to media bucket"  ON storage.objects;
CREATE POLICY "Admins can upload to media bucket"         ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'media' AND public.is_admin());
DROP POLICY IF EXISTS "Admins can update media bucket"     ON storage.objects;
CREATE POLICY "Admins can update media bucket"            ON storage.objects FOR UPDATE USING (bucket_id = 'media' AND public.is_admin());
DROP POLICY IF EXISTS "Admins can delete from media bucket" ON storage.objects;
CREATE POLICY "Admins can delete from media bucket"       ON storage.objects FOR DELETE USING (bucket_id = 'media' AND public.is_admin());

-- ---- 5. Seed data ----
INSERT INTO categories (name, slug, description, display_order, is_active) VALUES
  ('Motorsport', 'motorsport', 'Racing-inspired crossover streetwear', 1, true),
  ('Anime',      'anime',      'Premium anime graphic oversized tees', 2, true),
  ('Streetwear', 'streetwear', 'Heavy industrial streetwear essentials', 3, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO faqs (question, answer, display_order, is_active) VALUES
  ('What sizes do you offer?', 'We offer S, M, L, XL, and XXL. Please check our Size Guide on each product page before placing your order.', 1, true),
  ('What material are the T-shirts made of?', 'Our T-shirts are made from premium quality cotton that is soft, breathable, and comfortable for everyday wear.', 2, true),
  ('Do you offer custom T-shirt printing?', 'Yes! We provide custom T-shirt printing. You can upload your own design, logo, or text, and we will print it on your selected T-shirt.', 3, true),
  ('How long does delivery take?', 'Inside Dhaka: 1-2 business days. Outside Dhaka: 2-5 business days. Delivery times may vary during holidays or due to courier delays.', 4, true),
  ('Do you offer Cash on Delivery (COD)?', 'Yes, Cash on Delivery (COD) is available across Bangladesh.', 5, true),
  ('Is delivery free?', 'Yes! We offer FREE delivery on all orders above ৳999. Orders below ৳999 are charged according to the courier''s delivery fee.', 6, true),
  ('Can I exchange my T-shirt?', 'Yes. If you receive the wrong size or a defective product, you can request an exchange within 3 days of receiving your order. The product must be unused, unwashed, and in its original condition.', 7, true),
  ('Can I cancel my order?', 'Yes. You can cancel your order before it is shipped. Once the order has been dispatched, it cannot be canceled.', 8, true),
  ('How can I track my order?', 'After your order is confirmed, you''ll receive an order number. You can use it on our Order Tracking page or contact our support team for updates.', 9, true),
  ('What payment methods do you accept?', 'We currently accept: Cash on Delivery (COD), bKash, Nagad, SSLCommerz (Cards & Mobile Banking).', 10, true),
  ('How should I wash my printed T-shirt?', 'To keep your print looking its best: Wash inside out, use cold water, do not bleach, iron inside out, avoid tumble drying on high heat.', 11, true),
  ('How can I contact Urban X?', 'You can reach us through: Facebook Messenger, WhatsApp, Email, Contact page on our website. We usually respond within 24 hours.', 12, true);

INSERT INTO site_settings (key, value) VALUES
  ('site_name',         '"Urban X"'::jsonb),
  ('site_tagline',      '"Premium Streetwear. Built to Outlast."'::jsonb),
  ('contact_email',     '"urbanxshopbd@gmail.com"'::jsonb),
  ('contact_phone',     '"+8801632210790"'::jsonb),
  ('currency_code',     '"BDT"'::jsonb),
  ('currency_symbol',   '"৳"'::jsonb),
  ('free_shipping_min', '999'::jsonb),
  ('inside_dhaka_fee',  '60'::jsonb),
  ('outside_dhaka_fee', '120'::jsonb),
  ('social_facebook',   '""'::jsonb),
  ('social_instagram',  '""'::jsonb),
  ('social_tiktok',     '""'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO bundle_offers (name, description, bundle_type, min_quantity, discount_type, discount_value, bundle_price, is_active) VALUES
  ('Starter Duo',  'Buy any 2 tees for ৳829',  'tiered', 2, 'fixed', 0, 829,  true),
  ('Triple Stack', 'Buy any 3 tees for ৳1149', 'tiered', 3, 'fixed', 0, 1149, true),
  ('Full Squad',   'Buy any 4 tees for ৳1499', 'tiered', 4, 'fixed', 0, 1499, true);

INSERT INTO homepage_sections (title, subtitle, section_type, config, display_order, is_active) VALUES
  ('Featured Drop',    'This week''s most-wanted picks', 'featured_products', '{"limit": 4}'::jsonb, 1, true),
  ('Anime Capsule',    'Limited-edition anime streetwear', 'category',        '{"category": "Anime",      "limit": 4}'::jsonb, 2, true),
  ('Motorsport Edit',  'Racing heritage meets Tokyo night', 'category',      '{"category": "Motorsport", "limit": 4}'::jsonb, 3, true),
  ('Bundle & Save',    'The more you grab, the more you save', 'bundle',      '{}'::jsonb, 4, true);

-- ---- 6. Make YOUR user an admin ----
INSERT INTO public.admin_users (user_id, email, role)
VALUES ('b7ccae15-b8af-4105-b804-090e5c3d55f2', 'urbanxshopbd@gmail.com', 'admin')
ON CONFLICT (user_id) DO NOTHING;