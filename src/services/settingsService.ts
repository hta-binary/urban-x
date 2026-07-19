import { supabase } from '../lib/supabase';

export interface SiteSettings {
  bkash_number: string;
  nagad_number: string;
  bkash_enabled: boolean;
  nagad_enabled: boolean;
  loyalty_enabled: boolean;
  // Loyalty program configuration
  loyalty_points_per_item: number;     // 25 = 25 points per T-shirt purchased
  loyalty_redeem_rate: number;         // 1 = 1 point = 1 BDT
  loyalty_min_redeem: number;          // 50 = min 50 points to redeem
  loyalty_max_redeem: number;          // 200 = max 200 points per order
  loyalty_award_on: 'order' | 'delivery'; // when to award points
  loyalty_expire_days: number;         // 0 = never expire
  free_shipping_min: number;
  gazipur_fee: number;
  inside_dhaka_fee: number;
  outside_dhaka_fee: number;
}

const DEFAULTS: SiteSettings = {
  bkash_number: '01632210790',
  nagad_number: '01632210790',
  bkash_enabled: true,
  nagad_enabled: true,
  loyalty_enabled: true,
  loyalty_points_per_item: 25,
  loyalty_redeem_rate: 1,
  loyalty_min_redeem: 50,
  loyalty_max_redeem: 200,
  loyalty_award_on: 'delivery',
  loyalty_expire_days: 0,
  free_shipping_min: 999,
  gazipur_fee: 60,
  inside_dhaka_fee: 100,
  outside_dhaka_fee: 120,
};

let cache: { data: SiteSettings; ts: number } | null = null;
const CACHE_TTL = 60_000; // 1 min

export const settingsService = {
  async get(): Promise<SiteSettings> {
    if (cache && Date.now() - cache.ts < CACHE_TTL) return cache.data;
    const { data, error } = await supabase
      .from('site_settings')
      .select('key, value');
    if (error) {
      console.warn('Failed to load site settings:', error);
      return DEFAULTS;
    }
    const out: any = { ...DEFAULTS };
    (data ?? []).forEach((row: any) => {
      try {
        out[row.key] = typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
      } catch {
        out[row.key] = row.value;
      }
    });
    cache = { data: out, ts: Date.now() };
    return out;
  },

  async set(key: string, value: any): Promise<void> {
    cache = null; // invalidate
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) throw error;
  },
};
