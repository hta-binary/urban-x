import { supabase } from '../../lib/supabase';

export interface PromoCode {
  id: string;
  code: string;
  discount_value: number;
  description?: string;
  is_active: boolean;
}

export const promoAdminService = {
  async list(): Promise<PromoCode[]> {
    const { data, error } = await supabase.from('promo_codes').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((p: any) => ({ ...p, discount_value: Number(p.discount_value) }));
  },
  async create(p: Partial<PromoCode>) {
    const payload = { ...p, code: p.code?.toUpperCase() };
    const { data, error } = await supabase.from('promo_codes').insert(payload).select().single();
    if (error) throw error;
    return data;
  },
  async update(id: string, p: Partial<PromoCode>) {
    const { id: _, created_at: __, ...payload } = p as any;
    if (payload.code) payload.code = payload.code.toUpperCase();
    const { error } = await supabase.from('promo_codes').update(payload).eq('id', id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from('promo_codes').delete().eq('id', id);
    if (error) throw error;
  },
};
