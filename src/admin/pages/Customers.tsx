import React, { useEffect, useState } from 'react';
import { Phone, MapPin, Mail, Calendar, ShoppingBag, Award, Search, Eye, X, Plus, Minus, Edit2, Save, History, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import {
  customerService, Customer, CustomerProfile, CustomerOrder, LoyaltyTransaction,
} from '../services/customerService';

type Tab = 'all' | 'guests' | 'members';

export default function Customers() {
  const [tab, setTab] = useState<Tab>('all');
  const [guests, setGuests] = useState<Customer[]>([]);
  const [profiles, setProfiles] = useState<CustomerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  // Detail modal
  const [selectedGuest, setSelectedGuest] = useState<Customer | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<CustomerProfile | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [g, p] = await Promise.all([
        customerService.list(),
        customerService.listProfiles(),
      ]);
      setGuests(g);
      setProfiles(p);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  // Counts
  const totalSpent = profiles.reduce((s, p) => s + (p.total_spent || 0), 0);
  const totalPoints = profiles.reduce((s, p) => s + (p.loyalty_points || 0), 0);

  // Filter
  const filteredGuests = guests.filter(c =>
    !query || c.full_name.toLowerCase().includes(query.toLowerCase()) || c.phone_number.includes(query));
  const filteredProfiles = profiles.filter(p =>
    !query ||
    (p.full_name ?? '').toLowerCase().includes(query.toLowerCase()) ||
    (p.email ?? '').toLowerCase().includes(query.toLowerCase()) ||
    (p.phone_number ?? '').includes(query)
  );

  return (
    <div className="p-8">
      <PageHeader
        title="Customers"
        description={`${guests.length} guests · ${profiles.length} members · ${totalPoints.toLocaleString()} loyalty pts in circulation · ৳${totalSpent.toLocaleString()} total spend`}
        action={
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text" placeholder="Search by name, phone, email…"
              value={query} onChange={e => setQuery(e.target.value)}
              className="pl-9 pr-3 py-2 border border-zinc-200 rounded-lg text-sm w-72"
            />
          </div>
        }
      />

      {/* Tabs */}
      <div className="inline-flex bg-zinc-100 rounded-xl p-1 mb-4">
        {(['all', 'guests', 'members'] as Tab[]).map(t => (
          <button
            key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg transition ${tab === t ? 'bg-white shadow text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'
              }`}
          >
            {t === 'all' ? `All (${guests.length + profiles.length})` :
              t === 'guests' ? `Guests (${guests.length})` :
                `Members (${profiles.length})`}
          </button>
        ))}
      </div>

      {/* Tables */}
      {tab !== 'members' && (
        <div className="mb-8">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-2">Guest Customers (from checkout)</h2>
          <DataTable
            rowKey={(c) => c.id}
            rows={(tab === 'all' || tab === 'guests') ? filteredGuests : []}
            emptyMessage={loading ? 'Loading…' : 'No guest customers yet.'}
            columns={[
              { key: 'name', label: 'Name', render: (c) => <span className="font-semibold">{c.full_name}</span> },
              {
                key: 'phone', label: 'Phone', render: (c) => (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono">
                    <Phone className="w-3 h-3" />{c.phone_number}
                  </span>
                )
              },
              {
                key: 'address', label: 'Address', render: (c) => (
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 truncate max-w-xs">
                    <MapPin className="w-3 h-3" />{c.address}
                  </span>
                )
              },
              { key: 'area', label: 'Area', render: (c) => <span className="text-xs">{c.delivery_area}</span> },
              {
                key: 'date', label: 'Joined', render: (c) => (
                  <span className="text-xs text-zinc-500">{new Date(c.created_at).toLocaleDateString()}</span>
                )
              },
            ]}
            actions={(c) => (
              <button onClick={() => setSelectedGuest(c)} className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600" title="View">
                <Eye className="w-3.5 h-3.5" />
              </button>
            )}
          />
        </div>
      )}

      {tab !== 'guests' && (
        <div>
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-2">Signed-in Members (with loyalty points)</h2>
          <DataTable
            rowKey={(p) => p.user_id}
            rows={(tab === 'all' || tab === 'members') ? filteredProfiles : []}
            emptyMessage={loading ? 'Loading…' : 'No signed-in members yet.'}
            columns={[
              { key: 'name', label: 'Name', render: (p) => <span className="font-semibold">{p.full_name ?? '—'}</span> },
              {
                key: 'email', label: 'Email', render: (p) => (
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600">
                    <Mail className="w-3 h-3" />{p.email ?? '—'}
                  </span>
                )
              },
              {
                key: 'phone', label: 'Phone', render: (p) => p.phone_number ? (
                  <span className="text-xs font-mono">{p.phone_number}</span>
                ) : '—'
              },
              {
                key: 'points', label: 'Loyalty', render: (p) => (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                    <Award className="w-3 h-3" />{p.loyalty_points.toLocaleString()} pts
                  </span>
                )
              },
              { key: 'orders', label: 'Orders', render: (p) => <span className="text-xs">{p.total_orders}</span> },
              { key: 'spent', label: 'Total Spent', render: (p) => <span className="text-xs font-semibold">৳{p.total_spent.toLocaleString()}</span> },
              {
                key: 'date', label: 'Joined', render: (p) => (
                  <span className="text-xs text-zinc-500">{new Date(p.created_at).toLocaleDateString()}</span>
                )
              },
            ]}
            actions={(p) => (
              <button onClick={() => setSelectedProfile(p)} className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-600" title="Manage loyalty">
                <Award className="w-3.5 h-3.5" />
              </button>
            )}
          />
        </div>
      )}

      {/* ===== Guest customer detail modal ===== */}
      {selectedGuest && (
        <GuestCustomerDetail
          customer={selectedGuest}
          onClose={() => setSelectedGuest(null)}
          onUpdate={async (patch) => {
            await customerService.updateCustomer(selectedGuest.id, patch);
            setSelectedGuest({ ...selectedGuest, ...patch });
            load();
          }}
          onDelete={async () => {
            await customerService.deleteCustomer(selectedGuest.id);
            setSelectedGuest(null);
            load();
          }}
        />
      )}

      {/* ===== Profile / loyalty detail modal ===== */}
      {selectedProfile && (
        <MemberLoyaltyDetail
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onChanged={load}
          onDelete={async () => {
            await customerService.deleteProfile(selectedProfile.id);
            setSelectedProfile(null);
            load();
          }}
        />
      )}
    </div>
  );
}

// =================== GUEST DETAIL ===================
function GuestCustomerDetail({
  customer, onClose, onUpdate, onDelete,
}: {
  customer: Customer;
  onClose: () => void;
  onUpdate: (patch: Partial<Customer>) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ full_name: customer.full_name, address: customer.address, delivery_area: customer.delivery_area });
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerService.getOrdersByPhone(customer.phone_number).then(setOrders).finally(() => setLoading(false));
  }, [customer.phone_number]);

  const lifetimeValue = orders.reduce((s, o) => s + Number(o.total), 0);

  return (
    <Modal open onClose={onClose} title={`Customer · ${customer.full_name}`} size="xl">
      <div className="space-y-5">
        {/* Top summary */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <Stat icon={<Phone className="w-4 h-4" />} label="Phone" value={customer.phone_number} />
          <Stat icon={<MapPin className="w-4 h-4" />} label="Area" value={customer.delivery_area} />
          <Stat icon={<ShoppingBag className="w-4 h-4" />} label="Orders" value={orders.length.toString()} />
          <Stat icon={<Award className="w-4 h-4" />} label="Lifetime Spend" value={`৳${lifetimeValue.toLocaleString()}`} />
        </div>

        {/* Edit form */}
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500">Customer Details</h4>
            <button
              onClick={() => editing ? onUpdate(form).then(() => setEditing(false)) : setEditing(true)}
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:text-amber-700"
            >
              {editing ? <><Save className="w-3.5 h-3.5" /> Save</> : <><Edit2 className="w-3.5 h-3.5" /> Edit</>}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <Field label="Full Name">
              {editing
                ? <input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className={inputCls} />
                : <span className="font-semibold">{customer.full_name}</span>}
            </Field>
            <Field label="Delivery Area">
              {editing
                ? <select value={form.delivery_area} onChange={e => setForm({ ...form, delivery_area: e.target.value })} className={inputCls}>
                  <option value="dhaka">Inside Dhaka / Gazipur</option>
                  <option value="country">Outside Dhaka</option>
                </select>
                : <span>{customer.delivery_area}</span>}
            </Field>
            <Field label="Joined">
              <span className="inline-flex items-center gap-1 text-zinc-500">
                <Calendar className="w-3 h-3" />
                {new Date(customer.created_at).toLocaleString()}
              </span>
            </Field>
            <div className="sm:col-span-3">
              <Field label="Address">
                {editing
                  ? <textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} rows={2} className={inputCls} />
                  : <span className="text-zinc-600">{customer.address}</span>}
              </Field>
            </div>
          </div>
        </div>

        {/* Order history */}
        <div>
          <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-2">Order History</h4>
          {loading ? <p className="text-sm text-zinc-500">Loading…</p> :
            orders.length === 0 ? <p className="text-sm text-zinc-500">No orders yet.</p> :
              <div className="border border-zinc-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-zinc-50 text-xs font-black uppercase tracking-wider text-zinc-500">
                    <tr>
                      <th className="text-left px-3 py-2">Order #</th>
                      <th className="text-left px-3 py-2">Date</th>
                      <th className="text-left px-3 py-2">Status</th>
                      <th className="text-left px-3 py-2">Payment</th>
                      <th className="text-right px-3 py-2">Items</th>
                      <th className="text-right px-3 py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {orders.map(o => (
                      <tr key={o.id}>
                        <td className="px-3 py-2 font-mono text-xs">#{o.id.slice(0, 8)}</td>
                        <td className="px-3 py-2 text-xs text-zinc-500">{new Date(o.created_at).toLocaleDateString()}</td>
                        <td className="px-3 py-2">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">{o.status}</span>
                        </td>
                        <td className="px-3 py-2 text-xs uppercase">
                          {o.payment_method === 'bkash' ? '📱 bKash' :
                            o.payment_method === 'nagad' ? '💰 Nagad' :
                              'COD'}
                        </td>
                        <td className="px-3 py-2 text-right text-xs">{o.order_items.reduce((s, i) => s + i.quantity, 0)}</td>
                        <td className="px-3 py-2 text-right font-bold">৳{Number(o.total).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          }

          {/* Danger Zone */}
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mt-6">
            <h4 className="text-xs font-black uppercase tracking-widest text-red-800 mb-1 flex items-center gap-1.5">
              ⚠️ Danger Zone
            </h4>
            <p className="text-[11px] text-red-700 mb-3 font-semibold">
              Warning: Deleting this guest customer will permanently delete all associated orders and order items from the system.
            </p>
            <button
              onClick={async () => {
                if (window.confirm("Are you sure you want to delete this customer? This will permanently delete all their orders from the database! This action cannot be undone.")) {
                  await onDelete();
                }
              }}
              className="px-3.5 py-2 text-xs font-bold bg-red-650 hover:bg-red-700 text-white rounded-lg inline-flex items-center gap-1.5 transition active:scale-[0.98] shadow-sm bg-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Customer & Orders
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// =================== MEMBER LOYALTY DETAIL ===================
function MemberLoyaltyDetail({
  profile, onClose, onChanged, onDelete,
}: {
  profile: CustomerProfile;
  onClose: () => void;
  onChanged: () => void;
  onDelete: () => Promise<void>;
}) {
  const [txns, setTxns] = useState<LoyaltyTransaction[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjust, setAdjust] = useState('');
  const [reason, setReason] = useState('Manual adjustment');
  const [saving, setSaving] = useState(false);

  const reload = async () => {
    setLoading(true);
    const [t, o] = await Promise.all([
      customerService.getLoyaltyTransactions(profile.user_id),
      customerService.getOrdersByUserId(profile.user_id),
    ]);
    setTxns(t);
    setOrders(o);
    setLoading(false);
  };
  useEffect(() => { reload(); }, [profile.user_id]);

  const handleAdjust = async (delta: number) => {
    if (!delta || !reason.trim()) { alert('Enter a reason'); return; }
    setSaving(true);
    try {
      await customerService.adjustLoyalty(profile.user_id, delta, reason.trim(), delta > 0 ? 'earn' : 'adjust');
      setAdjust(''); setReason('Manual adjustment');
      await reload();
      onChanged();
    } catch (e: any) {
      alert(e.message);
    } finally { setSaving(false); }
  };

  const handleSet = async () => {
    const v = parseInt(adjust, 10);
    if (isNaN(v)) { alert('Enter a number'); return; }
    if (!reason.trim()) { alert('Enter a reason'); return; }
    setSaving(true);
    try {
      await customerService.setLoyalty(profile.user_id, v, reason.trim());
      setAdjust(''); setReason('Manual adjustment');
      await reload();
      onChanged();
    } catch (e: any) {
      alert(e.message);
    } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={`Member · ${profile.full_name ?? 'Unknown'}`} size="xl">
      <div className="space-y-5">
        {/* Top stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat icon={<Award className="w-4 h-4" />} label="Loyalty Points" value={profile.loyalty_points.toLocaleString()} highlight />
          <Stat icon={<ShoppingBag className="w-4 h-4" />} label="Total Orders" value={profile.total_orders.toString()} />
          <Stat icon={<Award className="w-4 h-4" />} label="Lifetime Spend" value={`৳${profile.total_spent.toLocaleString()}`} />
          <Stat icon={<Calendar className="w-4 h-4" />} label="Member Since" value={new Date(profile.created_at).toLocaleDateString()} />
        </div>

        {/* Profile details */}
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Email">
              <span className="inline-flex items-center gap-1.5 text-zinc-700">
                <Mail className="w-3 h-3" />{profile.email ?? '—'}
              </span>
            </Field>
            <Field label="Phone">
              <span className="font-mono text-zinc-700">{profile.phone_number ?? '—'}</span>
            </Field>
            <Field label="Default Address">
              <span className="text-zinc-600">{profile.default_address ?? '—'}</span>
            </Field>
            <Field label="Default City">
              <span className="text-zinc-600">{profile.default_city ?? '—'}</span>
            </Field>
          </div>
        </div>

        {/* Loyalty adjust */}
        <div className="bg-amber-50 border border-amber-200/60 rounded-xl p-4">
          <h4 className="text-xs font-black uppercase tracking-widest text-amber-800 mb-3 flex items-center gap-1.5">
            <Award className="w-4 h-4" /> Adjust Loyalty Points
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">Add (+) or Subtract (−) points</label>
              <input
                type="number"
                placeholder="e.g., +50 or -20"
                value={adjust}
                onChange={e => setAdjust(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">Reason (required)</label>
              <input
                type="text"
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="e.g., Goodwill refund"
                className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleAdjust(50)}
              disabled={saving}
              className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1 disabled:opacity-50"
            >
              <Plus className="w-3 h-3" /> +50
            </button>
            <button
              onClick={() => handleAdjust(100)}
              disabled={saving}
              className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1 disabled:opacity-50"
            >
              <Plus className="w-3 h-3" /> +100
            </button>
            <button
              onClick={() => handleAdjust(-50)}
              disabled={saving}
              className="px-3 py-1.5 text-xs font-bold bg-red-100 hover:bg-red-200 text-red-700 rounded-lg flex items-center gap-1 disabled:opacity-50"
            >
              <Minus className="w-3 h-3" /> −50
            </button>
            <button
              onClick={handleSet}
              disabled={saving || !adjust}
              className="px-3 py-1.5 text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg flex items-center gap-1 disabled:opacity-50"
            >
              <Save className="w-3 h-3" /> Set exact value
            </button>
          </div>
          <p className="text-[10px] text-zinc-500 mt-2">
            • Use +/− buttons with a delta value to add or subtract points.<br />
            • Use "Set exact value" to overwrite the balance.<br />
            • All adjustments are logged and visible to the customer in their loyalty history.
          </p>
        </div>

        {/* Transaction history */}
        <div>
          <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-2 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> Loyalty History
          </h4>
          {loading ? <p className="text-sm text-zinc-500">Loading…</p> :
            txns.length === 0 ? <p className="text-sm text-zinc-500">No loyalty activity yet.</p> :
              <div className="border border-zinc-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-zinc-50 text-xs font-black uppercase tracking-wider text-zinc-500 sticky top-0">
                    <tr>
                      <th className="text-left px-3 py-2">Date</th>
                      <th className="text-left px-3 py-2">Type</th>
                      <th className="text-right px-3 py-2">Points</th>
                      <th className="text-left px-3 py-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {txns.map(t => (
                      <tr key={t.id}>
                        <td className="px-3 py-2 text-xs text-zinc-500">{new Date(t.created_at).toLocaleString()}</td>
                        <td className="px-3 py-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase ${t.type === 'earn' ? 'bg-emerald-100 text-emerald-700' :
                              t.type === 'redeem' ? 'bg-amber-100 text-amber-700' :
                                t.type === 'expire' ? 'bg-zinc-200 text-zinc-700' :
                                  'bg-blue-100 text-blue-700'}`}>{t.type}</span>
                        </td>
                        <td className={`px-3 py-2 text-right font-mono font-bold ${t.points > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {t.points > 0 ? '+' : ''}{t.points}
                        </td>
                        <td className="px-3 py-2 text-xs text-zinc-600">{t.reason ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          }

          {/* Danger Zone */}
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mt-6">
            <h4 className="text-xs font-black uppercase tracking-widest text-red-800 mb-1 flex items-center gap-1.5">
              ⚠️ Danger Zone
            </h4>
            <p className="text-[11px] text-red-700 mb-3 font-semibold">
              Warning: Deleting this member profile is permanent. They will lose all loyalty points, tier progress, and transaction records.
            </p>
            <button
              onClick={async () => {
                if (window.confirm("Are you sure you want to delete this member profile? This will permanently remove all their points and history! This action cannot be undone.")) {
                  await onDelete();
                }
              }}
              className="px-3.5 py-2 text-xs font-bold bg-red-650 hover:bg-red-700 text-white rounded-lg inline-flex items-center gap-1.5 transition active:scale-[0.98] shadow-sm bg-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Member Profile
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// =================== HELPERS ===================
const inputCls = 'w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:border-amber-500';

function Stat({ icon, label, value, highlight }: { icon: React.ReactNode; label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`p-3 rounded-xl border ${highlight ? 'bg-amber-50 border-amber-200' : 'bg-white border-zinc-200'}`}>
      <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider mb-1 ${highlight ? 'text-amber-700' : 'text-zinc-500'}`}>
        {icon}{label}
      </div>
      <div className={`text-lg font-bold ${highlight ? 'text-amber-700' : 'text-zinc-900'}`}>{value}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-0.5">{label}</div>
      <div>{children}</div>
    </div>
  );
}
