import { supabase } from '../lib/supabase';
import { CartItem, getProductEffectivePrice } from '../types';

export const orderService = {
  async createOrder(
    cartItems: CartItem[],
    customerInfo: {
      fullName: string;
      phoneNumber: string;
      address: string;
      deliveryArea: string;
      customerNote: string;
      paymentMethod?: 'cod' | 'bkash' | 'nagad';
      trxId?: string;
      loyaltyPointsUsed?: number;
      loyaltyPointsEarned?: number;
    },
    totals: {
      subtotal: number;
      discount: number;
      shippingCost: number;
      total: number;
    }
  ): Promise<{ success: boolean; orderId?: string; message: string }> {
    try {
      // 1. Create or Find Customer
      let customerId: string | null = null;
      let userEmail: string | null = null;
      let user: any = null;

      try {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        user = currentUser;
        userEmail = currentUser?.email || null;
      } catch (e) {
        console.warn('Failed to retrieve auth user:', e);
      }

      const trimmedPhone = customerInfo.phoneNumber.trim();

      const { data: existingCustomer, error: findError } = await supabase
        .from('customers')
        .select('id, email')
        .eq('phone_number', trimmedPhone)
        .limit(1)
        .single();

      if (findError && findError.code !== 'PGRST116') {
        throw findError;
      }

      if (existingCustomer) {
        customerId = existingCustomer.id;
        // If customer email is missing and we have user email, populate it
        if (!existingCustomer.email && userEmail) {
          await supabase
            .from('customers')
            .update({ email: userEmail })
            .eq('id', customerId);
        }
      } else {
        const { data: newCustomer, error: insertCustomerError } = await supabase
          .from('customers')
          .insert([{
            full_name: customerInfo.fullName,
            phone_number: trimmedPhone,
            email: userEmail,
            address: customerInfo.address,
            delivery_area: customerInfo.deliveryArea
          }])
          .select('id')
          .single();

        if (insertCustomerError) throw insertCustomerError;
        customerId = newCustomer.id;
      }

      if (!customerId) throw new Error("Failed to resolve customer ID");

      // 2. Create Order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([{
          customer_id: customerId,
          subtotal: totals.subtotal,
          discount: totals.discount,
          shipping_cost: totals.shippingCost,
          total: totals.total,
          customer_note: customerInfo.customerNote,
          status: 'Pending',
          payment_method: customerInfo.paymentMethod ?? 'cod',
          trx_id: customerInfo.trxId ?? null,
          loyalty_points_used: customerInfo.loyaltyPointsUsed ?? 0,
          loyalty_points_earned: customerInfo.loyaltyPointsEarned ?? 0,
        }])
        .select('id')
        .single();

      if (orderError) throw orderError;
      const orderId = order.id;

      // 3. Create Order Items
      const orderItemsToInsert = cartItems.map(item => ({
        order_id: orderId,
        product_id: item.product.id,
        selected_size: item.selectedSize,
        selected_color: item.selectedColor,
        quantity: item.quantity,
        price_at_time: getProductEffectivePrice(item.product)
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsToInsert);

      if (itemsError) throw itemsError;

      // 4. Loyalty: if user is authenticated, record earn/redeem transactions
      try {
        if (user) {
          // Link/Update Customer Profile first
          const { data: existingProfile } = await supabase
            .from('customer_profiles')
            .select('id')
            .eq('user_id', user.id)
            .maybeSingle();

          if (existingProfile) {
            await supabase
              .from('customer_profiles')
              .update({
                full_name: customerInfo.fullName,
                phone_number: customerInfo.phoneNumber,
                email: userEmail
              })
              .eq('user_id', user.id);
          } else {
            await supabase
              .from('customer_profiles')
              .insert({
                user_id: user.id,
                full_name: customerInfo.fullName,
                phone_number: customerInfo.phoneNumber,
                email: userEmail,
                loyalty_points: customerInfo.loyaltyPointsEarned ?? 0,
                total_spent: totals.total,
                total_orders: 1
              });
          }

          if ((customerInfo.loyaltyPointsEarned ?? 0) > 0) {
            await supabase.from('loyalty_transactions').insert({
              user_id: user.id, type: 'earn',
              points: customerInfo.loyaltyPointsEarned,
              reason: 'Order purchase', order_id: orderId,
            });
            // Increment balance
            await supabase.rpc('increment_loyalty_points' as any, {
              p_user_id: user.id,
              p_delta: customerInfo.loyaltyPointsEarned,
            } as any).then(() => { }, () => { });
            // Fallback: direct update if RPC missing
            const { data: prof } = await supabase
              .from('customer_profiles')
              .select('loyalty_points, total_spent')
              .eq('user_id', user.id)
              .maybeSingle();
            if (prof) {
              await supabase.from('customer_profiles').update({
                loyalty_points: (prof.loyalty_points || 0) + (customerInfo.loyaltyPointsEarned ?? 0),
                total_spent: (Number(prof.total_spent) || 0) + totals.total,
              }).eq('user_id', user.id);
            }
          }
          if ((customerInfo.loyaltyPointsUsed ?? 0) > 0) {
            await supabase.from('loyalty_transactions').insert({
              user_id: user.id, type: 'redeem',
              points: -Math.abs(customerInfo.loyaltyPointsUsed),
              reason: 'Order discount', order_id: orderId,
            });
            const { data: prof } = await supabase
              .from('customer_profiles')
              .select('loyalty_points')
              .eq('user_id', user.id)
              .maybeSingle();
            if (prof) {
              await supabase.from('customer_profiles').update({
                loyalty_points: Math.max(0, (prof.loyalty_points || 0) - customerInfo.loyaltyPointsUsed!),
              }).eq('user_id', user.id);
            }
          }
        }
      } catch (loyaltyErr) {
        console.warn('Loyalty update failed (non-blocking):', loyaltyErr);
      }

      return { success: true, orderId: orderId, message: "Order successfully placed!" };
    } catch (error: any) {
      console.error('Error creating order:', error);
      return { success: false, message: error.message || 'Failed to place order.' };
    }
  },

  async trackOrder(query: string): Promise<{ success: boolean; orders?: any[]; message?: string }> {
    try {
      const cleanQuery = query.trim();
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanQuery);

      // Detect if query looks like a phone number (digits only, optionally starting with + or 0)
      const isPhoneNumber = /^\+?[0-9]{7,15}$/.test(cleanQuery.replace(/[\s-]/g, ''));

      // A helper to generate a lexicographical range (gte and lte) for a partial UUID query.
      // Postgres UUID columns cannot be searched with patterns (like/ilike) directly,
      // so we construct min/max UUID bounds from the prefix for a gte/lte range scan.
      const getUuidRange = (prefix: string) => {
        const clean = prefix.toLowerCase().replace(/[^0-9a-f-]/g, '');
        // Must look like a UUID prefix — require at least one hyphen or hex letter (a-f)
        if (clean.length < 8) return null;
        if (!/[a-f-]/.test(clean)) return null; // pure digits = phone number, not UUID

        const templateGte = '00000000-0000-0000-0000-000000000000';

        let gte = '';
        let lte = '';

        for (let i = 0; i < 36; i++) {
          const tcG = templateGte[i];
          if (tcG === '-') {
            gte += '-';
            lte += '-';
          } else {
            if (i < clean.length) {
              const char = clean[i];
              gte += char === '-' ? '0' : char;
              lte += char === '-' ? 'f' : char;
            } else {
              gte += '0';
              lte += 'f';
            }
          }
        }
        return { gte, lte };
      };

      const partialRange = (!isUuid && !isPhoneNumber) ? getUuidRange(cleanQuery) : null;

      let ordersQuery = supabase
        .from('orders')
        .select(`
          *,
          customers (*),
          order_items (
            *,
            products (*)
          )
        `)
        .order('created_at', { ascending: false });

      if (isUuid) {
        ordersQuery = ordersQuery.eq('id', cleanQuery);
      } else if (partialRange) {
        ordersQuery = ordersQuery
          .gte('id', partialRange.gte)
          .lte('id', partialRange.lte);
      } else {
        // Query by phone number
        const phoneDigits = cleanQuery.replace(/[\s+-]/g, '');
        const { data: customerData } = await supabase
          .from('customers')
          .select('id')
          .like('phone_number', `%${phoneDigits}%`);

        if (!customerData || customerData.length === 0) {
          return { success: false, message: "Order not found. Please check your details." };
        }

        const customerIds = customerData.map(c => c.id);
        ordersQuery = ordersQuery.in('customer_id', customerIds);
      }

      const { data, error } = await ordersQuery;

      if (error) throw error;

      if (!data || data.length === 0) {
        return { success: false, message: "Order not found. Please check your details." };
      }

      // Map to frontend expectation structure, while keeping raw properties for TrackOrder.tsx
      const formattedOrders = data.map(o => ({
        id: o.id,
        status: o.status,
        created_at: o.created_at,
        // Raw properties expected by TrackOrder.tsx
        total: Number(o.total),
        subtotal: Number(o.subtotal),
        shipping_cost: Number(o.shipping_cost),
        discount: Number(o.discount),
        payment_method: o.payment_method,
        trx_id: o.trx_id,
        courier: o.courier,
        tracking_number: o.tracking_number,
        customers: o.customers,
        order_items: o.order_items,

        // Mapped properties for downloadInvoice or general fallback
        total_price: Number(o.total),
        customer_info: {
          fullName: o.customers?.full_name,
          phoneNumber: o.customers?.phone_number,
          address: o.customers?.address,
          deliveryArea: o.customers?.delivery_area,
          customerNote: o.customer_note
        },
        items: (o.order_items ?? []).map((item: any) => ({
          name: item.products?.name,
          price: Number(item.price_at_time),
          quantity: item.quantity,
          size: item.selected_size,
          color: item.selected_color,
          image: item.products?.product_images?.[0]?.url || ''
        }))
      }));

      return { success: true, orders: formattedOrders };
    } catch (error: any) {
      console.error('Error tracking order:', error);
      return { success: false, message: error.message || 'Error fetching order.' };
    }
  }
};
