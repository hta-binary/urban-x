import { User } from '@supabase/supabase-js';

export interface Product {
  id: string;
  sku: string;
  name: string;
  tagline: string;
  description: string;
  price: number;
  rating: number;
  reviewsCount: number;
  category: 'Motorsport' | 'Anime' | 'Streetwear' | 'Solid';
  images: {
    front: string;
    back?: string;
  };
  features: string[];
  colors: string[];
  sizes: string[];
  stock: { [size: string]: number };
  isFeatured?: boolean;
  // Countdown / sale
  discountPercent?: number;
  discountStartsAt?: string | null;
  discountEndsAt?: string | null;
  saleBadgeText?: string;
}

export interface CartItem {
  id: string;
  product: Product;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  isCustom?: boolean;
  customDesign?: {
    graphic: string;
    scale: number;
    position: { x: number; y: number };
  };
}

export interface Order {
  id: string;
  date: string;
  items: {
    name: string;
    price: number;
    quantity: number;
    size: string;
    color: string;
    isCustom?: boolean;
    image: string;
  }[];
  subtotal: number;
  discount: number;
  tax: number;
  shipping: number;
  total: number;
  shippingDetails: {
    fullName: string;
    email: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
  };
  status: 'Processing' | 'Shipped' | 'In Transit' | 'Delivered';
  trackingNumber: string;
}

export interface PromoCode {
  code: string;
  discountPercent: number;
  description: string;
}

export function getProductEffectivePrice(product: Product): number {
  const isDiscountActive = (product.discountPercent ?? 0) > 0
    && (!product.discountEndsAt || new Date(product.discountEndsAt).getTime() > Date.now());
  return isDiscountActive
    ? Math.round(product.price * (1 - (product.discountPercent ?? 0) / 100))
    : product.price;
}

export function calculateBundleDiscount(cartItems: CartItem[]) {
  const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const regularSubtotal = cartItems.reduce((sum, item) => sum + getProductEffectivePrice(item.product) * item.quantity, 0);

  // Filter items: only Solid category products get bundle savings/discounts
  const solidItems = cartItems.filter(item => item.product.category === 'Solid' || item.product.name.toLowerCase().includes('solid'));
  const otherItems = cartItems.filter(item => !(item.product.category === 'Solid' || item.product.name.toLowerCase().includes('solid')));

  // Identify Solid white and black t-shirts for the combo offer: 2 solid tees (1 white, 1 black) for ৳449 BDT.
  const isSolidWhite = (item: CartItem) => {
    const isWhite = item.selectedColor.toLowerCase() === 'white' || item.product.name.toLowerCase().includes('white');
    return isWhite;
  };

  const isSolidBlack = (item: CartItem) => {
    const isBlack = item.selectedColor.toLowerCase() === 'black' || item.product.name.toLowerCase().includes('black');
    return isBlack;
  };

  const solidWhiteQty = solidItems.filter(isSolidWhite).reduce((sum, item) => sum + item.quantity, 0);
  const solidBlackQty = solidItems.filter(isSolidBlack).reduce((sum, item) => sum + item.quantity, 0);

  // Number of 1 white + 1 black combos
  const numCombos = Math.min(solidWhiteQty, solidBlackQty);

  // Subtotal for the Solid items participating in bundle/combo
  let solidBundleSubtotal = numCombos * 449;
  let tempQty = solidItems.reduce((sum, item) => sum + item.quantity, 0) - (numCombos * 2);

  const numFours = Math.floor(tempQty / 4);
  solidBundleSubtotal += numFours * 1499;
  tempQty %= 4;

  const numThrees = Math.floor(tempQty / 3);
  solidBundleSubtotal += numThrees * 1149;
  tempQty %= 3;

  const numTwos = Math.floor(tempQty / 2);
  solidBundleSubtotal += numTwos * 829;
  tempQty %= 2;

  // Single Solid items priced at their standard rate (defaults to 449, but using effective price for safety)
  solidBundleSubtotal += tempQty * 449;

  // Cap the bundle subtotal at the sum of individual effective prices of the Solid items
  const solidRegularSubtotal = solidItems.reduce((sum, item) => sum + getProductEffectivePrice(item.product) * item.quantity, 0);
  solidBundleSubtotal = Math.min(solidBundleSubtotal, solidRegularSubtotal);

  // Other items do not participate in any bundle savings/discounts and are priced at their regular effective price
  const otherSubtotal = otherItems.reduce((sum, item) => sum + getProductEffectivePrice(item.product) * item.quantity, 0);

  const bundleSubtotal = solidBundleSubtotal + otherSubtotal;
  const bundleDiscount = Math.max(0, regularSubtotal - bundleSubtotal);

  return {
    regularSubtotal,
    bundleSubtotal,
    bundleDiscount,
    totalQuantity
  };
}

// ===== NEW TYPES =====

export interface CustomerProfile {
  id: string;
  user_id: string;
  full_name: string;
  phone_number: string;
  email?: string;
  default_address?: string;
  default_city?: string;
  default_postal_code?: string;
  loyalty_points: number;
  total_spent: number;
  total_orders: number;
  created_at: string;
}

export interface UserAddress {
  id: string;
  user_id: string;
  label?: string;
  full_name: string;
  phone_number: string;
  address: string;
  city?: string;
  postal_code?: string;
  delivery_area: 'gazipur' | 'dhaka' | 'country';
  is_default: boolean;
  created_at: string;
}

export interface ProductReview {
  id: string;
  product_id: string;
  user_id?: string;
  customer_name: string;
  rating: number;
  title?: string;
  body?: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface StockNotification {
  id: string;
  product_id: string;
  size?: string;
  contact_type: 'email' | 'phone';
  contact_value: string;
  user_id?: string;
  notified: boolean;
  notified_at?: string;
  created_at: string;
}

export interface LoyaltyTransaction {
  id: string;
  user_id: string;
  type: 'earn' | 'redeem' | 'adjust' | 'expire';
  points: number;
  reason?: string;
  order_id?: string;
  created_at: string;
}

export interface DbPromoCode {
  id: string;
  code: string;
  discount_value: number;
  discount_type: 'fixed' | 'percent';
  discount_percent?: number;
  description?: string;
  is_active: boolean;
  valid_from?: string;
  valid_until?: string;
  min_subtotal: number;
  max_uses?: number;
  times_used: number;
  created_at: string;
}

export interface CustomerUser {
  user: User;
  profile: CustomerProfile | null;
}
