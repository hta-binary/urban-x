import { supabase } from '../../lib/supabase';

export interface MediaItem {
  id: string;
  filename: string;
  url: string;
  mime_type?: string;
  size_bytes?: number;
  alt_text?: string;
  created_at: string;
}

export const mediaService = {
  async list(): Promise<MediaItem[]> {
    const { data, error } = await supabase
      .from('media').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
  async updateAlt(id: string, alt: string) {
    const { error } = await supabase.from('media').update({ alt_text: alt }).eq('id', id);
    if (error) throw error;
  },
  async remove(item: MediaItem) {
    // 1. Remove from storage
    try {
      const path = item.url.split(`${item.url.includes('/object/public/media/') ? '/object/public/media/' : '/storage/v1/object/public/media/'}`)[1];
      if (path) await supabase.storage.from('media').remove([path]);
    } catch (e) {
      console.warn('Storage remove failed (continuing):', e);
    }
    // 2. Remove row
    const { error } = await supabase.from('media').delete().eq('id', item.id);
    if (error) throw error;
  },
};
