-- Seed data for admin-managed tables.
-- Run this AFTER schema.sql AND schema-admin.sql in the Supabase SQL Editor.

-- ---------- Categories ----------
INSERT INTO categories (name, slug, description, display_order, is_active) VALUES
  ('Motorsport', 'motorsport', 'Racing-inspired crossover streetwear', 1, true),
  ('Anime',      'anime',      'Premium anime graphic oversized tees', 2, true),
  ('Streetwear', 'streetwear', 'Heavy industrial streetwear essentials', 3, true)
ON CONFLICT (slug) DO NOTHING;

-- ---------- FAQs (initial copy from the original hardcoded list) ----------
INSERT INTO faqs (question, answer, display_order, is_active) VALUES
  ('What sizes do you offer?', 'We offer S, M, L, XL, and XXL. Please check our Size Guide on each product page before placing your order.', 1, true),
  ('What material are the T-shirts made of?', 'Our T-shirts are made from premium quality cotton that is soft, breathable, and comfortable for everyday wear.', 2, true),
  ('Do you offer custom T-shirt printing?', 'Yes! We provide custom T-shirt printing. You can upload your own design, logo, or text, and we''ll print it on your selected T-shirt.', 3, true),
  ('How long does delivery take?', 'Inside Dhaka: 1-2 business days\nOutside Dhaka: 2-5 business days\nDelivery times may vary during holidays or due to courier delays.', 4, true),
  ('Do you offer Cash on Delivery (COD)?', 'Yes, Cash on Delivery (COD) is available across Bangladesh.', 5, true),
  ('Is delivery free?', 'Yes! We offer FREE delivery on all orders above ৳999.\nOrders below ৳999 are charged according to the courier''s delivery fee.', 6, true),
  ('Can I exchange my T-shirt?', 'Yes. If you receive the wrong size or a defective product, you can request an exchange within 3 days of receiving your order.\nThe product must be unused, unwashed, and in its original condition.', 7, true),
  ('Can I cancel my order?', 'Yes. You can cancel your order before it is shipped. Once the order has been dispatched, it cannot be canceled.', 8, true),
  ('How can I track my order?', 'After your order is confirmed, you''ll receive an order number. You can use it on our Order Tracking page or contact our support team for updates.', 9, true),
  ('What payment methods do you accept?', 'We currently accept:\n- Cash on Delivery (COD)\n- bKash\n- Nagad\n- SSLCommerz (Cards & Mobile Banking)', 10, true),
  ('How should I wash my printed T-shirt?', 'To keep your print looking its best:\n- Wash inside out.\n- Use cold water.\n- Do not bleach.\n- Iron inside out.\n- Avoid tumble drying on high heat.', 11, true),
  ('How can I contact Urban X?', 'You can reach us through:\n- Facebook Messenger\n- WhatsApp\n- Email\n- Contact page on our website\nWe usually respond within 24 hours.', 12, true);

-- ---------- Site Settings (default values) ----------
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

-- ---------- Bundle Offers (mirror the original 2/3/4 tier pricing) ----------
INSERT INTO bundle_offers (name, description, bundle_type, min_quantity, discount_type, discount_value, bundle_price, is_active) VALUES
  ('Starter Duo',  'Buy any 2 tees for ৳829',  'tiered', 2, 'fixed', 0, 829,  true),
  ('Triple Stack', 'Buy any 3 tees for ৳1149', 'tiered', 3, 'fixed', 0, 1149, true),
  ('Full Squad',   'Buy any 4 tees for ৳1499', 'tiered', 4, 'fixed', 0, 1499, true);

-- ---------- Homepage Sections (initial layout) ----------
INSERT INTO homepage_sections (title, subtitle, section_type, config, display_order, is_active) VALUES
  ('Featured Drop',    'This week''s most-wanted picks', 'featured_products', '{"limit": 4}'::jsonb, 1, true),
  ('Anime Capsule',    'Limited-edition anime streetwear', 'category',        '{"category": "Anime",      "limit": 4}'::jsonb, 2, true),
  ('Motorsport Edit',  'Racing heritage meets Tokyo night', 'category',      '{"category": "Motorsport", "limit": 4}'::jsonb, 3, true),
  ('Bundle & Save',    'The more you grab, the more you save', 'bundle',      '{}'::jsonb, 4, true);
