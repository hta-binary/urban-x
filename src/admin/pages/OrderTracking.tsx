import React, { useEffect, useState } from 'react';
import {
  Search, MapPin, Truck, Phone, Package, Filter,
  Plus, X, Save, Trash2, ExternalLink, Clock, CheckCircle2, ChevronRight,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import {
  orderAdminService, AdminOrder, TrackingEvent,
  COURIERS, ORDER_STATUSES,
} from '../services/orderAdminService';

const STATUS_STYLES: Record<string, { badge: string; dot: string; label: string }> = {
  'Pending':         { badge: 'bg-amber-100 text-amber-700 border-amber-200',     dot: 'bg-amber-500', label: 'Awaiting Confirmation' },
  'Confirmed':       { badge: 'bg-yellow-100 text-yellow-700 border-yellow-200',  dot: 'bg-yellow-500', label: 'Confirmed by Shop' },
  'Processing':      { badge: 'bg-sky-100 text-sky-700 border-sky-200',           dot: 'bg-sky-500', label: 'Being Prepared' },
  'Packed':          { badge: 'bg-violet-100 text-violet-700 border-violet-200', dot: 'bg-violet-500', label: 'Packed for Shipping' },
  'Shipped':         { badge: 'bg-indigo-100 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500', label: 'Handed to Courier' },
  'In Transit':      { badge: 'bg-blue-100 text-blue-700 border-blue-200',       dot: 'bg-blue-500', label: 'In Transit' },
  'Out for Delivery':{ badge: 'bg-cyan-100 text-cyan-700 border-cyan-200',       dot: 'bg-cyan-500', label: 'Out for Delivery' },
  'Delivered':       { badge: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', label: 'Delivered' },
  'Cancelled':       { badge: 'bg-red-100 text-red-700 border-red-200',         dot: 'bg-red-500', label: 'Cancelled' },
  'Returned':        { badge: 'bg-rose-100 text-rose-700 border-rose-200',       dot: 'bg-rose-500', label: 'Returned' },
};

export default function OrderTracking() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<AdminOrder | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [courierFilter, setCourierFilter] = useState<string>('all');

  const load = () => {
    setLoading(true);
    orderAdminService.list().then(setOrders).catch((e: any) => alert('Failed to load orders: ' + e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  // Filter
  const filtered = orders.filter(o => {
    const matchQuery = !query ||
      o.id.toLowerCase().includes(query.toLowerCase()) ||
      o.customers?.full_name?.toLowerCase().includes(query.toLowerCase()) ||
      o.customers?.phone_number?.includes(query) ||
      o.tracking_number?.toLowerCase().includes(query.toLowerCase());
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const matchCourier = courierFilter === 'all' || o.courier === courierFilter;
    return matchQuery && matchStatus && matchCourier;
  });

  // Stats
  const stats = {
    total: orders.length,
    noCourier: orders.filter(o => !o.courier).length,
    inTransit: orders.filter(o => ['Shipped', 'In Transit', 'Out for Delivery'].includes(o.status)).length,
    delivered: orders.filter(o => o.status === 'Delivered').length,
  };

  // Available couriers (from data)
  const usedCouriers = Array.from(new Set(orders.map(o => o.courier).filter(Boolean) as string[]));

  return (
    <div className="p-8">
      <PageHeader
        title="Order Tracking"
        description={`${orders.length} orders · ${stats.inTransit} in transit · ${stats.delivered} delivered`}
        action={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text" placeholder="Search by order #, customer, tracking #…"
                value={query} onChange={e => setQuery(e.target.value)}
                className="pl-9 pr-3 py-2 border border-zinc-200 rounded-lg text-sm w-72"
              />
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-zinc-200 rounded-lg text-sm bg-white">
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={courierFilter} onChange={e => setCourierFilter(e.target.value)}
                    className="px-3 py-2 border border-zinc-200 rounded-lg text-sm bg-white">
              <option value="all">All Couriers</option>
              {usedCouriers.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard label="Total Orders"     value={stats.total}      icon={<Package className="w-4 h-4" />} color="zinc" />
        <StatCard label="Awaiting Courier" value={stats.noCourier}  icon={<Clock className="w-4 h-4" />} color="amber" />
        <StatCard label="In Transit"       value={stats.inTransit}  icon={<Truck className="w-4 h-4" />} color="blue" />
        <StatCard label="Delivered"        value={stats.delivered}  icon={<CheckCircle2 className="w-4 h-4" />} color="emerald" />
      </div>

      <DataTable
        rowKey={(o) => o.id} rows={filtered} emptyMessage={loading ? 'Loading…' : 'No orders match the filters.'}
        columns={[
          { key: 'id', label: 'Order #', render: (o) => (
            <div className="space-y-0.5">
              <div className="font-mono text-xs font-bold">#{o.id.slice(0, 8)}</div>
              {o.tracking_number && (
                <div className="text-[10px] text-blue-600 font-mono font-semibold">📦 {o.tracking_number}</div>
              )}
            </div>
          )},
          { key: 'customer', label: 'Customer', render: (o) => <div>
            <div className="font-medium text-sm">{o.customers?.full_name ?? '—'}</div>
            <div className="text-xs text-zinc-500 font-mono">{o.customers?.phone_number}</div>
          </div> },
          { key: 'area', label: 'Area', render: (o) => <span className="text-xs">{o.customers?.delivery_area ?? '—'}</span> },
          { key: 'courier', label: 'Courier', render: (o) => o.courier ? (
            <div>
              <div className="text-xs font-semibold text-blue-700">🚚 {o.courier}</div>
              {o.tracking_number && <div className="text-[10px] text-zinc-500 font-mono">{o.tracking_number}</div>}
            </div>
          ) : (
            <span className="text-xs text-amber-600 font-semibold">⚠ Not assigned</span>
          ) },
          {
            key: 'status', label: 'Status',
            render: (o) => (
              <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_STYLES[o.status]?.badge ?? 'bg-zinc-100 text-zinc-700 border-zinc-200'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${STATUS_STYLES[o.status]?.dot ?? 'bg-zinc-400'}`} />
                {o.status}
              </span>
            ),
          },
          { key: 'items', label: 'Items', render: (o) => o.order_items?.reduce((s, i) => s + i.quantity, 0) ?? 0 },
          { key: 'date', label: 'Date', render: (o) => <span className="text-xs text-zinc-500">{new Date(o.created_at).toLocaleDateString()}</span> },
        ]}
        actions={(o) => (
          <button
            onClick={() => setActive(o)}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg"
            title="Manage tracking"
          >
            <MapPin className="w-3.5 h-3.5" /> Track
            <ChevronRight className="w-3 h-3" />
          </button>
        )}
      />

      {active && (
        <TrackingDetailModal
          order={active}
          onClose={() => { setActive(null); load(); }}
          onUpdate={(patch) => setActive({ ...active, ...patch })}
        />
      )}
    </div>
  );
}

// =================== TRACKING DETAIL MODAL ===================
function TrackingDetailModal({
  order, onClose, onUpdate,
}: {
  order: AdminOrder; onClose: () => void;
  onUpdate: (patch: Partial<AdminOrder>) => void;
}) {
  const [events, setEvents] = useState<TrackingEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [editingShip, setEditingShip] = useState(false);
  const [shipForm, setShipForm] = useState({ courier: order.courier ?? '', tracking_number: order.tracking_number ?? '' });
  const [adding, setAdding] = useState(false);
  const [newEvent, setNewEvent] = useState({ status: 'In Transit', location: '', note: '', courier: '', tracking_number: '' });
  const [saving, setSaving] = useState(false);

  const loadEvents = async () => {
    setLoadingEvents(true);
    try {
      const ev = await orderAdminService.getTrackingEvents(order.id);
      setEvents(ev);
    } catch (e: any) {
      alert('Failed to load tracking events: ' + e.message);
    } finally {
      setLoadingEvents(false);
    }
  };
  useEffect(() => { loadEvents(); }, [order.id]);

  const handleSaveShip = async () => {
    setSaving(true);
    try {
      await orderAdminService.updateShipping(order.id, shipForm.courier, shipForm.tracking_number);
      onUpdate({ courier: shipForm.courier, tracking_number: shipForm.tracking_number });
      setEditingShip(false);
      await loadEvents();
    } catch (e: any) {
      alert('Failed to save: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddEvent = async () => {
    if (!newEvent.status) { alert('Select a status'); return; }
    setSaving(true);
    try {
      await orderAdminService.addTrackingEvent(order.id, newEvent);
      setNewEvent({ status: 'In Transit', location: '', note: '', courier: '', tracking_number: '' });
      setAdding(false);
      await loadEvents();
    } catch (e: any) {
      alert('Failed to add event: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm('Delete this tracking event?')) return;
    try {
      await orderAdminService.deleteTrackingEvent(id);
      await loadEvents();
    } catch (e: any) {
      alert('Failed to delete: ' + e.message);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    setSaving(true);
    try {
      await orderAdminService.updateStatus(order.id, newStatus);
      onUpdate({ status: newStatus });
      await loadEvents();
    } catch (e: any) {
      alert('Failed to update status: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const statusStyle = STATUS_STYLES[order.status] ?? STATUS_STYLES['Pending'];

  return (
    <Modal open onClose={onClose} title={`Tracking · Order #${order.id.slice(0, 8)}`} size="xl">
      <div className="space-y-5">
        {/* Status header */}
        <div className={`flex items-center gap-3 p-3 rounded-xl border ${statusStyle.badge}`}>
          <span className={`w-2.5 h-2.5 rounded-full ${statusStyle.dot} animate-pulse`} />
          <span className="text-sm font-bold uppercase tracking-wider">{order.status}</span>
          <span className="text-xs opacity-70">— {statusStyle.label}</span>
        </div>

        {/* Order summary */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-2">Customer</h4>
            <Info icon={<span>👤</span>} label="Name" value={order.customers?.full_name ?? '—'} />
            <Info icon={<Phone className="w-3 h-3" />} label="Phone" value={order.customers?.phone_number ?? '—'} mono />
            <Info icon={<MapPin className="w-3 h-3" />} label="Address" value={order.customers?.address ?? '—'} />
            <Info icon={<span>🏙️</span>} label="Area" value={order.customers?.delivery_area ?? '—'} />
          </div>
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-2">
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-2">Order</h4>
            <Info icon={<Package className="w-3 h-3" />} label="Total" value={<span className="font-bold">৳{order.total.toLocaleString()}</span>} />
            <Info icon={<span>💳</span>} label="Payment" value={
              <span className="uppercase font-bold">
                {order.payment_method === 'bkash' ? '📱 bKash' :
                 order.payment_method === 'nagad' ? '💰 Nagad' :
                 '💵 COD'}
              </span>
            } />
            <Info icon={<span>📦</span>} label="Items" value={`${order.order_items?.reduce((s, i) => s + i.quantity, 0) ?? 0} item(s)`} />
            <Info icon={<Clock className="w-3 h-3" />} label="Placed" value={new Date(order.created_at).toLocaleString()} />
          </div>
        </div>

        {/* === SHIPPING + COURIER === */}
        <div className="bg-blue-50 border border-blue-200/60 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-black uppercase tracking-widest text-blue-800 flex items-center gap-1.5">
              <Truck className="w-4 h-4" /> Courier & Tracking Number
            </h4>
            <button
              onClick={() => editingShip ? handleSaveShip() : setEditingShip(true)}
              disabled={saving}
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 disabled:opacity-50"
            >
              {editingShip ? <><Save className="w-3.5 h-3.5" /> Save</> : <span>✏️ Edit</span>}
            </button>
          </div>
          {editingShip ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">Courier</label>
                <select value={shipForm.courier} onChange={e => setShipForm({ ...shipForm, courier: e.target.value })}
                        className="w-full px-3 py-2 border border-blue-200 rounded-lg text-sm bg-white">
                  <option value="">— Select courier —</option>
                  {COURIERS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">Tracking Number</label>
                <input value={shipForm.tracking_number}
                       onChange={e => setShipForm({ ...shipForm, tracking_number: e.target.value })}
                       className="w-full px-3 py-2 border border-blue-200 rounded-lg text-sm font-mono"
                       placeholder="e.g., 8N7KQ23JKL" />
              </div>
            </div>
          ) : order.courier || order.tracking_number ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <Info icon={<Truck className="w-3 h-3" />} label="Courier" value={
                <span className="font-bold text-blue-700">🚚 {order.courier || '—'}</span>
              } />
              <Info icon={<span>📦</span>} label="Tracking #" value={
                <span className="font-mono font-bold">{order.tracking_number || '—'}</span>
              } />
            </div>
          ) : (
            <p className="text-sm text-zinc-500 italic">No courier assigned yet. Click "Edit" to set courier and tracking number.</p>
          )}
        </div>

        {/* === TRACKING TIMELINE === */}
        <div>
          <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> Tracking Timeline ({events.length} {events.length === 1 ? 'event' : 'events'})
          </h4>

          {loadingEvents ? (
            <p className="text-sm text-zinc-500">Loading events…</p>
          ) : (
            <div className="relative pl-6">
              <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-zinc-200"></div>
              {events.length === 0 ? (
                <p className="text-sm text-zinc-500 italic">No tracking events yet. Add the first one below.</p>
              ) : events.map(ev => (
                <div key={ev.id} className="relative pb-4">
                  <div className={`absolute left-[-3px] top-1.5 w-4 h-4 rounded-full border-2 border-white ${
                    STATUS_STYLES[ev.status]?.dot ?? 'bg-zinc-400'
                  }`}></div>
                  <div className="ml-6 bg-white border border-zinc-200 rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-black uppercase tracking-wider text-zinc-700">{ev.status}</div>
                        {ev.location && <div className="text-sm text-zinc-600 mt-0.5">📍 {ev.location}</div>}
                        {ev.courier && <div className="text-xs text-blue-600 mt-0.5">🚚 {ev.courier}</div>}
                        {ev.tracking_number && <div className="text-xs text-blue-600 font-mono mt-0.5">📦 {ev.tracking_number}</div>}
                        {ev.note && <div className="text-xs text-zinc-500 mt-1 italic">"{ev.note}"</div>}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[10px] text-zinc-400">{new Date(ev.created_at).toLocaleString()}</span>
                        <button onClick={() => handleDeleteEvent(ev.id)}
                                className="p-1 text-zinc-400 hover:text-red-500" title="Delete">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add new event */}
          {adding ? (
            <div className="mt-3 bg-emerald-50 border border-emerald-200/60 rounded-xl p-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">Status</label>
                  <select value={newEvent.status} onChange={e => setNewEvent({ ...newEvent, status: e.target.value })}
                          className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm bg-white">
                    {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">Location</label>
                  <input value={newEvent.location} onChange={e => setNewEvent({ ...newEvent, location: e.target.value })}
                         className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                         placeholder="e.g., Dhaka Hub" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block mb-1">Note (optional)</label>
                  <input value={newEvent.note} onChange={e => setNewEvent({ ...newEvent, note: e.target.value })}
                         className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                         placeholder="e.g., Customer will pick up tomorrow" />
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button onClick={handleAddEvent} disabled={saving}
                        className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-50">
                  Save Event
                </button>
                <button onClick={() => setAdding(false)}
                        className="px-3 py-1.5 text-xs font-bold bg-zinc-200 hover:bg-zinc-300 text-zinc-700 rounded-lg">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => setAdding(true)}
                    className="mt-3 w-full py-2 border-2 border-dashed border-zinc-300 hover:border-emerald-400 text-zinc-500 hover:text-emerald-600 rounded-xl text-xs font-bold uppercase tracking-wider transition">
              + Add Tracking Event
            </button>
          )}
        </div>

        {/* === Quick status changer === */}
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4">
          <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-3">Change Order Status</h4>
          <div className="flex flex-wrap gap-2">
            {ORDER_STATUSES.map(s => (
              <button
                key={s}
                onClick={() => handleUpdateStatus(s)}
                disabled={saving || order.status === s}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border ${
                  order.status === s
                    ? 'bg-zinc-900 text-white border-zinc-900 cursor-default'
                    : `${STATUS_STYLES[s]?.badge} hover:opacity-80`
                }`}
              >
                {order.status === s ? '✓ ' : ''}{s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

// =================== HELPERS ===================
function Info({ icon, label, value, mono }: { icon: React.ReactNode; label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="text-zinc-400 mt-0.5">{icon}</span>
      <div className="flex-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{label}</div>
        <div className={mono ? 'font-mono text-zinc-800' : 'text-zinc-800'}>{value}</div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: 'zinc' | 'amber' | 'blue' | 'emerald' }) {
  const colorMap = {
    zinc: 'border-zinc-200 bg-white text-zinc-500',
    amber: 'border-amber-200 bg-amber-50 text-amber-700',
    blue: 'border-blue-200 bg-blue-50 text-blue-700',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  } as const;
  return (
    <div className={`p-3 rounded-xl border ${colorMap[color]}`}>
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider mb-1 opacity-80">
        {icon}{label}
      </div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  );
}
