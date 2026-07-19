import { supabase } from '../../lib/supabase';

export interface HomepageSection {
  id: string;
  title: string;
  subtitle?: string;
  section_type: string;
  config: any;
  display_order: number;
  is_active: boolean;
}

export const homepageService = {
  async list(): Promise<HomepageSection[]> {
    const { data, error } = await supabase
      .from('homepage_sections').select('*').order('display_order', { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
  async create(s: Partial<HomepageSection>) {
    const { data, error } = await supabase.from('homepage_sections').insert(s).select().single();
    if (error) throw error;
    return data;
  },
  async update(id: string, s: Partial<HomepageSection>) {
    const { id: _, created_at: __, ...payload } = s as any;
    const { error } = await supabase.from('homepage_sections').update(payload).eq('id', id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from('homepage_sections').delete().eq('id', id);
    if (error) throw error;
  },
  async reorder(orderedIds: string[]) {
    // Run sequentially to avoid race conditions
    for (let i = 0; i < orderedIds.length; i++) {
      const { error } = await supabase
        .from('homepage_sections').update({ display_order: i + 1 }).eq('id', orderedIds[i]);
      if (error) throw error;
    }
  },
};
