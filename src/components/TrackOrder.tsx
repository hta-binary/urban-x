import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Package, Search, Truck, CheckCircle2, Clock, AlertCircle, Download, MapPin, Phone, CreditCard, ChevronRight, ExternalLink, Calendar, Receipt, Info as InfoIcon } from 'lucide-react';
import { downloadInvoice } from '../utils/generateInvoice';
import { orderService } from '../services/orderService';
import { supabase } from '../lib/supabase';

interface TrackEvent {
  id: string;
  status: string;
  location: string | null;
  courier: string | null;
  tracking_number: string | null;
  note: string | null;
  created_at: string;
}

interface TrackedOrder {
  id: string;
  status: string;
  created_at: string;
  total: number;
  subtotal: number;
  shipping_cost: number;
  discount: number;
  payment_method?: string;
  trx_id?: string;
  courier?: string;
  tracking_number?: string;
  customers?: any;
  order_items?: any[];
  events: TrackEvent[];
}

const STAGE_ORDER = [
  'Pending', 'Confirmed', 'Processing', 'Packed',
  'Shipped', 'In Transit', 'Out for Delivery', 'Delivered',
];

const VISIBLE_STAGES = [
  { name: 'Pending', label: 'Order Placed', icon: Clock },
  { name: 'Processing', label: 'Processing', icon: Package },
  { name: 'Shipped', label: 'Shipped', icon: Truck },
  { name: 'In Transit', label: 'In Transit', icon: MapPin },
  { name: 'Delivered', label: 'Delivered', icon: CheckCircle2 },
];

const COURIER_LINKS: Record<string, (num: string) => string> = {
  'Pathao': (num) => `https://pathao.com/tracking/?consignment_id=${num}`,
  'Steadfast': (num) => `https://steadfast.com.bd/t/${num}`,
  'RedX': (num) => `https://redx.com.bd/track-consignment/?consignment_id=${num}`,
  'Sundarban': () => 'https://sundarban-courier.com/',
  'eCourier': (num) => `https://ecourier.com.bd/track-consignment/?consignment_id=${num}`,
  'SA Poribahan': () => 'https://www.saporibahan.com.bd/',
  'Janani Express': () => 'http://jananiexpress.com.bd/',
};

function getStage(status: string): number {
  if (status === 'Cancelled') return -1;
  if (status === 'Returned') return -1;
  const idx = STAGE_ORDER.indexOf(status);
  return idx >= 0 ? idx : 0;
}

function getVisibleProgress(status: string): number {
  if (status === 'Cancelled' || status === 'Returned') return 0;
  if (['Pending', 'Confirmed'].includes(status)) return 0;
  if (['Processing', 'Packed'].includes(status)) return 25;
  if (status === 'Shipped') return 50;
  if (['In Transit', 'Out for Delivery'].includes(status)) return 75;
  if (status === 'Delivered') return 100;
  return 0;
}

function getVisibleStageActive(status: string, stepName: string): boolean {
  const currentStageIdx = STAGE_ORDER.indexOf(status);
  const stepStageIdx = STAGE_ORDER.indexOf(stepName);
  
  // Custom checks:
  if (stepName === 'Pending') return currentStageIdx >= 0; // Active if at least Pending
  if (stepName === 'Processing') return currentStageIdx >= 2 || status === 'Confirmed' || status === 'Packed'; // Active if at Confirmed, Processing, Packed or later
  if (stepName === 'Shipped') return currentStageIdx >= 4; // Active if at Shipped or later
  if (stepName === 'In Transit') return currentStageIdx >= 5 || status === 'Out for Delivery'; // Active if In Transit, Out for Delivery or later
  if (stepName === 'Delivered') return status === 'Delivered';
  return false;
}

