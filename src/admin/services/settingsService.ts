import { supabase } from '../../lib/supabase';

export const settingsService = {
  async list(): Promise<Record<string, any>> {
    const { data, error } = await supabase.from('site_settings').select('*');
    if (error) throw error;
    const map: Record<string, any> = {};
    (data ?? []).forEach((row: any) => { map[row.key] = row.value; });
    return map;
  },
  async upsert(key: string, value: any) {
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) throw error;
  },
};
