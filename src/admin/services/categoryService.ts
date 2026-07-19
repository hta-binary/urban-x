import { supabase } from '../../lib/supabase';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  display_order: number;
  is_active: boolean;
}

export const categoryService = {
  async list(): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories').select('*').order('display_order', { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
  async create(c: Partial<Category>) {
    const { data, error } = await supabase.from('categories').insert(c).select().single();
    if (error) throw error;
    return data;
  },
  async update(id: string, c: Partial<Category>) {
    const { id: _, created_at: __, ...payload } = c as any;
    const { error } = await supabase.from('categories').update(payload).eq('id', id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;
  },
};
