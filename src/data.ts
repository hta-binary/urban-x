import { Product } from './types';
import img1 from './assets/images/1.png';
import img2 from './assets/images/2.png';
import img3 from './assets/images/3.png';
import img4 from './assets/images/4.png';
import img5 from './assets/images/5.png';
import img6 from './assets/images/6.png';
import img7 from './assets/images/7.png';
import img8 from './assets/images/8.png';
export const PRODUCTS: Product[] = [
  {
    id: 'ux-01',
    sku: 'UX-01-SCUDERIA',
    name: 'Ferrari Racing Graphic Oversized T-Shirt – Premium Cotton Unisex Tee',
    tagline: 'Motorsport Crossover Drop Shoulder Tee',
    description: 'A premium heavyweight motorsport crossover graphic tee merging racing heritage with high-octane Tokyo streetwear culture. Crafted from thick 230+ GSM pre-shrunk cotton, perfect for university wear, college wear, or daily hangouts.',
    price: 449,
    rating: 4.9,
    reviewsCount: 142,
    category: 'Motorsport',
    images: {
      front: img1,
      back: img1
    },
    features: [
      '230+ GSM thick, soft & comfortable fabric',
      'Trendy Drop Shoulder / Oversized Fit',
      'Premium 100% Ring-spun Cotton',
      'Classic Black rich pigment-dyed color',
      'Double-sided premium non-fade screenprint'
    ],
    colors: ['Classic Black'],
    sizes: ['M', 'L', 'XL'],
    stock: { M: 18, L: 14, XL: 12 },
    isFeatured: true
  },
  {
    id: 'ux-02',
    sku: 'UX-02-UCHIHA',
    name: 'Madara Uchiha Naruto Anime Oversized T-Shirt – Premium Graphic Tee',
    tagline: 'Legacy Anime Series Drop Shoulder Tee',
    description: 'An exclusive anime streetwear capsule dedicated to the legendary Uchiha clan. Crafted with thick 230+ GSM fabric, displaying a high-contrast Sharingan print that stands out for university and daily casual wear.',
    price: 449,
    rating: 4.8,
    reviewsCount: 98,
    category: 'Anime',
    images: {
      front: img2,
      back: img2
    },
    features: [
      '230+ GSM premium comfortable heavy cotton',
      'Trendy Drop Shoulder / Relaxed Oversized Fit',
      'Perfect outfit for College, Uni & Daily hangout',
      'Classic Black deep reactive-dyed shade',
      'Thick 1.2-inch ribbed lay-flat collar'
    ],
    colors: ['Classic Black'],
    sizes: ['M', 'L', 'XL'],
    stock: { M: 15, L: 9, XL: 8 },
    isFeatured: true
  },
  {
    id: 'ux-03',
    sku: 'UX-03-MONARCH',
    name: 'Sung Jinwoo Solo Leveling Anime Oversized T-Shirt – Shadow Monarch Graphic Tee',
    tagline: 'Shadow Sovereign Graphic Drop Shoulder Tee',
    description: 'Part of our premium anime streetwear capsule. Breathtaking glow-effect neon typography printed on rich classic black cotton. Perfect for stylish, durable everyday streetwear outfits.',
    price: 449,
    rating: 4.95,
    reviewsCount: 204,
    category: 'Anime',
    images: {
      front: img3,
      back: img3
    },
    features: [
      '230+ GSM thick, premium combed cotton',
      'Trendy Drop Shoulder / Oversized Fit',
      'Perfect stylish outfit for daily university hangouts',
      'Classic Black deep-core non-bleed dye',
      'Robust side-seam build for extra durability'
    ],
    colors: ['Classic Black'],
    sizes: ['M', 'L', 'XL'],
    stock: { M: 18, L: 11, XL: 15 },
    isFeatured: true
  },
  {
    id: 'ux-04',
    sku: 'UX-04-MALEVOLENT',
    name: 'Ryomen Sukuna Jujutsu Kaisen Oversized T-Shirt – Anime Graphic Tee',
    tagline: 'Cursed King Drop Shoulder Fit',
    description: 'A tribute to the undisputed King of Curses. Centered puff-print domain hand seal and massive slashing curves of energy printed on classic black 230+ GSM cotton.',
    price: 449,
    rating: 4.7,
    reviewsCount: 86,
    category: 'Anime',
    images: {
      front: img4,
      back: img4
    },
    features: [
      '230+ GSM luxury soft-brushed cotton',
      'Trendy Drop Shoulder / Oversized Fit',
      'Premium durable screenprint with puff detail',
      'Classic Black rich-wash hue',
      'Reinforced shoulder-to-shoulder seam binding'
    ],
    colors: ['Classic Black'],
    sizes: ['M', 'L', 'XL'],
    stock: { M: 12, L: 6, XL: 9 },
    isFeatured: true
  },
  {
    id: 'ux-05',
    sku: 'UX-05-OUTLAW',
    name: 'Gangster Streetwear Graphic Oversized T-Shirt – Premium Cotton Unisex Tee',
    tagline: 'Heavy Industrial Streetwear Oversized Tee',
    description: 'A core industrial streetwear style featuring gothic script and a detailed balaclava face print. Made from durable, thick premium cotton.',
    price: 449,
    rating: 4.6,
    reviewsCount: 55,
    category: 'Streetwear',
    images: {
      front: img5,
      back: img5
    },
    features: [
      '230+ GSM premium heavy ring-spun cotton',
      'Trendy Drop Shoulder / Oversized Fit',
      'Thick non-crack screenprinted graphics',
      'Classic Black versatile street look',
      'Comfort neck-collar with rib-knit retention'
    ],
    colors: ['Classic Black'],
    sizes: ['M', 'L', 'XL'],
    stock: { M: 8, L: 14, XL: 8 },
    isFeatured: false
  },
  {
    id: 'ux-06',
    sku: 'UX-06-HONORED',
    name: 'Satoru Gojo Jujutsu Kaisen Oversized T-Shirt – Anime Graphic Tee',
    tagline: 'Limitless Sorcerer Drop Shoulder Tee',
    description: 'Features high-density premium screenprints showcasing the Limitless stance. Made for ultimate comfort and thick drop-shoulder styling.',
    price: 449,
    rating: 4.9,
    reviewsCount: 110,
    category: 'Anime',
    images: {
      front: img6,
      back: img6
    },
    features: [
      '230+ GSM luxury combed cotton fabric',
      'Trendy Drop Shoulder / Oversized Fit',
      'Bold vivid graphic with premium non-fade ink',
      'Classic Black stylish clean-cut pigment',
      'Pre-washed cloth to guarantee true fit retention'
    ],
    colors: ['Classic Black'],
    sizes: ['M', 'L', 'XL'],
    stock: { M: 8, L: 12, XL: 5 },
    isFeatured: false
  },
  {
    id: 'ux-07',
    sku: 'UX-07-HOPE',
    name: 'Jujutsu Kaisen Anime Oversized T-Shirt – Premium Graphic Tee',
    tagline: 'Titan Rumbling Drop Shoulder Tee',
    description: 'Features bold hand-brushed Kanji and high-definition combat green printing on heavy classic black cotton.',
    price: 449,
    rating: 4.8,
    reviewsCount: 75,
    category: 'Anime',
    images: {
      front: img7,
      back: img7
    },
    features: [
      '230+ GSM fine-knit soft reactive cotton',
      'Trendy Drop Shoulder / Oversized Fit',
      'Vivid graphic print with clean durability',
      'Classic Black deep-reactive shade',
      'Double-stitched hems for daily premium wear'
    ],
    colors: ['Classic Black'],
    sizes: ['M', 'L', 'XL'],
    stock: { M: 12, L: 8, XL: 10 },
    isFeatured: false
  },
  {
    id: 'ux-08',
    sku: 'UX-08-CHOSO',
    name: 'Anime Graphic Oversized T-Shirt – Premium Cotton Streetwear Tee',
    tagline: 'Cursed Blood Drop Shoulder Tee',
    description: 'An abstract dark graphic masterpiece featuring blood-red slash accents on thick 230+ GSM classic black cotton.',
    price: 449,
    rating: 4.85,
    reviewsCount: 64,
    category: 'Anime',
    images: {
      front: img8,
      back: img8
    },
    features: [
      '230+ GSM thick soft ring-spun cotton',
      'Trendy Drop Shoulder / Oversized Fit',
      'Enzyme-washed for extreme softness and comfort',
      'Classic Black deep premium finish',
      'Comfort lay-flat neckband construction'
    ],
    colors: ['Classic Black'],
    sizes: ['M', 'L', 'XL'],
    stock: { M: 11, L: 7, XL: 6 },
    isFeatured: false
  }
];

export const PROMO_CODES: { [key: string]: number } = {
  'URBAN10': 10,
  'STREETWEAR20': 20,
  'WELCOME15': 15,
  'FREESHIP': 60 // Flat shipping discount (Inside Dhaka delivery)
};
