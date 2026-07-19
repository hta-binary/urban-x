# Deployment Guide

This project is a Vite + React frontend that uses Supabase for database, auth, and storage.

## 1) Prepare the app for Vercel

The project already includes a Vercel SPA rewrite config in [vercel.json](vercel.json).

### Vercel project settings
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`

## 2) Add environment variables in Vercel

In Vercel Dashboard → Project → Settings → Environment Variables, add:

- `VITE_SUPABASE_URL` = your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key

## 3) Deploy the frontend to Vercel

Option A: Connect GitHub repo
1. Go to https://vercel.com
2. Import your GitHub repository
3. Select the project
4. Keep the defaults for build settings
5. Deploy

Option B: Vercel CLI
```bash
npm install -g vercel
vercel
```

## 4) Set up Supabase backend

### Create Supabase project
1. Create a new project at https://supabase.com
2. Copy your project URL and anon key
3. Add them to Vercel as above

### Run SQL setup
Run these SQL files in the Supabase SQL editor, in order:
1. `supabase/schema.sql`
2. `supabase/schema-admin.sql`
3. `supabase/seed.sql`
4. `supabase/seed-admin.sql`

### Enable storage
In Supabase Dashboard → Storage, create or confirm the `media` bucket.
The admin panel uses it for product and media uploads.

## 5) Create the first admin user

In Supabase Dashboard:
1. Go to Authentication → Users → Add user
2. Create the account
3. Copy the new user UUID
4. Run this SQL, replacing the values:

```sql
INSERT INTO public.admin_users (user_id, email, role)
VALUES ('YOUR_USER_UUID', 'you@example.com', 'admin');
```

Then sign in at `/admin/login` on your deployed site.

## 6) Verify the deployment

After deployment:
- Frontend should load at the Vercel URL
- Admin panel should be available at `/admin/login`
- Products, orders, and media should load from Supabase

## Notes
- The app uses client-side routing, so [vercel.json](vercel.json) ensures `/admin/*` and other routes work correctly.
- The Supabase client is configured in [src/lib/supabase.ts](src/lib/supabase.ts).
