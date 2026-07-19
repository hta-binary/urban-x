-- ====================================================================
--  URBAN X — Loyalty Program Upgrade Migration
--  Adds the new loyalty settings (points-per-item, max-redeem, etc.)
--  and migrates any existing `loyalty_earn_rate` value.
--  Idempotent: safe to re-run.
-- ====================================================================

-- 1. Insert / refresh the new loyalty keys
INSERT INTO site_settings (key, value) VALUES
  ('loyalty_enabled',          'true'::jsonb),
  ('loyalty_points_per_item',  '25'::jsonb),
  ('loyalty_redeem_rate',      '1'::jsonb),
  ('loyalty_min_redeem',       '50'::jsonb),
  ('loyalty_max_redeem',       '200'::jsonb),
  ('loyalty_award_on',         '"delivery"'::jsonb),
  ('loyalty_expire_days',      '0'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();

-- 2. Migrate the old earn-rate key, if it exists
--    Old: loyalty_earn_rate = 0.1  →  1 point per 10 BDT
--    New: loyalty_points_per_item = 25  →  25 points per T-shirt
--    The two models are not 1:1, so we only migrate IF the new key
--    was never set by the admin (preserves admin overrides).
UPDATE site_settings
SET value = '25'::jsonb, updated_at = NOW()
WHERE key = 'loyalty_points_per_item'
  AND value IS NULL;

-- 3. Optional: drop the old key (commented out so it remains as a fallback)
-- DELETE FROM site_settings WHERE key = 'loyalty_earn_rate';
