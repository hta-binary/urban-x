import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShoppingBag,
  Search,
  SlidersHorizontal,
  ChevronRight,
  Info,
  Sparkles,
  History,
  Award,
  Truck,
  ShieldCheck,
  CheckCircle,
  MessageSquare,
  Ruler,
  TrendingUp,
  Tag,
  ArrowRight,
  Menu,
  X,
  Star,
  Phone,
  Clock,
  Send
} from 'lucide-react';

import { PRODUCTS, PROMO_CODES } from './data';
import { Product, CartItem, Order } from './types';
import ProductGallery from './components/ProductGallery';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import FAQ from './components/FAQ';
import TrackOrder from './components/TrackOrder';

export default function App() {
  // Shopping Cart & Order State (Persisted in localStorage)
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const local = localStorage.getItem('ux_cart');
    return local ? JSON.parse(local) : [];
  });
  const [orders, setOrders] = useState<Order[]>(() => {
    const local = localStorage.getItem('ux_orders');
    return local ? JSON.parse(local) : [];
  });

  // UI Drawer & Modal Toggles
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Active View/Section State ('shop' | 'orders' | 'track')
  const [activeSection, setActiveSection] = useState<'shop' | 'orders' | 'track'>('shop');

  // Filter & Search State
  const [activeCategory, setActiveCategory] = useState<'All' | 'Motorsport' | 'Anime' | 'Streetwear'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recommended' | 'price-low' | 'price-high' | 'rating'>('recommended');
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);

  // Detailed Modal Product Focus
  const [focusedProduct, setFocusedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState('L');
  const [selectedColor, setSelectedColor] = useState('');
  const [detailQuantity, setDetailQuantity] = useState(1);

  // Promo Code State
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountValue: number } | null>(null);

  // Tracking States
  const [trackingPhone, setTrackingPhone] = useState('');
  const [searchedOrders, setSearchedOrders] = useState<Order[] | null>(null);
  const [trackingError, setTrackingError] = useState('');

  // Initial loading simulation on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsCatalogLoading(false);
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  // Save changes to LocalStorage
  useEffect(() => {
    localStorage.setItem('ux_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    localStorage.setItem('ux_orders', JSON.stringify(orders));
  }, [orders]);

  // Sync default color when product selection changes
  useEffect(() => {
    if (focusedProduct) {
      setSelectedColor(focusedProduct.colors[0]);
      setSelectedSize('L');
      setDetailQuantity(1);
    }
  }, [focusedProduct]);

  // Cart operations
  const handleAddToCart = (item: CartItem) => {
    setCartItems((prevItems) => {
      const existingIdx = prevItems.findIndex(
        (i) => i.product.id === item.product.id && i.selectedSize === item.selectedSize && i.selectedColor === item.selectedColor
      );

      if (existingIdx > -1) {
        const newItems = [...prevItems];
        newItems[existingIdx].quantity += item.quantity;
        return newItems;
      }
      return [...prevItems, item];
    });
  };

  const handleUpdateQuantity = (id: string, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(id);
      return;
    }
    setCartItems((prev) => prev.map((item) => (item.id === id ? { ...item, quantity: newQty } : item)));
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleApplyPromo = async (code: string): Promise<boolean> => {
    const normalized = code.toUpperCase().trim();
    try {
      const res = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: normalized })
      });
      const data = await res.json();
      if (data.success && data.discount) {
        setAppliedPromo({
          code: normalized,
          discountValue: data.discount
        });
        return true;
      }
    } catch (e) {
      console.error("Promo validation error:", e);
    }
    return false;
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
  };

  const handleOrderCompleted = (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
    setCartItems([]); // clear cart
    setAppliedPromo(null);
  };

  // Filtered and Sorted Products Catalog
  const filteredProducts = PRODUCTS.filter((p) => {
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  }).sort((a, b) => {
    if (sortBy === 'price-low') return a.price - b.price;
    if (sortBy === 'price-high') return a.price - b.price;
    if (sortBy === 'rating') return b.rating - a.rating;
    return a.isFeatured === b.isFeatured ? 0 : a.isFeatured ? -1 : 1; // Recommended defaults to featured first
  });

  // Calculate total item count for cart badge
  const cartBadgeCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-white font-sans text-zinc-800 flex flex-col relative overflow-hidden">

      {/* Background glow meshes */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-amber-500/[0.02] rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute top-1/2 right-1/4 w-[400px] h-[400px] bg-zinc-100/40 rounded-full blur-[100px] pointer-events-none"></div>

      {/* 2. Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">

          {/* Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setActiveSection('shop');
                setFocusedProduct(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group flex items-baseline gap-1 font-display font-black text-2xl tracking-tighter uppercase focus:outline-none"
            >
              <span className="text-zinc-900 group-hover:text-zinc-650 transition">Urban</span>
              <span className="text-amber-600 font-serif italic text-3xl">X</span>
            </button>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8">
            <button
              id="nav-shop-btn"
              onClick={() => {
                setActiveSection('shop');
                setFocusedProduct(null);
              }}
              className={`text-xs font-mono font-bold tracking-widest uppercase transition ${activeSection === 'shop' ? 'text-amber-600 font-extrabold' : 'text-zinc-500 hover:text-zinc-900'
                }`}
            >
              Limited Drops
            </button>
            <button
              id="nav-track-btn"
              onClick={() => {
                setActiveSection('track');
                setFocusedProduct(null);
              }}
              className={`text-xs font-mono font-bold tracking-widest uppercase transition flex items-center gap-1.5 ${activeSection === 'track' ? 'text-amber-600 font-extrabold' : 'text-zinc-500 hover:text-zinc-900'
                }`}
            >
              <Truck className="w-3.5 h-3.5" /> Track Package
            </button>

          </nav>

          {/* Right Header Buttons */}
          <div className="flex items-center gap-3">
            {/* Cart Trigger */}
            <button
              id="cart-trigger-nav"
              onClick={() => setIsCartOpen(true)}
              className="relative w-11 h-11 rounded-xl bg-zinc-50 border border-zinc-250/70 hover:border-zinc-350 flex items-center justify-center text-zinc-700 hover:text-zinc-950 transition"
              title="Open Shopping Cart"
            >
              <ShoppingBag className="w-4.5 h-4.5" />
              {cartBadgeCount > 0 && (
                <motion.span
                  id="cart-badge-count"
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1.5 -right-1.5 bg-amber-500 text-zinc-950 font-mono font-black text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white"
                >
                  {cartBadgeCount}
                </motion.span>
              )}
            </button>

            {/* Mobile Menu Icon */}
            <button
              id="mobile-menu-trigger"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-11 h-11 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-center text-zinc-700"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-nav-panel"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="md:hidden border-b border-zinc-100 bg-white px-4 py-5 space-y-4 shadow-sm"
            >
              <button
                id="mobile-nav-shop"
                onClick={() => {
                  setActiveSection('shop');
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left py-2 font-mono font-bold uppercase text-sm ${activeSection === 'shop' ? 'text-amber-600' : 'text-zinc-500'}`}
              >
                Limited Drops
              </button>
              <button
                id="mobile-nav-orders"
                onClick={() => {
                  setActiveSection('orders');
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left py-2 font-mono font-bold uppercase text-sm ${activeSection === 'orders' ? 'text-amber-600' : 'text-zinc-500'}`}
              >
                🔍 Track Order
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 3. Main Body */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 relative">

        {/* ======================================= */}
        {/* SHOP CATALOG SECTION                    */}
        {/* ======================================= */}
        {activeSection === 'shop' && (
          <div className="space-y-12">

            {/* 🔥 BUNDLE OFFERS BANNER */}
            <div className="relative overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50/40 rounded-3xl border border-amber-200/60 p-6 md:p-8 shadow-sm">
              {/* Background accent decoration */}
              <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-amber-200/20 rounded-full blur-2xl pointer-events-none"></div>

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
                {/* Left Side: Header & Taglines */}
                <div className="space-y-3 max-w-xl">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 border border-amber-200 rounded-full text-amber-800 font-mono font-black text-[10px] uppercase tracking-wider">
                    ⚡ Summer Mega Drop
                  </div>
                  <h1 className="text-2xl md:text-3xl font-black uppercase font-sans text-zinc-900 tracking-tight leading-none flex items-center gap-2">
                    🔥 <span className="text-amber-600 font-black">Bundle Offers</span>
                  </h1>
                  <p className="text-xs md:text-sm text-zinc-650 leading-relaxed font-sans">
                    যেকোনো পছন্দের ডিজাইন ও সাইজ একসাথে অর্ডার করে উপভোগ করুন এক্সক্লুসিভ ডিসকাউন্ট ও ফ্রি ডেলিভারি অফার!
                  </p>

                  {/* Trust specs badges */}
                  <div className="pt-2 flex flex-wrap gap-2 text-[10px] font-mono font-bold text-zinc-600">
                    <span className="bg-white/80 border border-zinc-200 px-2 py-1 rounded">💯 Premium Heavy Cotton</span>
                    <span className="bg-white/80 border border-zinc-200 px-2 py-1 rounded">🚚 Cash on Delivery</span>
                    <span className="bg-white/80 border border-zinc-200 px-2 py-1 rounded">🇧🇩 Nationwide Delivery</span>
                  </div>
                </div>

                {/* Right Side: Visual pricing tier boxes */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full lg:max-w-2xl">

                  {/* Tier 1 */}
                  <div className="bg-white hover:border-amber-400 border border-zinc-200/80 p-4 rounded-2xl text-center space-y-1.5 transition duration-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="text-xl">👕👕</div>
                      <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-400 mt-1">Double Pack</h4>
                      <h3 className="text-sm font-black text-zinc-800">2 T-Shirts</h3>
                    </div>
                    <div className="pt-2">
                      <span className="text-[10px] text-zinc-400 line-through block">৳898 BDT</span>
                      <span className="text-lg font-black font-sans text-amber-600">৳829</span>
                      <span className="text-[9px] text-emerald-600 font-bold block bg-emerald-50 rounded py-0.5 mt-1">Save ৳69</span>
                    </div>
                  </div>

                  {/* Tier 2 */}
                  <div className="bg-white border-2 border-amber-500/80 p-4 rounded-2xl text-center space-y-1.5 transition duration-200 shadow-sm flex flex-col justify-between relative">
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-amber-500 text-zinc-950 font-mono font-black text-[8px] px-2 py-0.5 rounded-full uppercase tracking-widest">
                      Most Popular
                    </span>
                    <div>
                      <div className="text-xl">⭐</div>
                      <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-400 mt-1">Trio Pack</h4>
                      <h3 className="text-sm font-black text-zinc-800">3 T-Shirts</h3>
                    </div>
                    <div className="pt-2">
                      <span className="text-[10px] text-zinc-400 line-through block">৳1,347 BDT</span>
                      <span className="text-lg font-black font-sans text-amber-600">৳1,149</span>
                      <span className="text-[9px] text-emerald-600 font-bold block bg-emerald-50 rounded py-0.5 mt-1">Save ৳198</span>
                      <span className="text-[8px] text-amber-700 font-mono font-bold block mt-1">🚚 FREE DELIVERY</span>
                    </div>
                  </div>

                  {/* Tier 3 */}
                  <div className="bg-white hover:border-amber-400 border border-zinc-200/80 p-4 rounded-2xl text-center space-y-1.5 transition duration-200 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="text-xl">🔥</div>
                      <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-400 mt-1">Quad Pack</h4>
                      <h3 className="text-sm font-black text-zinc-800">4 T-Shirts</h3>
                    </div>
                    <div className="pt-2">
                      <span className="text-[10px] text-zinc-400 line-through block">৳1,796 BDT</span>
                      <span className="text-lg font-black font-sans text-amber-600">৳1,499</span>
                      <span className="text-[9px] text-emerald-600 font-bold block bg-emerald-50 rounded py-0.5 mt-1">Save ৳297</span>
                      <span className="text-[8px] text-amber-700 font-mono font-bold block mt-1">🚚 FREE DELIVERY</span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Free delivery bar */}
              <div className="mt-6 pt-4 border-t border-amber-200/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-zinc-700">
                  <span className="text-lg">🚚</span>
                  <span><strong>Free Delivery</strong> on Orders Above <strong className="text-amber-600 font-mono">৳999 BDT</strong> (Dhaka/Gazipur & Nationwide)</span>
                </div>
                <div className="text-[11px] font-mono font-bold text-amber-700 uppercase bg-amber-100/50 px-2.5 py-1 rounded-lg">
                  🔥 Automatic Discount Applied in Cart
                </div>
              </div>
            </div>

            {/* TRUST CRITERIA LABELS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-zinc-50 p-6 rounded-2xl border border-zinc-100 text-center shadow-sm">
              <div className="flex flex-col items-center space-y-1">
                <Truck className="w-5 h-5 text-amber-600" />
                <span className="text-xs font-bold uppercase tracking-tight text-zinc-800">Local Delivery</span>
                <span className="text-[10px] text-zinc-500 font-mono">৳60 Dhaka/Gazipur | ৳120 Rest of BD</span>
              </div>
              <div className="flex flex-col items-center space-y-1 border-t sm:border-t-0 sm:border-l border-zinc-200/60 pt-4 sm:pt-0">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                <span className="text-xs font-bold uppercase tracking-tight text-zinc-800">Cash on Delivery</span>
                <span className="text-[10px] text-zinc-500 font-mono">COD all over Bangladesh</span>
              </div>
              <div className="flex flex-col items-center space-y-1 border-t md:border-t-0 md:border-l border-zinc-200/60 pt-4 md:pt-0">
                <Award className="w-5 h-5 text-amber-600" />
                <span className="text-xs font-bold uppercase tracking-tight text-zinc-800">230+ GSM Premium Cotton</span>
                <span className="text-[10px] text-zinc-500 font-mono">Thick, soft & comfortable</span>
              </div>
              <div className="flex flex-col items-center space-y-1 border-t md:border-t-0 md:border-l border-zinc-200/60 pt-4 md:pt-0">
                <MessageSquare className="w-5 h-5 text-amber-600" />
                <span className="text-xs font-bold uppercase tracking-tight text-zinc-800">Oversized Fit</span>
                <span className="text-[10px] text-zinc-500 font-mono">Trendy drop shoulder drops</span>
              </div>
            </div>

            {/* CATALOG CONTROL BAR */}
            <div id="catalog-control-bar" className="flex flex-col md:flex-row gap-4 justify-between items-center bg-zinc-50/50 p-4 border border-zinc-100 rounded-2xl">
              {/* Category Filters */}
              <div className="flex flex-wrap gap-1.5 self-start md:self-auto">
                {(['All', 'Motorsport', 'Anime', 'Streetwear'] as const).map((cat) => (
                  <button
                    id={`filter-cat-${cat.toLowerCase()}`}
                    key={cat}
                    onClick={() => {
                      setIsCatalogLoading(true);
                      setActiveCategory(cat);
                      setTimeout(() => setIsCatalogLoading(false), 400);
                    }}
                    className={`px-4 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest rounded-lg border transition ${activeCategory === cat
                      ? 'bg-zinc-900 border-zinc-900 text-white'
                      : 'bg-white border-zinc-200 text-zinc-650 hover:border-zinc-350 hover:text-zinc-900'
                      }`}
                  >
                    {cat} Drops
                  </button>
                ))}
              </div>

              {/* Search and Sort controls */}
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                {/* Search */}
                <div className="relative flex-1 md:w-64 min-w-[180px]">
                  <input
                    id="search-input"
                    type="text"
                    placeholder="Search limited designs..."
                    value={searchQuery}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchQuery(val);
                      setIsCatalogLoading(true);
                      const timer = setTimeout(() => {
                        setIsCatalogLoading(false);
                      }, 250);
                    }}
                    className="w-full bg-white border border-zinc-200 focus:border-zinc-400 rounded-lg py-1.5 px-3 pl-8 text-xs outline-none text-zinc-850 placeholder-zinc-400"
                  />
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  {searchQuery && (
                    <button
                      id="clear-search"
                      onClick={() => {
                        setSearchQuery('');
                        setIsCatalogLoading(true);
                        setTimeout(() => setIsCatalogLoading(false), 200);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-900"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Sort dropdown */}
                <div className="flex items-center gap-1 bg-white border border-zinc-200 rounded-lg px-2.5 py-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setIsCatalogLoading(true);
                      setSortBy(val);
                      setTimeout(() => setIsCatalogLoading(false), 300);
                    }}
                    className="bg-transparent border-none text-[11px] font-mono font-bold tracking-wider text-zinc-750 outline-none cursor-pointer uppercase pr-2"
                  >
                    <option value="recommended">Sort: Featured</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Rating: High-Low</option>
                  </select>
                </div>
              </div>
            </div>

            {/* PRODUCT CATALOG BENTO GRID */}
            {isCatalogLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    id={`catalog-skeleton-${index}`}
                    key={`skeleton-${index}`}
                    className="border border-zinc-200/60 rounded-2xl p-4 flex flex-col justify-between animate-pulse bg-white space-y-4 shadow-sm"
                  >
                    {/* Image Placeholder */}
                    <div className="w-full aspect-[4/5] bg-zinc-100/60 rounded-xl relative overflow-hidden shadow-inner flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full border-2 border-zinc-200/50 bg-zinc-150/20" />
                    </div>

                    {/* Details Placeholder */}
                    <div className="space-y-2.5 flex-grow">
                      <div className="flex justify-between items-center">
                        <div className="h-2.5 w-16 bg-zinc-150/60 rounded" />
                        <div className="h-2.5 w-8 bg-zinc-150/60 rounded" />
                      </div>
                      <div className="h-4 w-4/5 bg-zinc-200/70 rounded" />
                      <div className="h-3 w-3/5 bg-zinc-150/60 rounded" />
                    </div>

                    {/* Pricing Placeholder */}
                    <div className="flex justify-between items-center mt-4 pt-3 border-t border-zinc-100">
                      <div className="space-y-1.5">
                        <div className="h-2 w-12 bg-zinc-100 rounded" />
                        <div className="h-4 w-20 bg-zinc-200/70 rounded" />
                      </div>
                      <div className="w-8 h-8 bg-zinc-100 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-zinc-500 font-mono text-sm uppercase">No limited designs match your criteria.</p>
                <button
                  id="reset-filters"
                  onClick={() => {
                    setActiveCategory('All');
                    setSearchQuery('');
                    setSortBy('recommended');
                  }}
                  className="mt-3 text-xs text-amber-600 font-mono underline hover:text-amber-700 font-bold uppercase"
                >
                  Clear search filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((p) => {
                  const totalStock = Object.values(p.stock).reduce((sum, s) => sum + s, 0);
                  const isLowStock = totalStock > 0 && totalStock <= 15;

                  return (
                    <motion.div
                      id={`product-card-${p.id}`}
                      key={p.id}
                      initial={{ opacity: 0, y: 15 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      onClick={() => setFocusedProduct(p)}
                      className="group cursor-pointer bg-white hover:bg-zinc-50/50 border border-zinc-200/70 rounded-2xl p-4 flex flex-col justify-between transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative"
                    >
                      {/* Badge Tags overlay */}
                      <div className="absolute top-6 left-6 z-10 flex flex-col gap-1.5">
                        {p.isFeatured && (
                          <span className="px-2 py-0.5 bg-amber-500 text-zinc-950 text-[8px] font-mono font-black uppercase tracking-widest rounded shadow-sm">
                            HOT DROP
                          </span>
                        )}
                        {isLowStock && (
                          <span className="px-2 py-0.5 bg-red-600 text-white text-[8px] font-mono font-black uppercase tracking-widest rounded shadow-sm">
                            LOW STOCK ({totalStock})
                          </span>
                        )}
                      </div>

                      {/* Product display image - HIGHLIGHTED inside a crisp soft shadow card container */}
                      <div className="w-full aspect-[4/5] bg-zinc-100/50 rounded-xl overflow-hidden flex items-center justify-center border border-zinc-100 relative mb-4 shadow-inner">
                        <img
                          src={p.images.front}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-4/5 h-4/5 object-contain transition-transform duration-500 group-hover:scale-105 filter drop-shadow-[0_8px_16px_rgba(0,0,0,0.06)]"
                        />
                        <div className="absolute inset-0 bg-zinc-950/5 opacity-0 group-hover:opacity-100 transition duration-200 flex items-center justify-center">
                          <span className="px-4 py-2 bg-zinc-900 text-white font-bold uppercase text-[10px] tracking-widest rounded-xl shadow">
                            Inspect Fitting
                          </span>
                        </div>
                      </div>

                      {/* Info details */}
                      <div className="space-y-1 flex-grow">
                        <div className="flex justify-between items-baseline gap-2">
                          <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
                            {p.category} Drop
                          </span>
                          <span className="flex items-center gap-1 text-[10px] font-mono text-zinc-600 font-bold">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {p.rating}
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-zinc-900 group-hover:text-amber-600 transition uppercase tracking-tight leading-tight">
                          {p.name}
                        </h4>
                        <p className="text-[11px] text-zinc-500 font-medium truncate">
                          {p.tagline}
                        </p>
                      </div>

                      {/* Pricing block */}
                      <div className="flex justify-between items-center mt-4 pt-3 border-t border-zinc-100">
                        <div>
                          <span className="text-[9px] font-mono text-zinc-400 uppercase">Limit Price</span>
                          <h5 className="font-mono text-base font-bold text-zinc-900 leading-none">
                            ৳{p.price.toFixed(0)} BDT
                          </h5>
                        </div>
                        <span className="p-2 bg-zinc-50 border border-zinc-200 rounded-lg group-hover:bg-zinc-900 group-hover:border-zinc-900 group-hover:text-white text-zinc-500 transition-colors duration-300">
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================================= */}
        {/* TRACK ORDER (Standalone component)      */}
        {/* ======================================= */}
        {activeSection === 'track' && (
          <TrackOrder />
        )}

        {/* ======================================= */}
        {/* BOTTOM BUNDLE OFFERS CARD (USER MANDATE)*/}
        {/* ======================================= */}
        {activeSection === 'shop' && (
          <div className="mt-16 pt-8 border-t border-zinc-150">
            <div className="bg-zinc-900 text-white rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-xl border border-zinc-800">
              {/* Abstract lines graphic background */}
              <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-gradient-to-l from-zinc-800/40 to-transparent pointer-events-none opacity-40"></div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center relative z-10">
                {/* Promo Text Description */}
                <div className="md:col-span-5 space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500 text-zinc-950 text-[10px] font-mono uppercase tracking-widest font-black rounded-full">
                    🔥 Hot Sale Pack
                  </div>
                  <h3 className="text-xl md:text-2xl font-black uppercase font-sans tracking-tight text-white leading-tight">
                    Premium Cotton <br />
                    <span className="text-amber-500 font-serif italic font-normal normal-case">Bundle Up</span> & Save BDT!
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    ১০০% প্রিমিয়াম কম্বড কটন, হেভিওয়েট ডাবল নিডল স্টিচ করা ড্রপ সোল্ডার টি-শার্ট। একসাথে অফার প্যাকে কিনলে পাচ্ছেন অনেক সস্তা রেটে এবং ফ্রি হোম ডেলিভারি!
                  </p>
                </div>

                {/* Bundle list in columns */}
                <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="bg-zinc-950/60 border border-zinc-800 p-4 rounded-2xl space-y-1.5 text-center flex flex-col justify-between">
                    <div>
                      <span className="text-xl">👕👕</span>
                      <h4 className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-1">2 Tee Deal</h4>
                      <h3 className="text-sm font-black text-white">2 T-Shirts</h3>
                    </div>
                    <div>
                      <span className="text-xs text-zinc-500 line-through block font-mono">৳898</span>
                      <span className="text-base font-black text-amber-500 font-sans">৳829</span>
                      <span className="text-[9px] text-emerald-400 font-bold block mt-1">Save ৳69 BDT</span>
                    </div>
                  </div>

                  <div className="bg-zinc-950/60 border-2 border-amber-500/60 p-4 rounded-2xl space-y-1.5 text-center flex flex-col justify-between relative">
                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-amber-500 text-zinc-950 text-[8px] font-mono font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                      Hot Buy
                    </span>
                    <div>
                      <span className="text-xl">⭐</span>
                      <h4 className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-1">3 Tee Deal</h4>
                      <h3 className="text-sm font-black text-white">3 T-Shirts</h3>
                    </div>
                    <div>
                      <span className="text-xs text-zinc-500 line-through block font-mono">৳1,347</span>
                      <span className="text-base font-black text-amber-500 font-sans">৳1,149</span>
                      <span className="text-[9px] text-emerald-400 font-bold block mt-1">Save ৳198 BDT</span>
                      <span className="text-[8px] text-amber-400 font-mono font-bold block mt-0.5">🚚 FREE DELIVERY</span>
                    </div>
                  </div>

                  <div className="bg-zinc-950/60 border border-zinc-800 p-4 rounded-2xl space-y-1.5 text-center flex flex-col justify-between">
                    <div>
                      <span className="text-xl">🔥</span>
                      <h4 className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-1">4 Tee Deal</h4>
                      <h3 className="text-sm font-black text-white">4 T-Shirts</h3>
                    </div>
                    <div>
                      <span className="text-xs text-zinc-500 line-through block font-mono">৳1,796</span>
                      <span className="text-base font-black text-amber-500 font-sans">৳1,499</span>
                      <span className="text-[9px] text-emerald-400 font-bold block mt-1">Save ৳297 BDT</span>
                      <span className="text-[8px] text-amber-400 font-mono font-bold block mt-0.5">🚚 FREE DELIVERY</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Bottom features bar */}
              <div className="mt-6 pt-4 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <span>🚚</span>
                  <span>Free Delivery on Orders Above <strong>৳999</strong></span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-500">
                  <span>💯 Premium Cotton</span>
                  <span>•</span>
                  <span>Cash on Delivery</span>
                  <span>•</span>
                  <span>Delivery Across Bangladesh</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ======================================= */}
      {/* DETAILED PRODUCT SHEET MODAL            */}
      {/* ======================================= */}
      <AnimatePresence>
        {focusedProduct && (
          <div id="product-detail-backdrop" className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            {/* Closer mask */}
            <div className="absolute inset-0" onClick={() => setFocusedProduct(null)}></div>

            {/* Panel */}
            <motion.div
              id="product-detail-modal"
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              className="relative w-full h-full md:h-auto max-w-4xl bg-white md:border border-zinc-200 md:rounded-[32px] p-5 md:p-8 text-zinc-850 shadow-2xl overflow-y-auto md:max-h-[92vh] z-10"
            >
              {/* Close button */}
              <button
                id="close-detail-modal"
                onClick={() => setFocusedProduct(null)}
                className="absolute top-4 right-4 p-1.5 hover:bg-zinc-100 rounded-full text-zinc-450 hover:text-zinc-900 transition z-20"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Grid content split */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4 md:mt-0">

                {/* Left Side: Touch Optimized Gallery */}
                <div className="space-y-4">
                  <ProductGallery
                    product={focusedProduct}
                    selectedColor={selectedColor}
                  />
                </div>

                {/* Right Side: Product Configuration Details */}
                <div className="flex flex-col justify-between">
                  <div className="space-y-5">

                    {/* Header Details */}
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-550 text-[10px] font-mono uppercase tracking-widest rounded-full mb-2">
                        {focusedProduct.category} Collection
                      </div>
                      <h2 className="text-2xl font-black tracking-tight text-zinc-900 uppercase font-sans">
                        {focusedProduct.name}
                      </h2>
                      <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                        {focusedProduct.tagline}
                      </p>
                    </div>

                    {/* Price & Rating */}
                    <div className="flex items-center gap-6 py-3 border-y border-zinc-150 font-mono">
                      <div>
                        <span className="text-[10px] text-zinc-400 uppercase block">LTD Price</span>
                        <span className="text-3xl font-black text-amber-600 font-sans">৳{focusedProduct.price.toFixed(0)} BDT</span>
                      </div>
                      <div className="border-l border-zinc-150 pl-6">
                        <span className="text-[10px] text-zinc-400 uppercase block">Buyer Score</span>
                        <div className="flex items-center gap-1 text-xs font-bold text-zinc-800 mt-0.5 font-sans">
                          <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> {focusedProduct.rating}
                          <span className="text-[10px] text-zinc-400 font-medium font-sans">({focusedProduct.reviewsCount} reviews)</span>
                        </div>
                      </div>
                    </div>

                    {/* Description text */}
                    <div className="text-xs text-zinc-650 leading-relaxed font-sans">
                      <p>{focusedProduct.description}</p>
                    </div>

                    {/* 1. Size Selection */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-baseline text-xs">
                        <span className="font-mono uppercase tracking-wider text-zinc-400">1. Select Size:</span>
                      </div>
                      <div className="flex gap-2">
                        {focusedProduct.sizes.map((s) => {
                          const sizeStock = focusedProduct.stock[s] || 0;
                          const isOutOfStock = sizeStock === 0;

                          return (
                            <button
                              id={`detail-size-btn-${s}`}
                              key={s}
                              onClick={() => !isOutOfStock && setSelectedSize(s)}
                              disabled={isOutOfStock}
                              className={`flex-1 py-2 font-mono font-bold text-xs rounded-lg border transition ${selectedSize === s
                                ? 'bg-amber-500 border-amber-500 text-zinc-950 font-black'
                                : isOutOfStock
                                  ? 'bg-zinc-100/50 border-zinc-150 text-zinc-350 cursor-not-allowed line-through'
                                  : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-400'
                                }`}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Color Selection */}
                    <div className="space-y-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 block">
                        2. Select Color Option: <strong className="text-zinc-800">{selectedColor}</strong>
                      </span>
                      <div className="flex gap-2">
                        {focusedProduct.colors.map((c) => (
                          <button
                            id={`detail-color-btn-${c.replace(/\s+/g, '-').toLowerCase()}`}
                            key={c}
                            onClick={() => setSelectedColor(c)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-mono tracking-wider uppercase transition ${selectedColor === c
                              ? 'bg-zinc-900 border-zinc-900 text-white'
                              : 'bg-white border-zinc-200 text-zinc-650 hover:border-zinc-350 hover:text-zinc-900'
                              }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Premium Bullet specs lists */}
                    <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-3.5 space-y-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 block mb-1">Garment Specifications</span>
                      {focusedProduct.features.map((f, i) => (
                        <div id={`detail-spec-${i}`} key={i} className="flex items-start gap-2 text-[10px] text-zinc-600">
                          <span className="text-amber-600 font-mono">•</span>
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>

                  </div>

                  {/* Add to Cart Footer */}
                  <div className="mt-8 pt-5 border-t border-zinc-100 flex items-center justify-between gap-4">
                    {/* Quantity modifier */}
                    <div className="flex flex-col">
                      <span className="text-[9px] font-mono text-zinc-400 uppercase mb-1">Buy Quantity</span>
                      <div className="flex items-center bg-white border border-zinc-200 rounded-lg p-1">
                        <button
                          id="detail-qty-decrease"
                          onClick={() => setDetailQuantity((q) => Math.max(1, q - 1))}
                          className="w-8 h-8 flex items-center justify-center hover:text-zinc-900 text-zinc-400 font-bold transition"
                        >
                          -
                        </button>
                        <span className="w-10 text-center font-mono text-xs font-bold text-zinc-800">{detailQuantity}</span>
                        <button
                          id="detail-qty-increase"
                          onClick={() => setDetailQuantity((q) => q + 1)}
                          className="w-8 h-8 flex items-center justify-center hover:text-zinc-900 text-zinc-400 font-bold transition"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Action Add Button */}
                    <div className="flex-grow pt-4">
                      <button
                        id="add-product-detail-to-cart"
                        onClick={() => {
                          const item: CartItem = {
                            id: `${focusedProduct.id}-${selectedSize}-${selectedColor}`,
                            product: focusedProduct,
                            selectedSize,
                            selectedColor,
                            quantity: detailQuantity
                          };
                          handleAddToCart(item);
                          setFocusedProduct(null); // close detailed modal
                          setIsCartOpen(true); // open slider panel
                        }}
                        className="w-full py-3.5 bg-zinc-900 hover:bg-zinc-800 text-white font-sans font-black tracking-widest text-xs uppercase rounded-xl transition duration-300 shadow-xl flex items-center justify-center gap-2"
                      >
                        <ShoppingBag className="w-4 h-4" /> Add to Cart
                      </button>
                    </div>

                  </div>

                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ======================================= */}
      {/* SIDE SLIDE SHOPPING CART DRAWER          */}
      {/* ======================================= */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        appliedPromo={appliedPromo}
        onApplyPromo={handleApplyPromo}
        onRemovePromo={handleRemovePromo}
      />

      {/* ======================================= */}
      {/* SECURE STEP-BY-STEP CHECKOUT PORTAL     */}
      {/* ======================================= */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cartItems}
        appliedPromo={appliedPromo}
        onApplyPromo={handleApplyPromo}
        onRemovePromo={handleRemovePromo}
        onOrderCompleted={handleOrderCompleted}
      />

      {/* ======================================= */}
      {/* FAQ SECTION                             */}
      {/* ======================================= */}
      <FAQ />

      {/* 4. Footer */}
      <footer className="bg-zinc-950 border-t border-zinc-900 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-zinc-900 pb-6">
            <button
              onClick={() => {
                setActiveSection('shop');
                setFocusedProduct(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group flex items-baseline gap-1 font-display font-black text-xl tracking-tighter uppercase focus:outline-none"
            >
              <span className="text-white group-hover:text-zinc-300 transition">Urban</span>
              <span className="text-amber-500 font-serif italic text-2xl">X</span>
            </button>
            <div className="flex flex-col text-left">
              <span className="text-zinc-400 text-xs font-mono mb-1">Our Store Location:</span>
              <span className="text-zinc-200 text-sm">Chandana, Crossroads, Gazipur, Gazipur 1702</span>
            </div>
            <div className="flex gap-4 text-xs font-mono text-zinc-500 uppercase tracking-widest">
              <span className="hover:text-zinc-300 transition cursor-pointer" onClick={() => setActiveSection('shop')}> Drops </span>
              <span className="hover:text-zinc-300 transition cursor-pointer" onClick={() => setActiveSection('track')}> Track </span>
            </div>
          </div>
          <p className="text-[10px] text-zinc-600 font-mono tracking-widest">
            © 2026 URBAN X T-SHIRTS CORP. TOKYO & LOS ANGELES. PROTECTED SECURE AES-256 ENCRYPTED CORES.
          </p>
        </div>
      </footer>

    </div>
  );
}
