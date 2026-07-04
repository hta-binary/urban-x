import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Lock, 
  Check, 
  ShoppingBag, 
  ShieldCheck, 
  RefreshCw, 
  Phone, 
  MapPin, 
  MessageSquare, 
  User, 
  ChevronLeft, 
  Sparkles, 
  CreditCard, 
  Truck, 
  AlertCircle,
  ArrowRight,
  Send,
  Bot,
  Info,
  ExternalLink,
  Download
} from 'lucide-react';
import { downloadInvoice } from '../utils/generateInvoice';
import { CartItem, Order, calculateBundleDiscount } from '../types';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  appliedPromo: { code: string; discountValue: number } | null;
  onApplyPromo: (code: string) => Promise<boolean>;
  onRemovePromo: () => void;
  onOrderCompleted: (order: Order) => void;
}

export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  appliedPromo,
  onApplyPromo,
  onRemovePromo,
  onOrderCompleted
}: CheckoutModalProps) {
  const [step, setStep] = useState<'info' | 'payment' | 'processing' | 'success'>('info');
  const [promoInput, setPromoInput] = useState<string>('');
  const [promoError, setPromoError] = useState<string>('');

  // Shipping Form State (Localized for Bangladesh)
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryArea, setDeliveryArea] = useState<'dhaka' | 'country'>('dhaka');
  const [customerNote, setCustomerNote] = useState('');

  // Payment Form Choice
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'whatsapp' | 'telegram'>('cod');

  // Form errors
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Generated Order Details State
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Telegram Automatic Order Status
  const [telegramStatus, setTelegramStatus] = useState<'idle' | 'sending' | 'error' | 'success'>('idle');
  const [tgErrorType, setTgErrorType] = useState<'NONE' | 'CREDENTIALS_MISSING' | 'API_ERROR' | 'UNKNOWN'>('NONE');

  // Math conversions in BDT
  const subtotal = cartItems.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const { bundleDiscount } = calculateBundleDiscount(cartItems);
  const promoDiscount = appliedPromo ? appliedPromo.discountValue : 0;
  
  const totalDiscount = bundleDiscount + promoDiscount;
  
  // Free shipping at ৳999 BDT (after discounts)
  const isFreeShipping = (subtotal - totalDiscount) >= 999;
  
  // Localized shipping: 60 TK inside Dhaka & Gazipur, 120 TK whole Bangladesh
  const shippingCost = subtotal === 0 ? 0 : (isFreeShipping ? 0 : (deliveryArea === 'dhaka' ? 60 : 120));

  const total = subtotal - totalDiscount + shippingCost;

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError('');
    if (!promoInput.trim()) return;
    
    const success = await onApplyPromo(promoInput.toUpperCase().trim());
    if (!success) {
      setPromoError('Invalid promo code');
    } else {
      setPromoInput('');
    }
  };

  const validateInfo = () => {
    const newErrors: { [key: string]: string } = {};
    if (!fullName.trim()) newErrors.fullName = 'আপনার নাম প্রয়োজন (Full Name is required)';
    
    // Bangladesh mobile format validation
    const cleanPhone = phoneNumber.trim().replace(/[\s-+]/g, '');
    if (!phoneNumber.trim()) {
      newErrors.phoneNumber = 'মোবাইল নাম্বার প্রয়োজন (Phone Number is required)';
    } else if (cleanPhone.length < 11) {
      newErrors.phoneNumber = 'সঠিক ১১-ডিজিট নাম্বার দিন (Enter a valid 11-digit phone number)';
    }
    
    if (!address.trim()) newErrors.address = 'পূর্ণাঙ্গ ডেলিভারি ঠিকানা দিন (Full Shipping Address is required)';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'info') {
      if (validateInfo()) {
        setStep('payment');
        setErrors({});
      }
    }
  };

  const generateOrderObject = (idPrefix: string): Order => {
    const orderId = `${idPrefix}-${Math.floor(100000 + Math.random() * 900000)}`;
    const trackingNumber = `UX-BD-${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    
    return {
      id: orderId,
      date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      items: cartItems.map((item) => ({
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        size: item.selectedSize,
        color: item.selectedColor,
        isCustom: item.isCustom,
        image: item.product.images.front
      })),
      subtotal,
      discount: totalDiscount,
      tax: 0, 
      shipping: shippingCost,
      total,
      shippingDetails: {
        fullName,
        email: phoneNumber,
        address,
        city: deliveryArea === 'dhaka' ? 'Dhaka / Gazipur' : 'Outside Dhaka (Bangladesh)',
        postalCode: '1000',
        country: 'Bangladesh'
      },
      status: 'Processing',
      trackingNumber
    };
  };

  const handleTelegramCheckout = async () => {
    setStep('processing');
    setTelegramStatus('sending');
    setTgErrorType('NONE');
    
    const finalOrder = generateOrderObject('UX-TG');
    const itemsData = cartItems.map(item => ({
      product: {
        name: item.product.name,
        price: item.product.price
      },
      selectedSize: item.selectedSize,
      quantity: item.quantity
    }));

    try {
      const response = await fetch('/api/telegram-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          order: finalOrder,
          items: itemsData,
          fullName,
          phoneNumber,
          address,
          deliveryArea,
          customerNote,
          subtotal,
          discount: totalDiscount,
          shippingCost,
          total
        })
      });

      if (response.ok) {
        onOrderCompleted(finalOrder);
        setConfirmedOrder(finalOrder);
        setTelegramStatus('success');
        setStep('success');
      } else {
        const data = await response.json().catch(() => ({}));
        setStep('payment');
        setTelegramStatus('error');
        
        if (response.status === 412 || data.error === 'CREDENTIALS_MISSING') {
          setTgErrorType('CREDENTIALS_MISSING');
        } else {
          setTgErrorType('API_ERROR');
        }

        const itemsText = cartItems.map(item => `• ${item.product.name} (Size: ${item.selectedSize}, Qty: ${item.quantity})`).join('\n');
        const text = 
          `🔥 URBAN X STREETWEAR BANGLADESH - NEW DROP ORDER 🔥\n\n` +
          `👤 নাম / Name: ${fullName}\n` +
          `📞 মোবাইল / Phone: ${phoneNumber}\n` +
          `📍 ঠিকানা / Address: ${address}\n` +
          `🚚 ডেলিভারি এরিয়া / Area: ${deliveryArea === 'dhaka' ? 'Inside Dhaka & Gazipur (৳60)' : 'Outside Dhaka / Whole Bangladesh (৳120)'}\n` +
          (customerNote.trim() ? `📝 নোট / Note: ${customerNote}\n` : '') +
          `💳 পেমেন্ট পদ্ধতি / Payment: Cash on Delivery\n\n` +
          `📦 অর্ডার আইটেম সমূহ / Items Ordered:\n${itemsText}\n\n` +
          `💵 Subtotal: ৳${subtotal.toFixed(0)}\n` +
          (totalDiscount > 0 ? `🎁 Discount: -৳${totalDiscount.toFixed(0)}\n` : '') +
          `🚚 Delivery Fee: ৳${shippingCost.toFixed(0)}\n` +
          `💰 Grand Total: ৳${total.toFixed(0)} BDT\n\n` +
          `⚡ Please verify my order drop! Thank you.`;

        navigator.clipboard.writeText(text).then(() => {
          window.open(`https://wa.me/8801632210790?text=${encodeURIComponent(text)}`, '_blank');
        }).catch(() => {
          window.open(`https://wa.me/8801632210790?text=${encodeURIComponent(text)}`, '_blank');
        });
      }
    } catch (error) {
      console.error('Error submitting Telegram order:', error);
      setStep('payment');
      setTelegramStatus('error');
      setTgErrorType('UNKNOWN');

      const itemsText = cartItems.map(item => `• ${item.product.name} (Size: ${item.selectedSize}, Qty: ${item.quantity})`).join('\n');
      const text = 
        `🔥 URBAN X STREETWEAR BANGLADESH - NEW DROP ORDER 🔥\n\n` +
        `👤 নাম / Name: ${fullName}\n` +
        `📞 মোবাইল / Phone: ${phoneNumber}\n` +
        `📍 ঠিকানা / Address: ${address}\n` +
        `🚚 ডেলিভারি এরিয়া / Area: ${deliveryArea === 'dhaka' ? 'Inside Dhaka & Gazipur (৳60)' : 'Outside Dhaka / Whole Bangladesh (৳120)'}\n` +
        (customerNote.trim() ? `📝 নোট / Note: ${customerNote}\n` : '') +
        `💳 পেমেন্ট পদ্ধতি / Payment: Cash on Delivery\n\n` +
        `📦 অর্ডার আইটেম সমূহ / Items Ordered:\n${itemsText}\n\n` +
        `💵 Subtotal: ৳${subtotal.toFixed(0)}\n` +
        (totalDiscount > 0 ? `🎁 Discount: -৳${totalDiscount.toFixed(0)}\n` : '') +
        `🚚 Delivery Fee: ৳${shippingCost.toFixed(0)}\n` +
        `💰 Grand Total: ৳${total.toFixed(0)} BDT\n\n` +
        `⚡ Please verify my order drop! Thank you.`;

      navigator.clipboard.writeText(text).then(() => {
        window.open(`https://wa.me/8801632210790?text=${encodeURIComponent(text)}`, '_blank');
      }).catch(() => {
        window.open(`https://wa.me/8801632210790?text=${encodeURIComponent(text)}`, '_blank');
      });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="checkout-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="absolute inset-0" onClick={step !== 'processing' ? onClose : undefined}></div>

          <motion.div
            id="checkout-modal-panel"
            initial={{ opacity: 0, scale: 0.98, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 15 }}
            className="relative w-full h-full md:h-auto max-w-4xl bg-white md:border border-zinc-200 md:rounded-[32px] shadow-2xl text-zinc-800 overflow-hidden md:max-h-[92vh] flex flex-col z-10"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100 bg-zinc-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <span className="text-[10px] font-mono tracking-widest text-zinc-400 uppercase block font-black">Secure Tunnel</span>
                  <h2 className="text-sm font-sans font-black uppercase text-zinc-900 tracking-tight">UrbanX Checkout Desk</h2>
                </div>
              </div>
              
              {step !== 'processing' && step !== 'success' && (
                <button
                  id="checkout-close-btn"
                  onClick={onClose}
                  className="p-2 hover:bg-zinc-150 rounded-full text-zinc-400 hover:text-zinc-900 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8">
              {step !== 'success' && step !== 'processing' && (
                <div className="max-w-md mx-auto mb-8">
                  <div className="relative flex items-center justify-between">
                    <div className="absolute top-[18px] left-[15%] right-[15%] h-0.5 bg-zinc-100 -z-10"></div>
                    <div 
                      className="absolute top-[18px] left-[15%] h-0.5 bg-amber-500 -z-10 transition-all duration-300"
                      style={{ width: step === 'payment' ? '70%' : '0%' }}
                    ></div>

                    <button 
                      type="button" 
                      onClick={() => setStep('info')}
                      className="flex flex-col items-center gap-2 outline-none group"
                    >
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-bold border transition-all ${
                        step === 'info' 
                          ? 'bg-zinc-900 text-white border-zinc-900 shadow-md scale-105' 
                          : 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                      }`}>
                        {step === 'payment' ? <Check className="w-4.5 h-4.5" /> : '1'}
                      </div>
                      <span className={`text-[10px] font-sans font-black uppercase tracking-wider ${step === 'info' ? 'text-zinc-900' : 'text-zinc-400'}`}>
                        Delivery Address
                      </span>
                    </button>

                    <div className="flex flex-col items-center gap-2">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-bold border transition-all ${
                        step === 'payment' 
                          ? 'bg-zinc-900 text-white border-zinc-900 shadow-md scale-105' 
                          : 'bg-white text-zinc-300 border-zinc-200'
                      }`}>
                        2
                      </div>
                      <span className={`text-[10px] font-sans font-black uppercase tracking-wider ${step === 'payment' ? 'text-zinc-900' : 'text-zinc-400'}`}>
                        Place Order
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className={`space-y-6 ${step === 'success' ? 'lg:col-span-12 max-w-2xl mx-auto w-full' : 'lg:col-span-7'}`}>
                  {step === 'info' && (
                    <form onSubmit={handleNextStep} className="space-y-5">
                      <div className="border-b border-zinc-100 pb-3">
                        <h3 className="text-base font-black font-sans uppercase tracking-tight text-zinc-900 flex items-center gap-2">
                          <MapPin className="w-5 h-5 text-amber-500" />
                          Delivery Manifest <span className="text-zinc-400 font-normal">/ ডেলিভারি তথ্য</span>
                        </h3>
                        <p className="text-[11px] text-zinc-500 mt-1">
                          আপনার সঠিক নাম ও ঠিকানা প্রদান করুন যা ডেলিভারির জন্য ব্যবহৃত হবে।
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          Full Name <span className="text-zinc-500 font-normal">(আপনার নাম)</span> <span className="text-amber-500">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                            <User className="w-4 h-4" />
                          </div>
                          <input
                            id="checkout-fullname"
                            type="text"
                            placeholder="e.g., Himel Mondal"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className={`w-full pl-10 pr-4 py-3 bg-zinc-50 border ${
                              errors.fullName ? 'border-red-500 focus:ring-red-200/50' : 'border-zinc-200 focus:border-zinc-400'
                            } focus:bg-white focus:ring-4 focus:ring-zinc-100 rounded-2xl text-xs font-semibold outline-none text-zinc-800 transition placeholder-zinc-400`}
                          />
                        </div>
                        {errors.fullName && (
                          <p className="text-[10px] text-red-500 font-mono font-bold flex items-center gap-1 mt-1">
                            <AlertCircle className="w-3 h-3" /> {errors.fullName}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          Mobile Number <span className="text-zinc-500 font-normal">(মোবাইল নাম্বার)</span> <span className="text-amber-500">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                            <Phone className="w-4 h-4" />
                          </div>
                          <input
                            id="checkout-phone"
                            type="tel"
                            placeholder="e.g., 01712345678"
                            required
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value.replace(/[^\d+-\s]/g, ''))}
                            className={`w-full pl-10 pr-4 py-3 bg-zinc-50 border font-mono ${
                              errors.phoneNumber ? 'border-red-500 focus:ring-red-200/50' : 'border-zinc-200 focus:border-zinc-400'
                            } focus:bg-white focus:ring-4 focus:ring-zinc-100 rounded-2xl text-xs font-semibold outline-none text-zinc-800 transition placeholder-zinc-400`}
                          />
                        </div>
                        {errors.phoneNumber && (
                          <p className="text-[10px] text-red-500 font-mono font-bold flex items-center gap-1 mt-1">
                            <AlertCircle className="w-3 h-3" /> {errors.phoneNumber}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          Select Delivery Zone <span className="text-zinc-500 font-normal">(ডেলিভারি এলাকা)</span> <span className="text-amber-500">*</span>
                        </label>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <button
                            type="button"
                            onClick={() => setDeliveryArea('dhaka')}
                            className={`p-4 rounded-2xl text-left border-2 transition-all duration-300 flex flex-col justify-between relative overflow-hidden ${
                              deliveryArea === 'dhaka'
                                ? 'border-amber-500 bg-amber-50/20 text-zinc-950 shadow-md ring-4 ring-amber-500/10'
                                : 'border-zinc-150 hover:border-zinc-300 text-zinc-600 bg-white'
                            }`}
                          >
                            <div className="space-y-1">
                              <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">
                                🏙️ Inside Dhaka / Gazipur
                              </span>
                              <span className="text-[10px] text-zinc-500 block leading-tight">
                                Home Delivery in 1 to 2 Days
                              </span>
                            </div>
                            <div className="mt-4 flex items-center justify-between w-full border-t border-zinc-100 pt-2">
                              <span className="text-[10px] font-bold text-zinc-400">Fee:</span>
                              <span className="text-xs font-black font-mono text-amber-600">
                                {isFreeShipping ? 'FREE' : '৳60 BDT'}
                              </span>
                            </div>
                            {deliveryArea === 'dhaka' && (
                              <div className="absolute right-0 top-0 bg-amber-500 text-zinc-950 px-2 py-0.5 rounded-bl-lg font-bold text-[8px] uppercase tracking-widest">
                                Active
                              </div>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeliveryArea('country')}
                            className={`p-4 rounded-2xl text-left border-2 transition-all duration-300 flex flex-col justify-between relative overflow-hidden ${
                              deliveryArea === 'country'
                                ? 'border-amber-500 bg-amber-50/20 text-zinc-950 shadow-md ring-4 ring-amber-500/10'
                                : 'border-zinc-150 hover:border-zinc-300 text-zinc-600 bg-white'
                            }`}
                          >
                            <div className="space-y-1">
                              <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">
                                🇧🇩 Outside Dhaka / Nationwide
                              </span>
                              <span className="text-[10px] text-zinc-500 block leading-tight">
                                Reliable Delivery in 3 to 5 Days
                              </span>
                            </div>
                            <div className="mt-4 flex items-center justify-between w-full border-t border-zinc-100 pt-2">
                              <span className="text-[10px] font-bold text-zinc-400">Fee:</span>
                              <span className="text-xs font-black font-mono text-amber-600">
                                {isFreeShipping ? 'FREE' : '৳120 BDT'}
                              </span>
                            </div>
                            {deliveryArea === 'country' && (
                              <div className="absolute right-0 top-0 bg-amber-500 text-zinc-950 px-2 py-0.5 rounded-bl-lg font-bold text-[8px] uppercase tracking-widest">
                                Active
                              </div>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          Full Shipping Address <span className="text-zinc-500 font-normal">(পূর্ণাঙ্গ ডেলিভারি ঠিকানা)</span> <span className="text-amber-500">*</span>
                        </label>
                        <textarea
                          id="checkout-address"
                          rows={3}
                          placeholder="আপনার বাসা নং, রোড নং, এলাকা এবং থানা-জেলা পরিষ্কার করে লিখুন..."
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className={`w-full py-3 px-4 bg-zinc-50 border ${
                            errors.address ? 'border-red-500 focus:ring-red-200/50' : 'border-zinc-200 focus:border-zinc-400'
                          } focus:bg-white focus:ring-4 focus:ring-zinc-100 rounded-2xl text-xs font-semibold outline-none text-zinc-800 resize-none transition placeholder-zinc-400 leading-relaxed`}
                        />
                        {errors.address && (
                          <p className="text-[10px] text-red-500 font-mono font-bold flex items-center gap-1 mt-1">
                            <AlertCircle className="w-3 h-3" /> {errors.address}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          Special Note <span className="text-zinc-500 font-normal">(বিশেষ নির্দেশনা - ঐচ্ছিক)</span>
                        </label>
                        <input
                          id="checkout-note"
                          type="text"
                          placeholder="যেমন: গেটের সামনে এসে কল দিবেন, বা সাইজ সংক্রান্ত বিশেষ কিছু..."
                          value={customerNote}
                          onChange={(e) => setCustomerNote(e.target.value)}
                          className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 focus:border-zinc-400 focus:bg-white focus:ring-4 focus:ring-zinc-100 rounded-2xl text-xs font-semibold outline-none text-zinc-800 transition placeholder-zinc-400"
                        />
                      </div>

                      <button
                        id="submit-shipping-info"
                        type="submit"
                        className="w-full py-4 bg-zinc-900 hover:bg-zinc-850 text-white font-sans font-black tracking-widest text-xs uppercase rounded-2xl transition duration-300 flex items-center justify-center gap-2 shadow-lg shadow-zinc-950/10 hover:shadow-zinc-950/20 active:scale-[0.99]"
                      >
                        Proceed to Order Placement <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  )}

                  {step === 'payment' && (
                    <div className="space-y-6 animate-fade-in">
                      <div className="border-b border-zinc-100 pb-3 flex items-center gap-2">
                        <button 
                          type="button" 
                          onClick={() => setStep('info')}
                          className="p-1.5 hover:bg-zinc-150 rounded-full text-zinc-500 transition-colors mr-1"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <div>
                          <h3 className="text-base font-black font-sans uppercase tracking-tight text-zinc-900 flex items-center gap-1.5">
                            <Lock className="w-5 h-5 text-amber-600" /> Secure Checkout Confirmation
                          </h3>
                          <p className="text-[11px] text-zinc-500">
                            পছন্দসই পেমেন্ট মেথড সিলেক্ট করে আপনার অর্ডার প্লেসমেন্ট সম্পন্ন করুন।
                          </p>
                        </div>
                      </div>

                      <div className="bg-zinc-50 border border-zinc-200/80 p-5 rounded-2xl space-y-4 animate-fade-in">
                        <div className="flex items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                          <div className="flex items-center gap-2 text-xs font-black text-zinc-900 uppercase tracking-wide">
                            <Check className="w-4 h-4 text-emerald-600 stroke-[3px]" /> 100% Cash On Delivery Available
                          </div>
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full font-bold uppercase tracking-widest">
                            Selected Method
                          </span>
                        </div>
                        <p className="text-xs text-zinc-650 leading-relaxed">
                          অর্ডারটি সম্পূর্ণ হওয়ার পর আমাদের ডেলিভারি পার্টনার আপনার ঠিকানায় প্রোডাক্ট নিয়ে যাবে। আপনি প্রোডাক্টটি হাতে পেয়ে দেখে নিশ্চিত হয়ে মূল্য পরিশোধ করতে পারবেন।
                        </p>
                        <div className="grid grid-cols-2 gap-3 pt-1 text-[10px] font-mono text-zinc-500">
                          <div className="bg-white border border-zinc-150 p-2.5 rounded-xl">
                            <span className="text-zinc-400 block uppercase tracking-wider mb-0.5">Dhaka / Gazipur</span>
                            <strong className="text-zinc-800 font-bold">1 - 2 Business Days</strong>
                          </div>
                          <div className="bg-white border border-zinc-150 p-2.5 rounded-xl">
                            <span className="text-zinc-400 block uppercase tracking-wider mb-0.5">Whole Bangladesh</span>
                            <strong className="text-zinc-800 font-bold">3 - 5 Business Days</strong>
                          </div>
                        </div>

                        {tgErrorType === 'CREDENTIALS_MISSING' && (
                          <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-xl space-y-3 animate-fade-in">
                            <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-800">
                              <Info className="w-4 h-4 text-amber-500 shrink-0" /> Backend Configuration Alert
                            </div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Your Telegram Bot integration code is fully active in the backend! However, to direct-push orders, you must set these variables under <strong className="text-zinc-900">AI Studio Settings (Secrets)</strong>:
                            </p>
                            <div className="bg-white/80 border border-amber-500/10 p-2.5 rounded-lg space-y-1 font-mono text-[9px] text-zinc-700">
                              <div>🔑 <strong className="text-zinc-900">TELEGRAM_BOT_TOKEN</strong>: Your Bot API Key</div>
                              <div>💬 <strong className="text-zinc-900">TELEGRAM_CHAT_ID</strong>: Your group or channel ID</div>
                            </div>
                            <p className="mt-3 text-xs text-sky-800 leading-relaxed font-medium">
                              ✅ <strong>Fallback Active:</strong> We have automatically copied the order details and redirected you to our <strong>WhatsApp Support (+880 1632-210790)</strong> so your order can be placed instantly!
                            </p>
                          </div>
                        )}

                        {tgErrorType === 'API_ERROR' && (
                          <div className="bg-rose-500/5 border border-rose-500/20 p-4 rounded-xl space-y-2 animate-fade-in">
                            <div className="flex items-center gap-2 text-xs font-black uppercase text-rose-800">
                              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" /> API Gateway Error
                            </div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              The backend attempted to send the order to Telegram but the bot API returned an error. Please verify your token and chat permission.
                            </p>
                            <p className="text-[10px] text-emerald-800 font-medium bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/10">
                              ✅ Order details have been copied to your clipboard as a safe fallback.
                            </p>
                          </div>
                        )}

                        <div className="flex gap-3 pt-3">
                          <button
                            id="back-to-info"
                            type="button"
                            onClick={() => setStep('info')}
                            className="flex-1 py-3.5 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-2xl text-zinc-600 hover:text-zinc-900 text-xs font-black tracking-widest uppercase transition active:scale-[0.98]"
                          >
                            Go Back
                          </button>
                          <button
                            id="confirm-cod-order"
                            onClick={handleTelegramCheckout}
                            className="flex-[2] py-3.5 bg-zinc-900 hover:bg-zinc-800 text-white font-sans font-black tracking-widest text-xs uppercase rounded-2xl transition duration-300 flex items-center justify-center gap-1.5 shadow-md shadow-zinc-900/10 active:scale-[0.98]"
                          >
                            <Lock className="w-3.5 h-3.5" /> {telegramStatus === 'sending' ? 'Dispatching...' : 'Confirm Order (COD)'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 'processing' && (
                    <div className="space-y-6 py-4 animate-pulse">
                      <div className="flex flex-col items-center text-center space-y-3 pb-4 border-b border-zinc-100">
                        <div className="w-12 h-12 rounded-2xl bg-zinc-50 border border-zinc-200 flex items-center justify-center relative shadow-sm">
                          <RefreshCw className="w-5 h-5 text-amber-500 animate-spin" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-sm font-black uppercase text-zinc-900 tracking-widest">Securing Streetwear Drop...</h4>
                          <p className="text-[9px] font-mono uppercase tracking-widest text-amber-600 font-bold">
                            Allocating stock • reserving size • generating tracking token
                          </p>
                        </div>
                        <p className="text-[11px] text-zinc-500 max-w-md leading-normal bg-zinc-50 border border-zinc-100 p-2.5 rounded-xl">
                          অনুগ্রহ করে অপেক্ষা করুন। আপনার অর্ডারটি ভ্যালিডেশন হয়ে আমাদের সার্ভিস গেটওয়েতে পাঠানো হচ্ছে...
                        </p>
                      </div>

                      <div className="bg-zinc-50/50 border border-zinc-150 rounded-2xl p-5 space-y-4 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500/30"></div>
                        <div className="flex justify-between items-center border-b border-dashed border-zinc-200 pb-3">
                          <div className="space-y-1">
                            <div className="h-3.5 w-32 bg-zinc-200 rounded"></div>
                            <div className="h-2.5 w-16 bg-zinc-150 rounded"></div>
                          </div>
                          <div className="h-4 w-20 bg-amber-500/10 border border-amber-500/20 rounded"></div>
                        </div>
                        <div className="grid grid-cols-2 gap-y-3 border-b border-dashed border-zinc-200 pb-3">
                          <div className="space-y-1">
                            <div className="h-2 w-14 bg-zinc-150 rounded"></div>
                            <div className="h-3 w-20 bg-zinc-200 rounded"></div>
                          </div>
                          <div className="space-y-1">
                            <div className="h-2 w-14 bg-zinc-150 rounded"></div>
                            <div className="h-3 w-28 bg-zinc-200 rounded"></div>
                          </div>
                          <div className="col-span-2 space-y-1">
                            <div className="h-2 w-24 bg-zinc-150 rounded"></div>
                            <div className="h-3 w-4/5 bg-zinc-200 rounded"></div>
                          </div>
                        </div>
                        <div className="space-y-2 border-b border-dashed border-zinc-200 pb-3">
                          <div className="h-2.5 w-16 bg-zinc-150 rounded"></div>
                          <div className="flex justify-between items-center">
                            <div className="h-3 w-40 bg-zinc-200 rounded"></div>
                            <div className="h-3 w-10 bg-zinc-200 rounded"></div>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="h-3 w-32 bg-zinc-150 rounded"></div>
                            <div className="h-3 w-8 bg-zinc-150 rounded"></div>
                          </div>
                        </div>
                        <div className="space-y-2 pt-1">
                          <div className="flex justify-between">
                            <div className="h-2.5 w-14 bg-zinc-150 rounded"></div>
                            <div className="h-2.5 w-10 bg-zinc-150 rounded"></div>
                          </div>
                          <div className="flex justify-between border-t border-zinc-200/60 pt-2.5">
                            <div className="h-3.5 w-16 bg-zinc-200 rounded"></div>
                            <div className="h-3.5 w-14 bg-zinc-350 rounded"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 'success' && confirmedOrder && (
                    <div className="space-y-6 animate-fade-in py-2">
                      <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-2.5">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                          <Check className="w-6 h-6 text-emerald-600" />
                        </div>
                        <h3 className="text-xl font-black text-emerald-700 uppercase tracking-tight">Order Placed Successfully!</h3>
                        <p className="text-sm text-zinc-650 leading-relaxed font-bold">
                          Thank you for shopping with Urban X.
                        </p>
                        <p className="text-xs text-zinc-500 leading-relaxed mt-1">
                          অভিনন্দন, <strong className="text-zinc-900">{confirmedOrder.shippingDetails?.fullName}</strong>! আপনার T-Shirt প্যাকেজটি আমাদের সিস্টেমে সুরক্ষিতভাবে সংরক্ষণ করা হয়েছে।
                        </p>
                      </div>

                      <div className="bg-zinc-50 border border-zinc-200 rounded-3xl p-5 md:p-6 space-y-4 shadow-inner relative overflow-hidden font-mono text-[11px] text-zinc-700">
                        <div className="absolute top-0 right-0 left-0 h-1.5 bg-amber-500/80"></div>
                        <div className="absolute -right-12 -bottom-12 w-32 h-32 bg-zinc-200/20 rounded-full blur-xl pointer-events-none"></div>

                        <div className="flex justify-between items-center border-b border-dashed border-zinc-300 pb-3">
                          <div>
                            <h4 className="text-zinc-900 font-black tracking-tight text-xs uppercase">UrbanX T-Shirts Co.</h4>
                            <span className="text-[9px] text-zinc-400 block mt-0.5">Dhaka, Bangladesh</span>
                          </div>
                          <div className="text-right">
                            <span className="text-emerald-700 bg-emerald-100/60 border border-emerald-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">
                              ✓ COD Verified
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-y-2 border-b border-dashed border-zinc-300 pb-3">
                          <div>
                            <span className="text-zinc-400 uppercase tracking-wider block text-[9px]">Receipt ID</span>
                            <span className="font-bold text-zinc-900 text-xs">#{confirmedOrder.id}</span>
                          </div>
                          <div>
                            <span className="text-zinc-400 uppercase tracking-wider block text-[9px]">Date Reserved</span>
                            <span className="font-bold text-zinc-900">{confirmedOrder.date}</span>
                          </div>
                          <div>
                            <span className="text-zinc-400 uppercase tracking-wider block text-[9px]">Customer Name</span>
                            <span className="font-bold text-zinc-800">{confirmedOrder.shippingDetails?.fullName}</span>
                          </div>
                          <div>
                            <span className="text-zinc-400 uppercase tracking-wider block text-[9px]">Tracking Phone</span>
                            <span className="font-bold text-zinc-800">{confirmedOrder.shippingDetails?.email}</span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-zinc-400 uppercase tracking-wider block text-[9px]">Shipping Destination</span>
                            <span className="font-bold text-zinc-800 text-[10px] leading-tight block">
                              {confirmedOrder.shippingDetails?.address}, {confirmedOrder.shippingDetails?.city}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5 border-b border-dashed border-zinc-300 pb-3 text-[10px]">
                          <span className="text-zinc-400 uppercase tracking-wider block text-[9px] mb-1">Items Summary</span>
                          {confirmedOrder.items.map((item, index) => (
                            <div key={index} className="flex justify-between text-zinc-800">
                              <span>
                                {item.name} <span className="text-zinc-400 font-normal">({item.size} × {item.quantity})</span>
                              </span>
                              <span className="font-bold">৳{(item.price * item.quantity).toFixed(0)}</span>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between text-zinc-500">
                            <span>Subtotal</span>
                            <span>৳{confirmedOrder.subtotal.toFixed(0)}</span>
                          </div>
                          {confirmedOrder.discount > 0 && (
                            <div className="flex justify-between text-emerald-600 font-bold">
                              <span>Total Savings</span>
                              <span>-৳{confirmedOrder.discount.toFixed(0)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-zinc-500">
                            <span>Shipping cost</span>
                            <span>{confirmedOrder.shipping === 0 ? 'FREE' : `৳${confirmedOrder.shipping}`}</span>
                          </div>
                          <div className="flex justify-between text-zinc-900 font-black text-xs border-t border-zinc-200 pt-2">
                            <span>GRAND TOTAL (DUE COD)</span>
                            <span className="text-amber-600">৳{confirmedOrder.total.toFixed(0)} BDT</span>
                          </div>
                        </div>
                      </div>

                      {/* Callout support block */}
                      <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex flex-col gap-3 text-left">
                        <div className="flex items-start gap-3">
                          <span className="text-lg select-none leading-none pt-0.5">💬</span>
                          <div className="text-[11px] text-zinc-700 leading-relaxed">
                            <strong className="text-emerald-900 font-bold block mb-0.5">অর্ডার পরবর্তী পদক্ষেপ (Next Steps):</strong>
                            ১. আগামী কয়েক ঘন্টার মধ্যে আমাদের সাপোর্ট টিম আপনার দেয়া মোবাইল নাম্বারে কল দিয়ে সাইজ ও ঠিকানা কনফার্ম করে নেবে।
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-emerald-500/20 mt-1">
                          <a 
                            href="https://wa.me/8801632210790" 
                            target="_blank" 
                            rel="noreferrer" 
                            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-800 rounded-xl font-bold font-mono text-[10px] text-center transition"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp: 01632-210790
                          </a>
                          <a 
                            href="tel:+8801632210790" 
                            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-800 rounded-xl font-bold font-mono text-[10px] text-center transition"
                          >
                            Call: 01632-210790
                          </a>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          id="download-invoice-btn"
                          onClick={() => downloadInvoice(confirmedOrder as any)}
                          className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-sans font-black tracking-widest text-xs uppercase rounded-2xl transition active:scale-[0.98] shadow-md shadow-amber-500/20 flex items-center justify-center gap-2"
                        >
                          <Download className="w-4 h-4" /> Download Invoice
                        </button>
                        <button
                          id="close-success-btn"
                          onClick={onClose}
                          className="w-full py-3.5 bg-zinc-900 hover:bg-zinc-800 text-white font-sans font-black tracking-widest text-xs uppercase rounded-2xl transition active:scale-[0.98] shadow-md shadow-zinc-900/10"
                        >
                          Return to Store Desk
                        </button>
                      </div>
                    </div>
                  )}

                </div>

                {/* Right Side: Order Invoice Summary Panel (Columns 8-12) */}
                {step !== 'success' && (
                  <div className="lg:col-span-5 space-y-4 max-h-fit self-start">
                  <div className="bg-zinc-50 border border-zinc-200 rounded-3xl p-5 space-y-4 relative overflow-hidden">
                    {/* Visual border accents */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500"></div>

                    <div className="flex items-center gap-1.5 border-b border-zinc-150 pb-2.5">
                      <ShoppingBag className="w-4 h-4 text-zinc-600" />
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500">Your Streetwear Cart</span>
                    </div>

                    {/* Cart Items List with Small Image Thumbnails */}
                    <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1">
                      {cartItems.map((item, idx) => (
                        <div id={`invoice-item-${idx}`} key={idx} className="flex gap-3 text-xs items-center">
                          <div className="w-10 h-10 bg-white border border-zinc-200 rounded-xl flex items-center justify-center p-1.5 flex-shrink-0 shadow-xs">
                            <img 
                              src={item.product.images.front} 
                              alt={item.product.name} 
                              className="w-full h-full object-contain rounded-md" 
                              referrerPolicy="no-referrer" 
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h5 className="font-extrabold text-zinc-900 truncate uppercase text-[11px] tracking-tight">{item.product.name}</h5>
                            <p className="text-[9px] text-zinc-400 font-mono mt-0.5">
                              Size: <strong className="text-zinc-600">{item.selectedSize}</strong> • Qty: <strong className="text-zinc-600">{item.quantity}</strong>
                            </p>
                          </div>
                          <span className="font-mono font-black text-zinc-900 text-xs">
                            ৳{(item.product.price * item.quantity).toFixed(0)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Promo Code Section */}
                    {step !== 'success' && step !== 'processing' && (
                      <div className="pt-3 border-t border-zinc-150 space-y-3">
                        <form onSubmit={handlePromoSubmit} className="flex gap-2 relative">
                          <div className="relative flex-1">
                            <input
                              type="text"
                              placeholder="ENTER PROMO CODE (e.g. URBAN10)"
                              value={promoInput}
                              onChange={(e) => setPromoInput(e.target.value)}
                              className="w-full bg-white border border-zinc-200 focus:border-zinc-400 rounded-lg py-2.5 px-3.5 text-xs uppercase font-mono font-semibold tracking-wider text-zinc-800 outline-none placeholder-zinc-400"
                            />
                          </div>
                          <button
                            type="submit"
                            className="px-4 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-lg text-xs font-bold tracking-wider uppercase transition text-zinc-700"
                          >
                            Apply
                          </button>
                        </form>
                        {promoError && (
                          <p className="text-[10px] text-red-500 font-mono font-medium -mt-2 ml-1">
                            {promoError}
                          </p>
                        )}
                        {appliedPromo && (
                          <div className="flex items-center justify-between px-3 py-1.5 bg-amber-50 border border-amber-200/20 rounded-lg text-xs text-zinc-900 shadow-sm">
                            <span className="flex items-center gap-1.5 font-bold uppercase font-mono">
                              CODE: {appliedPromo.code} (-৳{appliedPromo.discountValue})
                            </span>
                            <button
                              type="button"
                              onClick={onRemovePromo}
                              className="text-[10px] underline font-mono tracking-widest font-black uppercase text-zinc-950 hover:text-zinc-800"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Calculations Summary block */}
                    <div className="pt-3 border-t border-zinc-150 space-y-2 text-xs font-semibold text-zinc-500">
                      <div className="flex justify-between">
                        <span className="font-medium text-zinc-400">Retail Price Subtotal</span>
                        <span className="font-mono text-zinc-800 font-bold">৳{subtotal.toFixed(0)}</span>
                      </div>
                      
                      {bundleDiscount > 0 && (
                        <div className="flex justify-between text-emerald-600 font-bold bg-emerald-50/60 px-2.5 py-1 rounded-xl border border-emerald-100/50">
                          <span className="flex items-center gap-1">🔥 Bundle Offer Savings</span>
                          <span className="font-mono">-৳{bundleDiscount.toFixed(0)}</span>
                        </div>
                      )}

                      {appliedPromo && (
                        <div className="flex justify-between text-amber-600 font-bold bg-amber-50/40 px-2.5 py-1 rounded-xl border border-amber-100/50">
                          <span>Promo Coupon Discount ({appliedPromo.code})</span>
                          <span className="font-mono">-৳{promoDiscount.toFixed(0)}</span>
                        </div>
                      )}

                      <div className="flex justify-between">
                        <span className="font-medium text-zinc-400">Nationwide Shipping</span>
                        <span className="font-mono text-zinc-800 font-bold">
                          {shippingCost === 0 ? (
                            <span className="text-emerald-600 font-bold uppercase text-[10px] tracking-wider">FREE DELIVERY</span>
                          ) : (
                            `৳${shippingCost.toFixed(0)}`
                          )}
                        </span>
                      </div>

                      {/* Display warning label if free shipping threshold is near */}
                      {!isFreeShipping && (
                        <div className="text-[9px] text-amber-600 font-mono bg-amber-50/30 p-2 rounded-xl border border-amber-100/40">
                          💡 ৳999 বা তার বেশি অর্ডার করলেই ডেলিভারি সম্পূর্ণ ফ্রি!
                        </div>
                      )}

                      <div className="flex justify-between text-zinc-950 font-black pt-3 border-t border-zinc-150 text-[13px] bg-zinc-100/30 px-2.5 py-1.5 rounded-xl">
                        <span className="uppercase tracking-wider text-[11px] text-zinc-600">Grand Total Due</span>
                        <span className="font-mono text-amber-600 text-sm">৳{total.toFixed(0)} BDT</span>
                      </div>
                    </div>

                    {/* Trust assurances block */}
                    <div className="pt-3 border-t border-zinc-150 text-[9px] font-mono text-zinc-400 flex flex-col gap-1 text-center items-center justify-center">
                      <div className="flex items-center gap-1 font-bold text-zinc-500 uppercase tracking-widest mb-0.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Secure Streetwear Desk
                      </div>
                      <span>• 100% Cotton Premium Exchange Policy •</span>
                      <span>• Cash On Delivery Across Bangladesh •</span>
                    </div>
                  </div>
                </div>
                )}

              </div>

            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
