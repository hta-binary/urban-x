import { supabase } from '../lib/supabase';
import { DbPromoCode } from '../types';

export const promoService = {
  /** Returns the raw DB row so callers can inspect min_subtotal, valid_until, etc. */
  async validateRaw(code: string): Promise<{ success: boolean; promo?: DbPromoCode; message?: string }> {
    const normalized = code.toUpperCase().trim();
    const { data, error } = await supabase
      .from('promo_codes')
      .select('*')
      .eq('code', normalized)
      .eq('is_active', true)
      .maybeSingle();
    if (error) return { success: false, message: error.message };
    if (!data) return { success: false, message: 'Invalid promo code' };

    const now = new Date();
    if (data.valid_from && new Date(data.valid_from) > now) {
      return { success: false, message: 'This promo is not yet active.' };
    }
    if (data.valid_until && new Date(data.valid_until) < now) {
      return { success: false, message: 'This promo has expired.' };
    }
    if (data.max_uses && data.times_used >= data.max_uses) {
      return { success: false, message: 'This promo has reached its usage limit.' };
    }
    return { success: true, promo: data };
  },

  /** Computes the discount amount (in BDT) for a given subtotal. */
  computeDiscount(promo: DbPromoCode, subtotal: number): number {
    if (subtotal < (promo.min_subtotal ?? 0)) return 0;
    if (promo.discount_type === 'percent') {
      return Math.round((subtotal * Number(promo.discount_percent ?? 0)) / 100);
    }
    return Number(promo.discount_value);
  },

  /** Legacy compatibility for existing CartDrawer callers. */
  async validatePromo(code: string): Promise<{ success: boolean; discount?: number; message?: string }> {
    const result = await this.validateRaw(code);
    if (!result.success || !result.promo) {
      return { success: false, message: result.message };
    }
    return { success: true, discount: Number(result.promo.discount_value) };
  },
};
