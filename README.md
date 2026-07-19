<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Urban X

Premium streetwear storefront + a full admin panel, built on Vite + React + Supabase.

## Storefront

**Prerequisites:** Node.js

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your Supabase URL and anon key.
3. Run the dev server: `npm run dev`

## Admin Panel

The admin panel is mounted at **`/admin`** in the same Vite app.

### One-time Supabase setup

Run these three SQL files in the Supabase SQL editor **in this order**:

1. `supabase/schema.sql` — core tables (products, orders, customers, promos)
2. `supabase/schema-admin.sql` — admin tables (categories, bundles, homepage sections, faqs, site settings, media, admin_users) + RLS policies + the `media` storage bucket
3. `supabase/seed.sql` — seed products
4. `supabase/seed-admin.sql` — seed categories, FAQs, settings, bundle offers, homepage sections

### Create your first admin user

In the Supabase dashboard:

1. **Authentication → Users → Add user** with email/password.
2. Copy that user's UUID, then run this in the SQL editor (replace with your email and UUID):

```sql
INSERT INTO public.admin_users (user_id, email, role)
VALUES ('PASTE-USER-UUID-HERE', 'you@example.com', 'admin');
```

3. Sign in at `/admin/login` with that email/password.

### Admin features

- 📊 **Dashboard** — revenue, orders, low stock
- 👕 **Products** — full CRUD with image upload to Supabase Storage
- 🗂 **Categories** — name, slug, image, order, visibility
- 📦 **Orders** — list, filter, change status, view details
- 👥 **Customers** — searchable list
- 🎟 **Promo Codes** — CRUD
- 🎁 **Bundle Offers** — tiered / BOGO / fixed bundles
- 🖼 **Homepage Editor** — reorder visible sections on the storefront
- ❓ **FAQ Manager** — drives the public FAQ section
- ⚙️ **Site Settings** — site name, shipping fees, social links, currency
- 🖼 **Media Library** — uploads, list, copy URL, delete

## Other scripts

- `npm run build` — production build
- `npm run preview` — preview the production build
- `npm run lint` — TypeScript type-check

