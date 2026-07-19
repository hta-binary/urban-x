import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, GripVertical, Loader2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { useToast } from '../components/Toast';
import { homepageService, HomepageSection } from '../services/homepageService';

const SECTION_TYPES = [
  { value: 'featured_products', label: 'Featured Products' },
  { value: 'category',          label: 'Category Showcase' },
  { value: 'banner',            label: 'Banner / Image' },
  { value: 'bundle',            label: 'Bundle Offer' },
  { value: 'custom',            label: 'Custom HTML' },
];

const EMPTY: Partial<HomepageSection> = {
  title: '', subtitle: '', section_type: 'featured_products', config: {}, display_order: 0, is_active: true,
};

export default function HomepageEditor() {
  const toast = useToast();
  const [items, setItems] = useState<HomepageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<HomepageSection>>(EMPTY);
  const [configText, setConfigText] = useState('{}');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    homepageService.list().then(setItems).catch((e: any) => { toast.error('Failed to load sections: ' + e.message); setItems([]); }).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const startCreate = () => { setEditing({ ...EMPTY }); setConfigText('{}'); setOpen(true); };
  const startEdit = (s: HomepageSection) => {
    setEditing({ ...s });
    setConfigText(JSON.stringify(s.config ?? {}, null, 2));
    setOpen(true);
  };

  const save = async () => {
    if (!editing.title?.trim()) { toast.error('Title is required'); return; }
    let config: any = {};
    try { config = JSON.parse(configText); }
    catch { toast.error('Config must be valid JSON'); return; }
    setSaving(true);
    try {
      const payload = { ...editing, config };
      if (editing.id) { await homepageService.update(editing.id, payload); toast.success('Section updated'); }
      else { await homepageService.create(payload); toast.success('Section created'); }
      setOpen(false); load();
    } catch (e: any) { toast.error(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };
  const remove = async (s: HomepageSection) => {
    if (!confirm(`Delete section "${s.title}"?`)) return;
    try { await homepageService.remove(s.id); toast.success('Section deleted'); load(); }
    catch (e: any) { toast.error('Failed to delete: ' + e.message); }
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const newOrder = [...items];
    const target = idx + dir;
    if (target < 0 || target >= newOrder.length) return;
    [newOrder[idx], newOrder[target]] = [newOrder[target], newOrder[idx]];
    setItems(newOrder);
    try { await homepageService.reorder(newOrder.map(x => x.id)); }
    catch (e: any) { toast.error('Reorder failed: ' + e.message); load(); }
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Homepage Editor"
        description="Reorder the sections shown on the storefront home page"
        action={
          <button onClick={startCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg">
            <Plus className="w-4 h-4" /> Add Section
          </button>
        }
      />
      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-zinc-400 text-center">Loading…</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-sm text-zinc-400 text-center">No sections yet. Add one to get started.</div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {items.map((s, idx) => (
              <div key={s.id} className="px-5 py-4 flex items-center gap-3 hover:bg-zinc-50">
                <GripVertical className="w-4 h-4 text-zinc-300" />
                <div className="flex flex-col">
                  <button onClick={() => move(idx, -1)} disabled={idx === 0} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30 text-xs leading-none">▲</button>
                  <button onClick={() => move(idx, +1)} disabled={idx === items.length - 1} className="text-zinc-400 hover:text-zinc-900 disabled:opacity-30 text-xs leading-none">▼</button>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-zinc-900">{s.title}</div>
                  {s.subtitle && <div className="text-xs text-zinc-500 truncate">{s.subtitle}</div>}
                </div>
                <span className="px-2 py-0.5 bg-zinc-100 text-zinc-600 text-[10px] font-bold rounded-full uppercase font-mono">
                  {SECTION_TYPES.find(t => t.value === s.section_type)?.label ?? s.section_type}
                </span>
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${s.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-100 text-zinc-500'}`}>
                  {s.is_active ? 'VISIBLE' : 'HIDDEN'}
                </span>
                <div className="flex items-center gap-1">
                  <button onClick={() => startEdit(s)} className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600"><Edit2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => remove(s)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing.id ? 'Edit Section' : 'New Section'} size="lg">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Title</label>
            <input className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.title ?? ''} onChange={e => setEditing({ ...editing, title: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Subtitle</label>
            <input className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.subtitle ?? ''} onChange={e => setEditing({ ...editing, subtitle: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Section Type</label>
              <select className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.section_type} onChange={e => setEditing({ ...editing, section_type: e.target.value })}>
                {SECTION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Display Order</label>
              <input type="number" className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.display_order ?? 0} onChange={e => setEditing({ ...editing, display_order: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Config (JSON)</label>
            <textarea
              className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono h-32"
              value={configText}
              onChange={e => setConfigText(e.target.value)}
              placeholder='{"category": "Anime", "limit": 4}'
            />
            <p className="text-[11px] text-zinc-500 mt-1">
              For "Featured Products": <code>{`{"limit": 4}`}</code> · For "Category Showcase": <code>{`{"category": "Anime", "limit": 4}`}</code>
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input type="checkbox" checked={editing.is_active ?? false} onChange={e => setEditing({ ...editing, is_active: e.target.checked })} />
            Visible on storefront
          </label>
        </div>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-zinc-100">
          <button onClick={() => setOpen(false)} className="px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg">Cancel</button>
          <button onClick={save} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-900 text-sm font-semibold rounded-lg">Save</button>
        </div>
      </Modal>
    </div>
  );
}
