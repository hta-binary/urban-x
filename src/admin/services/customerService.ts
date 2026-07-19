import { supabase } from '../../lib/supabase';

export interface Customer {
  id: string;
  full_name: string;
  phone_number: string;
  email?: string;
  address: string;
  delivery_area: string;
  created_at: string;
}

export interface CustomerProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  loyalty_points: number;
  total_spent: number;
  total_orders: number;
  default_address: string | null;
  default_city: string | null;
  default_postal_code: string | null;
  created_at: string;
}

export interface LoyaltyTransaction {
  id: string;
  user_id: string;
  type: 'earn' | 'redeem' | 'adjust' | 'expire';
  points: number;
  reason: string | null;
  order_id: string | null;
  created_at: string;
}

export interface CustomerOrder {
  id: string;
  total: number;
  status: string;
  payment_method?: string;
  trx_id?: string;
  loyalty_points_used?: number;
  loyalty_points_earned?: number;
  created_at: string;
  order_items: Array<{
    id: string;
    quantity: number;
    selected_size: string;
    selected_color: string;
    price_at_time: number;
    products?: { name: string; sku: string };
  }>;
}

export const customerService = {
  /** List all guest customers (created from checkout) */
  async list(): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  /** List all signed-in customer profiles (with loyalty data) */
  async listProfiles(): Promise<CustomerProfile[]> {
    const { data, error } = await supabase
      .from('customer_profiles')
      .select('*')
      .order('loyalty_points', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((p: any) => ({
      ...p,
      loyalty_points: Number(p.loyalty_points) || 0,
      total_spent: Number(p.total_spent) || 0,
      total_orders: Number(p.total_orders) || 0,
    }));
  },

  /** Get a single profile by user_id */
  async getProfile(userId: string): Promise<CustomerProfile | null> {
    const { data, error } = await supabase
      .from('customer_profiles').select('*').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      ...data,
      loyalty_points: Number(data.loyalty_points) || 0,
      total_spent: Number(data.total_spent) || 0,
      total_orders: Number(data.total_orders) || 0,
    };
  },

  /** Fetch a customer's order history by phone (since guest customers don't have a user_id) */
  async getOrdersByPhone(phone: string): Promise<CustomerOrder[]> {
    const { data: customer } = await supabase
      .from('customers').select('id').eq('phone_number', phone).maybeSingle();
    if (!customer) return [];
    const { data: orders, error } = await supabase
      .from('orders')
      .select('*, order_items(*, products(name, sku))')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (orders ?? []) as CustomerOrder[];
  },

  /** Fetch a profile's order history by user_id */
  async getOrdersByUserId(userId: string): Promise<CustomerOrder[]> {
    // We don't store user_id on orders yet, so use loyalty_transactions to find order_ids
    const { data: txns } = await supabase
      .from('loyalty_transactions').select('order_id')
      .eq('user_id', userId).not('order_id', 'is', null);
    const orderIds = Array.from(new Set((txns ?? []).map((t: any) => t.order_id).filter(Boolean)));
    if (orderIds.length === 0) return [];
    const { data: orders, error } = await supabase
      .from('orders').select('*, order_items(*, products(name, sku))')
      .in('id', orderIds).order('created_at', { ascending: false });
    if (error) throw error;
    return (orders ?? []) as CustomerOrder[];
  },

  /** Fetch loyalty transactions for a user */
  async getLoyaltyTransactions(userId: string): Promise<LoyaltyTransaction[]> {
    const { data, error } = await supabase
      .from('loyalty_transactions')
      .select('*').eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as LoyaltyTransaction[];
  },

  /** Adjust a profile's loyalty points (admin) */
  async adjustLoyalty(userId: string, delta: number, reason: string, type: 'adjust' | 'expire' | 'earn' = 'adjust') {
    const profile = await this.getProfile(userId);
    if (!profile) throw new Error('Profile not found');
    const newPoints = Math.max(0, profile.loyalty_points + delta);
    const { error: profErr } = await supabase
      .from('customer_profiles').update({ loyalty_points: newPoints }).eq('user_id', userId);
    if (profErr) throw profErr;
    const { error: txnErr } = await supabase
      .from('loyalty_transactions').insert({
        user_id: userId, type, points: delta, reason,
      });
    if (txnErr) throw txnErr;
    return newPoints;
  },

  /** Set loyalty to a specific value (admin) */
  async setLoyalty(userId: string, points: number, reason: string) {
    const profile = await this.getProfile(userId);
    if (!profile) throw new Error('Profile not found');
    const delta = points - profile.loyalty_points;
    if (delta === 0) return points;
    return this.adjustLoyalty(userId, delta, reason || 'Admin set balance', 'adjust');
  },

  /** Update customer profile (name, email, etc.) */
  async updateProfile(userId: string, patch: Partial<CustomerProfile>) {
    const { error } = await supabase
      .from('customer_profiles').update(patch).eq('user_id', userId);
    if (error) throw error;
  },

  /** Update guest customer (from `customers` table) */
  async updateCustomer(id: string, patch: Partial<Customer>) {
    const { error } = await supabase.from('customers').update(patch).eq('id', id);
    if (error) throw error;
  },

  /** Delete guest customer (from `customers` table) */
  async deleteCustomer(id: string): Promise<void> {
    // Delete associated orders first to avoid foreign key constraints
    const { error: orderError } = await supabase.from('orders').delete().eq('customer_id', id);
    if (orderError) throw orderError;

    const { error } = await supabase.from('customers').delete().eq('id', id);
    if (error) throw error;
  },

  /** Delete customer profile (from `customer_profiles` table) */
  async deleteProfile(id: string): Promise<void> {
    const { error } = await supabase.from('customer_profiles').delete().eq('id', id);
    if (error) throw error;
  },
};
