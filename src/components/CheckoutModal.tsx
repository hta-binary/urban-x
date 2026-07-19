import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Lock, Check, ShoppingBag, ShieldCheck, RefreshCw, Phone, MapPin,
  MessageSquare, User, ChevronLeft, CreditCard, Truck, AlertCircle,
  ArrowRight, Send, Info, Download, Copy, Award
} from 'lucide-react';
import { downloadInvoice } from '../utils/generateInvoice';
import { orderService } from '../services/orderService';
import { settingsService, SiteSettings } from '../services/settingsService';
import { useAuth } from '../hooks/useAuth';
import { loyaltyService } from '../services/loyaltyService';
import { useLang } from '../lib/LangContext';
import { CartItem, Order, getProductEffectivePrice } from '../types';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  appliedPromo: { code: string; discountValue: number } | null;
  onApplyPromo: (code: string) => Promise<boolean>;
  onRemovePromo: () => void;
  onOrderCompleted: (order: Order) => void;
}

type PaymentMethod = 'cod' | 'bkash' | 'nagad';

export default function CheckoutModal({
  isOpen, onClose, cartItems, appliedPromo, onApplyPromo, onRemovePromo, onOrderCompleted,
}: CheckoutModalProps) {
  const { t, lang } = useLang();
  const { user, profile } = useAuth();
  const [step, setStep] = useState<'info' | 'payment' | 'processing' | 'success'>('info');
  const [promoInput, setPromoInput] = useState<string>('');
  const [promoError, setPromoError] = useState<string>('');

  // Settings (bKash, Nagad, loyalty)
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  useEffect(() => { settingsService.get().then(setSettings); }, []);

  // Loyalty
  const [userPoints, setUserPoints] = useState<number>(0);
  const [pointsToUse, setPointsToUse] = useState<number>(0);
  useEffect(() => {
    if (user) loyaltyService.getBalance(user.id).then(setUserPoints);
  }, [user]);

  // Form State
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryArea, setDeliveryArea] = useState<'gazipur' | 'dhaka' | 'country'>('gazipur');
  const [customerNote, setCustomerNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [trxId, setTrxId] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [telegramStatus, setTelegramStatus] = useState<'idle' | 'sending' | 'error' | 'success'>('idle');
  const [tgErrorType, setTgErrorType] = useState<'NONE' | 'CREDENTIALS_MISSING' | 'API_ERROR' | 'UNKNOWN'>('NONE');
  const [copied, setCopied] = useState(false);

  // Pre-fill name for signed-in users
  useEffect(() => {
    if (profile?.full_name && !fullName) setFullName(profile.full_name);
  }, [profile]);

  // Math conversions in BDT
  const subtotal = cartItems.reduce((acc, item) => acc + (getProductEffectivePrice(item.product) * item.quantity), 0);
  const promoDiscount = appliedPromo ? appliedPromo.discountValue : 0;

  // Loyalty discount
  // - Minimum redeem: 50 points
  // - Maximum redeem: 500 points per order
  // - Capped by user's available balance and by 50% of the order subtotal
  const maxRedeemable = settings
    ? Math.min(
      userPoints,
      500,
      Math.floor((subtotal - promoDiscount) * 0.5)
    )
    : 0;
  const loyaltyDiscount = pointsToUse * (settings?.loyalty_redeem_rate ?? 1);

  const totalDiscount = promoDiscount + loyaltyDiscount;
  const isFreeShipping = (subtotal - totalDiscount) >= (settings?.free_shipping_min ?? 999);
  const shippingCost = subtotal === 0
    ? 0
    : (isFreeShipping ? 0 : (deliveryArea === 'gazipur'
      ? (settings?.gazipur_fee ?? 60)
      : deliveryArea === 'dhaka'
        ? (settings?.inside_dhaka_fee ?? 100)
        : (settings?.outside_dhaka_fee ?? 120)));
  const total = subtotal - totalDiscount + shippingCost;
  // Loyalty earn model: 25 points per T-shirt purchased.
  // The actual credit to the balance happens when the order is delivered
  // (see orderAdminService.awardLoyaltyPoints) — this is the "preview".
  const totalItems = cartItems.reduce((sum, it) => sum + (it.quantity || 0), 0);
  const pointsToEarn = settings
    ? Math.max(0, totalItems) * (settings.loyalty_points_per_item ?? 25)
    : 0;

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError('');
    if (!promoInput.trim()) return;
    const success = await onApplyPromo(promoInput.toUpperCase().trim());
    if (!success) setPromoError(t('error.promo'));
    else setPromoInput('');
  };

  const validateInfo = () => {
    const newErrors: { [key: string]: string } = {};
    if (!fullName.trim()) newErrors.fullName = t('error.fullName');
    const cleanPhone = phoneNumber.trim().replace(/[\s-+]/g, '');
    if (!phoneNumber.trim()) newErrors.phoneNumber = t('error.phone');
    else if (cleanPhone.length < 11) newErrors.phoneNumber = t('error.phoneInvalid');
    if (!address.trim()) newErrors.address = t('error.address');
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePayment = () => {
    const newErrors: { [key: string]: string } = {};
    if ((paymentMethod === 'bkash' || paymentMethod === 'nagad') && trxId.trim().length < 6) {
      newErrors.trxId = t('error.trxId');
    }
    if (pointsToUse > 0 && pointsToUse < 50) {
      newErrors.points = 'Minimum 50 points required to redeem.';
    }
    if (pointsToUse > maxRedeemable) {
      newErrors.points = `Maximum allowed points to redeem is ${maxRedeemable}.`;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'info') {
      if (validateInfo()) { setStep('payment'); setErrors({}); }
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { }
  };

  const generateOrderObject = (idPrefix: string): Order => {
    const orderId = `${idPrefix}-${Math.floor(100000 + Math.random() * 900000)}`;
    const trackingNumber = `UX-BD-${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    return {
      id: orderId, date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      items: cartItems.map((item) => ({
        name: item.product.name, price: getProductEffectivePrice(item.product), quantity: item.quantity,
        size: item.selectedSize, color: item.selectedColor, isCustom: item.isCustom,
        image: item.product.images.front,
      })),
      subtotal, discount: totalDiscount, tax: 0, shipping: shippingCost, total,
      shippingDetails: {
        fullName, email: phoneNumber, address, city: deliveryArea === 'dhaka' ? 'Dhaka / Gazipur' : 'Outside Dhaka (Bangladesh)',
        postalCode: '1000', country: 'Bangladesh',
      },
      status: 'Processing', trackingNumber,
    };
  };

  const handlePlaceOrder = async () => {
    if (!validatePayment()) return;
    setStep('processing');
    setTelegramStatus('sending');
    setTgErrorType('NONE');
    const finalOrder = generateOrderObject('UX');
    try {
      const result = await orderService.createOrder(
        cartItems,
        {
          fullName, phoneNumber, address, deliveryArea, customerNote,
          paymentMethod, trxId: trxId.trim() || undefined,
          loyaltyPointsUsed: pointsToUse, loyaltyPointsEarned: pointsToEarn
        },
        { subtotal, discount: totalDiscount, shippingCost, total }
      );
      if (result.success) {
        if (result.orderId) finalOrder.id = result.orderId;
        onOrderCompleted(finalOrder);
        setConfirmedOrder(finalOrder);
        setTelegramStatus('success');
        setStep('success');
        // Refresh points balance after successful order
        if (user) loyaltyService.getBalance(user.id).then(setUserPoints);
      } else {
        setStep('payment');
        setTelegramStatus('error');
        setTgErrorType('API_ERROR');
      }
    } catch (error) {
      console.error('Error submitting order:', error);
      setStep('payment');
      setTelegramStatus('error');
      setTgErrorType('UNKNOWN');
    }
  };

  const bkashNumber = settings?.bkash_number ?? '01939866873';
  const nagadNumber = settings?.nagad_number ?? '01939866873';
  const currentNumber = paymentMethod === 'bkash' ? bkashNumber : paymentMethod === 'nagad' ? nagadNumber : '';
  // Strip leading '0' to avoid double-zero when prepending '+880'
  const formattedNumber = currentNumber.startsWith('0') ? currentNumber.slice(1) : currentNumber;
  const fullNumber = `+880${formattedNumber}`;
  const showLoyalty = !!user && !!settings?.loyalty_enabled && userPoints > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md">
          <div className="absolute inset-0" onClick={step !== 'processing' ? onClose : undefined}></div>
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 15 }}
            className="relative w-full h-full md:h-auto max-w-4xl bg-white md:border border-zinc-200 md:rounded-[32px] shadow-2xl text-zinc-800 overflow-hidden md:max-h-[92vh] flex flex-col z-10"
          >
            {/* HEADER */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100 bg-zinc-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <span className="text-[10px] font-mono tracking-widest text-zinc-400 uppercase block font-black">{t('checkout.secureTunnel')}</span>
                  <h2 className="text-sm font-sans font-black uppercase text-zinc-900 tracking-tight">{t('checkout.title')}</h2>
                </div>
              </div>
              {step !== 'processing' && step !== 'success' && (
                <button onClick={onClose} className="p-2 hover:bg-zinc-150 rounded-full text-zinc-400 hover:text-zinc-900 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8">
              {/* STEPPER */}
              {step !== 'success' && step !== 'processing' && (
                <div className="max-w-md mx-auto mb-8">
                  <div className="relative flex items-center justify-between">
                    <div className="absolute top-[18px] left-[15%] right-[15%] h-0.5 bg-zinc-100 -z-10"></div>
                    <div className="absolute top-[18px] left-[15%] h-0.5 bg-amber-500 -z-10 transition-all duration-300"
                      style={{ width: step === 'payment' ? '70%' : '0%' }}></div>
                    <button type="button" onClick={() => setStep('info')}
                      className="flex flex-col items-center gap-2 outline-none group">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-bold border transition-all ${step === 'info' ? 'bg-zinc-900 text-white border-zinc-900 shadow-md scale-105'
                          : 'bg-emerald-500 text-white border-emerald-500 shadow-sm'}`}>
                        {step === 'payment' ? <Check className="w-4.5 h-4.5" /> : '1'}
                      </div>
                      <span className={`text-[10px] font-sans font-black uppercase tracking-wider ${step === 'info' ? 'text-zinc-900' : 'text-zinc-400'}`}>
                        {t('checkout.step1')}
                      </span>
                    </button>
                    <div className="flex flex-col items-center gap-2">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-mono font-bold border transition-all ${step === 'payment' ? 'bg-zinc-900 text-white border-zinc-900 shadow-md scale-105'
                          : 'bg-white text-zinc-300 border-zinc-200'}`}>2</div>
                      <span className={`text-[10px] font-sans font-black uppercase tracking-wider ${step === 'payment' ? 'text-zinc-900' : 'text-zinc-400'}`}>
                        {t('checkout.step2')}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className={`space-y-6 ${step === 'success' ? 'lg:col-span-12 max-w-2xl mx-auto w-full' : 'lg:col-span-7'}`}>

                  {/* ============== INFO STEP ============== */}
                  {step === 'info' && (
                    <form onSubmit={handleNextStep} className="space-y-5">
                      <div className="border-b border-zinc-100 pb-3">
                        <h3 className="text-base font-black font-sans uppercase tracking-tight text-zinc-900 flex items-center gap-2">
                          <MapPin className="w-5 h-5 text-amber-500" />
                          {t('checkout.deliveryManifest')} <span className="text-zinc-400 font-normal">{t('checkout.deliveryManifestBn')}</span>
                        </h3>
                      </div>

                      {/* Full name */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          {t('checkout.fullName')} <span className="text-zinc-500 font-normal">({t('checkout.fullNameBn')})</span> <span className="text-amber-500">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400"><User className="w-4 h-4" /></div>
                          <input type="text" required placeholder="e.g., Himel Mondal"
                            value={fullName} onChange={(e) => setFullName(e.target.value)}
                            className={`w-full pl-10 pr-4 py-3 bg-zinc-50 border ${errors.fullName ? 'border-red-500' : 'border-zinc-200 focus:border-zinc-400'
                              } focus:bg-white focus:ring-4 focus:ring-zinc-100 rounded-2xl text-xs font-semibold outline-none text-zinc-800 transition placeholder-zinc-400`} />
                        </div>
                        {errors.fullName && <p className="text-[10px] text-red-500 font-mono font-bold flex items-center gap-1 mt-1"><AlertCircle className="w-3 h-3" /> {errors.fullName}</p>}
                      </div>

                      {/* Phone */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          {t('checkout.phone')} <span className="text-zinc-500 font-normal">({t('checkout.phoneBn')})</span> <span className="text-amber-500">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400"><Phone className="w-4 h-4" /></div>
                          <input type="tel" required placeholder="e.g., 01712345678"
                            value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value.replace(/[^\d+-\s]/g, ''))}
                            className={`w-full pl-10 pr-4 py-3 bg-zinc-50 border font-mono ${errors.phoneNumber ? 'border-red-500' : 'border-zinc-200 focus:border-zinc-400'
                              } focus:bg-white focus:ring-4 focus:ring-zinc-100 rounded-2xl text-xs font-semibold outline-none text-zinc-800 transition placeholder-zinc-400`} />
                        </div>
                        {errors.phoneNumber && <p className="text-[10px] text-red-500 font-mono font-bold flex items-center gap-1 mt-1"><AlertCircle className="w-3 h-3" /> {errors.phoneNumber}</p>}
                      </div>

                      {/* Zone */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          {t('checkout.zone')} <span className="text-zinc-500 font-normal">({t('checkout.zoneBn')})</span> <span className="text-amber-500">*</span>
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                          <button type="button" onClick={() => setDeliveryArea('gazipur')}
                            className={`p-4 rounded-2xl text-left border-2 transition-all duration-300 flex flex-col justify-between relative ${deliveryArea === 'gazipur' ? 'border-amber-500 bg-amber-50/20 text-zinc-950 shadow-md ring-4 ring-amber-500/10' : 'border-zinc-150 hover:border-zinc-300 text-zinc-600 bg-white'}`}>
                            <div className="space-y-1">
                              <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">🏭 {t('checkout.gazipur')}</span>
                              <span className="text-[10px] text-zinc-500 block leading-tight">{t('checkout.gazipurEta')}</span>
                            </div>
                            <div className="mt-4 flex items-center justify-between w-full border-t border-zinc-100 pt-2">
                              <span className="text-[10px] font-bold text-zinc-400">Fee:</span>
                              <span className="text-xs font-black font-mono text-amber-600">{isFreeShipping ? 'FREE' : `৳${settings?.gazipur_fee ?? 60} BDT`}</span>
                            </div>
                            {deliveryArea === 'gazipur' && <div className="absolute right-0 top-0 bg-amber-500 text-zinc-950 px-2 py-0.5 rounded-bl-lg font-bold text-[8px] uppercase tracking-widest">Active</div>}
                          </button>
                          <button type="button" onClick={() => setDeliveryArea('dhaka')}
                            className={`p-4 rounded-2xl text-left border-2 transition-all duration-300 flex flex-col justify-between relative ${deliveryArea === 'dhaka' ? 'border-amber-500 bg-amber-50/20 text-zinc-950 shadow-md ring-4 ring-amber-500/10' : 'border-zinc-150 hover:border-zinc-300 text-zinc-600 bg-white'}`}>
                            <div className="space-y-1">
                              <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">🏙️ {t('checkout.dhaka')}</span>
                              <span className="text-[10px] text-zinc-500 block leading-tight">{t('checkout.dhakaEta')}</span>
                            </div>
                            <div className="mt-4 flex items-center justify-between w-full border-t border-zinc-100 pt-2">
                              <span className="text-[10px] font-bold text-zinc-400">Fee:</span>
                              <span className="text-xs font-black font-mono text-amber-600">{isFreeShipping ? 'FREE' : `৳${settings?.inside_dhaka_fee ?? 100} BDT`}</span>
                            </div>
                            {deliveryArea === 'dhaka' && <div className="absolute right-0 top-0 bg-amber-500 text-zinc-950 px-2 py-0.5 rounded-bl-lg font-bold text-[8px] uppercase tracking-widest">Active</div>}
                          </button>
                          <button type="button" onClick={() => setDeliveryArea('country')}
                            className={`p-4 rounded-2xl text-left border-2 transition-all duration-300 flex flex-col justify-between relative ${deliveryArea === 'country' ? 'border-amber-500 bg-amber-50/20 text-zinc-950 shadow-md ring-4 ring-amber-500/10' : 'border-zinc-150 hover:border-zinc-300 text-zinc-600 bg-white'}`}>
                            <div className="space-y-1">
                              <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">🇧🇩 {t('checkout.outsideDhaka')}</span>
                              <span className="text-[10px] text-zinc-500 block leading-tight">{t('checkout.outsideEta')}</span>
                            </div>
                            <div className="mt-4 flex items-center justify-between w-full border-t border-zinc-100 pt-2">
                              <span className="text-[10px] font-bold text-zinc-400">Fee:</span>
                              <span className="text-xs font-black font-mono text-amber-600">{isFreeShipping ? 'FREE' : `৳${settings?.outside_dhaka_fee ?? 120} BDT`}</span>
                            </div>
                            {deliveryArea === 'country' && <div className="absolute right-0 top-0 bg-amber-500 text-zinc-950 px-2 py-0.5 rounded-bl-lg font-bold text-[8px] uppercase tracking-widest">Active</div>}
                          </button>
                        </div>
                      </div>

                      {/* Address */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          {t('checkout.address')} <span className="text-zinc-500 font-normal">({t('checkout.addressBn')})</span> <span className="text-amber-500">*</span>
                        </label>
                        <textarea rows={3} required placeholder={t('checkout.addressPlaceholder')}
                          value={address} onChange={(e) => setAddress(e.target.value)}
                          className={`w-full py-3 px-4 bg-zinc-50 border ${errors.address ? 'border-red-500' : 'border-zinc-200 focus:border-zinc-400'} focus:bg-white focus:ring-4 focus:ring-zinc-100 rounded-2xl text-xs font-semibold outline-none text-zinc-800 resize-none transition placeholder-zinc-400 leading-relaxed`} />
                        {errors.address && <p className="text-[10px] text-red-500 font-mono font-bold flex items-center gap-1 mt-1"><AlertCircle className="w-3 h-3" /> {errors.address}</p>}
                      </div>

                      {/* Note */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                          {t('checkout.note')} <span className="text-zinc-500 font-normal">({t('checkout.noteBn')})</span>
                        </label>
                        <input type="text" placeholder={t('checkout.notePlaceholder')}
                          value={customerNote} onChange={(e) => setCustomerNote(e.target.value)}
                          className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 focus:border-zinc-400 focus:bg-white focus:ring-4 focus:ring-zinc-100 rounded-2xl text-xs font-semibold outline-none text-zinc-800 transition placeholder-zinc-400" />
                      </div>

                      <button type="submit"
                        className="w-full py-4 bg-zinc-900 hover:bg-zinc-850 text-white font-sans font-black tracking-widest text-xs uppercase rounded-2xl transition duration-300 flex items-center justify-center gap-2 shadow-lg active:scale-[0.99]">
                        {t('checkout.next')} <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  )}

                  {/* ============== PAYMENT STEP ============== */}
                  {step === 'payment' && (
                    <div className="space-y-6">
                      <div className="border-b border-zinc-100 pb-3 flex items-center gap-2">
                        <button type="button" onClick={() => setStep('info')}
                          className="p-1.5 hover:bg-zinc-150 rounded-full text-zinc-500 transition-colors mr-1">
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <div>
                          <h3 className="text-base font-black font-sans uppercase tracking-tight text-zinc-900 flex items-center gap-1.5">
                            <Lock className="w-5 h-5 text-amber-600" /> {t('checkout.payment')}
                          </h3>
                          <p className="text-[11px] text-zinc-500">{t('checkout.paymentMethods')}</p>
                        </div>
                      </div>

                      {/* Payment method selection */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* COD */}
                        <button type="button" onClick={() => setPaymentMethod('cod')}
                          className={`p-4 rounded-2xl border-2 text-left transition-all relative ${paymentMethod === 'cod' ? 'border-amber-500 bg-amber-50/30 ring-4 ring-amber-500/10 shadow' : 'border-zinc-200 hover:border-zinc-300 bg-white'}`}>
                          <div className="text-2xl mb-2">💵</div>
                          <div className="text-xs font-black uppercase tracking-wider text-zinc-900">{t('checkout.cod')}</div>
                          <div className="text-[9px] text-zinc-500 font-mono mt-0.5">Pay on delivery</div>
                          {paymentMethod === 'cod' && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-500"></span>}
                        </button>

                        {/* bKash */}
                        {settings?.bkash_enabled !== false && (
                          <button type="button" onClick={() => setPaymentMethod('bkash')}
                            className={`p-4 rounded-2xl border-2 text-left transition-all relative ${paymentMethod === 'bkash' ? 'border-pink-500 bg-pink-50/30 ring-4 ring-pink-500/10 shadow' : 'border-zinc-200 hover:border-zinc-300 bg-white'}`}>
                            <div className="text-2xl mb-2">📱</div>
                            <div className="text-xs font-black uppercase tracking-wider text-pink-600">{t('checkout.bkash')}</div>
                            <div className="text-[9px] text-zinc-500 font-mono mt-0.5">Send Money</div>
                            {paymentMethod === 'bkash' && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-pink-500"></span>}
                          </button>
                        )}

                        {/* Nagad */}
                        {settings?.nagad_enabled !== false && (
                          <button type="button" onClick={() => setPaymentMethod('nagad')}
                            className={`p-4 rounded-2xl border-2 text-left transition-all relative ${paymentMethod === 'nagad' ? 'border-orange-500 bg-orange-50/30 ring-4 ring-orange-500/10 shadow' : 'border-zinc-200 hover:border-zinc-300 bg-white'}`}>
                            <div className="text-2xl mb-2">💰</div>
                            <div className="text-xs font-black uppercase tracking-wider text-orange-600">{t('checkout.nagad')}</div>
                            <div className="text-[9px] text-zinc-500 font-mono mt-0.5">Send Money</div>
                            {paymentMethod === 'nagad' && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-orange-500"></span>}
                          </button>
                        )}
                      </div>

                      {/* bKash/Nagad details */}
                      {(paymentMethod === 'bkash' || paymentMethod === 'nagad') && (
                        <div className={`p-5 rounded-2xl border-2 ${paymentMethod === 'bkash' ? 'bg-pink-50/40 border-pink-200' : 'bg-orange-50/40 border-orange-200'}`}>
                          <div className="flex items-center gap-2 mb-3">
                            <Send className={`w-4 h-4 ${paymentMethod === 'bkash' ? 'text-pink-600' : 'text-orange-600'}`} />
                            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-900">
                              {paymentMethod === 'bkash' ? t('checkout.bkash') : t('checkout.nagad')} {t('checkout.bkashNumber')}
                            </h4>
                          </div>

                          {/* Number display + copy */}
                          <div className="flex items-center gap-2 bg-white border-2 border-dashed border-zinc-300 rounded-xl p-3 mb-3">
                            <span className="font-mono text-lg font-black text-zinc-900 flex-1 tracking-wider">
                              {fullNumber}
                            </span>
                            <button type="button" onClick={() => copy(fullNumber)}
                              className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600 transition">
                              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>

                          <p className="text-[11px] text-zinc-600 leading-relaxed mb-3">
                            {paymentMethod === 'bkash' ? t('checkout.bkashInstructions') : t('checkout.nagadInstructions')}
                          </p>

                          {/* Total amount reminder */}
                          <div className="bg-white border border-zinc-200 rounded-xl p-3 mb-3 flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Total Amount:</span>
                            <span className="text-base font-black font-mono text-amber-600">৳{total.toFixed(0)} BDT</span>
                          </div>

                          {/* TrxID */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold block">
                              {t('checkout.trxId')} <span className="text-amber-500">*</span>
                            </label>
                            <input type="text" required={paymentMethod !== 'cod'}
                              placeholder={t('checkout.trxIdPlaceholder')}
                              value={trxId} onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                              className={`w-full px-4 py-3 bg-white border ${errors.trxId ? 'border-red-500' : 'border-zinc-200 focus:border-zinc-400'
                                } focus:ring-4 focus:ring-zinc-100 rounded-xl text-xs font-mono font-bold outline-none uppercase transition placeholder-zinc-400`} />
                            {errors.trxId && <p className="text-[10px] text-red-500 font-mono font-bold flex items-center gap-1 mt-1"><AlertCircle className="w-3 h-3" /> {errors.trxId}</p>}
                          </div>
                        </div>
                      )}

                      {/* COD confirmation */}
                      {paymentMethod === 'cod' && (
                        <div className="bg-zinc-50 border border-zinc-200 p-5 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                            <div className="flex items-center gap-2 text-xs font-black text-zinc-900 uppercase tracking-wide">
                              <Check className="w-4 h-4 text-emerald-600 stroke-[3px]" /> 100% Cash On Delivery Available
                            </div>
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full font-bold uppercase tracking-widest">Selected Method</span>
                          </div>
                          <p className="text-xs text-zinc-650 leading-relaxed">
                            অর্ডারটি সম্পূর্ণ হওয়ার পর আমাদের ডেলিভারি পার্টনার আপনার ঠিকানায় প্রোডাক্ট নিয়ে যাবে। আপনি প্রোডাক্টটি হাতে পেয়ে দেখে নিশ্চিত হয়ে মূল্য পরিশোধ করতে পারবেন।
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
                        </div>
                      )}

                      {/* Loyalty redemption */}
                      {showLoyalty && (
                        <div className="bg-amber-50/50 border-2 border-amber-200/60 rounded-2xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Award className="w-4 h-4 text-amber-600" />
                              <h4 className="text-xs font-black uppercase tracking-widest text-zinc-900">Loyalty Points</h4>
                            </div>
                            <span className="text-[10px] font-mono text-zinc-600">
                              <strong className="text-amber-600 text-base">{userPoints}</strong> pts available
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-500 leading-relaxed">
                            1 Point = ৳{settings?.loyalty_redeem_rate ?? 1} discount.
                            Min redeem: <strong>50</strong> pts.
                            Max per order: <strong>500</strong> pts.
                          </p>

                          {userPoints < 50 ? (
                            <p className="text-[10px] text-rose-600 font-mono">
                              You need at least 50 points to redeem.
                            </p>
                          ) : (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <input type="range" min={0} max={maxRedeemable} step={1}
                                  value={pointsToUse}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    if (val > 0 && val < 50) {
                                      setPointsToUse(50);
                                    } else {
                                      setPointsToUse(Math.min(maxRedeemable, val));
                                    }
                                  }}
                                  className="flex-1 accent-amber-500" />
                                <input type="number" min={0} max={maxRedeemable} value={pointsToUse}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setPointsToUse(Math.min(maxRedeemable, Math.max(0, val)));
                                  }}
                                  className="w-20 px-2 py-1.5 border border-zinc-200 rounded-lg text-xs font-mono text-center" />
                              </div>
                              {errors.points && (
                                <p className="text-[10px] text-red-500 font-mono font-bold flex items-center gap-1">
                                  <AlertCircle className="w-3 h-3 text-red-500" /> {errors.points}
                                </p>
                              )}
                            </div>
                          )}
                          {pointsToUse > 0 && (
                            <div className="flex items-center justify-between text-xs pt-1">
                              <span className="text-emerald-600 font-bold">You save ৳{loyaltyDiscount.toFixed(0)}</span>
                              <button type="button" onClick={() => setPointsToUse(0)}
                                className="text-[10px] text-zinc-500 underline">Reset</button>
                            </div>
                          )}

                          {/* Earn on this order */}
                          {pointsToEarn > 0 && (
                            <div className="pt-3 border-t border-amber-200/60 space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-zinc-600">
                                <span>You'll <strong className="text-amber-700">earn {pointsToEarn} pts</strong> from this order
                                  <span className="text-zinc-400"> ({totalItems} × {settings?.loyalty_points_per_item ?? 25} pts)</span>
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-zinc-500">
                                <span>Points will be awarded
                                  <strong className="text-zinc-700"> {settings?.loyalty_award_on === 'delivery' ? 'after delivery' : 'on order placement'}</strong>
                                </span>
                                <span className="text-rose-500 font-mono">Cannot be exchanged for cash</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {tgErrorType === 'CREDENTIALS_MISSING' && (
                        <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-xl space-y-2">
                          <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-800">
                            <Info className="w-4 h-4 text-amber-500 shrink-0" /> Service Configuration Alert
                          </div>
                          <p className="text-[11px] text-zinc-600 leading-relaxed">The order could not be submitted automatically. Please ensure the backend service is properly configured.</p>
                        </div>
                      )}
                      {tgErrorType === 'API_ERROR' && (
                        <div className="bg-rose-500/5 border border-rose-500/20 p-4 rounded-xl space-y-2">
                          <div className="flex items-center gap-2 text-xs font-black uppercase text-rose-800">
                            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" /> Order Submission Error
                          </div>
                          <p className="text-[11px] text-zinc-600 leading-relaxed">We couldn't submit your order. Please try again or contact support.</p>
                        </div>
                      )}

                      <div className="flex gap-3 pt-3">
                        <button type="button" onClick={() => setStep('info')}
                          className="flex-1 py-3.5 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-2xl text-zinc-600 hover:text-zinc-900 text-xs font-black tracking-widest uppercase transition active:scale-[0.98]">
                          Back
                        </button>
                        <button type="button" onClick={handlePlaceOrder}
                          className={`flex-[2] py-3.5 ${paymentMethod === 'bkash' ? 'bg-pink-600 hover:bg-pink-700' :
                              paymentMethod === 'nagad' ? 'bg-orange-600 hover:bg-orange-700' :
                                'bg-zinc-900 hover:bg-zinc-800'
                            } text-white font-sans font-black tracking-widest text-xs uppercase rounded-2xl transition duration-300 flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98]`}>
                          <Lock className="w-3.5 h-3.5" />
                          {telegramStatus === 'sending' ? 'Processing...' :
                            paymentMethod === 'cod' ? t('checkout.confirmCod') :
                              paymentMethod === 'bkash' ? t('checkout.confirmBkash') :
                                t('checkout.confirmNagad')}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ============== PROCESSING ============== */}
                  {step === 'processing' && (
                    <div className="space-y-6 py-4 animate-pulse">
                      <div className="flex flex-col items-center text-center space-y-3 pb-4 border-b border-zinc-100">
                        <div className="w-12 h-12 rounded-2xl bg-zinc-50 border border-zinc-200 flex items-center justify-center relative shadow-sm">
                          <RefreshCw className="w-5 h-5 text-amber-500 animate-spin" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-sm font-black uppercase text-zinc-900 tracking-widest">{t('checkout.processing')}</h4>
                          <p className="text-[9px] font-mono uppercase tracking-widest text-amber-600 font-bold">
                            Allocating stock • reserving size • generating tracking token
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ============== SUCCESS ============== */}
                  {step === 'success' && confirmedOrder && (
                    <div className="space-y-6 animate-fade-in py-2">
                      <div className="flex flex-col items-center md:items-start text-center md:text-left space-y-2.5">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                          <Check className="w-6 h-6 text-emerald-600" />
                        </div>
                        <h3 className="text-xl font-black text-emerald-700 uppercase tracking-tight">{t('checkout.success')}</h3>
                        <p className="text-sm text-zinc-650 leading-relaxed font-bold">{t('checkout.thanks')}</p>
                        <p className="text-xs text-zinc-500 leading-relaxed mt-1">{t('checkout.thanksBn')}</p>
                      </div>

                      <div className="bg-zinc-50 border border-zinc-200 rounded-3xl p-5 md:p-6 space-y-4 shadow-inner relative overflow-hidden font-mono text-[11px] text-zinc-700">
                        <div className="absolute top-0 right-0 left-0 h-1.5 bg-amber-500/80"></div>
                        <div className="flex justify-between items-center border-b border-dashed border-zinc-300 pb-3">
                          <div>
                            <h4 className="text-zinc-900 font-black tracking-tight text-xs uppercase">UrbanX T-Shirts Co.</h4>
                            <span className="text-[9px] text-zinc-400 block mt-0.5">Dhaka, Bangladesh</span>
                          </div>
                          <div className="text-right">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${paymentMethod === 'bkash' ? 'bg-pink-100 text-pink-800' :
                                paymentMethod === 'nagad' ? 'bg-orange-100 text-orange-800' :
                                  'bg-emerald-100 text-emerald-800'}`}>
                              {paymentMethod === 'cod' ? '✓ COD' :
                                paymentMethod === 'bkash' ? '📱 bKash' : '💰 Nagad'}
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
                            <span className="text-zinc-400 uppercase tracking-wider block text-[9px]">Phone</span>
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
                              <span>{item.name} <span className="text-zinc-400 font-normal">({item.size} × {item.quantity})</span></span>
                              <span className="font-bold">৳{(item.price * item.quantity).toFixed(0)}</span>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between text-zinc-500"><span>Subtotal</span><span>৳{confirmedOrder.subtotal.toFixed(0)}</span></div>
                          {confirmedOrder.discount > 0 && (
                            <div className="flex justify-between text-emerald-600 font-bold"><span>Total Savings</span><span>-৳{confirmedOrder.discount.toFixed(0)}</span></div>
                          )}
                          <div className="flex justify-between text-zinc-500"><span>Shipping</span><span>{confirmedOrder.shipping === 0 ? 'FREE' : `৳${confirmedOrder.shipping}`}</span></div>
                          <div className="flex justify-between text-zinc-900 font-black text-xs border-t border-zinc-200 pt-2">
                            <span>GRAND TOTAL ({paymentMethod.toUpperCase()})</span>
                            <span className="text-amber-600">৳{confirmedOrder.total.toFixed(0)} BDT</span>
                          </div>
                        </div>
                      </div>

                      {/* TrxID display if mobile banking */}
                      {(paymentMethod === 'bkash' || paymentMethod === 'nagad') && trxId && (
                        <div className={`p-3 rounded-xl border-2 ${paymentMethod === 'bkash' ? 'bg-pink-50 border-pink-200' : 'bg-orange-50 border-orange-200'}`}>
                          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">TrxID Submitted</div>
                          <div className="font-mono text-sm font-black text-zinc-900">{trxId}</div>
                          <div className="text-[10px] text-zinc-500 mt-1">We will verify your payment within 1-2 hours.</div>
                        </div>
                      )}

                      <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex flex-col gap-2 text-left">
                        <div className="flex items-start gap-3">
                          <span className="text-lg">💬</span>
                          <div className="text-[11px] text-zinc-700 leading-relaxed">
                            <strong className="text-emerald-900 font-bold block mb-0.5">Next Steps:</strong>
                            ১. আগামী কয়েক ঘন্টার মধ্যে আমাদের সাপোর্ট টিম আপনার দেয়া মোবাইল নাম্বারে কল দিয়ে কনফার্ম করে নেবে।
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5 border-t border-emerald-500/20 mt-1">
                          <a href="https://wa.me/8801632210790" target="_blank" rel="noreferrer"
                            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-800 rounded-xl font-bold font-mono text-[10px] text-center transition">
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp: 01632210790
                          </a>
                          <a href="tel:+8801632210790"
                            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-800 rounded-xl font-bold font-mono text-[10px] text-center transition">
                            <Phone className="w-3.5 h-3.5" /> Call: 01632210790
                          </a>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button onClick={() => downloadInvoice({
                          ...confirmedOrder as any,
                          payment_method: paymentMethod,
                          trx_id: trxId || undefined,
                          delivery_area: deliveryArea,
                          customer_note: customerNote,
                          customer_info: {
                            fullName,
                            phoneNumber,
                            address,
                            deliveryArea,
                            customerNote,
                            city: deliveryArea === 'gazipur' ? 'Gazipur' : deliveryArea === 'dhaka' ? 'Dhaka City' : 'Outside Dhaka',
                          },
                        })}
                          className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-sans font-black tracking-widest text-xs uppercase rounded-2xl transition active:scale-[0.98] shadow-md shadow-amber-500/20 flex items-center justify-center gap-2">
                          <Download className="w-4 h-4" /> {t('checkout.downloadInvoice')}
                        </button>
                        <button onClick={onClose}
                          className="w-full py-3.5 bg-zinc-900 hover:bg-zinc-800 text-white font-sans font-black tracking-widest text-xs uppercase rounded-2xl transition active:scale-[0.98]">
                          {t('checkout.backToStore')}
                        </button>
                      </div>
                    </div>
                  )}

                </div>

                {/* =========== INVOICE PANEL =========== */}
                {step !== 'success' && (
                  <div className="lg:col-span-5 space-y-4 max-h-fit self-start">
                    <div className="bg-zinc-50 border border-zinc-200 rounded-3xl p-5 space-y-4 relative overflow-hidden">
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-500"></div>
                      <div className="flex items-center gap-1.5 border-b border-zinc-150 pb-2.5">
                        <ShoppingBag className="w-4 h-4 text-zinc-600" />
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500">Your Streetwear Cart</span>
                      </div>
                      <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1">
                        {cartItems.map((item, idx) => (
                          <div key={idx} className="flex gap-3 text-xs items-center">
                            <div className="w-10 h-10 bg-white border border-zinc-200 rounded-xl flex items-center justify-center p-1.5 flex-shrink-0 shadow-xs">
                              <img src={item.product.images.front} alt={item.product.name} className="w-full h-full object-contain rounded-md" referrerPolicy="no-referrer" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h5 className="font-extrabold text-zinc-900 truncate uppercase text-[11px] tracking-tight">{item.product.name}</h5>
                              <p className="text-[9px] text-zinc-400 font-mono mt-0.5">Size: <strong className="text-zinc-600">{item.selectedSize}</strong> • Qty: <strong className="text-zinc-600">{item.quantity}</strong></p>
                            </div>
                            <span className="font-mono font-black text-zinc-900 text-xs">৳{(getProductEffectivePrice(item.product) * item.quantity).toFixed(0)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Promo code */}
                      <div className="pt-3 border-t border-zinc-150 space-y-3">
                        <form onSubmit={handlePromoSubmit} className="flex gap-2 relative">
                          <div className="relative flex-1">
                            <input type="text" placeholder={t('cart.promoPlaceholder')}
                              value={promoInput} onChange={(e) => setPromoInput(e.target.value)}
                              className="w-full bg-white border border-zinc-200 focus:border-zinc-400 rounded-lg py-2.5 px-3.5 text-xs uppercase font-mono font-semibold tracking-wider text-zinc-800 outline-none placeholder-zinc-400" />
                          </div>
                          <button type="submit" className="px-4 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-lg text-xs font-bold tracking-wider uppercase transition text-zinc-700">
                            {t('cart.apply')}
                          </button>
                        </form>
                        {promoError && <p className="text-[10px] text-red-500 font-mono font-medium -mt-2 ml-1">{promoError}</p>}
                        {appliedPromo && (
                          <div className="flex items-center justify-between px-3 py-1.5 bg-amber-50 border border-amber-200/20 rounded-lg text-xs text-zinc-900 shadow-sm">
                            <span className="flex items-center gap-1.5 font-bold uppercase font-mono">
                              {t('cart.codeApplied')}: {appliedPromo.code} (-৳{appliedPromo.discountValue})
                            </span>
                            <button type="button" onClick={onRemovePromo} className="text-[10px] underline font-mono tracking-widest font-black uppercase text-zinc-950 hover:text-zinc-800">
                              {t('cart.remove')}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Totals */}
                      <div className="pt-3 border-t border-zinc-150 space-y-2 text-xs font-semibold text-zinc-500">
                        <div className="flex justify-between">
                          <span className="font-medium text-zinc-400">Subtotal</span>
                          <span className="font-mono text-zinc-800 font-bold">৳{subtotal.toFixed(0)}</span>
                        </div>
                        {appliedPromo && (
                          <div className="flex justify-between text-amber-600 font-bold bg-amber-50/40 px-2.5 py-1 rounded-xl border border-amber-100/50">
                            <span>Promo ({appliedPromo.code})</span>
                            <span className="font-mono">-৳{promoDiscount.toFixed(0)}</span>
                          </div>
                        )}
                        {loyaltyDiscount > 0 && (
                          <div className="flex justify-between text-amber-700 font-bold bg-amber-50/40 px-2.5 py-1 rounded-xl border border-amber-100/50">
                            <span>⭐ Loyalty Discount ({pointsToUse} pts)</span>
                            <span className="font-mono">-৳{loyaltyDiscount.toFixed(0)}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="font-medium text-zinc-400">Shipping</span>
                          <span className="font-mono text-zinc-800 font-bold">
                            {shippingCost === 0 ? <span className="text-emerald-600 font-bold uppercase text-[10px] tracking-wider">FREE</span> : `৳${shippingCost}`}
                          </span>
                        </div>
                        <div className="flex justify-between text-zinc-950 font-black pt-3 border-t border-zinc-150 text-[13px] bg-zinc-100/30 px-2.5 py-1.5 rounded-xl">
                          <span className="uppercase tracking-wider text-[11px] text-zinc-600">{t('checkout.grandTotal')}</span>
                          <span className="font-mono text-amber-600 text-sm">৳{total.toFixed(0)} BDT</span>
                        </div>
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
