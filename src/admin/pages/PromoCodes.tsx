import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Loader2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { promoAdminService, PromoCode } from '../services/promoAdminService';

const EMPTY: Partial<PromoCode> = { code: '', discount_value: 0, description: '', is_active: true };

export default function PromoCodes() {
  const toast = useToast();
  const [items, setItems] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<PromoCode>>(EMPTY);

  const load = () => {
    setLoading(true);
    promoAdminService.list().then(setItems).catch((e: any) => { toast.error('Failed to load promo codes: ' + e.message); setItems([]); }).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing.code?.trim()) { toast.error('Promo code is required'); return; }
    if (!editing.discount_value || editing.discount_value <= 0) { toast.error('Discount value must be greater than 0'); return; }
    setSaving(true);
    try {
      if (editing.id) {
        await promoAdminService.update(editing.id, editing);
        toast.success('Promo code updated');
      } else {
        await promoAdminService.create(editing);
        toast.success('Promo code created');
      }
      setOpen(false); setEditing(EMPTY); load();
    } catch (e: any) { toast.error(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };
  const remove = async (p: PromoCode) => {
    if (!confirm(`Delete promo "${p.code}"?`)) return;
    try { await promoAdminService.remove(p.id); toast.success('Promo code deleted'); load(); } catch (e: any) { toast.error('Failed to delete: ' + e.message); }
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Promo Codes"
        description="Discount codes shown at checkout"
        action={
          <button onClick={() => { setEditing({ ...EMPTY }); setOpen(true); }} className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg">
            <Plus className="w-4 h-4" /> Add Promo
          </button>
        }
      />
      <DataTable
        rowKey={(p) => p.id} rows={items} emptyMessage={loading ? 'Loading…' : 'No promo codes yet.'}
        columns={[
          { key: 'code', label: 'Code', render: (p) => <span className="font-mono font-bold text-zinc-900">{p.code}</span> },
          { key: 'discount_value', label: 'Discount', render: (p) => <span className="font-semibold">৳{p.discount_value}</span> },
          { key: 'description', label: 'Description', render: (p) => <span className="text-zinc-500 text-xs">{p.description ?? '—'}</span> },
          {
            key: 'is_active', label: 'Status',
            render: (p) => p.is_active
              ? <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">ACTIVE</span>
              : <span className="px-2 py-0.5 bg-zinc-100 text-zinc-500 text-[10px] font-bold rounded-full">OFF</span>,
          },
        ]}
        actions={(p) => (
          <div className="inline-flex items-center gap-1">
            <button onClick={() => { setEditing({ ...p }); setOpen(true); }} className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600"><Edit2 className="w-3.5 h-3.5" /></button>
            <button onClick={() => remove(p)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        )}
      />
      <Modal open={open} onClose={() => setOpen(false)} title={editing.id ? 'Edit Promo Code' : 'New Promo Code'}>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Code</label>
            <input className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono uppercase" value={editing.code ?? ''} onChange={e => setEditing({ ...editing, code: e.target.value.toUpperCase() })} placeholder="URBAN10" />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Discount Amount (৳)</label>
            <input type="number" className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.discount_value ?? 0} onChange={e => setEditing({ ...editing, discount_value: Number(e.target.value) })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Description</label>
            <textarea className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm h-20" value={editing.description ?? ''} onChange={e => setEditing({ ...editing, description: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input type="checkbox" checked={editing.is_active ?? false} onChange={e => setEditing({ ...editing, is_active: e.target.checked })} />
            Active
          </label>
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
