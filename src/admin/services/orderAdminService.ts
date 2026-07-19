import { supabase } from '../../lib/supabase';

export interface AdminOrder {
  id: string;
  customer_id: string;
  subtotal: number;
  discount: number;
  shipping_cost: number;
  total: number;
  status: string;
  customer_note?: string;
  payment_method?: string;
  trx_id?: string;
  loyalty_points_used?: number;
  loyalty_points_earned?: number;
  courier?: string;
  tracking_number?: string;
  delivered_at?: string;
  created_at: string;
  customers?: { full_name: string; phone_number: string; address: string; delivery_area: string; email?: string };
  order_items?: Array<{
    id: string; quantity: number; selected_size: string; selected_color: string;
    price_at_time: number; products?: { name: string; sku: string; images?: { front?: string } };
  }>;
}

export interface TrackingEvent {
  id: string;
  order_id: string;
  status: string;
  location: string | null;
  courier: string | null;
  tracking_number: string | null;
  note: string | null;
  created_at: string;
}

export const COURIERS = ['Pathao', 'Steadfast', 'RedX', 'Sundarban', 'eCourier', 'SA Poribahan', 'Janani Express', 'Other'] as const;

export const ORDER_STATUSES = [
  'Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped',
  'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned'
] as const;

const STATUS_STYLES: Record<string, string> = {
  'Pending':         'bg-amber-100 text-amber-700',
  'Confirmed':       'bg-yellow-100 text-yellow-700',
  'Processing':      'bg-sky-100 text-sky-700',
  'Packed':          'bg-violet-100 text-violet-700',
  'Shipped':         'bg-indigo-100 text-indigo-700',
  'In Transit':      'bg-blue-100 text-blue-700',
  'Out for Delivery':'bg-cyan-100 text-cyan-700',
  'Delivered':       'bg-emerald-100 text-emerald-700',
  'Cancelled':       'bg-red-100 text-red-700',
  'Returned':        'bg-rose-100 text-rose-700',
};

