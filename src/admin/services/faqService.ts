import { supabase } from '../../lib/supabase';

export interface Faq {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_active: boolean;
}

export const faqService = {
  async list(): Promise<Faq[]> {
    const { data, error } = await supabase
      .from('faqs').select('*').order('display_order', { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
  async create(f: Partial<Faq>) {
    const { data, error } = await supabase.from('faqs').insert(f).select().single();
    if (error) throw error;
    return data;
  },
  async update(id: string, f: Partial<Faq>) {
    const { id: _, created_at: __, ...payload } = f as any;
    const { error } = await supabase.from('faqs').update(payload).eq('id', id);
    if (error) throw error;
  },
  async remove(id: string) {
    const { error } = await supabase.from('faqs').delete().eq('id', id);
    if (error) throw error;
  },
  async reorder(orderedIds: string[]) {
    for (let i = 0; i < orderedIds.length; i++) {
      const { error } = await supabase
        .from('faqs').update({ display_order: i + 1 }).eq('id', orderedIds[i]);
      if (error) throw error;
    }
  },
};
