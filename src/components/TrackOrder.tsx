import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Package, Search, Truck, CheckCircle2, Clock, AlertCircle, Download } from 'lucide-react';
import { downloadInvoice } from '../utils/generateInvoice';

interface OrderData {
  id: string;
  status: string;
  created_at: string;
  total_price: number;
}

export default function TrackOrder() {
  const [orderId, setOrderId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState<OrderData[] | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim()) {
      setError('Please enter a valid Order ID');
      return;
    }

    setIsLoading(true);
    setError('');
    setOrders(null);

    try {
      const res = await fetch(`/api/track/${orderId.trim()}`);
      const data = await res.json();

      if (data.success && data.orders && data.orders.length > 0) {
        setOrders(data.orders);
      } else {
        setError(data.message || 'No orders found. Please check your phone number or Order ID.');
      }
    } catch (err) {
      setError('Failed to fetch order status. Please try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusStage = (status: string) => {
    switch (status) {
      case 'Pending': return 1;
      case 'Shipped': return 2;
      case 'Delivered': return 3;
      case 'Canceled': return -1;
      default: return 1;
    }
  };



  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 min-h-[60vh] flex flex-col justify-center">
      <div className="text-center mb-10">
        <h2 className="text-4xl font-black uppercase font-sans tracking-tight text-zinc-900 flex items-center justify-center gap-3">
          <Package className="w-8 h-8 text-amber-600" /> Track Your Drop
        </h2>
        <p className="text-zinc-500 mt-2 font-mono text-sm uppercase tracking-widest">
          Enter your Secure Receipt ID or Phone Number to locate your package
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-3xl p-6 md:p-8 shadow-xl shadow-zinc-900/5 relative overflow-hidden">
        {/* Visual border accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500"></div>

        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="e.g. UX-BD-123456789 or 01712345678"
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
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              'Trace Package'
            )}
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
              className="mt-8 space-y-8"
            >
              {orders.map((order) => {
                const stage = getStatusStage(order.status);
                return (
                  <div key={order.id} className="pt-8 border-t border-zinc-150">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
                      <div>
                        <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block mb-1">
                          Secure Receipt ID
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-black font-sans text-zinc-900 uppercase tracking-tight">
                            {order.id}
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
                        <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block mb-1">
                          Order Timestamp
                        </span>
                        <span className="text-sm font-bold font-mono text-zinc-700">
                          {new Date(order.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {/* Progress Timeline */}
                    {stage === -1 ? (
                      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl flex flex-col items-center justify-center text-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center text-red-600 mb-2">
                          <AlertCircle className="w-6 h-6" />
                        </div>
                        <h4 className="text-lg font-black uppercase text-red-700 tracking-tight">Order Canceled</h4>
                        <p className="text-xs text-red-500 font-mono">This order has been voided and will not be shipped.</p>
                      </div>
                    ) : (
                      <div className="relative">
                        {/* Progress Line */}
                        <div className="absolute top-1/2 left-0 right-0 h-1 bg-zinc-100 -translate-y-1/2 z-0 hidden sm:block rounded-full"></div>
                        <div 
                          className="absolute top-1/2 left-0 h-1 bg-amber-500 -translate-y-1/2 z-0 hidden sm:block transition-all duration-1000 rounded-full"
                          style={{ width: stage === 1 ? '15%' : stage === 2 ? '50%' : '100%' }}
                        ></div>

                        <div className="flex flex-col sm:flex-row justify-between relative z-10 gap-6 sm:gap-0">
                          {/* Step 1: Pending */}
                          <div className="flex flex-row sm:flex-col items-center gap-4 sm:gap-2">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-colors duration-500 ${stage >= 1 ? 'bg-amber-500 border-white text-white shadow-lg shadow-amber-500/30' : 'bg-zinc-100 border-white text-zinc-400'}`}>
                              <Clock className="w-4 h-4" />
                            </div>
                            <div className="text-left sm:text-center">
                              <span className={`block text-xs font-black uppercase tracking-widest ${stage >= 1 ? 'text-zinc-900' : 'text-zinc-400'}`}>Pending</span>
                              <span className="text-[9px] font-mono text-zinc-400 uppercase hidden sm:block mt-0.5">Verification</span>
                            </div>
                          </div>

                          {/* Step 2: Shipped */}
                          <div className="flex flex-row sm:flex-col items-center gap-4 sm:gap-2">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-colors duration-500 ${stage >= 2 ? 'bg-amber-500 border-white text-white shadow-lg shadow-amber-500/30' : 'bg-zinc-100 border-white text-zinc-400'}`}>
                              <Truck className="w-4 h-4" />
                            </div>
                            <div className="text-left sm:text-center">
                              <span className={`block text-xs font-black uppercase tracking-widest ${stage >= 2 ? 'text-zinc-900' : 'text-zinc-400'}`}>Dispatched</span>
                              <span className="text-[9px] font-mono text-zinc-400 uppercase hidden sm:block mt-0.5">In Transit</span>
                            </div>
                          </div>

                          {/* Step 3: Delivered */}
                          <div className="flex flex-row sm:flex-col items-center gap-4 sm:gap-2">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-colors duration-500 ${stage >= 3 ? 'bg-emerald-500 border-white text-white shadow-lg shadow-emerald-500/30' : 'bg-zinc-100 border-white text-zinc-400'}`}>
                              <CheckCircle2 className="w-4 h-4" />
                            </div>
                            <div className="text-left sm:text-center">
                              <span className={`block text-xs font-black uppercase tracking-widest ${stage >= 3 ? 'text-emerald-600' : 'text-zinc-400'}`}>Delivered</span>
                              <span className="text-[9px] font-mono text-zinc-400 uppercase hidden sm:block mt-0.5">Completed</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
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
