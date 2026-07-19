import { useState } from 'react';
import { Product } from '../types';
import ZoomableImage from './ZoomableImage';
import { RefreshCw, Star } from 'lucide-react';

interface ProductGalleryProps {
  product: Product;
  selectedColor: string;
}

export default function ProductGallery({ product }: ProductGalleryProps) {
  const [viewIndex, setViewIndex] = useState<number>(0); // 0 = front, 1 = back

  // Standard streetwear front and back views
  const imagesList = [product.images.front, product.images.back || product.images.front];
  const isActiveDiscount = (product.discountPercent ?? 0) > 0
    && (!product.discountEndsAt || new Date(product.discountEndsAt).getTime() > Date.now());

  return (
    <div className="space-y-3">
      {/* Primary View with zoom (hover desktop / tap mobile) */}
      <div className="relative">
        <ZoomableImage
          src={imagesList[viewIndex]}
          alt={`${product.name} - ${viewIndex === 0 ? 'Front View' : 'Back View'}`}
          images={imagesList}
          className="aspect-[3/4] sm:aspect-square w-full bg-zinc-100/40 border border-zinc-100 rounded-2xl shadow-inner"
        />

        {/* Top-left badges overlay */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10 pointer-events-none">
          <span className="px-2.5 py-1 bg-white/95 border border-zinc-200 text-[10px] font-mono uppercase tracking-widest text-zinc-600 rounded-full flex items-center gap-1 shadow-sm">
            <RefreshCw className="w-3 h-3 text-amber-600" />
            {viewIndex === 0 ? 'Front' : 'Back'}
          </span>
          {isActiveDiscount && (
            <span className="px-2.5 py-1 bg-red-600 text-white text-[10px] font-mono font-black uppercase tracking-widest rounded-full shadow-sm">
              -{product.discountPercent}% OFF
            </span>
          )}
          {product.isFeatured && (
            <span className="px-2.5 py-1 bg-amber-500 text-zinc-950 text-[10px] font-mono font-bold uppercase tracking-widest rounded-full shadow-sm flex items-center gap-1">
              <Star className="w-3 h-3 fill-zinc-950" /> Featured
            </span>
          )}
        </div>
      </div>

      {/* Thumbnails row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2">
          {imagesList.map((img, idx) => (
            <button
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
                className="w-full h-full object-contain"
              />
            </button>
          ))}
        </div>
        <button
          onClick={() => setViewIndex((prev) => (prev === 0 ? 1 : 0))}
          className="px-3 py-1.5 bg-zinc-100/60 hover:bg-zinc-100 border border-zinc-200 rounded-lg text-[10px] font-mono tracking-widest text-zinc-550 hover:text-zinc-800 uppercase transition flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5 text-zinc-400" /> Switch Print Side
        </button>
      </div>
    </div>
  );
}
