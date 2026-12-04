import { useEffect, useMemo, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { Navbar } from './components/Navbar';
import { ProductDetailModal } from './components/ProductDetailModal';
import { QuickMediaReplaceModal } from './components/QuickMediaReplaceModal';
import { Storefront } from './components/Storefront';
import { AdminPanel, type AdminTab } from './components/admin/AdminPanel';
import { GarmentEditorModal } from './components/admin/GarmentEditorModal';
import { useStoreState } from './hooks/useStoreState';
import type { CartItem, Garment, GarmentSize, MediaAsset, OrderRecord } from './types/store';

type QuickReplaceTarget =
  | { kind: 'hero' }
  | { kind: 'lookbook' }
  | { kind: 'atelier' }
  | { kind: 'garment'; garment: Garment };

const WISHLIST_KEY = 'vera_atelier_wishlist_v1';

export default function App() {
  const {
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
  } = useStoreState();

  const [activeView, setActiveView] = useState<'store' | 'admin'>('store');
  const [adminTab, setAdminTab] = useState<AdminTab>('inventory');
  const [visualEditMode, setVisualEditMode] = useState(false);

  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(null);
  const [editingGarment, setEditingGarment] = useState<Garment | null>(null);
  const [isGarmentEditorOpen, setIsGarmentEditorOpen] = useState(false);
  const [videoStudioGarmentId, setVideoStudioGarmentId] = useState<string | null>(null);
  const [quickReplaceTarget, setQuickReplaceTarget] = useState<QuickReplaceTarget | null>(null);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage failures
    }
  }, [wishlistIds]);

  const publishedGarments = useMemo(
    () => state.garments.filter((g) => g.status === 'published'),
    [state.garments]
  );

  const selectedGarment =
    state.garments.find((g) => g.id === selectedGarmentId) ?? null;

  const nextGarment = useMemo(() => {
    if (!selectedGarment || publishedGarments.length <= 1) return null;
    const idx = publishedGarments.findIndex((g) => g.id === selectedGarment.id);
    if (idx === -1) return publishedGarments[0];
    return publishedGarments[(idx + 1) % publishedGarments.length];
  }, [selectedGarment, publishedGarments]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleScrollToSection = (sectionId: string) => {
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleToggleWishlist = (garmentId: string) => {
    setWishlistIds((prev) =>
      prev.includes(garmentId) ? prev.filter((id) => id !== garmentId) : [...prev, garmentId]
    );
  };

  const handleAddToCart = (garment: Garment, size: GarmentSize, color: string) => {
    const key = `${garment.id}-${size}-${color}`;
    const firstImg = garment.media.find((m) => m.type === 'image') ?? garment.media[0];
    setCart((prev) => {
      const existing = prev.find((item) => item.id === key);
      if (existing) {
        return prev.map((item) =>
          item.id === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: key,
          garmentId: garment.id,
          name: garment.name,
          price: garment.price,
          size,
          color,
          quantity: 1,
          imageUrl: firstImg?.url ?? '',
        },
      ];
    });
  };

  const handleQuickAddGarment = (garment: Garment, size: GarmentSize) => {
    const defaultColor = garment.colors[0]?.name ?? 'Único';
    handleAddToCart(garment, size, defaultColor);
  };

  const handleUpdateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === itemId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleCompleteOrder = (order: OrderRecord) => {
    recordOrderAndDeductStock(order);
    setCart([]);
  };

  const handleOpenAdminTab = (tab: AdminTab) => {
    setAdminTab(tab);
    setActiveView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenVideoStudioForGarment = (garment: Garment) => {
    setVideoStudioGarmentId(garment.id);
    setAdminTab('video');
    setActiveView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveQuickReplace = (media: MediaAsset) => {
    if (!quickReplaceTarget) return;
    if (quickReplaceTarget.kind === 'hero') {
      updateAppearance({ heroMedia: media });
    } else if (quickReplaceTarget.kind === 'lookbook') {
      updateAppearance({ lookbookMedia: media });
    } else if (quickReplaceTarget.kind === 'atelier') {
      updateAppearance({ atelierMedia: media });
    } else if (quickReplaceTarget.kind === 'garment') {
      replacePrimaryGarmentMedia(quickReplaceTarget.garment.id, media);
    }
  };

  const quickReplaceTitle =
    quickReplaceTarget?.kind === 'hero'
      ? 'Portada principal (Hero)'
      : quickReplaceTarget?.kind === 'lookbook'
        ? 'Sección Lookbook en movimiento'
        : quickReplaceTarget?.kind === 'atelier'
          ? 'Fotografía de la Boutique'
          : quickReplaceTarget?.kind === 'garment'
            ? `Portada de ${quickReplaceTarget.garment.name}`
            : '';

  const quickReplaceCurrentMedia =
    quickReplaceTarget?.kind === 'hero'
      ? state.appearance.heroMedia
      : quickReplaceTarget?.kind === 'lookbook'
        ? state.appearance.lookbookMedia
        : quickReplaceTarget?.kind === 'atelier'
          ? state.appearance.atelierMedia
          : quickReplaceTarget?.kind === 'garment'
            ? quickReplaceTarget.garment.media[0]
            : undefined;

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <Navbar
        brandName={state.appearance.brandName}
        logoMedia={state.appearance.logoMedia}
        activeView={activeView}
        cartCount={cartCount}
        onNavigateView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCart={() => setIsCartOpen(true)}
        onScrollToSection={handleScrollToSection}
      />

      {activeView === 'store' ? (
        <Storefront
          garments={state.garments}
          appearance={state.appearance}
          seo={state.seo}
          editMode={visualEditMode}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onQuickAddGarment={handleQuickAddGarment}
          onToggleEditMode={() => {
            if (!isAdmin) {
              setAdminTab('appearance');
              setActiveView('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
              return;
            }
            setVisualEditMode((prev) => !prev);
          }}
          onSelectGarment={(garment) => setSelectedGarmentId(garment.id)}
          onQuickEditHero={() => setQuickReplaceTarget({ kind: 'hero' })}
          onQuickEditLookbook={() => setQuickReplaceTarget({ kind: 'lookbook' })}
          onQuickEditAtelier={() => setQuickReplaceTarget({ kind: 'atelier' })}
          onQuickEditGarmentMedia={(garment) =>
            setQuickReplaceTarget({ kind: 'garment', garment })
          }
          onOpenAdminTab={handleOpenAdminTab}
        />
      ) : (
        <AdminPanel
          storeState={state}
          activeTab={adminTab}
          onChangeTab={setAdminTab}
          authUser={authUser}
          authReady={authReady}
          isAdmin={isAdmin}
          cloudSynced={cloudSynced}
          cloudError={cloudError}
          onSignIn={signInWithGoogle}
          onSignOut={async () => {
            setVisualEditMode(false);
            await signOutUser();
          }}
          garments={state.garments}
          orders={state.orders}
          appearance={state.appearance}
          seo={state.seo}
          videoStudioGarmentId={videoStudioGarmentId}
          onCreateGarment={() => {
            setEditingGarment(null);
            setIsGarmentEditorOpen(true);
          }}
          onEditGarment={(garment) => {
            setEditingGarment(garment);
            setIsGarmentEditorOpen(true);
          }}
          onDuplicateGarment={duplicateGarment}
          onToggleGarmentStatus={toggleGarmentStatus}
          onDeleteGarment={(id) => {
            deleteGarment(id);
            if (selectedGarmentId === id) setSelectedGarmentId(null);
          }}
          onAdjustStock={adjustGarmentSizeStock}
          onOpenVideoStudioForGarment={handleOpenVideoStudioForGarment}
          onAttachVideoToGarment={attachMediaToGarment}
          onUpdateAppearance={updateAppearance}
          onUpdateSeo={updateSeo}
          onSyncBrandAndCityToSeo={syncBrandAndCityToSeo}
          onImportBackup={importStoreBackup}
          onEnterVisualEditMode={() => {
            setVisualEditMode(true);
            setActiveView('store');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onResetAll={resetStore}
        />
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        garment={selectedGarment}
        nextGarment={nextGarment}
        currency={state.seo.currency}
        whatsappNumber={state.appearance.whatsappNumber}
        shippingSummary={state.appearance.shippingSummary}
        returnPolicySummary={state.appearance.returnPolicySummary}
        freeShippingThreshold={state.appearance.freeShippingThreshold}
        editMode={visualEditMode}
        isWishlisted={selectedGarment ? wishlistIds.includes(selectedGarment.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onSelectGarment={(garment) => setSelectedGarmentId(garment.id)}
        onClose={() => setSelectedGarmentId(null)}
        onAddToCart={handleAddToCart}
        onQuickReplaceGarmentMedia={(garment) =>
          setQuickReplaceTarget({ kind: 'garment', garment })
        }
        onOpenGarmentInVideoStudio={handleOpenVideoStudioForGarment}
      />

      {/* Shopping Bag & Checkout Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        brandName={state.appearance.brandName}
        currency={state.seo.currency}
        freeShippingThreshold={state.appearance.freeShippingThreshold}
        shippingCost={state.appearance.shippingCost}
        whatsappNumber={state.appearance.whatsappNumber}
        authUser={authUser}
        onSignIn={signInWithGoogle}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCompleteOrder={handleCompleteOrder}
      />

      {/* Admin Garment Editor Modal */}
      <GarmentEditorModal
        isOpen={isGarmentEditorOpen}
        garment={editingGarment}
        onClose={() => setIsGarmentEditorOpen(false)}
        onSave={upsertGarment}
        onOpenVideoStudioWithGarment={handleOpenVideoStudioForGarment}
      />

      {/* Instant In-Place Media Replacer */}
      <QuickMediaReplaceModal
        isOpen={Boolean(quickReplaceTarget)}
        slotTitle={quickReplaceTitle}
        currentMedia={quickReplaceCurrentMedia}
        onClose={() => setQuickReplaceTarget(null)}
        onSaveMedia={handleSaveQuickReplace}
        onOpenVideoStudio={() => {
          if (quickReplaceTarget?.kind === 'garment') {
            handleOpenVideoStudioForGarment(quickReplaceTarget.garment);
          } else {
            handleOpenAdminTab('video');
          }
        }}
      />
    </div>
  );
}
