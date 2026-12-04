export type MediaKind = 'image' | 'video';

export interface MediaAsset {
  id: string;
  type: MediaKind;
  url: string;
  blobKey?: string;
  cloudMediaId?: string;
  posterUrl?: string;
  alt: string;
  createdAt?: string;
}

export type GarmentCategory =
  | 'Vestidos'
  | 'Abrigos y Chaquetas'
  | 'Conjuntos y Blusas'
  | 'Punto y Faldas';

export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL';

export type GarmentStatus = 'published' | 'draft';

export interface GarmentColor {
  name: string;
  hex: string;
}

export interface SizeStock {
  size: GarmentSize;
  stock: number;
}

export interface Garment {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: GarmentCategory;
  price: number;
  compareAtPrice?: number;
  description: string;
  details: string[];
  composition: string;
  care: string;
  colors: GarmentColor[];
  sizes: SizeStock[];
  media: MediaAsset[];
  featured: boolean;
  status: GarmentStatus;
  updatedAt: string;
}

export interface SiteTheme {
  presetId: string;
  primaryColor: string;
  primaryHover: string;
  secondaryColor: string;
  surfaceTint: string;
  surfaceBorder: string;
  darkSurface: string;
}

export interface SiteAppearance {
  brandName: string;
  logoMedia?: MediaAsset;
  theme: SiteTheme;
  announcementText: string;
  showAnnouncement: boolean;
  heroEyebrow: string;
  heroHeadline: string;
  heroHeadlineItalic: string;
  heroSubheadline: string;
  heroCtaLabel: string;
  heroMedia: MediaAsset;
  lookbookTitle: string;
  lookbookSubtitle: string;
  lookbookMedia: MediaAsset;
  atelierTitle: string;
  atelierCopy: string;
  atelierDetailNote: string;
  atelierMedia: MediaAsset;
  footerAddress: string;
  footerEmail: string;
  footerPhone: string;
  whatsappNumber: string;
  businessHours: string;
  freeShippingThreshold: number;
  shippingCost: number;
  shippingSummary: string;
  returnPolicySummary: string;
}

export interface SeoConfig {
  siteTitle: string;
  metaDescription: string;
  keywords: string;
  canonicalUrl: string;
  ogImage: MediaAsset;
  twitterHandle: string;
  instagramUrl: string;
  facebookUrl: string;
  pinterestUrl: string;
  tiktokUrl: string;
  storeCity: string;
  storeCountry: string;
  currency: 'EUR' | 'USD' | 'MXN';
  priceRange: string;
  enableIndexing: boolean;
}

export interface CartItem {
  id: string;
  garmentId: string;
  name: string;
  price: number;
  size: GarmentSize;
  color: string;
  quantity: number;
  imageUrl: string;
}

export interface OrderRecord {
  id: string;
  userId?: string;
  status?: 'new' | 'shipped' | 'completed' | 'cancelled';
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  paymentMethod: 'card' | 'cod';
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
}

export interface StoreState {
  garments: Garment[];
  appearance: SiteAppearance;
  seo: SeoConfig;
  orders: OrderRecord[];
}
