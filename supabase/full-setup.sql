-- =====================================================================
-- URBAN X — FULL SETUP (run once)
-- Corrected: is_admin() function is defined AFTER admin_users table exists
-- =====================================================================

-- ===== 1. Extension =====
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===== 2. Core tables =====
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  rating DECIMAL(3,2) DEFAULT 0,
  reviews_count INTEGER DEFAULT 0,
  category TEXT NOT NULL,
  features JSONB DEFAULT '[]'::jsonb,
  colors JSONB DEFAULT '[]'::jsonb,
  sizes JSONB DEFAULT '[]'::jsonb,
  stock JSONB DEFAULT '{}'::jsonb,
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  image_type TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promo_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  discount_value DECIMAL(10,2) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  email TEXT,
  address TEXT NOT NULL,
  delivery_area TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES customers(id),
  subtotal DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) DEFAULT 0,
  shipping_cost DECIMAL(10,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  customer_note TEXT,
  status TEXT DEFAULT 'Pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  selected_size TEXT,
  selected_color TEXT,
  quantity INTEGER NOT NULL,
  price_at_time DECIMAL(10,2) NOT NULL
);

-- ===== 3. Admin tables =====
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

-- ===== 4. is_admin() function (now safe to define) =====
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ===== 5. RLS for core tables =====
ALTER TABLE products         ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images   ENABLE ROW LEVEL SECURITY;
ALTER TABLE promo_codes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers        ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders           ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items      ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view products"              ON products;
CREATE POLICY "Public can view products"                     ON products FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public can view product images"        ON product_images;
CREATE POLICY "Public can view product images"               ON product_images FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public can view active promo codes"    ON promo_codes;
CREATE POLICY "Public can view active promo codes"           ON promo_codes FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can create customers"           ON customers;
CREATE POLICY "Public can create customers"                  ON customers FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Public can view their own customers"   ON customers;
CREATE POLICY "Public can view their own customers"          ON customers FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public can create orders"              ON orders;
CREATE POLICY "Public can create orders"                     ON orders FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Public can view orders"                ON orders;
CREATE POLICY "Public can view orders"                       ON orders FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public can create order items"         ON order_items;
CREATE POLICY "Public can create order items"                ON order_items FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Public can view order items"           ON order_items;
CREATE POLICY "Public can view order items"                  ON order_items FOR SELECT USING (true);

-- ===== 6. RLS for admin tables =====
ALTER TABLE categories        ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_offers     ENABLE ROW LEVEL SECURITY;
ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs              ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings     ENABLE ROW LEVEL SECURITY;
ALTER TABLE media             ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users       ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view categories"               ON categories;
CREATE POLICY "Public can view categories"                      ON categories FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can view active bundle offers"     ON bundle_offers;
CREATE POLICY "Public can view active bundle offers"            ON bundle_offers FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can view active homepage sections" ON homepage_sections;
CREATE POLICY "Public can view active homepage sections"        ON homepage_sections FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can view active faqs"              ON faqs;
CREATE POLICY "Public can view active faqs"                     ON faqs FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Public can view site settings"            ON site_settings;
CREATE POLICY "Public can view site settings"                   ON site_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public can view media"                    ON media;
CREATE POLICY "Public can view media"                           ON media FOR SELECT USING (true);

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

DROP POLICY IF EXISTS "Admins can view admin users"             ON admin_users;
DROP POLICY IF EXISTS "Authenticated users can view admin users" ON admin_users;
CREATE POLICY "Authenticated users can view admin users"        ON admin_users FOR SELECT TO authenticated USING (true);

-- ===== 7. Storage bucket =====
INSERT INTO storage.buckets (id, name, public) VALUES ('media', 'media', true) ON CONFLICT DO NOTHING;
DROP POLICY IF EXISTS "Public can read media bucket"        ON storage.objects;
CREATE POLICY "Public can read media bucket"               ON storage.objects FOR SELECT USING (bucket_id = 'media');
DROP POLICY IF EXISTS "Admins can upload to media bucket"   ON storage.objects;
CREATE POLICY "Admins can upload to media bucket"          ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'media' AND public.is_admin());
DROP POLICY IF EXISTS "Admins can update media bucket"      ON storage.objects;
CREATE POLICY "Admins can update media bucket"             ON storage.objects FOR UPDATE USING (bucket_id = 'media' AND public.is_admin());
DROP POLICY IF EXISTS "Admins can delete from media bucket" ON storage.objects;
CREATE POLICY "Admins can delete from media bucket"        ON storage.objects FOR DELETE USING (bucket_id = 'media' AND public.is_admin());

