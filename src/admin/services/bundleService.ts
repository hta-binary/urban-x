import { supabase } from '../../lib/supabase';

export interface BundleOffer {
  id: string;
  name: string;
  description?: string;
  bundle_type: string;
  min_quantity: number;
  discount_type: string;
  discount_value: number;
  bundle_price?: number;
  is_active: boolean;
  starts_at?: string;
  ends_at?: string;
}

export const bundleService = {
  async list(): Promise<BundleOffer[]> {
    const { data, error } = await supabase.from('bundle_offers').select('*').order('min_quantity', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((b: any) => ({
      ...b,
      discount_value: Number(b.discount_value),
      bundle_price: b.bundle_price != null ? Number(b.bundle_price) : undefined,
    }));
  },
  async create(b: Partial<BundleOffer>) {
    const { data, error } = await supabase.from('bundle_offers').insert(b).select().single();
    if (error) throw error;
    return data;
  },
  async update(id: string, b: Partial<BundleOffer>) {
    const { id: _, created_at: __, ...payload } = b as any;
    const { error } = await supabase.from('bundle_offers').update(payload).eq('id', id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from('bundle_offers').delete().eq('id', id);
    if (error) throw error;
  },
};
