import type { User } from 'firebase/auth';
import { Film, Globe, Lock, LogIn, LogOut, Package, Store } from 'lucide-react';
import { useState } from 'react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../lib/firebase';
import type {
  Garment,
  GarmentSize,
  MediaAsset,
  OrderRecord,
  SeoConfig,
  SiteAppearance,
  StoreState,
} from '../../types/store';
import { AppearanceCms } from './AppearanceCms';
import { InventoryManager } from './InventoryManager';
import { SeoManager } from './SeoManager';
import { VideoStudio } from './VideoStudio';

export type AdminTab = 'inventory' | 'video' | 'appearance' | 'seo';

interface AdminPanelProps {
  storeState: StoreState;
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  authUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  cloudSynced: boolean;
  cloudError: string | null;
  onSignIn: () => Promise<User>;
  onSignOut: () => Promise<void>;
  garments: Garment[];
  orders: OrderRecord[];
  appearance: SiteAppearance;
  seo: SeoConfig;
  videoStudioGarmentId: string | null;
  onCreateGarment: () => void;
  onEditGarment: (garment: Garment) => void;
  onDuplicateGarment: (garmentId: string) => void;
  onToggleGarmentStatus: (garmentId: string) => void;
  onDeleteGarment: (garmentId: string) => void;
  onAdjustStock: (garmentId: string, size: GarmentSize, delta: number) => void;
  onOpenVideoStudioForGarment: (garment: Garment) => void;
  onAttachVideoToGarment: (garmentId: string, video: MediaAsset, makePrimary?: boolean) => void;
  onUpdateAppearance: (patch: Partial<SiteAppearance>) => void;
  onUpdateSeo: (patch: Partial<SeoConfig>) => void;
  onSyncBrandAndCityToSeo: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; error?: string };
  onEnterVisualEditMode: () => void;
  onResetAll: () => void;
}

const TABS: Array<{ id: AdminTab; label: string; icon: typeof Package }> = [
  { id: 'inventory', label: 'Inventario', icon: Package },
  { id: 'video', label: 'Estudio de Video', icon: Film },
  { id: 'appearance', label: 'Tienda y Portada', icon: Store },
  { id: 'seo', label: 'SEO y Plataformas', icon: Globe },
];

