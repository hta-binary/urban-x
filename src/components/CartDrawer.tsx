import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShoppingBag, Plus, Minus, Trash2, Tag, Percent, Truck } from 'lucide-react';
import { CartItem, calculateBundleDiscount } from '../types';
import { PROMO_CODES } from '../data';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemoveItem: (id: string) => void;
  onProceedToCheckout: () => void;
  appliedPromo: { code: string; discountPercent: number } | null;
  onApplyPromo: (code: string) => boolean;
  onRemovePromo: () => void;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  appliedPromo,
  onApplyPromo,
  onRemovePromo
}: CartDrawerProps) {
  const { regularSubtotal, bundleSubtotal, bundleDiscount } = calculateBundleDiscount(cartItems);

  const subtotal = regularSubtotal;
  
  // Free shipping at ৳999 BDT
  const freeShippingThreshold = 999;
  const isFreeShipping = bundleSubtotal >= freeShippingThreshold;
  const remainingForFreeShipping = freeShippingThreshold - bundleSubtotal;
  const shippingCost = bundleSubtotal === 0 ? 0 : (isFreeShipping ? 0 : 60); // Default to inside Dhaka for display

  // Discount calculation
  const promoDiscountAmount = appliedPromo ? bundleSubtotal * (appliedPromo.discountPercent / 100) : 0;
  const discountAmount = bundleDiscount + promoDiscountAmount;
  const total = subtotal - discountAmount + shippingCost;


  return (
    <AnimatePresence>
      {isOpen && (
        <div id="cart-drawer-backdrop" className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Mask */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />          {/* Drawer Body */}
          <motion.div
            id="cart-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-md h-full bg-white border-l border-zinc-200 flex flex-col justify-between shadow-2xl text-zinc-800 z-10"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-amber-600" />
                <span className="text-lg font-black tracking-tight uppercase font-sans text-zinc-900">
                  Your Cart ({cartItems.reduce((sum, item) => sum + item.quantity, 0)})
                </span>
              </div>
              <button
                id="close-cart-btn"
                onClick={onClose}
                className="p-1.5 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-900 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Items Container */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Free Shipping Alert Banner */}
              {cartItems.length > 0 && (
                <div className="bg-zinc-50 p-3.5 rounded-xl border border-zinc-150 flex flex-col gap-2 shadow-sm">
                  <div className="flex items-center gap-2 text-xs">
                    <Truck className={`w-4 h-4 ${isFreeShipping ? 'text-emerald-600' : 'text-amber-600'}`} />
                    {isFreeShipping ? (
                      <span className="text-emerald-650 font-bold">You unlocked Free Express Shipping!</span>
                    ) : (
                      <span className="text-zinc-600">
                        Add <strong className="text-amber-600 font-mono">৳{remainingForFreeShipping.toFixed(0)} BDT</strong> more for FREE Shipping!
                      </span>
                    )}
                  </div>
                  {/* Progress bar */}
                  <div className="w-full bg-zinc-200/60 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${isFreeShipping ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min((subtotal / freeShippingThreshold) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Items List */}
              {cartItems.length === 0 ? (
                <div className="h-2/3 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-zinc-50 border border-zinc-200 flex items-center justify-center mb-2">
                    <ShoppingBag className="w-7 h-7 text-zinc-400" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-zinc-800 uppercase">Cart is Empty</h4>
                    <p className="text-xs text-zinc-500 mt-1 max-w-[240px]">
                      Explore our premium anime and racing streetwear garments to load your custom cart.
                    </p>
                  </div>
                  <button
                    id="cart-drawer-keep-shopping"
                    onClick={onClose}
                    className="px-5 py-2.5 bg-zinc-900 text-white text-xs font-bold tracking-widest uppercase rounded-lg hover:bg-zinc-850 transition"
                  >
                    Explore Drops
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div
                      id={`cart-item-${item.id}`}
                      key={item.id}
                      className="flex gap-4 p-3 bg-zinc-50 rounded-xl border border-zinc-200/80 hover:border-zinc-300 transition shadow-xs"
                    >
                      {/* T-Shirt Preview Box - HIGHLIGHTED inside a clean background with drop shadows */}
                      <div className="w-20 h-20 bg-white rounded-lg overflow-hidden flex items-center justify-center border border-zinc-200 relative p-1">
                        {item.isCustom ? (
                          // Render mini custom preview
                          <div className="relative w-12 h-12 flex items-center justify-center">
                            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" style={{ fill: item.product.images.front }}>
                              <path d="M 20,20 L 32,8 L 40,12 Q 50,3 60,12 L 68,8 L 80,20 L 74,32 L 70,30 L 70,90 Q 70,93 67,93 L 33,93 Q 30,93 30,90 L 30,30 L 26,32 Z" stroke="#333" strokeWidth="2" />
                            </svg>
                            {item.customDesign?.graphic?.startsWith('data:') ? (
                              <div 
                                className="absolute w-[40%] h-[50%] overflow-hidden flex items-center justify-center pointer-events-none"
                                style={{
                                  top: `${35 + (item.customDesign.position.y || 0) * 0.35}%`,
                                  left: `${50 + (item.customDesign.position.x || 0) * 0.35}%`,
                                  transform: `translate(-50%, -50%) scale(${(item.customDesign.scale || 1) * 0.95})`
                                }}
                              >
                                <img src={item.customDesign.graphic} alt="Design preview" className="max-w-full max-h-full object-contain" />
                              </div>
                            ) : (
                              <circle cx="50" cy="40" r="10" fill="#f59e0b" opacity="0.3" />
                            )}
                          </div>
                        ) : (
                          <img
                            src={item.product.images.front}
                            alt={item.product.name}
                            referrerPolicy="no-referrer"
                            className="w-16 h-16 object-contain filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.06)]"
                          />
                        )}
                        {item.isCustom && (
                          <span className="absolute bottom-1 right-1 px-1 bg-amber-500 text-zinc-950 text-[7px] font-mono font-black uppercase rounded">
                            Bespoke
                          </span>
                        )}
                      </div>

                      {/* Item Details */}
                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex justify-between items-start">
                            <h5 className="text-xs font-bold truncate text-zinc-900 uppercase pr-1">
                              {item.product.name}
                            </h5>
                            <button
                              id={`remove-cart-item-${item.id}`}
                              onClick={() => onRemoveItem(item.id)}
                              className="text-zinc-400 hover:text-red-500 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-[10px] text-zinc-500 font-mono mt-0.5 uppercase tracking-wider">
                            Size: <strong className="text-zinc-700 font-bold">{item.selectedSize}</strong> | Color: <strong className="text-zinc-700 font-bold">{item.selectedColor}</strong>
                          </p>
                        </div>

                        <div className="flex justify-between items-center mt-2">
                          {/* Quantity selector */}
                          <div className="flex items-center bg-white border border-zinc-200 rounded-md py-0.5 px-1.5 shadow-inner">
                            <button
                              id={`decrease-qty-${item.id}`}
                              onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                              className="p-1 hover:text-zinc-900 text-zinc-400 transition"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 font-mono text-xs font-bold text-zinc-800">{item.quantity}</span>
                            <button
                              id={`increase-qty-${item.id}`}
                              onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                              className="p-1 hover:text-zinc-900 text-zinc-400 transition"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="font-mono text-sm font-black text-amber-600">
                            ৳{(item.product.price * item.quantity).toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom calculation drawer */}
            {cartItems.length > 0 && (
              <div className="p-5 border-t border-zinc-150 bg-white space-y-4 shadow-2xl">


                {/* Pricing Summary Block */}
                <div className="space-y-2 text-xs text-zinc-500 font-medium">
                  <div className="flex justify-between">
                    <span>Retail Price Subtotal</span>
                    <span className="font-mono text-zinc-800">৳{subtotal.toFixed(0)}</span>
                  </div>

                  {bundleDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span className="flex items-center gap-1">🔥 Bundle Savings</span>
                      <span className="font-mono">-৳{bundleDiscount.toFixed(0)}</span>
                    </div>
                  )}
                  
                  {appliedPromo && (
                    <div className="flex justify-between text-amber-600 font-bold">
                      <span>Promo Discount ({appliedPromo.discountPercent}%)</span>
                      <span className="font-mono">-৳{promoDiscountAmount.toFixed(0)}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>Delivery fee (Dhaka & Gazipur default)</span>
                    <span className="font-mono text-zinc-800">
                      {shippingCost === 0 ? 'FREE' : `৳${shippingCost.toFixed(0)}`}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm text-zinc-900 font-black pt-2 border-t border-zinc-150">
                    <span className="uppercase">Total Amount</span>
                    <span className="font-mono text-amber-600 text-base">৳{total.toFixed(0)}</span>
                  </div>
                </div>

                {/* Secure Checkout Button */}
                <button
                  id="checkout-drawer-trigger"
                  onClick={onProceedToCheckout}
                  className="w-full py-4 bg-zinc-900 text-white font-sans font-black tracking-widest text-xs uppercase rounded-xl hover:bg-zinc-800 transition duration-300 shadow-xl flex items-center justify-center gap-2"
                >
                  Proceed to Secure Checkout
                </button>

                <p className="text-[10px] text-zinc-400 text-center font-mono">
                  🔒 SSL encrypted secure checkout pipeline
                </p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
