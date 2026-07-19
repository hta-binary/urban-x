import { useState, useRef, useEffect, ReactNode } from 'react';
import type React from 'react';
import { ZoomIn, X, ChevronLeft, ChevronRight } from 'lucide-react';

interface ZoomableImageProps {
  src: string;
  alt: string;
  className?: string;
  /** Maximum zoom scale on hover/pinch (default 2.2) */
  maxZoom?: number;
  /** Multiple images — when provided, prev/next + dots are shown */
  images?: string[];
  /** Initial fallback when no images[] is provided but we want a single image */
}

/**
 * Image with:
 *  - Desktop: hover to zoom (lens follows cursor)
 *  - Mobile: tap to open fullscreen lightbox; pinch to zoom; drag to pan; double-tap to zoom
 */
export default function ZoomableImage({
  src,
  alt,
  className = '',
  maxZoom = 2.2,
  images,
}: ZoomableImageProps) {
  const gallery = images && images.length > 0 ? images : [src];
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSrc = gallery[activeIndex] ?? src;

  // Hover-zoom lens state (desktop)
  const [lens, setLens] = useState<{ x: number; y: number; visible: boolean }>({
    x: 50, y: 50, visible: false,
  });
  const containerRef = useRef<HTMLDivElement>(null);

  // Lightbox (fullscreen on tap) state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lbZoom, setLbZoom] = useState(1);
  const [lbOffset, setLbOffset] = useState({ x: 0, y: 0 });
  const [lbDragging, setLbDragging] = useState(false);
  const lbStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  // Pinch state
  const pinchStartRef = useRef<number | null>(null);
  const initialZoomRef = useRef<number>(1);

  // Reset lightbox zoom when closed or image changes
  useEffect(() => {
    if (!lightboxOpen) {
      setLbZoom(1);
      setLbOffset({ x: 0, y: 0 });
    }
  }, [lightboxOpen, activeIndex]);

  // ----- Desktop hover handlers -----
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setLens({ x, y, visible: true });
  };
  const handleMouseLeave = () => setLens((l) => ({ ...l, visible: false }));

  // ----- Lightbox: pinch zoom -----
  const getTouchDistance = (touches: React.TouchList | TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const onLightboxTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      pinchStartRef.current = getTouchDistance(e.touches);
      initialZoomRef.current = lbZoom;
    } else if (e.touches.length === 1) {
      setLbDragging(true);
      lbStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        ox: lbOffset.x,
        oy: lbOffset.y,
      };
    }
  };

  const onLightboxTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dist = getTouchDistance(e.touches);
      const ratio = dist / pinchStartRef.current;
      const newZoom = Math.max(1, Math.min(maxZoom * 2, initialZoomRef.current * ratio));
      setLbZoom(newZoom);
      if (newZoom === 1) setLbOffset({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && lbDragging && lbStartRef.current && lbZoom > 1) {
      setLbOffset({
        x: lbStartRef.current.ox + (e.touches[0].clientX - lbStartRef.current.x),
        y: lbStartRef.current.oy + (e.touches[0].clientY - lbStartRef.current.y),
      });
    }
  };

  const onLightboxTouchEnd = () => {
    pinchStartRef.current = null;
    setLbDragging(false);
  };

  // Double tap on lightbox to zoom in / out
  const lastTapRef = useRef<number>(0);
  const onLightboxTap = (e: React.MouseEvent) => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (lbZoom > 1) {
        setLbZoom(1);
        setLbOffset({ x: 0, y: 0 });
      } else {
        setLbZoom(2);
        // Zoom towards tap position
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width - 0.5) * 100;
        const py = ((e.clientY - rect.top) / rect.height - 0.5) * 100;
        setLbOffset({ x: -px, y: -py });
      }
    }
    lastTapRef.current = now;
  };

  return (
    <>
      <div
        ref={containerRef}
        className={`relative overflow-hidden cursor-zoom-in select-none ${className}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={() => setLightboxOpen(true)}
      >
        <img
          src={activeSrc}
          alt={alt}
          draggable={false}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain transition-transform duration-200 pointer-events-none"
        />

        {/* Zoom hint icon */}
        <div className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white/80 backdrop-blur shadow flex items-center justify-center text-zinc-700 pointer-events-none">
          <ZoomIn className="w-4 h-4" />
        </div>

        {/* Desktop hover lens preview */}
        {lens.visible && (
          <div
            className="absolute pointer-events-none hidden md:block border-2 border-amber-500 rounded-full shadow-xl"
            style={{
              width: '120px',
              height: '120px',
              left: `calc(${lens.x}% - 60px)`,
              top: `calc(${lens.y}% - 60px)`,
              backgroundImage: `url(${activeSrc})`,
              backgroundSize: `${maxZoom * 100}%`,
              backgroundPosition: `${lens.x}% ${lens.y}%`,
              backgroundRepeat: 'no-repeat',
              backgroundColor: 'white',
            }}
          />
        )}

        {/* Image dots for gallery */}
        {gallery.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 pointer-events-none">
            {gallery.map((_, i) => (
              <span
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  i === activeIndex ? 'bg-amber-500 w-4' : 'bg-zinc-300'
                }`}
              />
            ))}
          </div>
        )}

        {/* Prev/Next arrows for gallery (desktop) */}
        {gallery.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); setActiveIndex((i) => (i - 1 + gallery.length) % gallery.length); }}
              className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 backdrop-blur shadow items-center justify-center text-zinc-700 hover:bg-white"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setActiveIndex((i) => (i + 1) % gallery.length); }}
              className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 backdrop-blur shadow items-center justify-center text-zinc-700 hover:bg-white"
              aria-label="Next image"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* ============ Fullscreen Lightbox (mobile + tap) ============ */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center z-10"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); setActiveIndex((i) => (i - 1 + gallery.length) % gallery.length); }}
                className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center z-10"
                aria-label="Previous"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setActiveIndex((i) => (i + 1) % gallery.length); }}
                className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center z-10"
                aria-label="Next"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="w-full h-full flex items-center justify-center overflow-hidden touch-none"
            onClick={(e) => { e.stopPropagation(); onLightboxTap(e); }}
            onTouchStart={onLightboxTouchStart}
            onTouchMove={onLightboxTouchMove}
            onTouchEnd={onLightboxTouchEnd}
          >
            <img
              src={activeSrc}
              alt={alt}
              draggable={false}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain transition-transform duration-100"
              style={{
                transform: `translate(${lbOffset.x}px, ${lbOffset.y}px) scale(${lbZoom})`,
                cursor: lbZoom > 1 ? 'grab' : 'zoom-in',
              }}
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 text-xs font-mono text-center pointer-events-none">
            <div>{Math.round(lbZoom * 100)}% — Double-tap or pinch to zoom</div>
            {gallery.length > 1 && (
              <div className="mt-1 text-white/50">
                {activeIndex + 1} / {gallery.length}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
