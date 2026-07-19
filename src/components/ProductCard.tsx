import { motion } from 'motion/react';
import React from 'react';
import { Heart, Eye, Star } from 'lucide-react';
import { Product } from '../types';
import CountdownTimer from './CountdownTimer';

interface ProductCardProps {
  product: Product;
  onOpen: (p: Product) => void;
}

/**
 * Mobile-first product card matching the reference design:
 * - 2 columns on mobile, large product image
 * - Top-left: quick-view eye icon
 * - Top-right: wishlist heart icon
 * - Bottom: bold price with "Only ৳" prefix
 * - Countdown timer (if active discount)
 * - Discount badge (if active)
 * - Wishlist is local-only via localStorage
 */
export default function ProductCard({ product, onOpen }: ProductCardProps) {
  // Active discount check
  const isDiscountActive = (product.discountPercent ?? 0) > 0
    && (!product.discountEndsAt || new Date(product.discountEndsAt).getTime() > Date.now());
  const discountPrice = isDiscountActive
    ? Math.round(product.price * (1 - (product.discountPercent ?? 0) / 100))
    : product.price;

  // Wishlist (localStorage)
  const wishlistKey = 'ux_wishlist';
  const isWished = (() => {
    try {
      const wl = JSON.parse(localStorage.getItem(wishlistKey) || '[]');
      return wl.includes(product.id);
    } catch { return false; }
  })();

  const toggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const wl: string[] = JSON.parse(localStorage.getItem(wishlistKey) || '[]');
      const next = wl.includes(product.id)
        ? wl.filter((id) => id !== product.id)
        : [...wl, product.id];
      localStorage.setItem(wishlistKey, JSON.stringify(next));
      // Force re-render via custom event
      window.dispatchEvent(new Event('ux_wishlist_changed'));
    } catch {}
  };

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={() => onOpen(product)}
      className="group bg-white border border-zinc-200/80 rounded-xl overflow-hidden cursor-pointer transition-shadow hover:shadow-md"
    >
      {/* ==== Image area ==== */}
      <div className="relative aspect-[4/5] bg-zinc-50 overflow-hidden">
        {/* Top-left quick view */}
        <button
          onClick={(e) => { e.stopPropagation(); onOpen(product); }}
          className="absolute top-2 left-2 w-7 h-7 rounded-md bg-white/95 backdrop-blur border border-zinc-200 flex items-center justify-center text-zinc-700 hover:bg-white shadow-sm z-10"
          aria-label="Quick view"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>

        {/* Top-right wishlist */}
        <button
          onClick={toggleWishlist}
          className="absolute top-2 right-2 w-7 h-7 rounded-md bg-white/95 backdrop-blur border border-zinc-200 flex items-center justify-center text-zinc-700 hover:bg-white shadow-sm z-10"
          aria-label="Add to wishlist"
        >
          <Heart className={`w-3.5 h-3.5 ${isWished ? 'fill-red-500 text-red-500' : ''}`} />
        </button>

        {/* Discount badge */}
        {isDiscountActive && (
          <div className="absolute bottom-2 left-2 z-10">
            <CountdownTimer endsAt={product.discountEndsAt} compact />
          </div>
        )}

        {/* Image: shows front+back side by side (or single image fallback) */}
        {product.images.back && product.images.back !== product.images.front ? (
          <div className="absolute inset-0 flex">
            <div className="flex-1 flex items-center justify-center p-3">
              <img src={product.images.front} alt={`${product.name} front`}
                   referrerPolicy="no-referrer"
                   className="max-w-full max-h-full object-contain" />
            </div>
            <div className="w-px bg-zinc-200 my-4"></div>
            <div className="flex-1 flex items-center justify-center p-3">
              <img src={product.images.back} alt={`${product.name} back`}
                   referrerPolicy="no-referrer"
                   className="max-w-full max-h-full object-contain" />
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <img src={product.images.front} alt={product.name}
                 referrerPolicy="no-referrer"
                 className="max-w-full max-h-full object-contain transition-transform duration-300 group-hover:scale-105" />
          </div>
        )}

        {/* Sold out / low stock overlay */}
        {(() => {
          const totalStock = Object.values(product.stock).reduce((s, x) => s + Number(x), 0);
          if (totalStock === 0) {
            return (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-sm flex items-center justify-center">
                <span className="px-3 py-1 bg-zinc-900 text-white text-[10px] font-mono font-black uppercase tracking-widest rounded">
                  Sold Out
                </span>
              </div>
            );
          }
          if (totalStock <= 15) {
            return (
              <span className="absolute top-2 left-1/2 -translate-x-1/2 z-10 px-1.5 py-0.5 bg-red-600 text-white text-[8px] font-mono font-black uppercase tracking-widest rounded shadow-sm">
                Only {totalStock} left
              </span>
            );
          }
          return null;
        })()}
      </div>

      {/* ==== Info area ==== */}
      <div className="p-2.5 space-y-1">
        <h3 className="text-[12px] leading-tight font-bold text-zinc-900 line-clamp-2 uppercase tracking-tight">
          {product.name}
        </h3>

        {/* Rating + category line (subtle) */}
        <div className="flex items-center gap-1 text-[9px] text-zinc-500 font-mono">
          <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
          <span>{product.rating}</span>
          <span className="text-zinc-300">•</span>
          <span className="uppercase">{product.category}</span>
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-1.5 pt-0.5">
          <span className="text-[10px] text-zinc-500 font-mono">Only</span>
          {isDiscountActive && (
            <span className="text-[10px] text-zinc-400 line-through font-mono">
              ৳{product.price.toFixed(0)}
            </span>
          )}
          <span className={`text-sm font-black font-mono ${
            isDiscountActive ? 'text-red-600' : 'text-zinc-900'
          }`}>
            ৳{discountPrice.toFixed(2)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
