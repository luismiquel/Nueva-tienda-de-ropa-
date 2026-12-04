import { useCallback, useEffect, useState } from 'react';
import { INITIAL_STORE_STATE, normalizeGarmentColor } from '../data/initialStore';
import { hydrateMediaAsset } from '../lib/mediaStorage';
import { syncSeoToDocument } from '../lib/seoSync';
import type {
  Garment,
  GarmentColor,
  MediaAsset,
  OrderRecord,
  SeoConfig,
  SiteAppearance,
  StoreState,
} from '../types/store';

const STORAGE_KEY = 'vera_boutique_store_v2';

function migrateGarment(raw: Garment): Garment {
  const colors = Array.isArray(raw.colors)
    ? raw.colors.map((c: string | GarmentColor) => normalizeGarmentColor(c))
    : [{ name: 'Único', hex: '#8E8B82' }];

  const details =
    Array.isArray(raw.details) && raw.details.length > 0
      ? raw.details
      : ['Corte actual seleccionado para esta temporada', 'Acabado suave y caída favorecedora'];

  return {
    ...raw,
    colors,
    details,
  };
}

function loadInitialState(): StoreState {
  if (typeof window === 'undefined') return INITIAL_STORE_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STORE_STATE;
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    return {
      garments:
        Array.isArray(parsed.garments) && parsed.garments.length > 0
          ? parsed.garments.map((g) => migrateGarment(g))
          : INITIAL_STORE_STATE.garments,
      appearance: {
        ...INITIAL_STORE_STATE.appearance,
        ...(parsed.appearance ?? {}),
      },
      seo: {
        ...INITIAL_STORE_STATE.seo,
        ...(parsed.seo ?? {}),
      },
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return INITIAL_STORE_STATE;
  }
}

