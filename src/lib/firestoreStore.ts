import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type {
  Garment,
  MediaAsset,
  OrderRecord,
  SeoConfig,
  SiteAppearance,
  StoreState,
} from '../types/store';
import { db, handleFirestoreError, OperationType } from './firebase';

const VALID_CATEGORIES = new Set<Garment['category']>([
  'Vestidos',
  'Abrigos y Chaquetas',
  'Conjuntos y Blusas',
  'Punto y Faldas',
]);

export function sanitizeDocId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function sanitizeSku(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);
  return cleaned || `VB-${Date.now().toString().slice(-4)}`;
}

function sanitizeSlug(raw: string, fallback: string): string {
  const base = (raw || fallback)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 150);
  return base || `prenda-${Date.now().toString().slice(-6)}`;
}

function stripEphemeralMediaForCloud(asset: MediaAsset): MediaAsset {
  const cleaned: MediaAsset = {
    id: sanitizeDocId(asset.id || `m-${Date.now()}`, 'm'),
    type: asset.type === 'video' ? 'video' : 'image',
    url:
      asset.cloudMediaId || asset.url.startsWith('blob:') || asset.url.startsWith('data:')
        ? asset.cloudMediaId
          ? ''
          : asset.url.startsWith('data:') && asset.url.length < 2000
            ? asset.url
            : ''
        : asset.url.slice(0, 1000),
    alt: (asset.alt || 'Imagen de tienda').slice(0, 240),
  };
  if (asset.cloudMediaId) {
    cleaned.cloudMediaId = sanitizeDocId(asset.cloudMediaId, 'img');
  }
  if (asset.blobKey) {
    cleaned.blobKey = asset.blobKey.slice(0, 120);
  }
  if (asset.posterUrl && !asset.posterUrl.startsWith('blob:') && !asset.posterUrl.startsWith('data:')) {
    cleaned.posterUrl = asset.posterUrl.slice(0, 1000);
  }
  if (asset.createdAt) {
    cleaned.createdAt = asset.createdAt.slice(0, 40);
  }
  return cleaned;
}

function buildStoreConfigPayload(appearance: SiteAppearance, seo: SeoConfig) {
  const cleanAppearance: SiteAppearance = {
    ...appearance,
    brandName: (appearance.brandName || 'Vera Boutique').trim().slice(0, 100),
    whatsappNumber: (appearance.whatsappNumber || '').trim().slice(0, 30),
    footerPhone: (appearance.footerPhone || '').trim().slice(0, 40),
    footerAddress: (appearance.footerAddress || '').trim().slice(0, 240),
    footerEmail: (appearance.footerEmail || '').trim().slice(0, 160),
    announcementText: (appearance.announcementText || '').slice(0, 200),
    heroEyebrow: (appearance.heroEyebrow || '').slice(0, 120),
    heroHeadline: (appearance.heroHeadline || '').slice(0, 140),
    heroHeadlineItalic: (appearance.heroHeadlineItalic || '').slice(0, 140),
    heroSubheadline: (appearance.heroSubheadline || '').slice(0, 500),
    heroCtaLabel: (appearance.heroCtaLabel || '').slice(0, 80),
    lookbookTitle: (appearance.lookbookTitle || '').slice(0, 140),
    lookbookSubtitle: (appearance.lookbookSubtitle || '').slice(0, 500),
    atelierTitle: (appearance.atelierTitle || '').slice(0, 140),
    atelierCopy: (appearance.atelierCopy || '').slice(0, 1000),
    atelierDetailNote: (appearance.atelierDetailNote || '').slice(0, 240),
    businessHours: (appearance.businessHours || '').slice(0, 120),
    shippingSummary: (appearance.shippingSummary || '').slice(0, 160),
    returnPolicySummary: (appearance.returnPolicySummary || '').slice(0, 300),
    heroMedia: stripEphemeralMediaForCloud(appearance.heroMedia),
    lookbookMedia: stripEphemeralMediaForCloud(appearance.lookbookMedia),
    atelierMedia: stripEphemeralMediaForCloud(appearance.atelierMedia),
  };

  if (appearance.logoMedia) {
    cleanAppearance.logoMedia = stripEphemeralMediaForCloud(appearance.logoMedia);
  } else {
    delete cleanAppearance.logoMedia;
  }

  const cleanSeo: SeoConfig = {
    ...seo,
    siteTitle: (seo.siteTitle || cleanAppearance.brandName).trim().slice(0, 180),
    metaDescription: (seo.metaDescription || '').trim().slice(0, 400),
    keywords: (seo.keywords || '').slice(0, 500),
    canonicalUrl: (seo.canonicalUrl || '').slice(0, 300),
    twitterHandle: (seo.twitterHandle || '').slice(0, 80),
    instagramUrl: (seo.instagramUrl || '').slice(0, 300),
    facebookUrl: (seo.facebookUrl || '').slice(0, 300),
    pinterestUrl: (seo.pinterestUrl || '').slice(0, 300),
    tiktokUrl: (seo.tiktokUrl || '').slice(0, 300),
    storeCity: (seo.storeCity || '').slice(0, 100),
    storeCountry: (seo.storeCountry || 'ES').slice(0, 10),
    priceRange: (seo.priceRange || '€€').slice(0, 20),
    ogImage: stripEphemeralMediaForCloud(seo.ogImage),
  };

  return {
    appearance: cleanAppearance,
    seo: cleanSeo,
    updatedAt: serverTimestamp(),
  };
}

