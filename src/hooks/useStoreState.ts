import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  INITIAL_STORE_STATE,
  NEW_CATALOG_EXPANSION_IDS,
  normalizeGarmentColor,
} from '../data/initialStore';
import { applyThemeToDocument, DEFAULT_THEME, resolveActiveTheme } from '../data/themes';
import {
  auth,
  db,
  handleFirestoreError,
  isVerifiedAdminUser,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  deleteGarmentFromCloud,
  saveGarmentToCloud,
  saveOrderToCloud,
  saveStoreConfigToCloud,
  seedStoreStateToCloud,
  timestampToIso,
} from '../lib/firestoreStore';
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
const CLOUD_EXPANSION_KEY = 'vera_cloud_expansion_15_v1';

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
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [cloudConfigChecked, setCloudConfigChecked] = useState(false);
  const [cloudConfigExists, setCloudConfigExists] = useState(false);
  const [cloudGarmentsLoaded, setCloudGarmentsLoaded] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const stateRef = useRef<StoreState>(state);
  stateRef.current = state;

  const isAdmin = isVerifiedAdminUser(authUser);
  const isAdminRef = useRef<boolean>(isAdmin);
  isAdminRef.current = isAdmin;

  const seededRef = useRef<boolean>(false);
  const expansionSyncedRef = useRef<boolean>(false);
  const cloudGarmentIdsRef = useRef<Set<string>>(new Set());
  const configSaveTimerRef = useRef<number | null>(null);

  // Track Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Hydrate any local IndexedDB or Cloud Media URLs on initial mount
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
          garments: prev.garments.length > 0 ? garments : prev.garments,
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

  // Real-time Firestore listener: Public Storefront Config (/store/main)
  useEffect(() => {
    const configPath = 'store/main';
    const unsubscribe = onSnapshot(
      doc(db, 'store', 'main'),
      (snap) => {
        setCloudConfigChecked(true);
        if (!snap.exists()) {
          setCloudConfigExists(false);
          return;
        }
        setCloudConfigExists(true);
        setCloudSynced(true);
        setCloudError(null);
        const data = snap.data() as {
          appearance?: Partial<SiteAppearance>;
          seo?: Partial<SeoConfig>;
        };

        void (async () => {
          const mergedAppearance: SiteAppearance = {
            ...INITIAL_STORE_STATE.appearance,
            ...(data.appearance ?? {}),
            theme: resolveActiveTheme(data.appearance?.theme),
            showAnnouncement: false,
          };
          const mergedSeo: SeoConfig = {
            ...INITIAL_STORE_STATE.seo,
            ...(data.seo ?? {}),
          };

          const [heroMedia, lookbookMedia, atelierMedia, ogImage, logoMedia] = await Promise.all([
            hydrateMediaAsset(mergedAppearance.heroMedia),
            hydrateMediaAsset(mergedAppearance.lookbookMedia),
            hydrateMediaAsset(mergedAppearance.atelierMedia),
            hydrateMediaAsset(mergedSeo.ogImage),
            mergedAppearance.logoMedia
              ? hydrateMediaAsset(mergedAppearance.logoMedia)
              : Promise.resolve(undefined),
          ]);

          setState((prev) => ({
            ...prev,
            appearance: {
              ...mergedAppearance,
              heroMedia,
              lookbookMedia,
              atelierMedia,
              logoMedia,
            },
            seo: {
              ...mergedSeo,
              ogImage,
            },
          }));
        })();
      },
      (error) => {
        setCloudError('No se pudo leer la configuración en la nube.');
        handleFirestoreError(error, OperationType.GET, configPath);
      }
    );

    return () => unsubscribe();
  }, []);

  // Real-time Firestore listener: Garments catalog (/garments)
  useEffect(() => {
    if (!authReady) return;
    const garmentsPath = 'garments';
    const garmentsSource = isAdmin
      ? collection(db, 'garments')
      : query(collection(db, 'garments'), where('status', '==', 'published'));

    const unsubscribe = onSnapshot(
      garmentsSource,
      (snap) => {
        cloudGarmentIdsRef.current = new Set(snap.docs.map((d) => d.id));
        setCloudGarmentsLoaded(true);
        if (snap.empty) {
          if (cloudConfigExists) {
            setState((prev) => ({ ...prev, garments: [] }));
          }
          return;
        }
        setCloudSynced(true);
        setCloudError(null);

        void (async () => {
          const loaded = await Promise.all(
            snap.docs.map(async (docSnap) => {
              const raw = docSnap.data() as Omit<Garment, 'id' | 'updatedAt'> & {
                updatedAt?: unknown;
              };
              const migrated = migrateGarment({
                ...raw,
                id: docSnap.id,
                updatedAt: timestampToIso(raw.updatedAt),
              } as Garment);
              const hydratedMedia = await Promise.all(
                migrated.media.map((m) => hydrateMediaAsset(m))
              );
              return { ...migrated, media: hydratedMedia };
            })
          );

          loaded.sort(
            (a, b) =>
              Number(b.featured) - Number(a.featured) ||
              b.updatedAt.localeCompare(a.updatedAt)
          );
          setState((prev) => ({
            ...prev,
            garments: loaded,
          }));
        })();
      },
      (error) => {
        setCloudError('No se pudo leer el catálogo en la nube.');
        handleFirestoreError(error, OperationType.LIST, garmentsPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, isAdmin, cloudConfigExists]);

  // Real-time Firestore listener: Orders (/orders) — strictly authenticated & verified users
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;
    const ordersPath = 'orders';
    const ordersSource = isAdmin
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('userId', '==', authUser.uid));

    const unsubscribe = onSnapshot(
      ordersSource,
      (snap) => {
        const orders: OrderRecord[] = snap.docs
          .map((docSnap) => {
            const raw = docSnap.data() as Omit<OrderRecord, 'id' | 'createdAt'> & {
              createdAt?: unknown;
            };
            return {
              ...raw,
              id: docSnap.id,
              createdAt: timestampToIso(raw.createdAt),
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        setState((prev) => ({
          ...prev,
          orders,
        }));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, ordersPath);
      }
    );

    return () => unsubscribe();
  }, [authReady, authUser, isAdmin]);

  // Auto-seed initial catalog & storefront config on first verified admin sign-in when cloud is empty
  useEffect(() => {
    if (!authReady || !isAdmin || !cloudConfigChecked || cloudConfigExists || seededRef.current) {
      return;
    }
    seededRef.current = true;
    void seedStoreStateToCloud(stateRef.current)
      .then(() => {
        try {
          window.localStorage.setItem(CLOUD_EXPANSION_KEY, '1');
        } catch {
          // ignore
        }
        setCloudConfigExists(true);
        setCloudSynced(true);
        setCloudError(null);
      })
      .catch((err) => {
        seededRef.current = false;
        setCloudError(err instanceof Error ? err.message : 'Error sincronizando tienda inicial.');
      });
  }, [authReady, isAdmin, cloudConfigChecked, cloudConfigExists]);

  // One-time cloud sync of the 6 newly added catalog garments for existing Firestore catalogs
  useEffect(() => {
    if (
      !authReady ||
      !isAdmin ||
      !cloudConfigExists ||
      !cloudGarmentsLoaded ||
      expansionSyncedRef.current
    ) {
      return;
    }
    try {
      if (window.localStorage.getItem(CLOUD_EXPANSION_KEY) === '1') {
        expansionSyncedRef.current = true;
        return;
      }
    } catch {
      // ignore
    }

    const existingIds = cloudGarmentIdsRef.current;
    const missingNew = INITIAL_STORE_STATE.garments.filter(
      (g) =>
        (NEW_CATALOG_EXPANSION_IDS as readonly string[]).includes(g.id) &&
        !existingIds.has(g.id)
    );

    expansionSyncedRef.current = true;
    if (missingNew.length === 0) {
      try {
        window.localStorage.setItem(CLOUD_EXPANSION_KEY, '1');
      } catch {
        // ignore
      }
      return;
    }

    void Promise.all(missingNew.map((garment) => saveGarmentToCloud(garment)))
      .then(() => {
        try {
          window.localStorage.setItem(CLOUD_EXPANSION_KEY, '1');
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        expansionSyncedRef.current = false;
        setCloudError(err instanceof Error ? err.message : 'Error añadiendo nuevas prendas a la nube.');
      });
  }, [authReady, isAdmin, cloudConfigExists, cloudGarmentsLoaded]);

  // Apply live CSS theme variables immediately and on any color change
  useEffect(() => {
    applyThemeToDocument(state.appearance.theme ?? DEFAULT_THEME);
  }, [state.appearance.theme]);

  // Persist local cache & sync DOM SEO whenever state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues for JSON metadata
    }
    syncSeoToDocument(state.seo, state.appearance, state.garments);
  }, [state, hydrated]);

  const scheduleCloudConfigSave = useCallback((appearance: SiteAppearance, seo: SeoConfig) => {
    if (!isAdminRef.current) return;
    if (configSaveTimerRef.current) {
      window.clearTimeout(configSaveTimerRef.current);
    }
    configSaveTimerRef.current = window.setTimeout(() => {
      void saveStoreConfigToCloud(appearance, seo).catch((err) => {
        setCloudError(err instanceof Error ? err.message : 'Error guardando configuración.');
      });
    }, 450);
  }, []);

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
    if (isAdminRef.current) {
      void saveGarmentToCloud(updatedGarment).catch((err) => {
        setCloudError(err instanceof Error ? err.message : 'Error guardando prenda en la nube.');
      });
    }
  }, []);

  const duplicateGarment = useCallback((garmentId: string) => {
    const source = stateRef.current.garments.find((g) => g.id === garmentId);
    if (!source) return;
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
    setState((prev) => ({
      ...prev,
      garments: [copy, ...prev.garments],
    }));
    if (isAdminRef.current) {
      void saveGarmentToCloud(copy).catch((err) => {
        setCloudError(err instanceof Error ? err.message : 'Error duplicando prenda.');
      });
    }
  }, []);

  const toggleGarmentStatus = useCallback((garmentId: string) => {
    const target = stateRef.current.garments.find((g) => g.id === garmentId);
    if (!target) return;
    const updated: Garment = {
      ...target,
      status: target.status === 'published' ? 'draft' : 'published',
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) => (g.id === garmentId ? updated : g)),
    }));
    if (isAdminRef.current) {
      void saveGarmentToCloud(updated).catch((err) => {
        setCloudError(err instanceof Error ? err.message : 'Error cambiando estado.');
      });
    }
  }, []);

  const deleteGarment = useCallback((garmentId: string) => {
    setState((prev) => ({
      ...prev,
      garments: prev.garments.filter((g) => g.id !== garmentId),
    }));
    if (isAdminRef.current) {
      void deleteGarmentFromCloud(garmentId).catch((err) => {
        setCloudError(err instanceof Error ? err.message : 'Error eliminando prenda.');
      });
    }
  }, []);

  const adjustGarmentSizeStock = useCallback(
    (garmentId: string, size: Garment['sizes'][number]['size'], delta: number) => {
      const target = stateRef.current.garments.find((g) => g.id === garmentId);
      if (!target) return;
      const updated: Garment = {
        ...target,
        sizes: target.sizes.map((entry) =>
          entry.size === size
            ? { ...entry, stock: Math.max(0, entry.stock + delta) }
            : entry
        ),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        garments: prev.garments.map((g) => (g.id === garmentId ? updated : g)),
      }));
      if (isAdminRef.current) {
        void saveGarmentToCloud(updated).catch((err) => {
          setCloudError(err instanceof Error ? err.message : 'Error actualizando stock.');
        });
      }
    },
    []
  );

  const attachMediaToGarment = useCallback(
    (garmentId: string, asset: MediaAsset, makePrimary = false) => {
      const target = stateRef.current.garments.find((g) => g.id === garmentId);
      if (!target) return;
      const media = makePrimary ? [asset, ...target.media] : [...target.media, asset];
      const updated: Garment = {
        ...target,
        media,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        garments: prev.garments.map((g) => (g.id === garmentId ? updated : g)),
      }));
      if (isAdminRef.current) {
        void saveGarmentToCloud(updated).catch((err) => {
          setCloudError(err instanceof Error ? err.message : 'Error guardando media en la nube.');
        });
      }
    },
    []
  );

  const replacePrimaryGarmentMedia = useCallback((garmentId: string, asset: MediaAsset) => {
    const target = stateRef.current.garments.find((g) => g.id === garmentId);
    if (!target) return;
    const rest = target.media.slice(1);
    const updated: Garment = {
      ...target,
      media: [asset, ...rest],
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      garments: prev.garments.map((g) => (g.id === garmentId ? updated : g)),
    }));
    if (isAdminRef.current) {
      void saveGarmentToCloud(updated).catch((err) => {
        setCloudError(err instanceof Error ? err.message : 'Error actualizando imagen.');
      });
    }
  }, []);

  const updateAppearance = useCallback(
    (patch: Partial<SiteAppearance>) => {
      setState((prev) => {
        const nextAppearance = { ...prev.appearance, ...patch };
        scheduleCloudConfigSave(nextAppearance, prev.seo);
        return {
          ...prev,
          appearance: nextAppearance,
        };
      });
    },
    [scheduleCloudConfigSave]
  );

  const updateSeo = useCallback(
    (patch: Partial<SeoConfig>) => {
      setState((prev) => {
        const nextSeo = { ...prev.seo, ...patch };
        scheduleCloudConfigSave(prev.appearance, nextSeo);
        return {
          ...prev,
          seo: nextSeo,
        };
      });
    },
    [scheduleCloudConfigSave]
  );

  const recordOrderAndDeductStock = useCallback((order: OrderRecord) => {
    const currentUser = auth.currentUser;
    const enrichedOrder: OrderRecord = {
      ...order,
      userId: currentUser?.uid,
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

      if (isAdminRef.current) {
        for (const item of order.items) {
          const updated = updatedGarments.find((g) => g.id === item.garmentId);
          if (updated) {
            void saveGarmentToCloud(updated);
          }
        }
      }

      return {
        ...prev,
        garments: updatedGarments,
        orders: [enrichedOrder, ...prev.orders],
      };
    });

    if (currentUser && currentUser.emailVerified) {
      void saveOrderToCloud(enrichedOrder, currentUser.uid).catch((err) => {
        setCloudError(err instanceof Error ? err.message : 'Error registrando pedido en la nube.');
      });
    }
  }, []);

  const syncBrandAndCityToSeo = useCallback(() => {
    setState((prev) => {
      const brand = prev.appearance.brandName.trim() || 'Mi Tienda';
      const city = prev.seo.storeCity.trim();
      const nextSeo: SeoConfig = {
        ...prev.seo,
        siteTitle: city
          ? `${brand} — Tienda de Ropa de Mujer en ${city}`
          : `${brand} — Tienda de Ropa de Mujer Online`,
        metaDescription: city
          ? `Descubre la nueva colección de ropa de mujer en ${brand} (${city}). ${prev.appearance.shippingSummary}. ${prev.appearance.returnPolicySummary}`
          : `Descubre la nueva colección de ropa de mujer en ${brand}. ${prev.appearance.shippingSummary}. ${prev.appearance.returnPolicySummary}`,
      };
      scheduleCloudConfigSave(prev.appearance, nextSeo);
      return {
        ...prev,
        seo: nextSeo,
      };
    });
  }, [scheduleCloudConfigSave]);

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
          theme: {
            ...DEFAULT_THEME,
            ...(parsed.appearance.theme ?? {}),
          },
          showAnnouncement: false,
        },
        seo: {
          ...INITIAL_STORE_STATE.seo,
          ...parsed.seo,
        },
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
      setState(nextState);
      if (isAdminRef.current) {
        void seedStoreStateToCloud(nextState);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'No se pudo leer el archivo JSON. Verifica que esté completo.' };
    }
  }, []);

  const resetStore = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(LOCAL_EXPANSION_KEY);
      window.localStorage.removeItem(CLOUD_EXPANSION_KEY);
    } catch {
      // ignore
    }
    setState(INITIAL_STORE_STATE);
    if (isAdminRef.current) {
      void seedStoreStateToCloud(INITIAL_STORE_STATE);
    }
  }, []);

  return {
    state,
    authUser,
    authReady,
    isAdmin,
    cloudSynced,
    cloudError,
    signInWithGoogle,
    signOutUser,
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
