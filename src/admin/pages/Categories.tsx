import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Loader2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import ImageUploader from '../components/ImageUploader';
import { useToast } from '../components/Toast';
import { categoryService, Category } from '../services/categoryService';

const EMPTY: Partial<Category> = { name: '', slug: '', description: '', display_order: 0, is_active: true };

export default function Categories() {
  const toast = useToast();
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Category>>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    categoryService.list().then(setItems).catch((e: any) => { toast.error('Failed to load categories: ' + e.message); setItems([]); }).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing.name?.trim()) { toast.error('Name is required'); return; }
    if (!editing.slug?.trim()) { toast.error('Slug is required'); return; }
    setSaving(true);
    try {
      if (editing.id) {
        await categoryService.update(editing.id, editing);
        toast.success('Category updated');
      } else {
        await categoryService.create(editing);
        toast.success('Category created');
      }
      setOpen(false);
      setEditing(EMPTY);
      load();
    } catch (e: any) { toast.error(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };
  const remove = async (c: Category) => {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    try { await categoryService.remove(c.id); toast.success('Category deleted'); load(); } catch (e: any) { toast.error('Failed to delete: ' + e.message); }
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Categories"
        description="Organize your products into collections"
        action={
          <button onClick={() => { setEditing({ ...EMPTY }); setOpen(true); }} className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg">
            <Plus className="w-4 h-4" /> Add Category
          </button>
        }
      />
      <DataTable
        rowKey={(c) => c.id} rows={items} emptyMessage={loading ? 'Loading…' : 'No categories yet.'}
        columns={[
          {
            key: 'image', label: '',
            render: (c) => c.image_url
              ? <img src={c.image_url} alt="" className="w-10 h-10 rounded-lg object-cover bg-zinc-100" />
              : <div className="w-10 h-10 rounded-lg bg-zinc-100" />,
          },
          { key: 'name',    label: 'Name', render: (c) => <span className="font-semibold">{c.name}</span> },
          { key: 'slug',    label: 'Slug', render: (c) => <span className="font-mono text-xs text-zinc-500">{c.slug}</span> },
          { key: 'description', label: 'Description', render: (c) => <span className="text-zinc-500 text-xs">{c.description ?? '—'}</span> },
          { key: 'display_order', label: 'Order' },
          {
            key: 'is_active', label: 'Status',
            render: (c) => c.is_active
              ? <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">ACTIVE</span>
              : <span className="px-2 py-0.5 bg-zinc-100 text-zinc-500 text-[10px] font-bold rounded-full">HIDDEN</span>,
          },
        ]}
        actions={(c) => (
          <div className="inline-flex items-center gap-1">
            <button onClick={() => { setEditing({ ...c }); setOpen(true); }} className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600"><Edit2 className="w-3.5 h-3.5" /></button>
            <button onClick={() => remove(c)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        )}
      />
      <Modal open={open} onClose={() => setOpen(false)} title={editing.id ? 'Edit Category' : 'New Category'}>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Name</label>
            <input className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.name ?? ''} onChange={e => setEditing({ ...editing, name: e.target.value })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Slug</label>
            <input className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono" value={editing.slug ?? ''} onChange={e => setEditing({ ...editing, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} />
          </div>
          <div>
            <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Description</label>
            <textarea className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm h-20" value={editing.description ?? ''} onChange={e => setEditing({ ...editing, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">Display Order</label>
              <input type="number" className="w-full mt-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm" value={editing.display_order ?? 0} onChange={e => setEditing({ ...editing, display_order: Number(e.target.value) })} />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input type="checkbox" checked={editing.is_active ?? false} onChange={e => setEditing({ ...editing, is_active: e.target.checked })} />
                Active
              </label>
            </div>
          </div>
          <ImageUploader label="Category image" value={editing.image_url} onChange={(url) => setEditing({ ...editing, image_url: url })} />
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
