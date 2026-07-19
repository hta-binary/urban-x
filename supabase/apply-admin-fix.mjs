// Urban X — Admin RLS Fix Runner
// Run this once with: node supabase/apply-admin-fix.mjs
// It uses your .env values to apply the SQL via the Supabase JS client.

import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config({ path: '.env' });

const url  = process.env.VITE_SUPABASE_URL;
const key  = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  console.error('Tip: get the service_role key from Supabase Dashboard > Settings > API.');
  process.exit(1);
}

const sql = readFileSync('supabase/admin-fix-bare.sql', 'utf8');
const supabase = createClient(url, key, { auth: { persistSession: false } });

console.log('Applying admin RLS fix via Supabase…\n');

// Split on semicolons and execute one statement at a time.
// (Supabase JS doesn't expose a `query` RPC, so we use the PostgREST
// /pg endpoint via fetch with the service role key.)
async function run() {
  const statements = sql
    .split(/;\s*\n/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  let ok = 0, fail = 0;
  for (const stmt of statements) {
    try {
      const res = await fetch(`${url}/pg/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': key,
          'Authorization': `Bearer ${key}`,
        },
        body: JSON.stringify({ query: stmt + ';' }),
      });
      const text = await res.text();
      if (res.ok) {
        console.log('✓', stmt.slice(0, 60).replace(/\s+/g, ' ') + '…');
        ok++;
      } else {
        console.error('✗', stmt.slice(0, 60).replace(/\s+/g, ' ') + '…');
        console.error('  ', text.slice(0, 300));
        fail++;
      }
    } catch (e) {
      console.error('✗', stmt.slice(0, 60).replace(/\s+/g, ' ') + '…');
      console.error('  ', e.message);
      fail++;
    }
  }
  console.log(`\nDone: ${ok} succeeded, ${fail} failed.`);
  if (fail === 0) console.log('All admin RLS policies are now in place.');
  process.exit(fail === 0 ? 0 : 1);
}

run();
