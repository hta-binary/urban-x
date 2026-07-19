import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Loader2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { bundleService, BundleOffer } from '../services/bundleService';

const EMPTY: Partial<BundleOffer> = {
  name: '', description: '', bundle_type: 'tiered', min_quantity: 2,
  discount_type: 'fixed', discount_value: 0, bundle_price: 0, is_active: true,
};

export default function BundleOffers() {
  const toast = useToast();
  const [items, setItems] = useState<BundleOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<BundleOffer>>(EMPTY);

  const load = () => {
    setLoading(true);
    bundleService.list().then(setItems).catch((e: any) => { toast.error('Failed to load bundles: ' + e.message); setItems([]); }).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing.name?.trim()) { toast.error('Bundle name is required'); return; }
    setSaving(true);
    try {
      if (editing.id) { await bundleService.update(editing.id, editing); toast.success('Bundle updated'); }
      else { await bundleService.create(editing); toast.success('Bundle created'); }
      setOpen(false); setEditing(EMPTY); load();
    } catch (e: any) { toast.error(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };
  const remove = async (b: BundleOffer) => {
    if (!confirm(`Delete bundle "${b.name}"?`)) return;
    try { await bundleService.remove(b.id); toast.success('Bundle deleted'); load(); } catch (e: any) { toast.error('Failed to delete: ' + e.message); }
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Bundle Offers"
        description="Quantity-based discounts (e.g. 2 for ৳829)"
        action={
          <button onClick={() => { setEditing({ ...EMPTY }); setOpen(true); }} className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg">
            <Plus className="w-4 h-4" /> Add Bundle
          </button>
        }
      />
      <DataTable
        rowKey={(b) => b.id} rows={items} emptyMessage={loading ? 'Loading…' : 'No bundles yet.'}
        columns={[
          { key: 'name', label: 'Name', render: (b) => <span className="font-semibold">{b.name}</span> },
          { key: 'bundle_type', label: 'Type', render: (b) => <span className="font-mono text-xs uppercase">{b.bundle_type}</span> },
          { key: 'min_quantity', label: 'Min Qty' },
          {
            key: 'value', label: 'Value',
            render: (b) => b.bundle_type === 'fixed' || b.bundle_price
              ? <span className="font-bold">৳{b.bundle_price}</span>
              : <span className="font-bold">{b.discount_value}{b.discount_type === 'percent' ? '%' : '৳'} off</span>,
          },
          {
            key: 'is_active', label: 'Status',
            render: (b) => b.is_active
              ? <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">ACTIVE</span>
              : <span className="px-2 py-0.5 bg-zinc-100 text-zinc-500 text-[10px] font-bold rounded-full">OFF</span>,
          },
        ]}
        actions={(b) => (
          <div className="inline-flex items-center gap-1">
            <button onClick={() => { setEditing({ ...b }); setOpen(true); }} className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600"><Edit2 className="w-3.5 h-3.5" /></button>
            <button onClick={() => remove(b)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        )}
      />
      <Modal open={open} onClose={() => setOpen(false)} title={editing.id ? 'Edit Bundle Offer' : 'New Bundle Offer'} size="lg">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Name</label>
            <input className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.name ?? ''} onChange={e => setEditing({ ...editing, name: e.target.value })} />
          </div>
          <div className="col-span-2">
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Description</label>
            <textarea className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm h-20" value={editing.description ?? ''} onChange={e => setEditing({ ...editing, description: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Type</label>
            <select className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.bundle_type} onChange={e => setEditing({ ...editing, bundle_type: e.target.value })}>
              <option value="tiered">Tiered (quantity-based)</option>
              <option value="bogo">BOGO (Buy 1 Get 1)</option>
              <option value="fixed">Fixed bundle price</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Min Quantity</label>
            <input type="number" min={2} className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.min_quantity ?? 2} onChange={e => setEditing({ ...editing, min_quantity: Number(e.target.value) })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Discount Type</label>
            <select className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.discount_type} onChange={e => setEditing({ ...editing, discount_type: e.target.value })}>
              <option value="fixed">Fixed (৳)</option>
              <option value="percent">Percent (%)</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Discount Value</label>
            <input type="number" className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.discount_value ?? 0} onChange={e => setEditing({ ...editing, discount_value: Number(e.target.value) })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Bundle Price (if fixed)</label>
            <input type="number" className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.bundle_price ?? 0} onChange={e => setEditing({ ...editing, bundle_price: Number(e.target.value) })} />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input type="checkbox" checked={editing.is_active ?? false} onChange={e => setEditing({ ...editing, is_active: e.target.checked })} />
              Active
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-zinc-100">
          <button onClick={() => setOpen(false)} disabled={saving} className="px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg disabled:opacity-50">Cancel</button>
          <button onClick={save} disabled={saving} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-900 text-sm font-semibold rounded-lg disabled:opacity-50 inline-flex items-center gap-2">
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
