import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Maximize2, RefreshCw } from 'lucide-react';
import { Product } from '../types';

interface ProductGalleryProps {
  product: Product;
  selectedColor: string;
}

export default function ProductGallery({ product, selectedColor }: ProductGalleryProps) {
  const [viewIndex, setViewIndex] = useState<number>(0); // 0 = front, 1 = back
  const [isZoomed, setIsZoomed] = useState<boolean>(false);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Standard streetwear front and back views
  const imagesList = [product.images.front, product.images.back || product.images.front];


  const handleNext = () => {
    setViewIndex((prev) => (prev + 1) % imagesList.length);
  };

  const handlePrev = () => {
    setViewIndex((prev) => (prev - 1 + imagesList.length) % imagesList.length);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const { left, top, width, height } = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPos({ x, y });
  };

  return (
    <div className="space-y-4">
      {/* Primary View Container */}
      <div
        id={`gallery-view-${product.id}`}
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsZoomed(true)}
        onMouseLeave={() => setIsZoomed(false)}
        className="relative aspect-[3/4] sm:aspect-square bg-zinc-100/40 border border-zinc-100 rounded-2xl overflow-hidden flex items-center justify-center cursor-zoom-in group shadow-inner"
      >
        {/* Ambient background wash */}
        <div className="absolute inset-0 bg-radial-gradient(circle_at_center,rgba(244,244,245,0.4)_0%,transparent_80%)"></div>


        {/* Dynamic Image with Slide Transitions */}
        <AnimatePresence mode="wait">
          <motion.img
            id={`gallery-image-${product.id}-${viewIndex}`}
            key={viewIndex}
            src={imagesList[viewIndex]}
            alt={`${product.name} - ${viewIndex === 0 ? 'Front View' : 'Back View'}`}
            referrerPolicy="no-referrer"
            initial={{ opacity: 0, x: viewIndex === 0 ? -15 : 15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: viewIndex === 0 ? 15 : -15 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full h-full object-contain pointer-events-none p-4 filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.05)]"
          />
        </AnimatePresence>

        {/* Magnifying Glass Zoom Overlay (Desktop Hover) */}
        {isZoomed && (
          <div
            id="magnifier-overlay"
            className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            style={{
              backgroundImage: `url(${imagesList[viewIndex]})`,
              backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
              backgroundSize: '180%',
              backgroundRepeat: 'no-repeat'
            }}
          />
        )}

        {/* Control Badges: View Swapper Label */}
        <div className="absolute top-4 left-4 flex gap-1.5 z-10">
          <span className="px-2.5 py-1 bg-white/95 border border-zinc-200 text-[10px] font-mono uppercase tracking-widest text-zinc-600 rounded-full flex items-center gap-1 shadow-sm">
            <RefreshCw className="w-3 h-3 text-amber-600 animate-spin-slow" />
            {viewIndex === 0 ? 'Front' : 'Back'}
          </span>
          {product.isFeatured && (
            <span className="px-2.5 py-1 bg-amber-500 text-zinc-950 text-[10px] font-mono font-bold uppercase tracking-widest rounded-full shadow-sm">
              Featured Drop
            </span>
          )}
        </div>

        {/* Touch Swiper Arrows */}
        <button
          id={`prev-view-btn-${product.id}`}
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full bg-white/95 border border-zinc-200 text-zinc-650 hover:text-zinc-950 transition opacity-0 group-hover:opacity-100 md:group-hover:opacity-100 focus:opacity-100 shadow-sm"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          id={`next-view-btn-${product.id}`}
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full bg-white/95 border border-zinc-200 text-zinc-650 hover:text-zinc-950 transition opacity-0 group-hover:opacity-100 md:group-hover:opacity-100 focus:opacity-100 shadow-sm"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Hover Hint */}
        <div className="absolute bottom-4 right-4 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 border border-zinc-200 rounded-lg p-1.5 flex items-center gap-1 text-[9px] text-zinc-550 font-mono shadow-sm">
          <Maximize2 className="w-3 h-3 text-amber-600" /> HOVER TO ZOOM
        </div>
      </div>

      {/* Slide Indicators & Small Thumbnails */}
      <div className="flex items-center justify-between gap-4">
        {/* Tiny view toggles */}
        <div className="flex gap-2">
          {imagesList.map((img, idx) => (
            <button
              id={`thumb-btn-${product.id}-${idx}`}
              key={idx}
              onClick={() => setViewIndex(idx)}
              className={`w-14 h-14 rounded-lg bg-zinc-50 border overflow-hidden p-1 transition ${
                viewIndex === idx ? 'border-amber-600 ring-1 ring-amber-600/30' : 'border-zinc-200 hover:border-zinc-300'
              }`}
            >
              <img
                src={img}
                alt={`Thumbnail ${idx}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.03)]"
              />
            </button>
          ))}
        </div>

        {/* Double-sided instruction button */}
        <button
          id={`toggle-sides-btn-${product.id}`}
          onClick={() => setViewIndex((prev) => (prev === 0 ? 1 : 0))}
          className="px-3 py-1.5 bg-zinc-100/60 hover:bg-zinc-100 border border-zinc-200 rounded-lg text-[10px] font-mono tracking-widest text-zinc-550 hover:text-zinc-800 uppercase transition flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5 text-zinc-400" /> Switch Print Side
        </button>
      </div>
    </div>
  );
}
