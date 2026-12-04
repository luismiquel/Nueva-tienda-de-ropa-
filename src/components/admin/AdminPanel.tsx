import { Film, Globe, Package, Store } from 'lucide-react';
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
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F7F7F5]">
      <div className="mx-auto max-w-[1380px] px-6 py-10 lg:px-10">
        {/* Workspace Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#E6E6E2] pb-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs text-[#686865]">Panel administrativo · {appearance.brandName}</p>
            <h1 className="mt-1 font-editorial text-4xl font-medium text-[#111111]">
              Gestión de tienda, medios y SEO
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="Secciones del panel administrativo"
            className="flex flex-wrap gap-1 border border-[#E6E6E2] bg-white p-1"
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
                      ? 'bg-[#111111] text-white'
                      : 'text-[#686865] hover:bg-[#F7F7F5] hover:text-[#111111]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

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
