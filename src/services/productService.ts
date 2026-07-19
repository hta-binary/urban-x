import { supabase } from '../lib/supabase';
import { Product } from '../types';

export const productService = {
  async getProducts(): Promise<Product[]> {
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        product_images (
          image_type,
          url
        )
      `)
      .order('is_featured', { ascending: false });

    if (error) {
      console.error('Error fetching products:', error);
      return [];
    }

    // Map database shape to frontend shape
    return data.map((item: any) => {
      const frontImage = item.product_images?.find((img: any) => img.image_type === 'front')?.url || '';
      const backImage = item.product_images?.find((img: any) => img.image_type === 'back')?.url;

      return {
        id: item.id,
        sku: item.sku,
        name: item.name,
        tagline: item.tagline,
        description: item.description,
        price: Number(item.price),
        rating: Number(item.rating),
        reviewsCount: Number(item.reviews_count),
        category: item.category,
        features: item.features || [],
        colors: item.colors || [],
        sizes: item.sizes || [],
        stock: item.stock || {},
        isFeatured: item.is_featured,
        discountPercent: item.discount_percent ? Number(item.discount_percent) : 0,
        discountStartsAt: item.discount_starts_at || null,
        discountEndsAt: item.discount_ends_at || null,
        saleBadgeText: item.sale_badge_text || 'LIMITED OFFER',
        images: {
          front: frontImage,
          back: backImage
        }
      } as Product;
    });
  },

  async getProductById(id: string): Promise<Product | null> {
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        product_images (
          image_type,
          url
        )
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      console.error('Error fetching product:', error);
      return null;
    }

    const frontImage = data.product_images?.find((img: any) => img.image_type === 'front')?.url || '';
    const backImage = data.product_images?.find((img: any) => img.image_type === 'back')?.url;

    return {
      id: data.id,
      sku: data.sku,
      name: data.name,
      tagline: data.tagline,
      description: data.description,
      price: Number(data.price),
      rating: Number(data.rating),
      reviewsCount: Number(data.reviews_count),
      category: data.category,
      features: data.features || [],
      colors: data.colors || [],
      sizes: data.sizes || [],
      stock: data.stock || {},
      isFeatured: data.is_featured,
      discountPercent: data.discount_percent ? Number(data.discount_percent) : 0,
      discountStartsAt: data.discount_starts_at || null,
      discountEndsAt: data.discount_ends_at || null,
      saleBadgeText: data.sale_badge_text || 'LIMITED OFFER',
      images: {
        front: frontImage,
        back: backImage
      }
    } as Product;
  }
};
