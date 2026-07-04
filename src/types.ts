export interface Product {
  id: string;
  sku: string;
  name: string;
  tagline: string;
  description: string;
  price: number;
  rating: number;
  reviewsCount: number;
  category: 'Motorsport' | 'Anime' | 'Streetwear';
  images: {
    front: string;
    back?: string;
  };
  features: string[];
  colors: string[];
  sizes: string[];
  stock: { [size: string]: number };
  isFeatured?: boolean;
}

export interface CartItem {
  id: string; // unique cart item id (product.id + size + color)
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

export function calculateBundleDiscount(cartItems: CartItem[]) {
  const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const regularSubtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  let tempQty = totalQuantity;
  let bundleSubtotal = 0;

  const numFours = Math.floor(tempQty / 4);
  bundleSubtotal += numFours * 1499;
  tempQty %= 4;

  const numThrees = Math.floor(tempQty / 3);
  bundleSubtotal += numThrees * 1149;
  tempQty %= 3;

  const numTwos = Math.floor(tempQty / 2);
  bundleSubtotal += numTwos * 829;
  tempQty %= 2;

  bundleSubtotal += tempQty * 449;

  const bundleDiscount = Math.max(0, regularSubtotal - bundleSubtotal);

  return {
    regularSubtotal,
    bundleSubtotal,
    bundleDiscount,
    totalQuantity
  };
}

