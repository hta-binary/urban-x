import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Users, Tag, Shirt, DollarSign, TrendingUp } from 'lucide-react';
import { orderAdminService, AdminOrder } from '../services/orderAdminService';
import { customerService, Customer } from '../services/customerService';
import { adminProductService, AdminProduct } from '../services/adminProductService';
import { promoAdminService, PromoCode } from '../services/promoAdminService';

interface Stat {
  label: string;
  value: string;
  icon: any;
  to: string;
  tint: string;
}

export default function Dashboard() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      orderAdminService.list(),
      customerService.list(),
      adminProductService.list(),
      promoAdminService.list(),
    ]).then(([o, c, p, pr]) => {
      setOrders(o); setCustomers(c); setProducts(p); setPromos(pr);
      setLoading(false);
    }).catch(err => { console.error(err); setLoading(false); });
  }, []);

  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const pending = orders.filter(o => o.status === 'Pending').length;

  const stats: Stat[] = [
    { label: 'Total Revenue', value: `৳${revenue.toLocaleString()}`, icon: DollarSign, to: '/admin/orders',     tint: 'bg-emerald-100 text-emerald-700' },
    { label: 'Orders',        value: String(orders.length),                   icon: ShoppingCart, to: '/admin/orders',     tint: 'bg-amber-100 text-amber-700' },
    { label: 'Pending',       value: String(pending),                         icon: TrendingUp,   to: '/admin/orders',     tint: 'bg-orange-100 text-orange-700' },
    { label: 'Products',      value: String(products.length),                 icon: Shirt,        to: '/admin/products',   tint: 'bg-sky-100 text-sky-700' },
    { label: 'Customers',     value: String(customers.length),                icon: Users,        to: '/admin/customers',  tint: 'bg-violet-100 text-violet-700' },
    { label: 'Promo Codes',   value: String(promos.length),                   icon: Tag,          to: '/admin/promo-codes',tint: 'bg-pink-100 text-pink-700' },
  ];

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-zinc-900 tracking-tight">Dashboard</h1>
        <p className="text-sm text-zinc-500 mt-1">Welcome back. Here's the latest from your store.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {stats.map(s => (
          <Link
            key={s.label}
            to={s.to}
            className="bg-white border border-zinc-200 rounded-2xl p-4 hover:border-amber-400 transition"
          >
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${s.tint}`}>
              <s.icon className="w-4 h-4" />
            </div>
            <div className="text-2xl font-black text-zinc-900">{loading ? '—' : s.value}</div>
            <div className="text-xs text-zinc-500 mt-0.5">{s.label}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="font-bold text-zinc-900 text-sm">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-amber-600 hover:underline">View all →</Link>
          </div>
          <div className="divide-y divide-zinc-100">
            {loading ? (
              <div className="p-6 text-sm text-zinc-400 text-center">Loading…</div>
            ) : orders.length === 0 ? (
              <div className="p-6 text-sm text-zinc-400 text-center">No orders yet.</div>
            ) : orders.slice(0, 5).map(o => (
              <div key={o.id} className="px-5 py-3 flex items-center justify-between text-sm">
                <div>
                  <div className="font-mono text-xs text-zinc-500">#{o.id.slice(0, 8)}</div>
                  <div className="font-medium text-zinc-900">{o.customers?.full_name ?? '—'}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-zinc-900">৳{o.total.toLocaleString()}</div>
                  <div className="text-xs text-zinc-500">{o.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-zinc-100 flex items-center justify-between">
            <h2 className="font-bold text-zinc-900 text-sm">Low Stock Products</h2>
            <Link to="/admin/products" className="text-xs text-amber-600 hover:underline">View all →</Link>
          </div>
          <div className="divide-y divide-zinc-100">
            {loading ? (
              <div className="p-6 text-sm text-zinc-400 text-center">Loading…</div>
            ) : (() => {
              const low = products
                .map(p => ({ p, total: Object.values(p.stock || {}).reduce((a: number, b: any) => a + Number(b), 0) }))
                .filter(x => x.total < 15)
                .sort((a, b) => a.total - b.total)
                .slice(0, 5);
              if (low.length === 0) return <div className="p-6 text-sm text-zinc-400 text-center">All products well-stocked.</div>;
              return low.map(({ p, total }) => (
                <div key={p.id} className="px-5 py-3 flex items-center gap-3 text-sm">
                  <img src={p.front_image} alt="" className="w-10 h-10 rounded-lg object-cover bg-zinc-100" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-zinc-900 truncate">{p.name}</div>
                    <div className="text-xs text-zinc-500 font-mono">{p.sku}</div>
                  </div>
                  <div className={`text-xs font-bold px-2 py-1 rounded-full ${total < 5 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                    {total} in stock
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