-- ===== 8. Make YOUR user an admin =====
INSERT INTO public.admin_users (user_id, email, role)
VALUES ('b7ccae15-b8af-4105-b804-090e5c3d55f2', 'urbanxshopbd@gmail.com', 'admin')
ON CONFLICT (user_id) DO NOTHING;

-- ===== 9. Seed default site settings =====
INSERT INTO site_settings (key, value) VALUES
  ('site_name',         '"Urban X"'::jsonb),
  ('site_tagline',      '"Premium Streetwear. Built to Outlast."'::jsonb),
  ('contact_email',     '"urbanxshopbd@gmail.com"'::jsonb),
  ('contact_phone',     '"+8801632210790"'::jsonb),
  ('currency_code',     '"BDT"'::jsonb),
  ('currency_symbol',   '"৳"'::jsonb),
  ('free_shipping_min', '999'::jsonb),
  ('inside_dhaka_fee',  '60'::jsonb),
  ('outside_dhaka_fee', '120'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ===== 10. Seed categories, bundles, homepage sections, FAQs =====
INSERT INTO categories (name, slug, description, display_order, is_active) VALUES
  ('Motorsport', 'motorsport', 'Racing-inspired crossover streetwear', 1, true),
  ('Anime',      'anime',      'Premium anime graphic oversized tees', 2, true),
  ('Streetwear', 'streetwear', 'Heavy industrial streetwear essentials', 3, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bundle_offers (name, description, bundle_type, min_quantity, discount_type, discount_value, bundle_price, is_active) VALUES
  ('Starter Duo',  'Buy any 2 tees for ৳829',  'tiered', 2, 'fixed', 0, 829,  true),
  ('Triple Stack', 'Buy any 3 tees for ৳1149', 'tiered', 3, 'fixed', 0, 1149, true),
  ('Full Squad',   'Buy any 4 tees for ৳1499', 'tiered', 4, 'fixed', 0, 1499, true);

INSERT INTO homepage_sections (title, subtitle, section_type, config, display_order, is_active) VALUES
  ('Featured Drop',    'This week''s most-wanted picks', 'featured_products', '{"limit": 4}'::jsonb, 1, true),
  ('Anime Capsule',    'Limited-edition anime streetwear', 'category',        '{"category": "Anime",      "limit": 4}'::jsonb, 2, true),
  ('Motorsport Edit',  'Racing heritage meets Tokyo night', 'category',      '{"category": "Motorsport", "limit": 4}'::jsonb, 3, true),
  ('Bundle & Save',    'The more you grab, the more you save', 'bundle',      '{}'::jsonb, 4, true);

INSERT INTO faqs (question, answer, display_order, is_active) VALUES
  ('What sizes do you offer?', 'We offer S, M, L, XL, and XXL. Please check our Size Guide on each product page before placing your order.', 1, true),
  ('What material are the T-shirts made of?', 'Our T-shirts are made from premium quality cotton that is soft, breathable, and comfortable for everyday wear.', 2, true),
  ('Do you offer custom T-shirt printing?', 'Yes! We provide custom T-shirt printing. You can upload your own design, logo, or text, and we will print it on your selected T-shirt.', 3, true),
  ('How long does delivery take?', 'Inside Dhaka: 1-2 business days. Outside Dhaka: 2-5 business days.', 4, true),
  ('Do you offer Cash on Delivery (COD)?', 'Yes, Cash on Delivery (COD) is available across Bangladesh.', 5, true),
  ('Is delivery free?', 'Yes! We offer FREE delivery on all orders above ৳999.', 6, true),
  ('Can I exchange my T-shirt?', 'Yes. If you receive the wrong size or a defective product, you can request an exchange within 3 days of receiving your order. The product must be unused, unwashed, and in its original condition.', 7, true),
  ('Can I cancel my order?', 'Yes. You can cancel your order before it is shipped.', 8, true),
  ('How can I track my order?', 'After your order is confirmed, you will receive an order number. You can use it on our Order Tracking page.', 9, true),
  ('What payment methods do you accept?', 'We currently accept: Cash on Delivery (COD), bKash, Nagad, SSLCommerz.', 10, true),
  ('How should I wash my printed T-shirt?', 'Wash inside out, use cold water, do not bleach, iron inside out, avoid tumble drying on high heat.', 11, true),
  ('How can I contact Urban X?', 'You can reach us through Facebook Messenger, WhatsApp, Email, or the Contact page on our website.', 12, true);


