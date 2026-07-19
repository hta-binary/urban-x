import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Package, Heart, Award, MapPin, ChevronDown, ChevronUp,
  Plus, Trash2, Star, Check, Home, Truck, Clock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { CustomerProfile, UserAddress, LoyaltyTransaction } from '../types';
import { loyaltyService } from '../services/loyaltyService';

type Tab = 'orders' | 'wishlist' | 'loyalty' | 'addresses';

interface UserAccountModalProps {
  open: boolean;
  defaultTab: Tab;
  onClose: () => void;
  user: SupabaseUser | null;
  profile: CustomerProfile | null;
}

// ─── Orders Tab ─────────────────────────────────────────────────────────────
function OrdersTab({ user }: { user: SupabaseUser | null }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    // Orders are linked via customers.phone_number.
    // 1) Get user's phone from customer_profiles
    // 2) Find customer record by phone
    // 3) Fetch orders by customer_id
    const fetchOrders = async () => {
      try {
        // Step 1: get profile phone
        const { data: profile } = await supabase
          .from('customer_profiles')
          .select('phone_number')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!profile?.phone_number) {
          // No linked profile yet — check if the email matches a customer
          const { data: custByEmail } = await supabase
            .from('customers')
            .select('id')
            .eq('email', user.email ?? '')
            .limit(1);
          if (!custByEmail?.length) { setLoading(false); return; }
          const custId = custByEmail[0].id;
          const { data } = await supabase
            .from('orders')
            .select(`*, order_items(*, products(name, price))`)
            .eq('customer_id', custId)
            .order('created_at', { ascending: false });
          setOrders(data ?? []);
          setLoading(false);
          return;
        }

        // Step 2: find customer record
        const { data: customers } = await supabase
          .from('customers')
          .select('id')
          .like('phone_number', `%${profile.phone_number.replace(/^\+?880/, '').replace(/^0/, '').trim()}%`);

        if (!customers?.length) { setLoading(false); return; }
        const customerIds = customers.map((c: any) => c.id);

        // Step 3: fetch orders
        const { data } = await supabase
          .from('orders')
          .select(`*, order_items(*, products(name, price))`)
          .in('customer_id', customerIds)
          .order('created_at', { ascending: false });
        setOrders(data ?? []);
      } catch (e) {
        console.error('Failed to load orders:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [user]);

  const statusColor: Record<string, string> = {
    Pending:     'bg-amber-100 text-amber-800',
    Processing:  'bg-blue-100 text-blue-800',
    Shipped:     'bg-indigo-100 text-indigo-800',
    'In Transit':'bg-purple-100 text-purple-800',
    Delivered:   'bg-emerald-100 text-emerald-800',
    Cancelled:   'bg-red-100 text-red-800',
  };

  if (!user) return <EmptyState icon={Package} msg="Sign in to see your orders." />;
  if (loading) return <LoadingSpinner />;
  if (!orders.length) return <EmptyState icon={Package} msg="No orders yet. Start shopping!" />;

  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <div key={o.id} className="border border-zinc-200 rounded-2xl overflow-hidden">
          <button
            className="w-full flex items-center justify-between p-4 hover:bg-zinc-50 transition text-left"
            onClick={() => setExpandedId(expandedId === o.id ? null : o.id)}
          >
            <div className="space-y-0.5">
              <div className="text-xs font-mono font-bold text-zinc-500 uppercase">
                #{o.id.slice(0, 8).toUpperCase()}
              </div>
              <div className="text-sm font-black text-zinc-900">
                ৳{Number(o.total).toFixed(0)} BDT
              </div>
              <div className="text-[10px] text-zinc-400 font-mono">
                {new Date(o.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusColor[o.status] ?? 'bg-zinc-100 text-zinc-600'}`}>
                {o.status}
              </span>
              {expandedId === o.id ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
            </div>
          </button>
          <AnimatePresence>
            {expandedId === o.id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-t border-zinc-100"
              >
                <div className="p-4 space-y-2 bg-zinc-50/50">
                  {(o.order_items ?? []).map((item: any, i: number) => (
                    <div key={i} className="flex justify-between items-center text-xs">
                      <span className="text-zinc-700 font-medium">
                        {item.products?.name ?? 'Product'} <span className="text-zinc-400">({item.selected_size} · {item.selected_color})</span>
                      </span>
                      <span className="font-mono font-bold text-zinc-800">
                        ×{item.quantity} = ৳{(Number(item.price_at_time) * item.quantity).toFixed(0)}
                      </span>
                    </div>
                  ))}
                  <div className="border-t border-zinc-200 pt-2 flex justify-between text-xs font-bold text-zinc-800">
                    <span>Total</span><span className="font-mono text-amber-600">৳{Number(o.total).toFixed(0)}</span>
                  </div>
                  {o.payment_method && (
                    <div className="text-[10px] text-zinc-500 font-mono uppercase">
                      Payment: {o.payment_method} {o.trx_id ? `· TxID: ${o.trx_id}` : ''}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

// ─── Wishlist Tab ────────────────────────────────────────────────────────────
function WishlistTab() {
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids: string[] = JSON.parse(localStorage.getItem('ux_wishlist') || '[]');
    if (!ids.length) { setLoading(false); return; }
    supabase
      .from('products')
      .select('id, name, price, rating, reviews_count, product_images(image_type, url)')
      .in('id', ids)
      .then(({ data }) => {
        setWishlist((data ?? []).map((p: any) => ({
          ...p,
          front_image: p.product_images?.find((i: any) => i.image_type === 'front')?.url,
        })));
        setLoading(false);
      });
  }, []);

  const remove = (id: string) => {
    const ids: string[] = JSON.parse(localStorage.getItem('ux_wishlist') || '[]');
    localStorage.setItem('ux_wishlist', JSON.stringify(ids.filter((x) => x !== id)));
    setWishlist((prev) => prev.filter((p) => p.id !== id));
  };

  if (loading) return <LoadingSpinner />;
  if (!wishlist.length) return <EmptyState icon={Heart} msg="Your wishlist is empty." />;

  return (
    <div className="grid grid-cols-2 gap-3">
      {wishlist.map((p) => (
        <div key={p.id} className="border border-zinc-200 rounded-2xl overflow-hidden group">
          <div className="relative aspect-square bg-zinc-100">
            {p.front_image
              ? <img src={p.front_image} alt={p.name} className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center text-zinc-300 text-3xl">👕</div>}
            <button
              onClick={() => remove(p.id)}
              className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-full text-red-500 hover:bg-red-50 transition opacity-0 group-hover:opacity-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-3">
            <div className="text-xs font-black text-zinc-900 truncate">{p.name}</div>
            <div className="flex items-center gap-1 mt-0.5">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span className="text-[10px] text-zinc-500 font-mono">{Number(p.rating).toFixed(1)} ({p.reviews_count})</span>
            </div>
            <div className="text-sm font-black text-amber-600 font-mono mt-1">৳{Number(p.price).toFixed(0)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Loyalty Tab ─────────────────────────────────────────────────────────────
function LoyaltyTab({ user, profile }: { user: SupabaseUser | null; profile: CustomerProfile | null }) {
  const [txns, setTxns] = useState<LoyaltyTransaction[]>([]);
  const [balance, setBalance] = useState(profile?.loyalty_points ?? 0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    loyaltyService.getBalance(user.id).then(setBalance);
    supabase
      .from('loyalty_transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => { setTxns(data ?? []); setLoading(false); });
  }, [user]);

  if (!user) return <EmptyState icon={Award} msg="Sign in to see your loyalty points." />;
  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      {/* Balance card */}
      <div className="bg-gradient-to-br from-amber-50 to-amber-100/60 border border-amber-200 rounded-2xl p-5">
        <div className="text-xs font-mono uppercase tracking-widest text-amber-700 font-bold">Available Points</div>
        <div className="text-4xl font-black text-amber-900 mt-1">{balance}</div>
        <div className="text-[11px] text-amber-700 mt-1">= ৳{balance} off your next order</div>
      </div>

      {/* Transaction list */}
      {txns.length === 0 ? (
        <div className="text-center text-zinc-400 text-sm py-6 font-mono">No transactions yet.</div>
      ) : (
        <div className="space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold">Transaction History</div>
          {txns.map((t) => (
            <div key={t.id} className="flex items-center justify-between p-3 bg-zinc-50 border border-zinc-100 rounded-xl">
              <div>
                <div className="text-xs font-semibold text-zinc-800">{t.reason ?? t.type}</div>
                <div className="text-[10px] text-zinc-400 font-mono">
                  {new Date(t.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                </div>
              </div>
              <span className={`text-sm font-black font-mono ${t.points > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                {t.points > 0 ? '+' : ''}{t.points} pts
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Addresses Tab ───────────────────────────────────────────────────────────
function AddressesTab({ user }: { user: SupabaseUser | null }) {
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<UserAddress>>({
    label: 'Home', full_name: '', phone_number: '', address: '',
    city: 'Dhaka', delivery_area: 'dhaka', is_default: false,
  });

  const load = () => {
    if (!user) { setLoading(false); return; }
    supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .then(({ data }) => { setAddresses(data ?? []); setLoading(false); });
  };

  useEffect(() => {
    load();
  }, [user]);

  const save = async () => {
    if (!user || !form.full_name || !form.address) return;
    setSaving(true);
    try {
      if (form.is_default) {
        // un-default all others
        await supabase.from('user_addresses').update({ is_default: false }).eq('user_id', user.id);
      }
      await supabase.from('user_addresses').insert({
        user_id: user.id,
        label: form.label || 'Home',
        full_name: form.full_name,
        phone_number: form.phone_number,
        address: form.address,
        city: form.city,
        delivery_area: form.delivery_area || 'dhaka',
        is_default: form.is_default ?? false,
      });
      setShowForm(false);
      setForm({ label: 'Home', full_name: '', phone_number: '', address: '', city: 'Dhaka', delivery_area: 'dhaka', is_default: false });
      load();
    } catch (e: any) { alert(e.message); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('Remove this address?')) return;
    await supabase.from('user_addresses').delete().eq('id', id);
    setAddresses((p) => p.filter((a) => a.id !== id));
  };

  const setDefault = async (id: string) => {
    if (!user) return;
    await supabase.from('user_addresses').update({ is_default: false }).eq('user_id', user.id);
    await supabase.from('user_addresses').update({ is_default: true }).eq('id', id);
    load();
  };

  if (!user) return <EmptyState icon={MapPin} msg="Sign in to manage your addresses." />;
  if (loading) return <LoadingSpinner />;

  const inputCls = 'w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400 bg-zinc-50 focus:bg-white transition';

  return (
    <div className="space-y-3">
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-zinc-300 hover:border-amber-400 text-zinc-500 hover:text-amber-600 rounded-2xl text-xs font-bold uppercase tracking-wider transition"
        >
          <Plus className="w-4 h-4" /> Add New Address
        </button>
      )}

      {showForm && (
        <div className="border border-amber-200 bg-amber-50/30 rounded-2xl p-4 space-y-3">
          <div className="text-xs font-black uppercase tracking-widest text-zinc-800">New Address</div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Label</label>
              <input className={inputCls + ' mt-1'} placeholder="Home / Office" value={form.label ?? ''} onChange={e => setForm({ ...form, label: e.target.value })} />
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Full Name *</label>
              <input className={inputCls + ' mt-1'} placeholder="Your name" value={form.full_name ?? ''} onChange={e => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Phone</label>
              <input className={inputCls + ' mt-1'} placeholder="01XXXXXXXXX" value={form.phone_number ?? ''} onChange={e => setForm({ ...form, phone_number: e.target.value })} />
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">City</label>
              <input className={inputCls + ' mt-1'} placeholder="Dhaka" value={form.city ?? ''} onChange={e => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Address *</label>
              <textarea rows={2} className={inputCls + ' mt-1 resize-none'} placeholder="House, Road, Area..." value={form.address ?? ''} onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Zone</label>
              <select className={inputCls + ' mt-1'} value={form.delivery_area} onChange={e => setForm({ ...form, delivery_area: e.target.value as any })}>
                <option value="dhaka">Dhaka / Gazipur</option>
                <option value="country">Outside Dhaka</option>
              </select>
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer select-none">
                <input type="checkbox" checked={form.is_default ?? false} onChange={e => setForm({ ...form, is_default: e.target.checked })} className="accent-amber-500" />
                Set as default
              </label>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowForm(false)} className="flex-1 py-2 text-xs font-bold text-zinc-600 border border-zinc-200 rounded-lg hover:bg-zinc-50 transition">Cancel</button>
            <button onClick={save} disabled={saving} className="flex-1 py-2 text-xs font-bold text-zinc-900 bg-amber-400 hover:bg-amber-500 rounded-lg transition disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Address'}
            </button>
          </div>
        </div>
      )}

      {addresses.length === 0 && !showForm && (
        <EmptyState icon={MapPin} msg="No saved addresses yet." />
      )}

      {addresses.map((a) => (
        <div key={a.id} className={`border rounded-2xl p-4 space-y-2 ${a.is_default ? 'border-amber-400 bg-amber-50/30' : 'border-zinc-200'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Home className="w-4 h-4 text-zinc-400" />
              <span className="text-xs font-black text-zinc-800">{a.label || 'Address'}</span>
              {a.is_default && (
                <span className="px-1.5 py-0.5 bg-amber-500 text-zinc-950 text-[9px] font-black uppercase rounded-full">Default</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {!a.is_default && (
                <button onClick={() => setDefault(a.id)} className="text-[10px] text-zinc-500 hover:text-amber-600 font-mono underline transition">Set default</button>
              )}
              <button onClick={() => remove(a.id)} className="p-1.5 hover:bg-red-50 text-red-400 rounded-lg transition">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="text-xs text-zinc-700 leading-relaxed">
            <div className="font-semibold">{a.full_name}</div>
            {a.phone_number && <div className="font-mono text-zinc-500">{a.phone_number}</div>}
            <div>{a.address}{a.city ? `, ${a.city}` : ''}</div>
            <div className="text-[10px] text-zinc-400 flex items-center gap-1 mt-0.5">
              <Truck className="w-3 h-3" /> {a.delivery_area === 'dhaka' ? 'Dhaka / Gazipur' : 'Outside Dhaka'}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
    </div>
  );
}

function EmptyState({ icon: Icon, msg }: { icon: any; msg: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-zinc-400">
      <Icon className="w-10 h-10 text-zinc-200" />
      <p className="text-sm font-mono text-center">{msg}</p>
    </div>
  );
}

// ─── Main Modal ──────────────────────────────────────────────────────────────
const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: 'orders',    label: 'My Orders',    icon: Package },
  { id: 'wishlist',  label: 'Wishlist',     icon: Heart   },
  { id: 'loyalty',   label: 'Points',       icon: Award   },
  { id: 'addresses', label: 'Addresses',    icon: MapPin  },
];

export default function UserAccountModal({ open, defaultTab, onClose, user, profile }: UserAccountModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>(defaultTab);

  // Sync tab when opened with a specific tab
  useEffect(() => { if (open) setActiveTab(defaultTab); }, [open, defaultTab]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="absolute inset-0" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            className="relative w-full max-w-lg bg-white rounded-[28px] shadow-2xl overflow-hidden flex flex-col z-10 max-h-[90vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100 bg-zinc-50/50 shrink-0">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold">Account</div>
                <div className="text-sm font-black text-zinc-900 uppercase tracking-tight">
                  {profile?.full_name ?? user?.email ?? 'My Account'}
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-900 transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tab bar */}
            <div className="flex border-b border-zinc-100 bg-white shrink-0">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex flex-col items-center gap-1 py-3 text-[10px] font-bold uppercase tracking-wider transition border-b-2 ${
                      activeTab === tab.id
                        ? 'text-amber-600 border-amber-500'
                        : 'text-zinc-400 border-transparent hover:text-zinc-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto p-5">
              {activeTab === 'orders'    && <OrdersTab    user={user} />}
              {activeTab === 'wishlist'  && <WishlistTab />}
              {activeTab === 'loyalty'   && <LoyaltyTab user={user} profile={profile} />}
              {activeTab === 'addresses' && <AddressesTab user={user} />}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