export default function TrackOrder() {
  const [orderId, setOrderId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState<TrackedOrder[] | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim()) { setError('Please enter a valid Order ID or phone number'); return; }
    setIsLoading(true); setError(''); setOrders(null);
    try {
      const result = await orderService.trackOrder(orderId.trim());
      if (result.success && result.orders && result.orders.length > 0) {
        // For each order, fetch tracking events
        const enriched = await Promise.all(result.orders.map(async (o: any) => {
          const { data: events } = await supabase
            .from('order_tracking_events')
            .select('*').eq('order_id', o.id)
            .order('created_at', { ascending: false });
          return { ...o, events: events ?? [] } as TrackedOrder;
        }));
        setOrders(enriched);
      } else {
        setError(result.message || 'No orders found. Please check your phone number or Order ID.');
      }
    } catch (err) {
      setError('Failed to fetch order status. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 min-h-[60vh] flex flex-col justify-center">
      <div className="text-center mb-10">
        <h2 className="text-4xl font-black uppercase font-sans tracking-tight text-zinc-900 flex items-center justify-center gap-3">
          <Package className="w-8 h-8 text-amber-600" /> Track Your Drop
        </h2>
        <p className="text-zinc-500 mt-2 font-mono text-sm uppercase tracking-widest">
          Enter your Secure Receipt ID or Phone Number to locate your package
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 md:p-8 shadow-xl shadow-zinc-900/5 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500"></div>

        {/* Instruction Block */}
        <div className="bg-zinc-50 border border-zinc-150 rounded-2xl p-4.5 mb-6 text-xs text-zinc-650 leading-relaxed space-y-2">
          <div className="flex items-center gap-1.5 font-black text-zinc-800 uppercase tracking-wider text-[11px]">
            <InfoIcon className="w-4 h-4 text-amber-500 shrink-0" /> Track Instructions / অর্ডার ট্র্যাকিং নির্দেশনাবলী:
          </div>
          <ul className="list-disc pl-5 space-y-1.5 font-sans">
            <li>
              <strong>Using Phone Number (মোবাইল নম্বর দিয়ে):</strong> অর্ডার করার সময় যে ১১ ডিজিটের সচল মোবাইল নম্বর দিয়েছিলেন (যেমন: <code className="bg-zinc-200/60 px-1 py-0.5 rounded font-mono text-[10px]">01632210790</code>), সেটি ইনপুট দিয়ে ওই নম্বরের সব অর্ডার দেখতে পারবেন।
            </li>
            <li>
              <strong>Using Order ID (অর্ডার আইডি দিয়ে):</strong> অর্ডার কনফার্মেশনের পর যে ইনভয়েস/রিসিট আইডি পেয়েছিলেন (যেমন: <code className="bg-zinc-200/60 px-1 py-0.5 rounded font-mono text-[10px]">UX-BD-123456</code>), সেটি দিয়ে সরাসরি নির্দিষ্ট প্যাকেজটি ট্র্যাক করতে পারবেন।
            </li>
          </ul>
        </div>

        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="e.g. UX-BD-123456789 or 01632210790"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="w-full bg-zinc-50 border border-zinc-200 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-100 rounded-xl py-4 px-5 pl-12 text-sm uppercase font-mono font-bold tracking-wider text-zinc-900 outline-none transition placeholder-zinc-400"
            />
            <Search className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-8 py-4 bg-zinc-900 hover:bg-zinc-800 text-white font-sans font-black tracking-widest text-xs uppercase rounded-xl transition duration-300 shadow-md shadow-zinc-900/10 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Trace Package'}
          </button>
        </form>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-4 bg-red-50 border border-red-200 text-red-600 text-xs font-mono font-bold rounded-xl flex items-center gap-2 uppercase tracking-wider"
          >
            <AlertCircle className="w-4 h-4" /> {error}
          </motion.div>
        )}

        <AnimatePresence>
          {orders && orders.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-8 space-y-10"
            >
              {orders.map((order) => {
                const stage = getStage(order.status);
                return (
                  <div key={order.id} className="pt-8 border-t border-zinc-150">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
                      <div>
                        <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block mb-1">Secure Receipt ID</span>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="text-lg font-black font-sans text-zinc-900 uppercase tracking-tight">#{order.id.slice(0, 8)}</span>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' :
                            order.status === 'Cancelled' || order.status === 'Returned' ? 'bg-red-100 text-red-700' :
                            'bg-amber-100 text-amber-700'}`}>
                            {order.status}
                          </span>
                          <button
                            onClick={() => downloadInvoice(order as any)}
                            className="bg-zinc-100 hover:bg-amber-100 text-zinc-600 hover:text-amber-800 border border-zinc-200 hover:border-amber-200 px-2.5 py-1 rounded-md text-[10px] font-bold transition flex items-center gap-1 uppercase tracking-wider"
                            title="Download PDF Invoice"
                          >
                            <Download className="w-3 h-3" /> Invoice
                          </button>
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block mb-1">Order Date</span>
                        <span className="text-sm font-bold font-mono text-zinc-700">{new Date(order.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Courier info */}
                    {(order.courier || order.tracking_number) && (
                      <div className="mb-6 p-4 bg-blue-50/50 border border-blue-200/60 rounded-2xl flex flex-wrap items-center justify-between gap-4 text-xs">
                        <div className="flex items-center gap-4 flex-wrap">
                          {order.courier && (
                            <span className="font-bold">🚚 Courier: <span className="text-blue-700">{order.courier}</span></span>
                          )}
                          {order.tracking_number && (
                            <span className="font-bold font-mono">📦 Tracking #: <span className="text-blue-700">{order.tracking_number}</span></span>
                          )}
                        </div>
                        {order.courier && order.tracking_number && COURIER_LINKS[order.courier] && (
                          <a
                            href={COURIER_LINKS[order.courier](order.tracking_number)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold transition shadow-sm shadow-blue-500/10 uppercase tracking-wider"
                          >
                            Track on Courier <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}

                    {/* Cancellation/Return notice */}
                    {stage === -1 ? (
                      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl flex flex-col items-center justify-center text-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600 mb-2">
                          <AlertCircle className="w-6 h-6" />
                        </div>
                        <h4 className="text-lg font-black uppercase text-red-700 tracking-tight">Order {order.status}</h4>
                        <p className="text-xs text-red-500 font-mono">
                          {order.status === 'Cancelled' ? 'This order has been voided and will not be shipped.' : 'This order has been returned.'}
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Progress bar */}
                        <div className="relative mb-8 px-2">
                          <div className="absolute top-[18px] left-[5%] right-[5%] h-1 bg-zinc-100 z-0 hidden sm:block rounded-full"></div>
                          <div className="absolute top-[18px] left-[5%] h-1 bg-amber-500 z-0 hidden sm:block transition-all duration-1000 rounded-full"
                               style={{ width: `${getVisibleProgress(order.status) * 0.9}%` }}></div>
                          <div className="flex flex-col sm:flex-row justify-between relative z-10 gap-4 sm:gap-0">
                            {VISIBLE_STAGES.map((s) => {
                              const isActive = getVisibleStageActive(order.status, s.name);
                              const StepIcon = s.icon;
                              return (
                                <div key={s.name} className="flex flex-row sm:flex-col items-center gap-3 sm:gap-2">
                                  <div className={`w-9 h-9 rounded-full flex items-center justify-center border-4 transition-colors duration-500 ${
                                    isActive
                                      ? (s.name === 'Delivered' ? 'bg-emerald-500 border-white text-white shadow-lg shadow-emerald-500/30' : 'bg-amber-500 border-white text-white shadow-lg shadow-amber-500/30')
                                      : 'bg-zinc-100 border-white text-zinc-400'}`}>
                                    <StepIcon className="w-4 h-4" />
                                  </div>
                                  <div className="text-left sm:text-center">
                                    <span className={`block text-[10px] font-black uppercase tracking-wider ${
                                      isActive ? (s.name === 'Delivered' ? 'text-emerald-600' : 'text-zinc-900') : 'text-zinc-400'}`}>
                                      {s.label}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Detailed timeline from tracking events */}
                        {order.events.length > 0 && (
                          <div className="mt-8 bg-zinc-50/50 border border-zinc-200/80 rounded-2xl p-5">
                            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-4 flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-amber-500" /> Tracking Updates
                            </h4>
                            <div className="relative pl-6">
                              <div className="absolute left-2.5 top-2 bottom-2 w-0.5 bg-zinc-200"></div>
                              {order.events.map((ev, evIdx) => (
                                <div key={ev.id} className="relative pb-5 last:pb-0">
                                  <div className={`absolute left-[-21.5px] top-1.5 w-4 h-4 rounded-full border-2 border-white ${
                                    evIdx === 0
                                      ? (ev.status === 'Delivered' ? 'bg-emerald-500 ring-4 ring-emerald-500/20' : 'bg-amber-500 ring-4 ring-amber-500/20')
                                      : 'bg-zinc-300'
                                  }`}></div>
                                  <div className="bg-white border border-zinc-150 rounded-xl p-3.5 shadow-sm hover:border-zinc-300 transition">
                                    <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                                      <div className="text-xs font-black uppercase tracking-wider text-zinc-900">{ev.status}</div>
                                      <div className="text-[10px] text-zinc-400 font-mono">{new Date(ev.created_at).toLocaleString()}</div>
                                    </div>
                                    {ev.location && <div className="text-xs text-zinc-600 mt-1">📍 {ev.location}</div>}
                                    {ev.note && <div className="text-xs text-zinc-500 mt-1 italic">"{ev.note}"</div>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {/* Quick order details */}
                    <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <Info label="Total" value={`৳${Number(order.total).toLocaleString()}`} />
                      <Info label="Items" value={order.order_items?.reduce((s, i) => s + i.quantity, 0) ?? 0} />
                      <Info label="Payment" value={
                        order.payment_method === 'bkash' ? '📱 bKash' :
                        order.payment_method === 'nagad' ? '💰 Nagad' :
                        '💵 COD'
                      } />
                      <Info label="Phone" value={order.customers?.phone_number ?? '—'} />
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function Info({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-2">
      <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">{label}</div>
      <div className="text-xs font-bold text-zinc-900 mt-0.5 truncate">{value}</div>
    </div>
  );
}
