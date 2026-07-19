import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, GripVertical, Loader2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { faqService, Faq } from '../services/faqService';

const EMPTY: Partial<Faq> = { question: '', answer: '', display_order: 0, is_active: true };

export default function FAQManager() {
  const toast = useToast();
  const [items, setItems] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Faq>>(EMPTY);

  const load = () => {
    setLoading(true);
    faqService.list().then(setItems).catch((e: any) => { toast.error('Failed to load FAQs: ' + e.message); setItems([]); }).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing.question?.trim()) { toast.error('Question is required'); return; }
    if (!editing.answer?.trim()) { toast.error('Answer is required'); return; }
    setSaving(true);
    try {
      if (editing.id) { await faqService.update(editing.id, editing); toast.success('FAQ updated'); }
      else { await faqService.create(editing); toast.success('FAQ created'); }
      setOpen(false); setEditing(EMPTY); load();
    } catch (e: any) { toast.error(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };
  const remove = async (f: Faq) => {
    if (!confirm('Delete this FAQ?')) return;
    try { await faqService.remove(f.id); toast.success('FAQ deleted'); load(); } catch (e: any) { toast.error('Failed to delete: ' + e.message); }
  };
  const move = async (idx: number, dir: -1 | 1) => {
    const next = [...items];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setItems(next);
    try { await faqService.reorder(next.map(x => x.id)); }
    catch (e: any) { toast.error('Reorder failed: ' + e.message); load(); }
  };

  return (
    <div className="p-8">
      <PageHeader
        title="FAQ Manager"
        description="Edit the FAQs shown on the storefront"
        action={
          <button onClick={() => { setEditing({ ...EMPTY }); setOpen(true); }} className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg">
            <Plus className="w-4 h-4" /> Add FAQ
          </button>
        }
      />

      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-zinc-400 text-center">Loading…</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-sm text-zinc-400 text-center">No FAQs yet.</div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {items.map((f, idx) => (
              <div key={f.id} className="px-5 py-4 flex items-start gap-3 hover:bg-zinc-50">
                <GripVertical className="w-4 h-4 text-zinc-300 mt-1" />
                <div className="flex flex-col mt-1">
                  <button onClick={() => move(idx, -1)} disabled={idx === 0} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30 text-xs leading-none">▲</button>
                  <button onClick={() => move(idx, +1)} disabled={idx === items.length - 1} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30 text-xs leading-none">▼</button>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-zinc-900">{f.question}</div>
                  <div className="text-xs text-zinc-500 mt-0.5 line-clamp-2 whitespace-pre-line">{f.answer}</div>
                </div>
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${f.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-100 text-zinc-500'}`}>
                  {f.is_active ? 'VISIBLE' : 'HIDDEN'}
                </span>
                <div className="flex items-center gap-1">
                  <button onClick={() => { setEditing({ ...f }); setOpen(true); }} className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => remove(f)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing.id ? 'Edit FAQ' : 'New FAQ'} size="lg">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Question</label>
            <input className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.question ?? ''} onChange={e => setEditing({ ...editing, question: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Answer</label>
            <textarea className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm h-32" value={editing.answer ?? ''} onChange={e => setEditing({ ...editing, answer: e.target.value })} />
            <p className="text-[11px] text-zinc-500 mt-1">Line breaks are preserved.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Display Order</label>
              <input type="number" className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.display_order ?? 0} onChange={e => setEditing({ ...editing, display_order: Number(e.target.value) })} />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input type="checkbox" checked={editing.is_active ?? false} onChange={e => setEditing({ ...editing, is_active: e.target.checked })} />
                Visible
              </label>
            </div>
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