export function AdminPanel({
  storeState,
  activeTab,
  onChangeTab,
  authUser,
  authReady,
  isAdmin,
  cloudError,
  onSignIn,
  onSignOut,
  garments,
  orders,
  appearance,
  seo,
  videoStudioGarmentId,
  onCreateGarment,
  onEditGarment,
  onDuplicateGarment,
  onToggleGarmentStatus,
  onDeleteGarment,
  onAdjustStock,
  onOpenVideoStudioForGarment,
  onAttachVideoToGarment,
  onUpdateAppearance,
  onUpdateSeo,
  onSyncBrandAndCityToSeo,
  onImportBackup,
  onEnterVisualEditMode,
  onResetAll,
}: AdminPanelProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el inicio de sesión con Google.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[var(--brand-tint)] px-6 py-16">
        <p className="text-sm text-[#5C5158]">Comprobando sesión de administrador...</p>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[var(--brand-tint)] px-6 py-16">
        <div className="w-full max-w-lg border border-[var(--brand-tint-border)] bg-white p-8 sm:p-10 shadow-xs">
          <div className="flex h-11 w-11 items-center justify-center bg-[var(--brand-tint)] text-[var(--brand-primary)]">
            <Lock className="h-5 w-5" />
          </div>
          <p className="mt-5 text-xs font-semibold text-[var(--brand-primary)]">
            Sincronización en la nube · {appearance.brandName}
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-medium text-[#171216]">
            Acceso al Panel Administrativo
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5C5158]">
            Inicia sesión con tu cuenta de Google administradora para editar prendas, subir fotos,
            cambiar colores y actualizar precios en tiempo real en todos los teléfonos y ordenadores.
          </p>

          {authUser && !isAdmin && (
            <div className="mt-5 border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
              Has iniciado sesión como <strong>{authUser.email}</strong>, pero solo la cuenta
              propietaria (<strong>{BOOTSTRAPPED_ADMIN_EMAIL}</strong>) tiene permisos para
              modificar la tienda en la nube.
            </div>
          )}

          {authError && (
            <p className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
              {authError}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleLogin()}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 bg-[var(--brand-primary)] px-5 text-xs font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 whitespace-nowrap"
            >
              <LogIn className="h-4 w-4" />
              <span>
                {signingIn
                  ? 'Conectando con Google...'
                  : authUser
                    ? 'Cambiar a cuenta administradora'
                    : 'Iniciar sesión con Google'}
              </span>
            </button>
            {authUser && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex h-11 items-center gap-2 border border-[#E6E6E2] px-4 text-xs font-medium text-[#171216] hover:border-[var(--brand-primary)] whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Cerrar sesión</span>
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-[var(--brand-tint)]">
      <div className="mx-auto max-w-[1380px] px-6 py-12 sm:py-14 lg:px-10">
        {/* Workspace Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[var(--brand-tint-border)] pb-6 lg:flex-row lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-semibold text-[var(--brand-primary)]">
                Panel administrativo · {appearance.brandName}
              </span>
              {authUser?.email && (
                <>
                  <span aria-hidden="true" className="text-[#8E7F87]">·</span>
                  <span className="text-[#5C5158]">{authUser.email}</span>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="inline-flex items-center gap-1 font-medium text-[#5C5158] underline underline-offset-4 hover:text-[var(--brand-primary)]"
                  >
                    Cerrar sesión
                  </button>
                </>
              )}
            </div>
            <h1 className="mt-1 font-editorial text-4xl font-medium text-[#171216]">
              Gestión de tienda, colores, medios y SEO
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="Secciones del panel administrativo"
            className="flex flex-wrap gap-1 border border-[var(--brand-tint-border)] bg-white p-1"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`inline-flex h-10 items-center gap-2 px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--brand-primary)] text-white'
                      : 'text-[#5C5158] hover:bg-[var(--brand-tint)] hover:text-[var(--brand-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {cloudError && (
          <div
            role="alert"
            className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
          >
            {cloudError}
          </div>
        )}

        {/* Active Workspace Tab */}
        <div className="mt-8">
          {activeTab === 'inventory' && (
            <InventoryManager
              garments={garments}
              orders={orders}
              currency={seo.currency}
              onCreateGarment={onCreateGarment}
              onEditGarment={onEditGarment}
              onDuplicateGarment={onDuplicateGarment}
              onToggleGarmentStatus={onToggleGarmentStatus}
              onDeleteGarment={onDeleteGarment}
              onAdjustStock={onAdjustStock}
              onOpenVideoStudioForGarment={onOpenVideoStudioForGarment}
            />
          )}

          {activeTab === 'video' && (
            <VideoStudio
              garments={garments}
              brandName={appearance.brandName}
              currency={seo.currency}
              initialGarmentId={videoStudioGarmentId}
              onAttachVideoToGarment={onAttachVideoToGarment}
              onSetHeroVideo={(video) => onUpdateAppearance({ heroMedia: video })}
              onSetLookbookVideo={(video) => onUpdateAppearance({ lookbookMedia: video })}
            />
          )}

          {activeTab === 'appearance' && (
            <AppearanceCms
              storeState={storeState}
              appearance={appearance}
              seo={seo}
              onUpdateAppearance={onUpdateAppearance}
              onUpdateSeo={onUpdateSeo}
              onSyncBrandAndCityToSeo={onSyncBrandAndCityToSeo}
              onImportBackup={onImportBackup}
              onEnterVisualEditMode={onEnterVisualEditMode}
              onResetAll={onResetAll}
            />
          )}

          {activeTab === 'seo' && (
            <SeoManager
              seo={seo}
              appearance={appearance}
              garments={garments}
              onUpdateSeo={onUpdateSeo}
            />
          )}
        </div>
      </div>
    </main>
  );
}