function buildGarmentPayload(garment: Garment) {
  const category = VALID_CATEGORIES.has(garment.category) ? garment.category : 'Vestidos';
  const name = (garment.name || 'Prenda').trim().slice(0, 140);
  const price = Math.max(0, Math.min(50000, Number(garment.price) || 0));

  const payload: Record<string, unknown> = {
    sku: sanitizeSku(garment.sku),
    name,
    slug: sanitizeSlug(garment.slug, name),
    category,
    price,
    description: (garment.description || '').slice(0, 2000),
    details: (Array.isArray(garment.details) ? garment.details : [])
      .slice(0, 15)
      .map((line) => String(line).slice(0, 240)),
    composition: (garment.composition || '').slice(0, 300),
    care: (garment.care || '').slice(0, 300),
    colors: (Array.isArray(garment.colors) ? garment.colors : []).slice(0, 12).map((c) => ({
      name: String(c.name || 'Único').slice(0, 50),
      hex: String(c.hex || '#171216').slice(0, 12),
    })),
    sizes:
      Array.isArray(garment.sizes) && garment.sizes.length > 0
        ? garment.sizes.slice(0, 10).map((s) => ({
            size: s.size,
            stock: Math.max(0, Math.min(9999, Math.round(Number(s.stock) || 0))),
          }))
        : [{ size: 'M', stock: 1 }],
    media: (Array.isArray(garment.media) ? garment.media : [])
      .slice(0, 12)
      .map(stripEphemeralMediaForCloud),
    featured: Boolean(garment.featured),
    status: garment.status === 'draft' ? 'draft' : 'published',
    updatedAt: serverTimestamp(),
  };

  if (
    typeof garment.compareAtPrice === 'number' &&
    !Number.isNaN(garment.compareAtPrice) &&
    garment.compareAtPrice > price
  ) {
    payload.compareAtPrice = Math.min(100000, garment.compareAtPrice);
  }

  return payload;
}

export async function saveStoreConfigToCloud(
  appearance: SiteAppearance,
  seo: SeoConfig
): Promise<void> {
  const path = 'store/main';
  try {
    await setDoc(doc(db, 'store', 'main'), buildStoreConfigPayload(appearance, seo));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveGarmentToCloud(garment: Garment): Promise<void> {
  const id = sanitizeDocId(garment.id, 'g');
  const path = `garments/${id}`;
  try {
    await setDoc(doc(db, 'garments', id), buildGarmentPayload(garment));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGarmentFromCloud(garmentId: string): Promise<void> {
  const id = sanitizeDocId(garmentId, 'g');
  const path = `garments/${id}`;
  try {
    await deleteDoc(doc(db, 'garments', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveOrderToCloud(order: OrderRecord, userId: string): Promise<void> {
  const id = sanitizeDocId(order.id, 'ord');
  const path = `orders/${id}`;
  const payload = {
    userId: sanitizeDocId(userId, 'usr'),
    customerName: (order.customerName || 'Cliente').trim().slice(0, 120),
    customerEmail: (order.customerEmail || 'cliente@tienda.es').trim().slice(0, 160),
    customerPhone: (order.customerPhone || '').trim().slice(0, 40),
    shippingAddress: (order.shippingAddress || 'Dirección pendiente').trim().slice(0, 240),
    shippingCity: (order.shippingCity || 'España').trim().slice(0, 120),
    paymentMethod: order.paymentMethod === 'cod' ? 'cod' : 'card',
    status: 'new',
    items: order.items.slice(0, 25).map((item) => ({
      id: String(item.id).slice(0, 120),
      garmentId: sanitizeDocId(item.garmentId, 'g'),
      name: String(item.name).slice(0, 140),
      price: Math.max(0, Number(item.price) || 0),
      size: item.size,
      color: String(item.color || 'Único').slice(0, 50),
      quantity: Math.max(1, Math.min(99, Math.round(Number(item.quantity) || 1))),
      imageUrl: item.imageUrl.startsWith('data:') || item.imageUrl.startsWith('blob:')
        ? ''
        : item.imageUrl.slice(0, 1000),
    })),
    subtotal: Math.max(0, Math.min(500000, Number(order.subtotal) || 0)),
    shipping: Math.max(0, Math.min(5000, Number(order.shipping) || 0)),
    total: Math.max(0, Math.min(505000, Number(order.total) || 0)),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedStoreStateToCloud(state: StoreState): Promise<void> {
  const path = 'store/main';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'store', 'main'), buildStoreConfigPayload(state.appearance, state.seo));
    for (const garment of state.garments) {
      const id = sanitizeDocId(garment.id, 'g');
      batch.set(doc(db, 'garments', id), buildGarmentPayload(garment));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function timestampToIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  const maybeTs = value as Partial<Timestamp>;
  if (typeof maybeTs.toDate === 'function') {
    return maybeTs.toDate().toISOString();
  }
  return new Date().toISOString();
}
