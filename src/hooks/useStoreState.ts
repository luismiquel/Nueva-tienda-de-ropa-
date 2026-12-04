import { useCallback, useEffect, useState } from 'react';
import {
  INITIAL_STORE_STATE,
  NEW_CATALOG_EXPANSION_IDS,
  normalizeGarmentColor,
} from '../data/initialStore';
import { applyThemeToDocument, DEFAULT_THEME, resolveActiveTheme } from '../data/themes';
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
const LOCAL_EXPANSION_KEY = 'vera_catalog_expansion_15_v1';

function migrateGarment(raw: Garment): Garment {
  const normalizedColors = Array.isArray(raw.colors)
    ? raw.colors.map((c: string | GarmentColor) => normalizeGarmentColor(c))
    : [{ name: 'Único', hex: '#8E8B82' }];

  const defaultMatch = INITIAL_STORE_STATE.garments.find((g) => g.id === raw.id);
  const isUntouchedLegacyDefault =
    Boolean(defaultMatch) &&
    normalizedColors.length <= 2 &&
    typeof raw.updatedAt === 'string' &&
    raw.updatedAt.startsWith('2026-12-03');

  const colors = isUntouchedLegacyDefault && defaultMatch ? defaultMatch.colors : normalizedColors;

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
    const hasTheme = Boolean(parsed.appearance?.theme?.primaryColor);
    let loadedGarments =
      Array.isArray(parsed.garments) && parsed.garments.length > 0
        ? parsed.garments.map((g) => migrateGarment(g))
        : INITIAL_STORE_STATE.garments;

    if (window.localStorage.getItem(LOCAL_EXPANSION_KEY) !== '1') {
      const existingIds = new Set(loadedGarments.map((g) => g.id));
      const missingNew = INITIAL_STORE_STATE.garments.filter(
        (g) =>
          (NEW_CATALOG_EXPANSION_IDS as readonly string[]).includes(g.id) &&
          !existingIds.has(g.id)
      );
      if (missingNew.length > 0) {
        loadedGarments = [...missingNew, ...loadedGarments];
      }
      window.localStorage.setItem(LOCAL_EXPANSION_KEY, '1');
    }

    return {
      garments: loadedGarments,
      appearance: {
        ...INITIAL_STORE_STATE.appearance,
        ...(parsed.appearance ?? {}),
        theme: hasTheme ? resolveActiveTheme(parsed.appearance?.theme) : DEFAULT_THEME,
        showAnnouncement: false,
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

  // Hydrate any local IndexedDB photo & video blobs on initial mount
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
        setState((prev) => ({
          ...prev,
          garments: garments.length > 0 ? garments : prev.garments,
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
        }));
        setHydrated(true);
      }
    }

    void hydrateAll();
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply live CSS theme variables immediately and on any color change
  useEffect(() => {
    applyThemeToDocument(state.appearance.theme ?? DEFAULT_THEME);
  }, [state.appearance.theme]);

  // Persist locally & sync DOM SEO whenever state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues for JSON metadata
    }
    syncSeoToDocument(state.seo, state.appearance, state.garments);
  }, [state, hydrated]);

  const upsertGarment = useCallback((garment: Garment) => {
    const updatedGarment: Garment = {
      ...garment,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => {
      const exists = prev.garments.some((g) => g.id === garment.id);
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
      const suffix = Date.now().toString().slice(-4);
      const copy: Garment = {
        ...source,
        id: `g-${Date.now()}`,
        sku: `${source.sku}-${suffix}`.slice(0, 40),
        name: `${source.name} (Copia)`.slice(0, 140),
        slug: `${source.slug}-${suffix}`.slice(0, 150),
        status: 'draft',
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
        garments: prev.garments.map((g) =>
          g.id === garmentId
            ? {
                ...g,
                sizes: g.sizes.map((entry) =>
                  entry.size === size
                    ? { ...entry, stock: Math.max(0, entry.stock + delta) }
                    : entry
                ),
                updatedAt: new Date().toISOString(),
              }
            : g
        ),
      }));
    },
    []
  );

  const attachMediaToGarment = useCallback(
    (garmentId: string, asset: MediaAsset, makePrimary = false) => {
      setState((prev) => ({
        ...prev,
        garments: prev.garments.map((g) =>
          g.id === garmentId
            ? {
                ...g,
                media: makePrimary ? [asset, ...g.media] : [...g.media, asset],
                updatedAt: new Date().toISOString(),
              }
            : g
        ),
      }));
    },
    []
  );

  const replacePrimaryGarmentMedia = useCallback((garmentId: string, asset: MediaAsset) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) =>
        g.id === garmentId
          ? {
              ...g,
              media: [asset, ...g.media.slice(1)],
              updatedAt: new Date().toISOString(),
            }
          : g
      ),
    }));
  }, []);

  const updateAppearance = useCallback((patch: Partial<SiteAppearance>) => {
    setState((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, ...patch },
    }));
  }, []);

  const updateSeo = useCallback((patch: Partial<SeoConfig>) => {
    setState((prev) => ({
      ...prev,
      seo: { ...prev.seo, ...patch },
    }));
  }, []);

  const recordOrderAndDeductStock = useCallback((order: OrderRecord) => {
    const enrichedOrder: OrderRecord = {
      ...order,
      status: 'new',
    };

    setState((prev) => {
      const updatedGarments = prev.garments.map((g) => {
        const matchingItems = order.items.filter((item) => item.garmentId === g.id);
        if (matchingItems.length === 0) return g;
        return {
          ...g,
          sizes: g.sizes.map((entry) => {
            const qtyBought = matchingItems
              .filter((m) => m.size === entry.size)
              .reduce((sum, m) => sum + m.quantity, 0);
            return qtyBought > 0
              ? { ...entry, stock: Math.max(0, entry.stock - qtyBought) }
              : entry;
          }),
          updatedAt: new Date().toISOString(),
        };
      });

      return {
        ...prev,
        garments: updatedGarments,
        orders: [enrichedOrder, ...prev.orders],
      };
    });
  }, []);

  const syncBrandAndCityToSeo = useCallback(() => {
    setState((prev) => {
      const brand = prev.appearance.brandName.trim() || 'Mi Tienda';
      const city = prev.seo.storeCity.trim();
      return {
        ...prev,
        seo: {
          ...prev.seo,
          siteTitle: city
            ? `${brand} — Tienda de Ropa de Mujer en ${city}`
            : `${brand} — Tienda de Ropa de Mujer Online`,
          metaDescription: city
            ? `Descubre la nueva colección de ropa de mujer en ${brand} (${city}). ${prev.appearance.shippingSummary}. ${prev.appearance.returnPolicySummary}`
            : `Descubre la nueva colección de ropa de mujer en ${brand}. ${prev.appearance.shippingSummary}. ${prev.appearance.returnPolicySummary}`,
        },
      };
    });
  }, []);

  const importStoreBackup = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<StoreState>;
      if (!parsed || typeof parsed !== 'object' || !parsed.appearance || !parsed.seo) {
        return { ok: false, error: 'El archivo JSON no tiene un formato válido de tienda.' };
      }
      const nextState: StoreState = {
        garments:
          Array.isArray(parsed.garments) && parsed.garments.length > 0
            ? parsed.garments.map((g) => migrateGarment(g))
            : INITIAL_STORE_STATE.garments,
        appearance: {
          ...INITIAL_STORE_STATE.appearance,
          ...parsed.appearance,
          theme: resolveActiveTheme(parsed.appearance.theme),
          showAnnouncement: false,
        },
        seo: {
          ...INITIAL_STORE_STATE.seo,
          ...parsed.seo,
        },
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
      setState(nextState);
      return { ok: true };
    } catch {
      return { ok: false, error: 'No se pudo leer el archivo JSON. Verifica que esté completo.' };
    }
  }, []);

  const resetStore = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(LOCAL_EXPANSION_KEY);
    } catch {
      // ignore
    }
    setState(INITIAL_STORE_STATE);
  }, []);

  return {
    state,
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
