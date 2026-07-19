-- =====================================================================
-- Admin Panel Schema Extension for Urban X
-- Run this AFTER schema.sql in the Supabase SQL Editor.
-- NOTE: is_admin() is defined AFTER admin_users table below.
-- =====================================================================

-- ---------- Categories ----------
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

-- ---------- Bundle Offers ----------
CREATE TABLE IF NOT EXISTS bundle_offers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  bundle_type TEXT NOT NULL DEFAULT 'tiered', -- 'tiered' | 'bogo' | 'fixed'
  min_quantity INTEGER DEFAULT 2,
  discount_type TEXT DEFAULT 'fixed',         -- 'percent' | 'fixed'
  discount_value DECIMAL(10,2) DEFAULT 0,
  bundle_price DECIMAL(10,2),
  is_active BOOLEAN DEFAULT true,
  starts_at TIMESTAMP WITH TIME ZONE,
  ends_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ---------- Homepage Sections ----------
CREATE TABLE IF NOT EXISTS homepage_sections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  subtitle TEXT,
  section_type TEXT NOT NULL DEFAULT 'featured_products', -- 'featured_products' | 'category' | 'banner' | 'bundle' | 'custom'
  config JSONB DEFAULT '{}'::jsonb,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ---------- FAQs ----------
CREATE TABLE IF NOT EXISTS faqs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ---------- Site Settings (key-value) ----------
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ---------- Media Library ----------
CREATE TABLE IF NOT EXISTS media (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  filename TEXT NOT NULL,
  url TEXT NOT NULL,
  mime_type TEXT,
  size_bytes BIGINT,
  alt_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ---------- Admin Users (links auth.users to admin role) ----------
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================================
-- RLS Policies
-- =====================================================================

-- Helper: check if the current auth user is an admin
-- (defined AFTER admin_users so PostgreSQL can validate the function body)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Enable RLS on all new tables
ALTER TABLE categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE bundle_offers   ENABLE ROW LEVEL SECURITY;
ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs            ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings   ENABLE ROW LEVEL SECURITY;
ALTER TABLE media           ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users     ENABLE ROW LEVEL SECURITY;

-- Public read policies
DROP POLICY IF EXISTS "Public can view categories" ON categories;
CREATE POLICY "Public can view categories" ON categories FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public can view active bundle offers" ON bundle_offers;
CREATE POLICY "Public can view active bundle offers" ON bundle_offers FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public can view active homepage sections" ON homepage_sections;
CREATE POLICY "Public can view active homepage sections" ON homepage_sections FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public can view active faqs" ON faqs;
CREATE POLICY "Public can view active faqs" ON faqs FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public can view site settings" ON site_settings;
CREATE POLICY "Public can view site settings" ON site_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view media" ON media;
CREATE POLICY "Public can view media" ON media FOR SELECT USING (true);

-- Admin full-access policies
DROP POLICY IF EXISTS "Admins manage categories" ON categories;
CREATE POLICY "Admins manage categories" ON categories FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage bundle offers" ON bundle_offers;
CREATE POLICY "Admins manage bundle offers" ON bundle_offers FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage homepage sections" ON homepage_sections;
CREATE POLICY "Admins manage homepage sections" ON homepage_sections FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage faqs" ON faqs;
CREATE POLICY "Admins manage faqs" ON faqs FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage site settings" ON site_settings;
CREATE POLICY "Admins manage site settings" ON site_settings FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage media" ON media;
CREATE POLICY "Admins manage media" ON media FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can view admin users" ON admin_users;
CREATE POLICY "Authenticated users can view admin users" ON admin_users FOR SELECT
  TO authenticated USING (true);

-- =====================================================================
-- Storage bucket for the Media Library
-- =====================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO NOTHING;

-- Public read of media bucket
DROP POLICY IF EXISTS "Public can read media bucket" ON storage.objects;
CREATE POLICY "Public can read media bucket" ON storage.objects
  FOR SELECT USING (bucket_id = 'media');

-- Admin write/delete on media bucket
DROP POLICY IF EXISTS "Admins can upload to media bucket" ON storage.objects;
CREATE POLICY "Admins can upload to media bucket" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update media bucket" ON storage.objects;
CREATE POLICY "Admins can update media bucket" ON storage.objects
  FOR UPDATE USING (bucket_id = 'media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete from media bucket" ON storage.objects;
CREATE POLICY "Admins can delete from media bucket" ON storage.objects
  FOR DELETE USING (bucket_id = 'media' AND public.is_admin());
