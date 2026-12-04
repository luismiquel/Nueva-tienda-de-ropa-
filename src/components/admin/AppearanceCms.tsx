import {
  Camera,
  Check,
  Download,
  Palette,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { buildCustomTheme, DEFAULT_THEME, THEME_PRESETS } from '../../data/themes';
import { storeUploadedFile } from '../../lib/mediaStorage';
import type { MediaAsset, SeoConfig, SiteAppearance, StoreState } from '../../types/store';
import { MediaFrame } from '../MediaFrame';

interface AppearanceCmsProps {
  storeState: StoreState;
  appearance: SiteAppearance;
  seo: SeoConfig;
  onUpdateAppearance: (patch: Partial<SiteAppearance>) => void;
  onUpdateSeo: (patch: Partial<SeoConfig>) => void;
  onSyncBrandAndCityToSeo: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; error?: string };
  onEnterVisualEditMode: () => void;
  onResetAll: () => void;
}

export function AppearanceCms({
  storeState,
  appearance,
  seo,
  onUpdateAppearance,
  onUpdateSeo,
  onSyncBrandAndCityToSeo,
  onImportBackup,
  onEnterVisualEditMode,
  onResetAll,
}: AppearanceCmsProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const heroInputRef = useRef<HTMLInputElement | null>(null);
  const lookbookInputRef = useRef<HTMLInputElement | null>(null);
  const atelierInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleUploadSlot = async (
    slot: 'heroMedia' | 'lookbookMedia' | 'atelierMedia' | 'logoMedia',
    file: File | undefined,
    altLabel: string
  ) => {
    if (!file) return;
    setUploadingSlot(slot);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const asset: MediaAsset = await storeUploadedFile(file, altLabel);
      if (slot === 'logoMedia' && asset.type !== 'image') {
        setErrorMsg('El logotipo debe ser una imagen (PNG, SVG, JPG o WebP).');
        return;
      }
      onUpdateAppearance({ [slot]: asset });
      setFeedback('Cambio guardado y aplicado inmediatamente en toda la tienda.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo cargar el archivo.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleExportBackup = () => {
    const json = JSON.stringify(storeState, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeBrand = (appearance.brandName || 'tienda')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `copia-${safeBrand}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback('Copia de seguridad descargada en formato JSON.');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setFeedback(null);
    const text = await file.text();
    const res = onImportBackup(text);
    if (res.ok) {
      setFeedback('Copia de seguridad restaurada correctamente.');
    } else {
      setErrorMsg(res.error ?? 'Error al importar el archivo.');
    }
  };

  const activeTheme = appearance.theme ?? DEFAULT_THEME;

  return (
    <div className="space-y-8">
      {/* Quick Visual Edit Bar */}
      <div className="flex flex-col justify-between gap-4 border border-[var(--brand-tint-border)] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-semibold text-[#171216]">
            Personaliza colores, nombre, direcciones, envíos y todos los medios
          </h3>
          <p className="mt-1 text-xs text-[#5C5158]">
            Cualquier cambio que realices aquí se aplica al instante en toda la web: botones, barra superior, portada, catálogo, bolsa y SEO.
          </p>
        </div>
        <button
          type="button"
          onClick={onEnterVisualEditMode}
          className="inline-flex h-10 items-center gap-2 bg-[var(--brand-primary)] px-5 text-xs font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)] whitespace-nowrap shrink-0"
        >
          <Camera className="h-3.5 w-3.5" />
          <span>Cambiar fotos sobre la web</span>
        </button>
      </div>

      {feedback && (
        <p className="flex items-center gap-2 border border-[var(--brand-tint-border)] bg-white px-4 py-3 text-xs text-[#171216]">
          <Check className="h-4 w-4 text-[var(--brand-primary)]" />
          <span>{feedback}</span>
        </p>
      )}

      {errorMsg && (
        <p className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700" role="alert">
          {errorMsg}
        </p>
      )}

      {/* 0. Vivid Color Palette & Custom Theme Picker */}
      <section className="space-y-6 border border-[var(--brand-tint-border)] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--brand-tint-border)] pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[var(--brand-primary)]">
              Estilo visual y colorimetría
            </p>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-[#171216]">
              Colores vivos de la web
            </h3>
          </div>
          <span className="inline-flex items-center gap-2 text-xs text-[#5C5158]">
            <Palette className="h-4 w-4 text-[var(--brand-primary)]" />
            <span>Cambio en vivo en toda la tienda</span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_PRESETS.map((preset) => {
            const isSelected = activeTheme.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onUpdateAppearance({ theme: preset.theme });
                  setFeedback(`Paleta "${preset.name}" aplicada a toda la tienda.`);
                }}
                className={`flex flex-col items-start overflow-hidden border text-left transition-all ${
                  isSelected
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-tint)] shadow-sm'
                    : 'border-[#E6E6E2] bg-white hover:border-[var(--brand-primary)]'
                }`}
              >
                <div
                  className="h-3 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${preset.theme.primaryColor} 0%, ${preset.theme.secondaryColor} 100%)`,
                  }}
                />
                <div className="w-full p-4">
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-5 w-5 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.theme.primaryColor }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.theme.secondaryColor }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.theme.surfaceTint }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.theme.darkSurface }}
                      />
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-[var(--brand-primary)]" />}
                  </div>
                  <p className="mt-3 text-xs font-semibold text-[#171216]">{preset.name}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5C5158]">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Brand Colors */}
        <div className="grid grid-cols-1 gap-4 border-t border-[var(--brand-tint-border)] pt-5 sm:grid-cols-2">
          <label className="flex items-center justify-between gap-4 border border-[#E6E6E2] bg-[#FAFAF8] px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[#171216]">Color principal personalizado</p>
              <p className="mt-0.5 font-mono text-[11px] text-[#5C5158]">
                {activeTheme.primaryColor} · Botones, marca y filtros activos
              </p>
            </div>
            <input
              type="color"
              value={activeTheme.primaryColor}
              onChange={(e) =>
                onUpdateAppearance({
                  theme: buildCustomTheme(e.target.value, activeTheme.secondaryColor),
                })
              }
              aria-label="Elegir color principal personalizado"
              className="h-9 w-12 cursor-pointer border border-[#D4C5CD] bg-white p-0.5"
            />
          </label>

          <label className="flex items-center justify-between gap-4 border border-[#E6E6E2] bg-[#FAFAF8] px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[#171216]">Color secundario / degradado</p>
              <p className="mt-0.5 font-mono text-[11px] text-[#5C5158]">
                {activeTheme.secondaryColor} · Barra superior y acentos vivos
              </p>
            </div>
            <input
              type="color"
              value={activeTheme.secondaryColor}
              onChange={(e) =>
                onUpdateAppearance({
                  theme: buildCustomTheme(activeTheme.primaryColor, e.target.value),
                })
              }
              aria-label="Elegir color secundario personalizado"
              className="h-9 w-12 cursor-pointer border border-[#D4C5CD] bg-white p-0.5"
            />
          </label>
        </div>
      </section>

      {/* 1. Store Name, Logo, Address & Contact */}
      <section className="space-y-6 border border-[#E6E6E2] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E6E6E2] pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs text-[#686865]">Datos globales de la tienda</p>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
              Nombre, logotipo, direcciones y contacto
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              onSyncBrandAndCityToSeo();
              setFeedback(
                `Nombre "${appearance.brandName}" y ciudad "${seo.storeCity}" sincronizados con el título y descripción SEO.`
              );
            }}
            className="inline-flex h-10 items-center gap-2 border border-[#111111] px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sincronizar nombre y ciudad al SEO</span>
          </button>
        </div>

        {/* Brand name + Optional Logo */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label className="block text-xs font-medium text-[#111111]">
                Nombre oficial de tu tienda
              </label>
              <input
                type="text"
                value={appearance.brandName}
                onChange={(e) => onUpdateAppearance({ brandName: e.target.value })}
                placeholder="Ej. Modas Elena / Casa Norte"
                className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm font-medium focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#111111]">Ciudad</label>
                <input
                  type="text"
                  value={seo.storeCity}
                  onChange={(e) => onUpdateSeo({ storeCity: e.target.value })}
                  placeholder="Ej. Sevilla, Valencia, Ciudad de México"
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111]">
                  Código de país (SEO)
                </label>
                <input
                  type="text"
                  value={seo.storeCountry}
                  onChange={(e) => onUpdateSeo({ storeCountry: e.target.value.toUpperCase() })}
                  placeholder="ES, MX, CO, AR..."
                  maxLength={3}
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border border-[#E6E6E2] bg-[#FAFAF8] p-4 lg:col-span-6">
            <p className="text-xs font-medium text-[#111111]">
              Logotipo de cabecera (opcional)
            </p>
            <p className="mt-1 text-xs text-[#686865]">
              Si subes tu propio logotipo PNG/SVG, aparecerá en la barra superior. Si no, se mostrará el nombre en tipografía editorial.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {appearance.logoMedia?.url && (
                <div className="flex h-11 items-center border border-[#E6E6E2] bg-white px-3">
                  <img
                    src={appearance.logoMedia.url}
                    alt={appearance.brandName}
                    referrerPolicy="no-referrer"
                    className="h-7 max-w-[140px] object-contain"
                  />
                </div>
              )}
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  void handleUploadSlot('logoMedia', e.target.files?.[0], appearance.brandName)
                }
              />
              <button
                type="button"
                disabled={uploadingSlot === 'logoMedia'}
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-2 border border-[#111111] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{appearance.logoMedia ? 'Cambiar logo' : 'Subir logotipo'}</span>
              </button>
              {appearance.logoMedia && (
                <button
                  type="button"
                  onClick={() => onUpdateAppearance({ logoMedia: undefined })}
                  className="inline-flex h-10 items-center gap-1.5 border border-[#E6E6E2] bg-white px-3 text-xs text-[#686865] hover:border-red-300 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Usar texto</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Address, Phone, Email, WhatsApp & Hours */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#E6E6E2] pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-2">
            <label className="block text-xs font-medium text-[#111111]">
              Dirección física de la tienda
            </label>
            <input
              type="text"
              value={appearance.footerAddress}
              onChange={(e) => onUpdateAppearance({ footerAddress: e.target.value })}
              placeholder="Calle, número, código postal y ciudad"
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111111]">Horario comercial</label>
            <input
              type="text"
              value={appearance.businessHours}
              onChange={(e) => onUpdateAppearance({ businessHours: e.target.value })}
              placeholder="Lunes a Sábado · 10:00 – 20:00"
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111111]">Correo electrónico</label>
            <input
              type="email"
              value={appearance.footerEmail}
              onChange={(e) => onUpdateAppearance({ footerEmail: e.target.value })}
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111111]">Teléfono visible</label>
            <input
              type="text"
              value={appearance.footerPhone}
              onChange={(e) => onUpdateAppearance({ footerPhone: e.target.value })}
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111111]">
              WhatsApp de ventas (con código de país)
            </label>
            <input
              type="text"
              value={appearance.whatsappNumber}
              onChange={(e) => onUpdateAppearance({ whatsappNumber: e.target.value })}
              placeholder="34600112233"
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 font-mono text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 2. Shipping & Returns */}
      <section className="space-y-5 border border-[#E6E6E2] bg-white p-6">
        <div>
          <p className="text-xs text-[#686865]">Condiciones comerciales</p>
          <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
            Envíos y devoluciones
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-[#111111]">
              Coste de envío estándar ({seo.currency})
            </label>
            <input
              type="number"
              min="0"
              value={appearance.shippingCost}
              onChange={(e) =>
                onUpdateAppearance({ shippingCost: Math.max(0, Number(e.target.value) || 0) })
              }
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111111]">
              Envío gratis a partir de ({seo.currency})
            </label>
            <input
              type="number"
              min="0"
              value={appearance.freeShippingThreshold}
              onChange={(e) =>
                onUpdateAppearance({
                  freeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#111111]">
              Plazo de entrega (visible en catálogo y ficha)
            </label>
            <input
              type="text"
              value={appearance.shippingSummary}
              onChange={(e) => onUpdateAppearance({ shippingSummary: e.target.value })}
              placeholder="Ej. Envío exprés 24–48 h"
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111111]">
            Política de cambios y devoluciones
          </label>
          <input
            type="text"
            value={appearance.returnPolicySummary}
            onChange={(e) => onUpdateAppearance({ returnPolicySummary: e.target.value })}
            className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
          />
        </div>

      </section>

      {/* 3. Hero Section */}
      <section className="grid grid-cols-1 gap-8 border border-[#E6E6E2] bg-white p-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div>
            <p className="text-xs text-[#686865]">Portada principal</p>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
              Campaña Hero y mensaje de bienvenida
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#111111]">Antetítulo</label>
              <input
                type="text"
                value={appearance.heroEyebrow}
                onChange={(e) => onUpdateAppearance({ heroEyebrow: e.target.value })}
                className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111]">
                Texto del botón principal
              </label>
              <input
                type="text"
                value={appearance.heroCtaLabel}
                onChange={(e) => onUpdateAppearance({ heroCtaLabel: e.target.value })}
                className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#111111]">Titular (línea 1)</label>
              <input
                type="text"
                value={appearance.heroHeadline}
                onChange={(e) => onUpdateAppearance({ heroHeadline: e.target.value })}
                className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111]">
                Acento en cursiva (línea 2)
              </label>
              <input
                type="text"
                value={appearance.heroHeadlineItalic}
                onChange={(e) => onUpdateAppearance({ heroHeadlineItalic: e.target.value })}
                className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm italic focus:border-[#111111] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111111]">Subtítulo de campaña</label>
            <textarea
              rows={2}
              value={appearance.heroSubheadline}
              onChange={(e) => onUpdateAppearance({ heroSubheadline: e.target.value })}
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between lg:col-span-5">
          <div>
            <p className="text-xs font-medium text-[#111111]">
              Foto o video de portada ({appearance.heroMedia.type === 'video' ? 'Video activo' : 'Imagen activa'})
            </p>
            <div className="mt-2">
              <MediaFrame
                media={appearance.heroMedia}
                aspectClassName="aspect-[16/9]"
                altFallback={appearance.brandName}
                autoPlayVideo
              />
            </div>
          </div>

          <div className="mt-4">
            <input
              ref={heroInputRef}
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) =>
                void handleUploadSlot('heroMedia', e.target.files?.[0], appearance.heroHeadline)
              }
            />
            <button
              type="button"
              disabled={uploadingSlot === 'heroMedia'}
              onClick={() => heroInputRef.current?.click()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 border border-[#111111] px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                {uploadingSlot === 'heroMedia'
                  ? 'Actualizando portada...'
                  : 'Subir nueva foto o video de portada'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Lookbook & Atelier Sections */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="space-y-4 border border-[#E6E6E2] bg-white p-6">
          <div>
            <p className="text-xs text-[#686865]">Sección audiovisual</p>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
              Lookbook en movimiento
            </h3>
          </div>

          <MediaFrame
            media={appearance.lookbookMedia}
            aspectClassName="aspect-[4/3]"
            altFallback={appearance.lookbookTitle}
            autoPlayVideo
          />

          <input
            ref={lookbookInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) =>
              void handleUploadSlot('lookbookMedia', e.target.files?.[0], appearance.lookbookTitle)
            }
          />
          <button
            type="button"
            disabled={uploadingSlot === 'lookbookMedia'}
            onClick={() => lookbookInputRef.current?.click()}
            className="inline-flex h-10 w-full items-center justify-center gap-2 border border-[#111111] px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>
              {uploadingSlot === 'lookbookMedia'
                ? 'Actualizando...'
                : 'Cambiar foto o video del Lookbook'}
            </span>
          </button>

          <div>
            <label className="block text-xs font-medium text-[#111111]">Título</label>
            <input
              type="text"
              value={appearance.lookbookTitle}
              onChange={(e) => onUpdateAppearance({ lookbookTitle: e.target.value })}
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111111]">Descripción</label>
            <textarea
              rows={2}
              value={appearance.lookbookSubtitle}
              onChange={(e) => onUpdateAppearance({ lookbookSubtitle: e.target.value })}
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
        </section>

        <section className="space-y-4 border border-[#E6E6E2] bg-white p-6">
          <div>
            <p className="text-xs text-[#686865]">Atención personal y tienda</p>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
              Sección Nuestra Boutique
            </h3>
          </div>

          <MediaFrame
            media={appearance.atelierMedia}
            aspectClassName="aspect-[4/3]"
            altFallback={appearance.atelierTitle}
            autoPlayVideo
          />

          <input
            ref={atelierInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) =>
              void handleUploadSlot('atelierMedia', e.target.files?.[0], appearance.atelierTitle)
            }
          />
          <button
            type="button"
            disabled={uploadingSlot === 'atelierMedia'}
            onClick={() => atelierInputRef.current?.click()}
            className="inline-flex h-10 w-full items-center justify-center gap-2 border border-[#111111] px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>
              {uploadingSlot === 'atelierMedia'
                ? 'Actualizando...'
                : 'Cambiar foto o video de la Boutique'}
            </span>
          </button>

          <div>
            <label className="block text-xs font-medium text-[#111111]">Título</label>
            <input
              type="text"
              value={appearance.atelierTitle}
              onChange={(e) => onUpdateAppearance({ atelierTitle: e.target.value })}
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111111]">Descripción de tu tienda</label>
            <textarea
              rows={2}
              value={appearance.atelierCopy}
              onChange={(e) => onUpdateAppearance({ atelierCopy: e.target.value })}
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#111111]">
              Nota de atención y WhatsApp
            </label>
            <input
              type="text"
              value={appearance.atelierDetailNote}
              onChange={(e) => onUpdateAppearance({ atelierDetailNote: e.target.value })}
              className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2 text-xs focus:border-[#111111] focus:outline-none"
            />
          </div>
        </section>
      </div>

      {/* 5. Backup & Reset */}
      <section className="flex flex-col justify-between gap-4 border border-[#E6E6E2] bg-white p-6 lg:flex-row lg:items-center">
        <div>
          <h3 className="text-sm font-semibold text-[#111111]">
            Copia de seguridad y restauración
          </h3>
          <p className="mt-1 text-xs text-[#686865]">
            Guarda una copia JSON con tu nombre, direcciones, textos, SEO y catálogo para migrarla o restaurarla cuando quieras.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex h-9 items-center gap-1.5 border border-[#111111] px-3.5 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar copia (.json)</span>
          </button>

          <input
            ref={backupInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleImportFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 border border-[#E6E6E2] px-3.5 text-xs font-medium text-[#111111] hover:border-[#111111] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importar copia</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex h-9 items-center gap-1.5 border border-[#E6E6E2] px-3.5 text-xs text-[#686865] transition-colors hover:border-red-300 hover:text-red-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restaurar inicial</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="h-9 bg-red-700 px-3.5 text-xs font-medium text-white hover:bg-red-800"
              >
                Confirmar borrado
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-9 border border-[#E6E6E2] px-3.5 text-xs text-[#111111]"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
