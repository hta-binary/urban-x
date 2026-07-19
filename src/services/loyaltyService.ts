import { supabase } from '../lib/supabase';
import { LoyaltyTransaction } from '../types';

export const loyaltyService = {
  async getBalance(userId: string): Promise<number> {
    const { data } = await supabase
      .from('customer_profiles')
      .select('loyalty_points')
      .eq('user_id', userId)
      .maybeSingle();
    return data?.loyalty_points ?? 0;
  },

  async listTransactions(userId: string): Promise<LoyaltyTransaction[]> {
    const { data, error } = await supabase
      .from('loyalty_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  // 1 point = 1 BDT discount
  pointsToDiscount(points: number): number {
    return points; // 1 point = 1 BDT
  },

  discountToPoints(discount: number): number {
    return discount; // 1 BDT = 1 point
  },

  async adminListAll(): Promise<Array<LoyaltyTransaction & { customer_profiles: { full_name: string; email: string } }>> {
    const { data, error } = await supabase
      .from('loyalty_transactions')
      .select('*, customer_profiles(full_name, email)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as any;
  },

  async adminAdjust(userId: string, points: number, reason: string) {
    // Update customer_profiles.loyalty_points directly (most reliable)
    const { data: existing, error: selErr } = await supabase
      .from('customer_profiles')
      .select('id, loyalty_points')
      .eq('user_id', userId)
      .maybeSingle();
    if (selErr) throw selErr;

    const current = existing?.loyalty_points ?? 0;
    const next = Math.max(0, current + points);

    if (existing) {
      const { error: updErr } = await supabase
        .from('customer_profiles')
        .update({ loyalty_points: next })
        .eq('id', existing.id);
      if (updErr) throw updErr;
    } else {
      const { error: insErr } = await supabase
        .from('customer_profiles')
        .insert({ user_id: userId, loyalty_points: next });
      if (insErr) throw insErr;
    }

    // Record the transaction
    const { error: txnErr } = await supabase.from('loyalty_transactions').insert({
      user_id: userId,
      type: points >= 0 ? 'adjust' : 'redeem',
      points,
      reason,
    });
    if (txnErr) throw txnErr;
    return next;
  },
};
