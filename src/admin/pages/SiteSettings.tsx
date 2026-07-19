import { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { settingsService } from '../services/settingsService';

interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'textarea' | 'url';
  help?: string;
}

const FIELDS: FieldDef[] = [
  { key: 'site_name',        label: 'Site name',         type: 'text' },
  { key: 'site_tagline',     label: 'Site tagline',      type: 'text' },
  { key: 'contact_email',    label: 'Contact email',     type: 'text' },
  { key: 'contact_phone',    label: 'Contact phone',     type: 'text' },
  { key: 'currency_code',    label: 'Currency code',     type: 'text', help: 'e.g. BDT, USD' },
  { key: 'currency_symbol',  label: 'Currency symbol',   type: 'text', help: 'e.g. ৳, $' },
  { key: 'free_shipping_min',label: 'Free shipping min', type: 'number' },
  { key: 'gazipur_fee',      label: 'Gazipur fee',       type: 'number', help: 'Warehouse zone — ৳60 default' },
  { key: 'inside_dhaka_fee', label: 'Dhaka City fee',    type: 'number' },
  { key: 'outside_dhaka_fee',label: 'Outside Dhaka fee', type: 'number' },
  { key: 'social_facebook',  label: 'Facebook URL',      type: 'url' },
  { key: 'social_instagram', label: 'Instagram URL',     type: 'url' },
  { key: 'social_tiktok',    label: 'TikTok URL',        type: 'url' },
];

export default function SiteSettings() {
  const toast = useToast();
  const [values, setValues] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);

  useEffect(() => {
    settingsService.list().then(v => { setValues(v); setLoading(false); })
      .catch((e: any) => toast.error('Failed to load settings: ' + e.message));
  }, []);

  const update = (k: string, v: any) => setValues(prev => ({ ...prev, [k]: v }));

  const save = async (key: string) => {
    setSavingKey(key);
    try {
      await settingsService.upsert(key, values[key]);
      setSavedKey(key);
      toast.success(`Saved "${key}"`);
      setTimeout(() => setSavedKey(null), 1500);
    } catch (e: any) { toast.error(e.message || 'Save failed'); }
    finally { setSavingKey(null); }
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Site Settings"
        description="General configuration for the storefront"
      />

      {loading ? (
        <div className="p-8 text-sm text-zinc-400 text-center">Loading…</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {FIELDS.map(f => (
            <div key={f.key} className="bg-white border border-zinc-200 rounded-2xl p-5">
              <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">{f.label}</label>
              {f.type === 'textarea' ? (
                <textarea
                  className="w-full mt-2 px-3 py-2 border border-zinc-200 rounded-lg text-sm h-24"
                  value={values[f.key] ?? ''}
                  onChange={e => update(f.key, e.target.value)}
                />
              ) : (
                <input
                  type={f.type}
                  className="w-full mt-2 px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                  value={values[f.key] ?? ''}
                  onChange={e => update(f.key, f.type === 'number' ? Number(e.target.value) : e.target.value)}
                />
              )}
              {f.help && <p className="text-[11px] text-zinc-500 mt-1">{f.help}</p>}
              <div className="mt-3 flex justify-end">
                <button
                  onClick={() => save(f.key)}
                  disabled={savingKey === f.key}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-zinc-900 text-xs font-semibold rounded-lg disabled:opacity-50"
                >
                  {savingKey === f.key
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : savedKey === f.key ? '✓ Saved' : <><Save className="w-3.5 h-3.5" /> Save</>}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
