import { Check, Copy, Download, Globe, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { formatCurrency, getTotalStock } from '../../data/initialStore';
import { storeUploadedFile } from '../../lib/mediaStorage';
import {
  buildHtmlMetaSnippet,
  buildMultiPlatformCatalogFeedCsv,
  buildRobotsTxt,
  buildSchemaJsonLd,
  buildSitemapXml,
  resolveSiteUrl,
} from '../../lib/seoSync';
import type { Garment, SeoConfig, SiteAppearance } from '../../types/store';

interface SeoManagerProps {
  seo: SeoConfig;
  appearance: SiteAppearance;
  garments: Garment[];
  onUpdateSeo: (patch: Partial<SeoConfig>) => void;
}

type PreviewPlatform = 'google' | 'whatsapp' | 'twitter' | 'catalog';

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function SeoManager({ seo, appearance, garments, onUpdateSeo }: SeoManagerProps) {
  const ogInputRef = useRef<HTMLInputElement | null>(null);
  const [platform, setPlatform] = useState<PreviewPlatform>('google');
  const [codeTab, setCodeTab] = useState<'jsonld' | 'meta'>('jsonld');
  const [copiedCode, setCopiedCode] = useState(false);
  const [uploadingOg, setUploadingOg] = useState(false);

  const siteUrl = useMemo(() => resolveSiteUrl(seo), [seo]);
  const displayDomain = useMemo(() => {
    try {
      return new URL(siteUrl).hostname;
    } catch {
      return 'veraatelier.es';
    }
  }, [siteUrl]);

  const jsonLdString = useMemo(
    () => JSON.stringify(buildSchemaJsonLd(seo, appearance, garments), null, 2),
    [seo, appearance, garments]
  );

  const htmlMetaSnippet = useMemo(
    () => buildHtmlMetaSnippet(seo, appearance),
    [seo, appearance]
  );

  const publishedGarments = useMemo(
    () => garments.filter((g) => g.status === 'published'),
    [garments]
  );

  const priceRangeSummary = useMemo(() => {
    if (publishedGarments.length === 0) return '—';
    const prices = publishedGarments.map((g) => g.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return `${formatCurrency(min, seo.currency)} – ${formatCurrency(max, seo.currency)}`;
  }, [publishedGarments, seo.currency]);

  const titleLength = seo.siteTitle.trim().length;
  const descLength = seo.metaDescription.trim().length;

  const titleStatus =
    titleLength >= 30 && titleLength <= 60
      ? 'Óptimo (30–60 car.)'
      : titleLength < 30
        ? 'Corto: amplía para posicionar mejor'
        : 'Largo: Google puede recortarlo';

  const descStatus =
    descLength >= 120 && descLength <= 160
      ? 'Óptimo (120–160 car.)'
      : descLength < 120
        ? 'Corto: añade detalles de prendas'
        : 'Largo: se truncará en resultados';

  // Real verifiable multi-platform SEO checklist (no invented score)
  const seoChecks = useMemo(
    () => [
      {
        label: 'Título SEO entre 30 y 60 caracteres',
        ok: titleLength >= 30 && titleLength <= 60,
      },
      {
        label: 'Meta descripción entre 120 y 160 caracteres',
        ok: descLength >= 120 && descLength <= 160,
      },
      {
        label: 'Imagen OpenGraph configurada para WhatsApp, Meta y X',
        ok: Boolean(seo.ogImage?.url),
      },
      {
        label: 'Indexación activa para Google, Bing y Pinterest',
        ok: seo.enableIndexing,
      },
      {
        label: 'Catálogo Schema.org Product con prendas publicadas',
        ok: publishedGarments.length > 0,
      },
      {
        label: 'Perfiles sociales enlazados (Instagram / TikTok / Pinterest)',
        ok: Boolean(seo.instagramUrl || seo.tiktokUrl || seo.pinterestUrl),
      },
    ],
    [titleLength, descLength, seo, publishedGarments.length]
  );

  const passedChecks = seoChecks.filter((c) => c.ok).length;

  const handleOgUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingOg(true);
    try {
      const asset = await storeUploadedFile(file, seo.siteTitle);
      if (asset.type === 'image') {
        onUpdateSeo({ ogImage: asset });
      }
    } finally {
      setUploadingOg(false);
    }
  };

  const handleCopyCode = async () => {
    const content = codeTab === 'jsonld' ? jsonLdString : htmlMetaSnippet;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Multi-Platform Distribution & Export Bar */}
      <section className="flex flex-col justify-between gap-4 border border-[#E6E6E2] bg-white p-6 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs text-[#686865]">Distribución en buscadores y plataformas de venta</p>
          <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
            Archivos SEO y feed de catálogo multiplataforma
          </h3>
          <p className="mt-1 text-xs text-[#686865]">
            Descarga tu catálogo listo para subir a Google Shopping, Meta/Instagram Shop, TikTok Shop y Pinterest, además de sitemap.xml y robots.txt.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                'catalogo-google-meta-tiktok.csv',
                buildMultiPlatformCatalogFeedCsv(seo, appearance, garments),
                'text/csv;charset=utf-8;'
              )
            }
            className="inline-flex h-10 items-center gap-2 bg-[#111111] px-4 text-xs font-medium text-white transition-colors hover:bg-[#2A2A28] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Feed Google / Meta / TikTok</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                'sitemap.xml',
                buildSitemapXml(seo, garments),
                'application/xml;charset=utf-8;'
              )
            }
            className="inline-flex h-10 items-center gap-2 border border-[#E6E6E2] bg-white px-4 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>sitemap.xml</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                'robots.txt',
                buildRobotsTxt(seo),
                'text/plain;charset=utf-8;'
              )
            }
            className="inline-flex h-10 items-center gap-2 border border-[#E6E6E2] bg-white px-4 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>robots.txt</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: SEO & Social Metadata Editor */}
        <div className="space-y-6 lg:col-span-6">
          <section className="space-y-5 border border-[#E6E6E2] bg-white p-6">
            <div>
              <p className="text-xs text-[#686865]">Buscadores y redes sociales</p>
              <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
                Configuración SEO en tiempo real
              </h3>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-[#111111]">Título SEO (Google y pestaña)</label>
                <span className="font-mono tabular-nums text-[#686865]">
                  {titleLength} car. · {titleStatus}
                </span>
              </div>
              <input
                type="text"
                value={seo.siteTitle}
                onChange={(e) => onUpdateSeo({ siteTitle: e.target.value })}
                className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-[#111111]">Meta descripción</label>
                <span className="font-mono tabular-nums text-[#686865]">
                  {descLength} car. · {descStatus}
                </span>
              </div>
              <textarea
                rows={3}
                value={seo.metaDescription}
                onChange={(e) => onUpdateSeo({ metaDescription: e.target.value })}
                className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111111]">
                Palabras clave principales (separadas por coma)
              </label>
              <input
                type="text"
                value={seo.keywords}
                onChange={(e) => onUpdateSeo({ keywords: e.target.value })}
                className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>

            {/* OpenGraph Image */}
            <div className="border-t border-[#E6E6E2] pt-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <img
                  src={seo.ogImage.url}
                  alt={seo.ogImage.alt}
                  referrerPolicy="no-referrer"
                  className="h-24 w-40 shrink-0 border border-[#E6E6E2] bg-[#F7F7F5] object-cover"
                />
                <div className="flex-1">
                  <p className="text-xs font-medium text-[#111111]">
                    Imagen destacada para redes (OpenGraph 1200×630)
                  </p>
                  <p className="mt-1 text-xs text-[#686865]">
                    Tarjeta visual que aparece al compartir tu enlace en WhatsApp, Instagram, Facebook, X, LinkedIn y Pinterest.
                  </p>
                  <input
                    ref={ogInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleOgUpload(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    disabled={uploadingOg}
                    onClick={() => ogInputRef.current?.click()}
                    className="mt-3 inline-flex h-9 items-center gap-2 border border-[#111111] px-3.5 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingOg ? 'Subiendo...' : 'Cambiar imagen social'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Store Location & Currency */}
            <div className="grid grid-cols-1 gap-4 border-t border-[#E6E6E2] pt-5 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#111111]">Ciudad</label>
                <input
                  type="text"
                  value={seo.storeCity}
                  onChange={(e) => onUpdateSeo({ storeCity: e.target.value })}
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111]">Moneda</label>
                <select
                  value={seo.currency}
                  onChange={(e) =>
                    onUpdateSeo({ currency: e.target.value as SeoConfig['currency'] })
                  }
                  className="mt-1.5 w-full border border-[#E6E6E2] bg-white px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                >
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                  <option value="MXN">MXN ($)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111]">Usuario X / Twitter</label>
                <input
                  type="text"
                  value={seo.twitterHandle}
                  onChange={(e) => onUpdateSeo({ twitterHandle: e.target.value })}
                  placeholder="@tutienda"
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>

            {/* Social Profiles */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#111111]">Instagram</label>
                <input
                  type="url"
                  value={seo.instagramUrl}
                  onChange={(e) => onUpdateSeo({ instagramUrl: e.target.value })}
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111]">TikTok</label>
                <input
                  type="url"
                  value={seo.tiktokUrl}
                  onChange={(e) => onUpdateSeo({ tiktokUrl: e.target.value })}
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111]">Pinterest</label>
                <input
                  type="url"
                  value={seo.pinterestUrl}
                  onChange={(e) => onUpdateSeo({ pinterestUrl: e.target.value })}
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111111]">URL canónica (opcional)</label>
                <input
                  type="url"
                  value={seo.canonicalUrl}
                  onChange={(e) => onUpdateSeo({ canonicalUrl: e.target.value })}
                  placeholder={siteUrl}
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3 py-2 text-xs focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 border-t border-[#E6E6E2] pt-4 text-xs font-medium text-[#111111]">
              <input
                type="checkbox"
                checked={seo.enableIndexing}
                onChange={(e) => onUpdateSeo({ enableIndexing: e.target.checked })}
                className="h-4 w-4 accent-[#111111]"
              />
              <span>Permitir indexación en Google, Bing, Pinterest y motores de búsqueda</span>
            </label>
          </section>
        </div>

        {/* Right: Checklist + Multi-Platform Previews + Schema Inspector */}
        <div className="space-y-6 lg:col-span-6">
          {/* Verifiable SEO Checklist */}
          <section className="border border-[#E6E6E2] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E6E6E2] pb-3.5">
              <p className="text-xs font-semibold text-[#111111]">
                Verificación técnica SEO
              </p>
              <span className="font-mono text-xs tabular-nums text-[#686865]">
                {passedChecks} / {seoChecks.length} completos
              </span>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs">
              {seoChecks.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3">
                  <span className={item.ok ? 'text-[#111111]' : 'text-[#686865]'}>
                    {item.label}
                  </span>
                  <span
                    className={`font-mono text-[11px] shrink-0 ${
                      item.ok ? 'text-[#111111]' : 'text-[#7C6A4C]'
                    }`}
                  >
                    {item.ok ? 'Correcto' : 'Revisar'}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Multi-Platform Live Preview */}
          <section className="border border-[#E6E6E2] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#111111]">Vista previa en plataformas</p>
              <div className="flex flex-wrap gap-1 bg-[#F7F7F5] p-1">
                {(
                  [
                    ['google', 'Google'],
                    ['whatsapp', 'WhatsApp / Meta'],
                    ['twitter', 'X / Twitter'],
                    ['catalog', 'Catálogo Rich Pins'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPlatform(id)}
                    className={`h-8 px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      platform === id
                        ? 'bg-white text-[#111111] shadow-xs'
                        : 'text-[#686865] hover:text-[#111111]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 border border-[#E6E6E2] bg-[#FAFAF8] p-5">
              {platform === 'google' && (
                <div className="space-y-1.5 bg-white p-5 shadow-xs">
                  <div className="flex items-center gap-2 text-xs text-[#4D5156]">
                    <Globe className="h-3.5 w-3.5 text-[#686865]" />
                    <span className="truncate">{displayDomain}</span>
                    <span>›</span>
                    <span>coleccion</span>
                  </div>
                  <p className="text-lg font-medium leading-snug text-[#1A0DAB]">
                    {seo.siteTitle || appearance.brandName}
                  </p>
                  <p className="text-xs leading-relaxed text-[#4D5156]">{seo.metaDescription}</p>
                  <div className="pt-1 text-xs text-[#5F6368]">
                    <span>{publishedGarments.length} prendas en catálogo</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{priceRangeSummary}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{seo.storeCity}</span>
                  </div>
                </div>
              )}

              {platform === 'whatsapp' && (
                <div className="mx-auto max-w-md overflow-hidden border border-[#E6E6E2] bg-white">
                  <img
                    src={seo.ogImage.url}
                    alt={seo.ogImage.alt}
                    referrerPolicy="no-referrer"
                    className="aspect-[1.91/1] w-full object-cover"
                  />
                  <div className="p-4">
                    <p className="text-[11px] uppercase tracking-wider text-[#686865]">
                      {displayDomain}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#111111] line-clamp-2">
                      {seo.siteTitle}
                    </p>
                    <p className="mt-1 text-xs text-[#686865] line-clamp-2">
                      {seo.metaDescription}
                    </p>
                  </div>
                </div>
              )}

              {platform === 'twitter' && (
                <div className="mx-auto max-w-md overflow-hidden border border-[#E6E6E2] bg-white">
                  <div className="relative">
                    <img
                      src={seo.ogImage.url}
                      alt={seo.ogImage.alt}
                      referrerPolicy="no-referrer"
                      className="aspect-[2/1] w-full object-cover"
                    />
                    <div className="absolute bottom-2.5 left-2.5 bg-black/75 px-2 py-0.5 text-[11px] text-white">
                      {displayDomain}
                    </div>
                  </div>
                  <div className="border-t border-[#E6E6E2] px-4 py-3">
                    <p className="text-xs font-medium text-[#111111]">{seo.siteTitle}</p>
                    <p className="mt-0.5 text-xs text-[#686865]">{seo.twitterHandle}</p>
                  </div>
                </div>
              )}

              {platform === 'catalog' && (
                <div className="grid grid-cols-2 gap-3">
                  {publishedGarments.slice(0, 4).map((g) => {
                    const firstImg = g.media.find((m) => m.type === 'image') ?? g.media[0];
                    const stock = getTotalStock(g);
                    return (
                      <div key={g.id} className="border border-[#E6E6E2] bg-white p-2.5">
                        {firstImg && (
                          <img
                            src={firstImg.url}
                            alt={g.name}
                            referrerPolicy="no-referrer"
                            className="aspect-[4/3] w-full object-cover"
                          />
                        )}
                        <p className="mt-2 truncate text-xs font-medium text-[#111111]">{g.name}</p>
                        <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#686865]">
                          <span className="font-mono tabular-nums text-[#111111]">
                            {formatCurrency(g.price, seo.currency)}
                          </span>
                          <span>{stock > 0 ? 'En stock' : 'Agotado'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Live Schema.org JSON-LD & Meta Snippet Inspector */}
          <section className="border border-[#E6E6E2] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 bg-[#F7F7F5] p-1">
                <button
                  type="button"
                  onClick={() => setCodeTab('jsonld')}
                  className={`h-8 px-3 text-xs font-medium transition-colors ${
                    codeTab === 'jsonld'
                      ? 'bg-white text-[#111111] shadow-xs'
                      : 'text-[#686865] hover:text-[#111111]'
                  }`}
                >
                  Schema.org JSON-LD
                </button>
                <button
                  type="button"
                  onClick={() => setCodeTab('meta')}
                  className={`h-8 px-3 text-xs font-medium transition-colors ${
                    codeTab === 'meta'
                      ? 'bg-white text-[#111111] shadow-xs'
                      : 'text-[#686865] hover:text-[#111111]'
                  }`}
                >
                  Etiquetas OpenGraph / X
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="inline-flex h-8 items-center gap-1.5 border border-[#E6E6E2] px-3 text-xs font-medium text-[#111111] hover:border-[#111111]"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? 'Copiado' : 'Copiar código'}</span>
              </button>
            </div>

            <pre className="mt-4 max-h-64 overflow-auto border border-[#E6E6E2] bg-[#F7F7F5] p-4 font-mono text-[11px] leading-relaxed text-[#262624]">
              {codeTab === 'jsonld' ? jsonLdString : htmlMetaSnippet}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
