import React, { useEffect, useState } from 'react';
import { Save, Loader2, Award, Power } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { settingsService, SiteSettings } from '../../services/settingsService';

const KEY = (k: keyof SiteSettings) => k as string;

export default function LoyaltySettings() {
  const toast = useToast();
  const [s, setS] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    settingsService.get().then((data) => {
      setS(data);
      setLoading(false);
    }).catch((e: any) => toast.error('Failed to load loyalty settings: ' + e.message));
  }, []);

  const update = (k: keyof SiteSettings, v: any) => setS((prev) => prev ? { ...prev, [k]: v } : prev);

  const save = async () => {
    if (!s) return;
    setSaving(true);
    setSaved(false);
    try {
      await Promise.all([
        settingsService.set(KEY('loyalty_enabled'),        s.loyalty_enabled),
        settingsService.set(KEY('loyalty_points_per_item'), s.loyalty_points_per_item),
        settingsService.set(KEY('loyalty_redeem_rate'),     s.loyalty_redeem_rate),
        settingsService.set(KEY('loyalty_min_redeem'),      s.loyalty_min_redeem),
        settingsService.set(KEY('loyalty_max_redeem'),      s.loyalty_max_redeem),
        settingsService.set(KEY('loyalty_award_on'),        s.loyalty_award_on),
        settingsService.set(KEY('loyalty_expire_days'),     s.loyalty_expire_days),
      ]);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      toast.success('Loyalty settings saved');
    } catch (e: any) {
      toast.error(e.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !s) {
    return (
      <div className="p-8">
        <PageHeader title="Loyalty Program" description="Loading…" />
        <div className="p-8 text-sm text-zinc-400 text-center">Loading…</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl">
      <PageHeader
        title="Loyalty Program"
        description="Configure how customers earn and redeem loyalty points."
        action={
          <button
            onClick={save}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-900 text-sm font-semibold rounded-lg disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saved ? 'Saved!' : 'Save settings'}
          </button>
        }
      />

      {/* ===== On / Off Toggle ===== */}
      <div className={`mb-6 rounded-2xl border-2 p-5 flex items-center justify-between gap-4 ${
        s.loyalty_enabled
          ? 'bg-amber-50/40 border-amber-300/60'
          : 'bg-zinc-50 border-zinc-200'
      }`}>
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            s.loyalty_enabled ? 'bg-amber-500 text-white' : 'bg-zinc-200 text-zinc-500'
          }`}>
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-black text-zinc-900">Loyalty Program</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              {s.loyalty_enabled
                ? 'Loyalty points are currently ACTIVE for all customers.'
                : 'Loyalty points are currently DISABLED. Customers cannot earn or redeem points.'}
            </p>
          </div>
        </div>
        <label className="inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            className="sr-only peer"
            checked={s.loyalty_enabled}
            onChange={(e) => update('loyalty_enabled', e.target.checked)}
          />
          <div className={`relative w-14 h-7 rounded-full transition ${
            s.loyalty_enabled ? 'bg-amber-500' : 'bg-zinc-300'
          }`}>
            <div className={`absolute top-0.5 left-0.5 bg-white w-6 h-6 rounded-full shadow transition-transform ${
              s.loyalty_enabled ? 'translate-x-7' : 'translate-x-0'
            } flex items-center justify-center`}>
              <Power className="w-3 h-3 text-amber-600" />
            </div>
          </div>
        </label>
      </div>

      {/* ===== Config Grid ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Points Earned */}
        <Card icon="⭐" title="Points Earned" subtitle="How many points a customer earns per T-shirt purchased.">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              className={input}
              value={s.loyalty_points_per_item}
              onChange={(e) => update('loyalty_points_per_item', Number(e.target.value))}
            />
            <span className="text-xs text-zinc-500 font-mono">per T-shirt</span>
          </div>
          <p className="text-[11px] text-zinc-500 mt-2">
            Example: customer buys 3 T-shirts at ৳449 each → earns{' '}
            <strong className="text-amber-600">{s.loyalty_points_per_item * 3} points</strong>
          </p>
        </Card>

        {/* Point Value */}
        <Card icon="💰" title="Point Value" subtitle="How much 1 loyalty point is worth when redeemed.">
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500 font-mono">1 Point =</span>
            <input
              type="number"
              min={0.1}
              step={0.1}
              className={input}
              value={s.loyalty_redeem_rate}
              onChange={(e) => update('loyalty_redeem_rate', Number(e.target.value))}
            />
            <span className="text-xs text-zinc-500 font-mono">৳ BDT</span>
          </div>
          <p className="text-[11px] text-zinc-500 mt-2">
            Default: 1 Point = ৳1 BDT discount on the order.
          </p>
        </Card>

        {/* Min Redeem */}
        <Card icon="🔻" title="Minimum Redeem" subtitle="Customer must have at least this many points to redeem.">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              className={input}
              value={s.loyalty_min_redeem}
              onChange={(e) => update('loyalty_min_redeem', Number(e.target.value))}
            />
            <span className="text-xs text-zinc-500 font-mono">Points</span>
          </div>
        </Card>

        {/* Max Redeem */}
        <Card icon="🔺" title="Maximum Redeem Per Order" subtitle="Customer can use at most this many points per order.">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              className={input}
              value={s.loyalty_max_redeem}
              onChange={(e) => update('loyalty_max_redeem', Number(e.target.value))}
            />
            <span className="text-xs text-zinc-500 font-mono">Points</span>
          </div>
        </Card>

        {/* Awarded On */}
        <Card icon="🚚" title="Points Awarded" subtitle="When points are credited to the customer.">
          <select
            className={input}
            value={s.loyalty_award_on}
            onChange={(e) => update('loyalty_award_on', e.target.value as 'order' | 'delivery')}
          >
            <option value="order">Immediately when order is placed</option>
            <option value="delivery">After the order is marked Delivered</option>
          </select>
        </Card>

        {/* Expiry */}
        <Card icon="⏳" title="Points Expiry" subtitle="When earned points expire. 0 = never expire.">
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              className={input}
              value={s.loyalty_expire_days}
              onChange={(e) => update('loyalty_expire_days', Number(e.target.value))}
            />
            <span className="text-xs text-zinc-500 font-mono">days (0 = never)</span>
          </div>
        </Card>
      </div>

      {/* ===== Cash Value Disclaimer ===== */}
      <div className="mt-6 rounded-2xl border-2 border-rose-200/60 bg-rose-50/40 p-5">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h3 className="text-sm font-black text-rose-900 uppercase tracking-wider">Cash Value</h3>
            <p className="text-xs text-rose-800 mt-1 leading-relaxed">
              <strong>Points cannot be exchanged for cash.</strong> Loyalty points are a non-monetary
              reward and may only be redeemed as a discount on future purchases of merchandise
              on the Urban X storefront. Points are non-transferable, have no cash value, and
              cannot be refunded, sold, or transferred between customer accounts.
            </p>
          </div>
        </div>
      </div>

      {/* ===== Live Preview ===== */}
      <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
        <h3 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-3">Live preview</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="Per T-shirt" value={`+${s.loyalty_points_per_item} pts`} />
          <Stat label="1 Point =" value={`৳${s.loyalty_redeem_rate}`} />
          <Stat label="Min redeem" value={`${s.loyalty_min_redeem} pts`} />
          <Stat label="Max / order" value={`${s.loyalty_max_redeem} pts`} />
        </div>
        <p className="text-[11px] text-zinc-500 mt-3 font-mono">
          Status: <strong className={s.loyalty_enabled ? 'text-emerald-600' : 'text-zinc-500'}>
            {s.loyalty_enabled ? 'ACTIVE' : 'DISABLED'}
          </strong>
          {' • '}Points awarded: <strong className="text-amber-600">
            {s.loyalty_award_on === 'delivery' ? 'On delivery' : 'On order'}
          </strong>
          {' • '}Expiry: <strong className="text-zinc-700">
            {s.loyalty_expire_days === 0 ? 'Never expire' : `${s.loyalty_expire_days} days`}
          </strong>
        </p>
      </div>
    </div>
  );
}

const input = 'w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent font-mono';

function Card({
  icon, title, subtitle, children,
}: { icon: string; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-base">{icon}</span>
        <h3 className="text-sm font-black text-zinc-900">{title}</h3>
      </div>
      <p className="text-[11px] text-zinc-500 mb-3">{subtitle}</p>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</div>
      <div className="text-sm font-black font-mono text-zinc-900 mt-0.5">{value}</div>
    </div>
  );
}