export const orderAdminService = {
  async list(): Promise<AdminOrder[]> {
    const { data, error } = await supabase
      .from('orders')
      .select(`*, customers(*), order_items(*, products(name, sku))`)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((o: any) => ({
      ...o,
      subtotal: Number(o.subtotal), discount: Number(o.discount),
      shipping_cost: Number(o.shipping_cost), total: Number(o.total),
      loyalty_points_used: o.loyalty_points_used ?? 0,
      loyalty_points_earned: o.loyalty_points_earned ?? 0,
    }));
  },

  async getOrder(id: string): Promise<AdminOrder | null> {
    const { data, error } = await supabase
      .from('orders')
      .select(`*, customers(*), order_items(*, products(name, sku))`)
      .eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      ...data,
      subtotal: Number(data.subtotal), discount: Number(data.discount),
      shipping_cost: Number(data.shipping_cost), total: Number(data.total),
      loyalty_points_used: data.loyalty_points_used ?? 0,
      loyalty_points_earned: data.loyalty_points_earned ?? 0,
    } as AdminOrder;
  },

  async updateStatus(id: string, status: string) {
    const update: any = { status };
    if (status === 'Delivered') update.delivered_at = new Date().toISOString();
    const { error } = await supabase.from('orders').update(update).eq('id', id);
    if (error) throw error;
    // Auto-create tracking event
    await this.addTrackingEvent(id, { status });

    // Award loyalty points when the order is marked Delivered (if the
    // admin-configured "award on" is "delivery").
    if (status === 'Delivered') {
      try { await this.awardLoyaltyPoints(id); } catch (e) { console.warn('Loyalty award failed:', e); }
    }
  },

  /**
   * Credit loyalty points to the customer for a delivered order.
   * Uses the live settings from site_settings:
   *   - loyalty_enabled
   *   - loyalty_award_on ('order' | 'delivery')
   *   - loyalty_points_per_item (default 25)
   * Idempotent: skips if the order has already been rewarded.
   *
   * Note: orders.customer_id -> customers (guest) table.
   *       customer_profiles.user_id -> auth.users (signed-in members).
   * We award only to signed-in profiles whose email matches the guest
   * customer's email (so the points still get credited even though
   * the FK is different).
   */
  async awardLoyaltyPoints(orderId: string) {
    // Load order
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('id, customer_id, status, loyalty_points_earned, order_items(quantity), customers(email)')
      .eq('id', orderId).maybeSingle();
    if (orderErr) throw orderErr;
    if (!order) return;
    if (order.loyalty_points_earned && order.loyalty_points_earned > 0) return; // already awarded

    // Load settings
    const { data: settingsRows } = await supabase
      .from('site_settings').select('key, value');
    const settings: Record<string, any> = {};
    (settingsRows ?? []).forEach((r: any) => { settings[r.key] = r.value; });
    if (settings.loyalty_enabled === false) return; // feature off
    if (settings.loyalty_award_on && settings.loyalty_award_on !== 'delivery') return;

    const perItem = Number(settings.loyalty_points_per_item ?? 25);
    const items = (order.order_items ?? []) as Array<{ quantity: number }>;
    const totalItems = items.reduce((sum, it) => sum + (it.quantity || 0), 0);
    const points = perItem * totalItems;
    if (points <= 0) return;

    // Try to find a signed-in profile to credit. We use email because
    // orders.customer_id -> customers (guest) and customer_profiles.user_id
    // -> auth.users — they're different domains.
    let userId: string | null = null;
    const guestEmail = (order as any).customers?.email;
    if (guestEmail) {
      // Look up auth.users by email via a SQL view-friendly trick:
      // the cleanest way is to query customer_profiles for a row whose
      // stored email matches.
      const { data: profile } = await supabase
        .from('customer_profiles')
        .select('user_id, loyalty_points')
        .eq('email', guestEmail)
        .maybeSingle();
      if (profile) userId = profile.user_id;
    }

    if (!userId) {
      // No signed-in member to award to — silently skip.
      // (Guest customers don't have an auth.users entry.)
      return;
    }

    // Update customer_profiles.loyalty_points
    const { data: existing } = await supabase
      .from('customer_profiles')
      .select('id, loyalty_points')
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      const { error: updErr } = await supabase
        .from('customer_profiles')
        .update({ loyalty_points: (existing.loyalty_points ?? 0) + points })
        .eq('id', existing.id);
      if (updErr) console.warn('Failed to update loyalty_points:', updErr);
    } else {
      const { error: insErr } = await supabase
        .from('customer_profiles')
        .insert({ user_id: userId, loyalty_points: points });
      if (insErr) console.warn('Failed to insert loyalty_points:', insErr);
    }

    // Record the transaction
    await supabase.from('loyalty_transactions').insert({
      user_id: userId,
      order_id: order.id,
      type: 'earn',
      points,
      reason: `Earned ${points} loyalty points for delivered order #${String(order.id).slice(0, 8)}`,
    });

    // Tag the order so we never double-award
    await supabase.from('orders').update({ loyalty_points_earned: points }).eq('id', order.id);
  },

  async updateShipping(id: string, courier: string, trackingNumber: string) {
    const { error } = await supabase
      .from('orders')
      .update({ courier, tracking_number: trackingNumber })
      .eq('id', id);
    if (error) throw error;
    await this.addTrackingEvent(id, { status: 'Shipped', courier, tracking_number: trackingNumber });
  },

  async remove(id: string) {
    const { error } = await supabase.from('orders').delete().eq('id', id);
    if (error) throw error;
  },

  // ===== Tracking events =====
  async getTrackingEvents(orderId: string): Promise<TrackingEvent[]> {
    const { data, error } = await supabase
      .from('order_tracking_events')
      .select('*').eq('order_id', orderId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as TrackingEvent[];
  },

  async addTrackingEvent(orderId: string, event: Partial<TrackingEvent>) {
    const { error } = await supabase
      .from('order_tracking_events').insert({
        order_id: orderId,
        status: event.status ?? 'Processing',
        location: event.location ?? null,
        courier: event.courier ?? null,
        tracking_number: event.tracking_number ?? null,
        note: event.note ?? null,
      });
    if (error) console.warn('Failed to add tracking event:', error);
  },

  async deleteTrackingEvent(id: string) {
    const { error } = await supabase.from('order_tracking_events').delete().eq('id', id);
    if (error) throw error;
  },

  getStatusStyle(status: string) {
    return STATUS_STYLES[status] ?? 'bg-zinc-100 text-zinc-700';
  },
};
