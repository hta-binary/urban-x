import { supabase } from '../../lib/supabase';

export interface AdminProduct {
  id: string;
  sku: string;
  name: string;
  tagline?: string;
  description?: string;
  price: number;
  rating: number;
  reviews_count: number;
  category: string;
  features: string[];
  colors: string[];
  sizes: string[];
  stock: Record<string, number>;
  is_featured: boolean;
  front_image?: string;
  back_image?: string;
  // Countdown / sale
  discount_percent?: number;
  discount_starts_at?: string | null;
  discount_ends_at?: string | null;
  sale_badge_text?: string;
}

export const adminProductService = {
  async list(): Promise<AdminProduct[]> {
    const { data, error } = await supabase
      .from('products')
      .select(`*, product_images(image_type, url)`)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((p: any) => ({
      ...p,
      price: Number(p.price),
      rating: Number(p.rating),
      reviews_count: Number(p.reviews_count),
      discount_percent: p.discount_percent ? Number(p.discount_percent) : 0,
      front_image: p.product_images?.find((i: any) => i.image_type === 'front')?.url,
      back_image:  p.product_images?.find((i: any) => i.image_type === 'back')?.url,
    }));
  },

  async create(p: Partial<AdminProduct>) {
    const payload = {
      sku: p.sku, name: p.name, tagline: p.tagline, description: p.description,
      price: p.price, rating: p.rating ?? 0, reviews_count: p.reviews_count ?? 0,
      category: p.category, features: p.features ?? [], colors: p.colors ?? [],
      sizes: p.sizes ?? [], stock: p.stock ?? {}, is_featured: p.is_featured ?? false,
      discount_percent: p.discount_percent ?? 0,
      discount_starts_at: p.discount_starts_at || null,
      discount_ends_at: p.discount_ends_at || null,
      sale_badge_text: p.sale_badge_text || 'LIMITED OFFER',
    };
    const { data, error } = await supabase.from('products').insert(payload).select().single();
    if (error) throw error;
    if (p.front_image) {
      await supabase.from('product_images').insert({ product_id: data.id, image_type: 'front', url: p.front_image });
    }
    if (p.back_image) {
      await supabase.from('product_images').insert({ product_id: data.id, image_type: 'back', url: p.back_image });
    }
    return data;
  },

  async update(id: string, p: Partial<AdminProduct>) {
    // Build an explicit payload with only known product table columns
    // to avoid sending unexpected fields to Supabase that cause errors.
    const payload: Record<string, any> = {};
    const productColumns = [
      'sku', 'name', 'tagline', 'description', 'price', 'rating',
      'reviews_count', 'category', 'features', 'colors', 'sizes', 'stock',
      'is_featured', 'discount_percent', 'discount_starts_at',
      'discount_ends_at', 'sale_badge_text',
    ];
    productColumns.forEach((col) => {
      if (col in p) payload[col] = (p as any)[col];
    });

    const { error } = await supabase.from('products').update(payload).eq('id', id);
    if (error) throw error;

    // Always update front image when it's defined (even empty string = remove)
    if (p.front_image !== undefined) {
      await supabase.from('product_images').delete().eq('product_id', id).eq('image_type', 'front');
      if (p.front_image) {
        await supabase.from('product_images').insert({ product_id: id, image_type: 'front', url: p.front_image });
      }
    }
    // Always update back image when it's defined (even empty string = remove)
    if (p.back_image !== undefined) {
      await supabase.from('product_images').delete().eq('product_id', id).eq('image_type', 'back');
      if (p.back_image) {
        await supabase.from('product_images').insert({ product_id: id, image_type: 'back', url: p.back_image });
      }
    }
  },

  async remove(id: string) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
  },
};