export function useStoreState() {
  const [state, setState] = useState<StoreState>(() => loadInitialState());
  const [hydrated, setHydrated] = useState(false);

  // Hydrate any IndexedDB blob URLs on initial mount
  useEffect(() => {
    let cancelled = false;

    async function hydrateAll() {
      const current = loadInitialState();
      const [heroMedia, lookbookMedia, atelierMedia, ogImage, logoMedia] = await Promise.all([
        hydrateMediaAsset(current.appearance.heroMedia),
        hydrateMediaAsset(current.appearance.lookbookMedia),
        hydrateMediaAsset(current.appearance.atelierMedia),
        hydrateMediaAsset(current.seo.ogImage),
        current.appearance.logoMedia
          ? hydrateMediaAsset(current.appearance.logoMedia)
          : Promise.resolve(undefined),
      ]);

      const garments = await Promise.all(
        current.garments.map(async (g) => ({
          ...g,
          media: await Promise.all(g.media.map((m) => hydrateMediaAsset(m))),
        }))
      );

      if (!cancelled) {
        setState({
          ...current,
          garments,
          appearance: {
            ...current.appearance,
            heroMedia,
            lookbookMedia,
            atelierMedia,
            logoMedia,
          },
          seo: {
            ...current.seo,
            ogImage,
          },
        });
        setHydrated(true);
      }
    }

    void hydrateAll();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist to localStorage & sync DOM SEO whenever state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues for JSON metadata; large binaries stay in IndexedDB
    }
    syncSeoToDocument(state.seo, state.appearance, state.garments);
  }, [state, hydrated]);

  const upsertGarment = useCallback((garment: Garment) => {
    setState((prev) => {
      const exists = prev.garments.some((g) => g.id === garment.id);
      const updatedGarment: Garment = {
        ...garment,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        garments: exists
          ? prev.garments.map((g) => (g.id === garment.id ? updatedGarment : g))
          : [updatedGarment, ...prev.garments],
      };
    });
  }, []);

  const duplicateGarment = useCallback((garmentId: string) => {
    setState((prev) => {
      const source = prev.garments.find((g) => g.id === garmentId);
      if (!source) return prev;
      const copy: Garment = {
        ...source,
        id: `g-${Date.now()}`,
        sku: `${source.sku}-CP`,
        name: `${source.name} (Copia)`,
        slug: `${source.slug}-copia-${Date.now().toString().slice(-3)}`,
        status: 'draft',
        sizes: source.sizes.map((s) => ({ ...s })),
        colors: source.colors.map((c) => ({ ...c })),
        details: [...source.details],
        media: source.media.map((m, idx) => ({ ...m, id: `${m.id}-cp-${idx}-${Date.now()}` })),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        garments: [copy, ...prev.garments],
      };
    });
  }, []);

  const toggleGarmentStatus = useCallback((garmentId: string) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) =>
        g.id === garmentId
          ? {
              ...g,
              status: g.status === 'published' ? 'draft' : 'published',
              updatedAt: new Date().toISOString(),
            }
          : g
      ),
    }));
  }, []);

  const deleteGarment = useCallback((garmentId: string) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.filter((g) => g.id !== garmentId),
    }));
  }, []);

  const adjustGarmentSizeStock = useCallback(
    (garmentId: string, size: Garment['sizes'][number]['size'], delta: number) => {
      setState((prev) => ({
        ...prev,
        garments: prev.garments.map((g) => {
          if (g.id !== garmentId) return g;
          return {
            ...g,
            sizes: g.sizes.map((s) =>
              s.size === size ? { ...s, stock: Math.max(0, s.stock + delta) } : s
            ),
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    []
  );

  const attachMediaToGarment = useCallback(
    (garmentId: string, media: MediaAsset, makePrimary = false) => {
      setState((prev) => ({
        ...prev,
        garments: prev.garments.map((g) => {
          if (g.id !== garmentId) return g;
          const nextMedia = makePrimary ? [media, ...g.media] : [...g.media, media];
          return {
            ...g,
            media: nextMedia,
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    []
  );

  const replacePrimaryGarmentMedia = useCallback((garmentId: string, media: MediaAsset) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) => {
        if (g.id !== garmentId) return g;
        const rest = g.media.slice(1);
        return {
          ...g,
          media: [media, ...rest],
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  const updateAppearance = useCallback((patch: Partial<SiteAppearance>) => {
    setState((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        ...patch,
      },
    }));
  }, []);

  const updateSeo = useCallback((patch: Partial<SeoConfig>) => {
    setState((prev) => ({
      ...prev,
      seo: {
        ...prev.seo,
        ...patch,
      },
    }));
  }, []);

  const recordOrderAndDeductStock = useCallback((order: OrderRecord) => {
    setState((prev) => {
      const updatedGarments = prev.garments.map((garment) => {
        const orderedForGarment = order.items.filter((i) => i.garmentId === garment.id);
        if (orderedForGarment.length === 0) return garment;
        return {
          ...garment,
          sizes: garment.sizes.map((sizeRow) => {
            const qty = orderedForGarment
              .filter((i) => i.size === sizeRow.size)
              .reduce((acc, item) => acc + item.quantity, 0);
            return qty > 0 ? { ...sizeRow, stock: Math.max(0, sizeRow.stock - qty) } : sizeRow;
          }),
          updatedAt: new Date().toISOString(),
        };
      });
      return {
        ...prev,
        garments: updatedGarments,
        orders: [order, ...prev.orders],
      };
    });
  }, []);

  const syncBrandAndCityToSeo = useCallback(() => {
    setState((prev) => {
      const brand = prev.appearance.brandName.trim() || 'Mi Tienda';
      const city = prev.seo.storeCity.trim();
      const locationSuffix = city ? ` en ${city}` : '';
      return {
        ...prev,
        seo: {
          ...prev.seo,
          siteTitle: `${brand} — Tienda de Moda, Colección y Lookbook`,
          metaDescription: `Descubre la nueva colección de ${brand}${locationSuffix}. ${prev.appearance.shippingSummary} con compra online directa y atención personalizada.`,
        },
      };
    });
  }, []);

  const importStoreBackup = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<StoreState>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'El archivo no tiene un formato válido.' };
      }
      setState((prev) => ({
        garments:
          Array.isArray(parsed.garments) && parsed.garments.length > 0
            ? parsed.garments.map((g) => migrateGarment(g))
            : prev.garments,
        appearance: {
          ...INITIAL_STORE_STATE.appearance,
          ...(parsed.appearance ?? {}),
        },
        seo: {
          ...INITIAL_STORE_STATE.seo,
          ...(parsed.seo ?? {}),
        },
        orders: Array.isArray(parsed.orders) ? parsed.orders : prev.orders,
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'No se pudo leer el archivo JSON de copia de seguridad.' };
    }
  }, []);

  const resetStore = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STORE_STATE);
  }, []);

  return {
    state,
    hydrated,
    upsertGarment,
    duplicateGarment,
    toggleGarmentStatus,
    deleteGarment,
    adjustGarmentSizeStock,
    attachMediaToGarment,
    replacePrimaryGarmentMedia,
    updateAppearance,
    updateSeo,
    recordOrderAndDeductStock,
    syncBrandAndCityToSeo,
    importStoreBackup,
    resetStore,
  };
}
