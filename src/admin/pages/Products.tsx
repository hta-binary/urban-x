import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Plus, Edit2, Trash2, Star } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import ImageUploader from '../components/ImageUploader';
import { adminProductService, AdminProduct } from '../services/adminProductService';

const EMPTY: Partial<AdminProduct> = {
  sku: '', name: '', tagline: '', description: '',
  price: 449, rating: 0, reviews_count: 0, category: 'Motorsport',
  features: [], colors: [], sizes: ['M', 'L', 'XL'], stock: {}, is_featured: false,
};

const KNOWN_CATEGORIES = ['Motorsport', 'Anime', 'Streetwear', 'Solid'];

function parseList(s: string): string[] {
  return s.split(',').map(x => x.trim()).filter(Boolean);
}

function stockToString(stock: Record<string, number> | undefined): string {
  if (!stock) return '';
  return Object.entries(stock).map(([k, v]) => `${k}:${v}`).join(', ');
}

function stringToStock(s: string): Record<string, number> {
  const out: Record<string, number> = {};
  s.split(',').map(x => x.trim()).filter(Boolean).forEach(pair => {
    const [k, v] = pair.split(':').map(z => z.trim());
    if (k && v && !isNaN(Number(v))) out[k] = Number(v);
  });
  return out;
}

function toLocalInput(iso: string): string {
  // Convert ISO string to "YYYY-MM-DDTHH:mm" for <input type="datetime-local">
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function Products() {
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<AdminProduct>>(EMPTY);
  const [features, setFeatures] = useState('');
  const [colors, setColors] = useState('');
  const [sizes, setSizes] = useState('M, L, XL');
  const [stock, setStock] = useState('');

  const load = () => {
    setLoading(true);
    adminProductService.list().then(setItems).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const startCreate = () => {
    setEditing({ ...EMPTY });
    setFeatures(''); setColors(''); setSizes('M, L, XL'); setStock('');
    setOpen(true);
  };
  const startEdit = (p: AdminProduct) => {
    setEditing({ ...p });
    setFeatures((p.features ?? []).join('\n'));
    setColors((p.colors ?? []).join(', '));
    setSizes((p.sizes ?? []).join(', '));
    setStock(stockToString(p.stock));
    setOpen(true);
  };

  const save = async () => {
    const payload: Partial<AdminProduct> = {
      ...editing,
      features: features.split('\n').map(x => x.trim()).filter(Boolean),
      colors: parseList(colors),
      sizes: parseList(sizes),
      stock: stringToStock(stock),
    };
    try {
      if (editing.id) await adminProductService.update(editing.id, payload);
      else await adminProductService.create(payload);
      setOpen(false);
      load();
      // Tell the storefront (open in another tab or this same tab) to refetch
      try {
        localStorage.setItem('ux_products_changed', String(Date.now()));
        window.dispatchEvent(new CustomEvent('ux_products_changed'));
      } catch {}
    } catch (e: any) { alert(e.message); }
  };

  const remove = async (p: AdminProduct) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    await adminProductService.remove(p.id);
    load();
    try {
      localStorage.setItem('ux_products_changed', String(Date.now()));
      window.dispatchEvent(new CustomEvent('ux_products_changed'));
    } catch {}
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Products"
        description={`${items.length} products in your catalog`}
        action={
          <button onClick={startCreate} className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg">
            <Plus className="w-4 h-4" /> Add Product
          </button>
        }
      />

      <DataTable
        rowKey={(p) => p.id}
        rows={items}
        emptyMessage={loading ? 'Loading…' : 'No products yet. Add your first product.'}
        columns={[
          {
            key: 'image', label: '',
            render: (p) => p.front_image
              ? <img src={p.front_image} alt="" className="w-10 h-10 rounded-lg object-cover bg-zinc-100" />
              : <div className="w-10 h-10 rounded-lg bg-zinc-100" />,
          },
          { key: 'sku',         label: 'SKU',     render: (p) => <span className="font-mono text-xs">{p.sku}</span> },
          { key: 'name',        label: 'Name',    render: (p) => <div className="font-medium max-w-xs truncate">{p.name}</div> },
          { key: 'category',    label: 'Category' },
          { key: 'price',       label: 'Price',   render: (p) => <span className="font-semibold">৳{p.price.toLocaleString()}</span> },
          {
            key: 'rating', label: 'Rating',
            render: (p) => (
              <span className="inline-flex items-center gap-1 text-xs">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {p.rating.toFixed(2)} <span className="text-zinc-400">({p.reviews_count})</span>
              </span>
            ),
          },
          {
            key: 'stock', label: 'Stock',
            render: (p: AdminProduct) => {
              const total = Object.values(p.stock || {}).reduce((a: number, b: any) => a + Number(b), 0);
              return <span className={total < 10 ? 'text-red-600 font-semibold' : ''}>{total}</span>;
            },
          },
          {
            key: 'is_featured', label: 'Featured',
            render: (p) => p.is_featured
              ? <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded-full">YES</span>
              : <span className="text-zinc-300 text-xs">—</span>,
          },
        ]}
        actions={(p) => (
          <div className="inline-flex items-center gap-1">
            <button onClick={() => startEdit(p)} className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-600"><Edit2 className="w-3.5 h-3.5" /></button>
            <button onClick={() => remove(p)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        )}
      />

      <Modal open={open} onClose={() => setOpen(false)} title={editing.id ? 'Edit Product' : 'New Product'} size="xl">
        <div className="grid grid-cols-2 gap-4">
          <Field label="SKU"><input className={input} value={editing.sku ?? ''} onChange={e => setEditing({ ...editing, sku: e.target.value })} /></Field>
          <Field label="Category">
            <select className={input} value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value })}>
              {KNOWN_CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Name" className="col-span-2">
            <input className={input} value={editing.name ?? ''} onChange={e => setEditing({ ...editing, name: e.target.value })} />
          </Field>
          <Field label="Tagline" className="col-span-2">
            <input className={input} value={editing.tagline ?? ''} onChange={e => setEditing({ ...editing, tagline: e.target.value })} />
          </Field>
          <Field label="Description" className="col-span-2">
            <textarea className={input + ' h-24'} value={editing.description ?? ''} onChange={e => setEditing({ ...editing, description: e.target.value })} />
          </Field>
          <Field label="Price (৳)"><input type="number" className={input} value={editing.price ?? 0} onChange={e => setEditing({ ...editing, price: Number(e.target.value) })} /></Field>
          <Field label="Rating"><input type="number" step="0.1" min={0} max={5} className={input} value={editing.rating ?? 0} onChange={e => setEditing({ ...editing, rating: Number(e.target.value) })} /></Field>
          <Field label="Reviews Count"><input type="number" className={input} value={editing.reviews_count ?? 0} onChange={e => setEditing({ ...editing, reviews_count: Number(e.target.value) })} /></Field>
          <Field label="Sizes (comma separated)"><input className={input} value={sizes} onChange={e => setSizes(e.target.value)} /></Field>
          <Field label="Colors (comma separated)" className="col-span-2"><input className={input} value={colors} onChange={e => setColors(e.target.value)} /></Field>
          <Field label="Stock (Size:Qty, comma separated)" className="col-span-2">
            <input className={input} placeholder="M:10, L:15, XL:8" value={stock} onChange={e => setStock(e.target.value)} />
          </Field>
          <Field label="Features (one per line)" className="col-span-2">
            <textarea className={input + ' h-24'} value={features} onChange={e => setFeatures(e.target.value)} />
          </Field>
          <div className="col-span-2 flex items-center gap-2">
            <input type="checkbox" id="feat" checked={editing.is_featured ?? false} onChange={e => setEditing({ ...editing, is_featured: e.target.checked })} />
            <label htmlFor="feat" className="text-sm text-zinc-700">Featured on storefront</label>
          </div>
          <div className="col-span-2 grid grid-cols-2 gap-4">
            <ImageUploader label="Front image" value={editing.front_image} onChange={(url) => setEditing({ ...editing, front_image: url })} />
            <ImageUploader label="Back image (optional)" value={editing.back_image} onChange={(url) => setEditing({ ...editing, back_image: url })} />
          </div>

          {/* === Countdown / Sale === */}
          <div className="col-span-2 mt-4 p-4 bg-amber-50/40 border border-amber-200/60 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-amber-800">
              <span className="text-base">⏰</span>
              <h3 className="text-xs font-black uppercase tracking-widest">Discount Countdown Timer (Optional)</h3>
            </div>
            <p className="text-[11px] text-zinc-600">Set a discount % and end date to display a live countdown on the storefront.</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Discount %">
                <input
                  type="number" min={0} max={90} className={input}
                  value={editing.discount_percent ?? 0}
                  onChange={e => setEditing({ ...editing, discount_percent: Number(e.target.value) })}
                />
              </Field>
              <Field label="Sale Badge Text">
                <input
                  className={input}
                  placeholder="LIMITED OFFER"
                  value={editing.sale_badge_text ?? 'LIMITED OFFER'}
                  onChange={e => setEditing({ ...editing, sale_badge_text: e.target.value })}
                />
              </Field>
              <Field label="Starts At">
                <input
                  type="datetime-local" className={input}
                  value={editing.discount_starts_at ? toLocalInput(editing.discount_starts_at) : ''}
                  onChange={e => setEditing({ ...editing, discount_starts_at: e.target.value ? new Date(e.target.value).toISOString() : null })}
                />
              </Field>
              <Field label="Ends At">
                <input
                  type="datetime-local" className={input}
                  value={editing.discount_ends_at ? toLocalInput(editing.discount_ends_at) : ''}
                  onChange={e => setEditing({ ...editing, discount_ends_at: e.target.value ? new Date(e.target.value).toISOString() : null })}
                />
              </Field>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-zinc-100">
          <button onClick={() => setOpen(false)} className="px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg">Cancel</button>
          <button onClick={save} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-900 text-sm font-semibold rounded-lg">Save</button>
        </div>
      </Modal>
    </div>
  );
}

const input = 'w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent';

function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
