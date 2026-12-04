import {
  ArrowRight,
  Camera,
  Check,
  Eye,
  Film,
  Heart,
  MessageCircle,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { formatCurrency, getTotalStock } from '../data/initialStore';
import type {
  Garment,
  GarmentCategory,
  GarmentSize,
  SeoConfig,
  SiteAppearance,
} from '../types/store';
import { MediaFrame } from './MediaFrame';

interface StorefrontProps {
  garments: Garment[];
  appearance: SiteAppearance;
  seo: SeoConfig;
  editMode: boolean;
  wishlistIds: string[];
  onToggleWishlist: (garmentId: string) => void;
  onQuickAddGarment: (garment: Garment, size: GarmentSize) => void;
  onToggleEditMode: () => void;
  onSelectGarment: (garment: Garment) => void;
  onQuickEditHero: () => void;
  onQuickEditLookbook: () => void;
  onQuickEditAtelier: () => void;
  onQuickEditGarmentMedia: (garment: Garment) => void;
  onOpenAdminTab: (tab: 'inventory' | 'video' | 'appearance' | 'seo') => void;
}

const CATEGORIES: Array<'Todas' | GarmentCategory | 'Guardados'> = [
  'Todas',
  'Vestidos',
  'Abrigos y Chaquetas',
  'Conjuntos y Blusas',
  'Punto y Faldas',
  'Guardados',
];

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'video_first';

export function Storefront({
  garments,
  appearance,
  seo,
  editMode,
  wishlistIds,
  onToggleWishlist,
  onQuickAddGarment,
  onToggleEditMode,
  onSelectGarment,
  onQuickEditHero,
  onQuickEditLookbook,
  onQuickEditAtelier,
  onQuickEditGarmentMedia,
  onOpenAdminTab,
}: StorefrontProps) {
  const [activeCategory, setActiveCategory] = useState<'Todas' | GarmentCategory | 'Guardados'>(
    'Todas'
  );
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [quickAddedNotice, setQuickAddedNotice] = useState<string | null>(null);
  const [appointmentSubmitted, setAppointmentSubmitted] = useState(false);
  const [appointmentEmail, setAppointmentEmail] = useState('');
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  const publishedGarments = useMemo(
    () => garments.filter((g) => g.status === 'published'),
    [garments]
  );

  const filteredGarments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = publishedGarments.filter((g) => {
      const matchesCategory =
        activeCategory === 'Todas'
          ? true
          : activeCategory === 'Guardados'
            ? wishlistIds.includes(g.id)
            : g.category === activeCategory;
      const matchesSearch =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.sku.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'video_first') {
        const aHas = a.media.some((m) => m.type === 'video') ? 1 : 0;
        const bHas = b.media.some((m) => m.type === 'video') ? 1 : 0;
        return bHas - aHas;
      }
      return Number(b.featured) - Number(a.featured);
    });
  }, [publishedGarments, activeCategory, searchQuery, sortBy, wishlistIds]);

  const scrollToCollection = () => {
    document.getElementById('coleccion')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickAddSize = (
    e: React.MouseEvent,
    garment: Garment,
    size: GarmentSize
  ) => {
    e.stopPropagation();
    onQuickAddGarment(garment, size);
    setQuickAddedNotice(`${garment.name} (${size}) añadida a tu bolsa`);
    window.setTimeout(() => setQuickAddedNotice(null), 2200);
  };

  return (
    <main id="inicio" className="bg-white text-[#111111]">
      {appearance.showAnnouncement &&
        !announcementDismissed &&
        appearance.announcementText.trim() && (
          <div className="flex h-9 items-center justify-center gap-4 border-b border-[#E6E6E2] bg-[#111111] px-4 text-center text-[11px] text-white">
            <span className="truncate">{appearance.announcementText}</span>
            <button
              type="button"
              onClick={() => setAnnouncementDismissed(true)}
              aria-label="Cerrar aviso"
              className="text-white/70 transition-colors hover:text-white shrink-0"
            >
              ×
            </button>
          </div>
        )}

      {/* Section 1: Cinematic Editorial Hero Campaign */}
      <section className="relative overflow-hidden border-b border-[#E6E6E2] bg-[#111111]">
        <div className="relative min-h-[72vh] w-full lg:min-h-[84vh]">
          <MediaFrame
            media={appearance.heroMedia}
            aspectClassName="h-[72vh] lg:h-[84vh] w-full"
            altFallback={appearance.brandName}
            autoPlayVideo
            priority
            editMode={editMode}
            editLabel="Cambiar foto o video de portada"
            onEditClick={onQuickEditHero}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10"
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto max-w-[1380px] px-6 pb-12 pt-20 sm:pb-16 lg:px-10">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto max-w-2xl"
            >
              <p className="text-xs font-medium tracking-[0.06em] text-white/85">
                {appearance.heroEyebrow}
              </p>
              <h1
                className="mt-3 font-editorial font-medium leading-[1.03] text-white"
                style={{ fontSize: 'clamp(2.5rem, 4.8vw, 4.35rem)' }}
              >
                {appearance.heroHeadline}
                {appearance.heroHeadlineItalic && (
                  <>
                    <br />
                    <em className="font-normal italic text-white/95">
                      {appearance.heroHeadlineItalic}
                    </em>
                  </>
                )}
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                {appearance.heroSubheadline}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={scrollToCollection}
                  className="inline-flex h-12 items-center gap-2.5 bg-white px-7 text-xs font-medium text-[#111111] transition-colors hover:bg-[#F0F0EC] whitespace-nowrap shrink-0"
                >
                  <span>{appearance.heroCtaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#lookbook"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('lookbook')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="border-b border-white/60 pb-1 text-xs font-medium text-white transition-colors hover:border-white whitespace-nowrap shrink-0"
                >
                  Ver lookbook en movimiento
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 2: Colección & Catálogo Interactivo */}
      <section
        id="coleccion"
        className="mx-auto max-w-[1380px] px-6 py-16 sm:py-24 lg:px-10"
      >
        <div className="flex flex-col gap-6 border-b border-[#E6E6E2] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs text-[#686865]">
              Catálogo disponible · {publishedGarments.length} prendas · {appearance.shippingSummary}
            </p>
            <h2 className="mt-2 font-editorial text-4xl font-medium text-[#111111]">
              Colección <em className="font-normal italic">de temporada</em>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#686865]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar prenda o SKU..."
                aria-label="Buscar prendas en el catálogo"
                className="h-10 w-52 border border-[#E6E6E2] bg-white pl-9 pr-3 text-xs text-[#111111] placeholder:text-[#888884] focus:border-[#111111] focus:outline-none"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar prendas"
              className="h-10 border border-[#E6E6E2] bg-white px-3 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
            >
              <option value="featured">Orden: Destacados</option>
              <option value="video_first">Con video primero</option>
              <option value="price_asc">Precio: menor a mayor</option>
              <option value="price_desc">Precio: mayor a menor</option>
            </select>

            <button
              type="button"
              onClick={onToggleEditMode}
              className={`inline-flex h-10 items-center gap-2 border px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                editMode
                  ? 'border-[#111111] bg-[#111111] text-white'
                  : 'border-[#E6E6E2] bg-white text-[#111111] hover:border-[#111111]'
              }`}
            >
              {editMode ? <Eye className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
              <span>{editMode ? 'Salir de edición visual' : 'Cambiar fotos y videos'}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filtrar prendas por categoría"
            className="flex flex-wrap items-center gap-1 bg-[#F7F7F5] p-1"
          >
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              const label =
                category === 'Guardados' ? `Guardados (${wishlistIds.length})` : category;
              return (
                <button
                  key={category}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`h-9 px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#111111] shadow-xs'
                      : 'text-[#686865] hover:text-[#111111]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {quickAddedNotice ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111]">
              <Check className="h-3.5 w-3.5 text-[#7C6A4C]" />
              <span>{quickAddedNotice}</span>
            </p>
          ) : editMode ? (
            <p className="text-xs text-[#7C6A4C]">
              Modo edición visual activo: haz clic en cualquier foto o video para reemplazarlo al instante.
            </p>
          ) : null}
        </div>

        {/* Uniform Editorial Product Grid */}
        {filteredGarments.length === 0 ? (
          <div className="mt-12 border border-[#E6E6E2] bg-[#F7F7F5] px-6 py-16 text-center">
            <p className="font-editorial text-2xl text-[#111111]">
              {activeCategory === 'Guardados'
                ? 'Todavía no has guardado ninguna prenda'
                : 'No encontramos prendas con ese filtro'}
            </p>
            <p className="mt-2 text-xs text-[#686865]">
              {activeCategory === 'Guardados'
                ? 'Pulsa el icono de corazón en cualquier pieza para crear tu selección personal.'
                : 'Prueba otra categoría o añade nuevas prendas desde el Panel Administrativo.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('Todas');
                setSearchQuery('');
              }}
              className="mt-5 h-10 bg-[#111111] px-5 text-xs font-medium text-white hover:bg-[#2A2A28]"
            >
              Mostrar toda la colección
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGarments.map((garment) => {
              const primaryMedia = garment.media[0];
              const secondaryVideo =
                primaryMedia?.type === 'image'
                  ? garment.media.find((m) => m.type === 'video')
                  : undefined;
              const totalStock = getTotalStock(garment);
              const availableSizes = garment.sizes.filter((s) => s.stock > 0);
              const hasVideo = garment.media.some((m) => m.type === 'video');
              const isWishlisted = wishlistIds.includes(garment.id);
              const isCardHovered = hoveredId === garment.id;

              return (
                <article
                  key={garment.id}
                  id={`prenda-${garment.slug}`}
                  onMouseEnter={() => setHoveredId(garment.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectGarment(garment)}
                  className="group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="relative">
                    <MediaFrame
                      media={primaryMedia}
                      hoverPlayVideo={secondaryVideo}
                      isHovered={isCardHovered}
                      aspectClassName="aspect-[3/4]"
                      altFallback={garment.name}
                      autoPlayVideo={primaryMedia?.type === 'video'}
                      editMode={editMode}
                      editLabel="Cambiar foto / video"
                      onEditClick={() => onQuickEditGarmentMedia(garment)}
                    />

                    {/* Wishlist button */}
                    {!editMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(garment.id);
                        }}
                        aria-label={isWishlisted ? 'Quitar de guardados' : 'Guardar prenda'}
                        className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center transition-colors ${
                          isWishlisted
                            ? 'bg-[#111111] text-white'
                            : 'bg-white/85 text-[#111111] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-white'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                      </button>
                    )}

                    {/* Quick-Add Size Bar on Hover */}
                    {!editMode && availableSizes.length > 0 && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 translate-y-2 bg-white/95 px-3 py-2.5 opacity-0 backdrop-blur-xs transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
                        <p className="text-[10px] font-medium text-[#686865]">
                          Añadir rápido por talla
                        </p>
                        <div className="mt-1.5 flex items-center gap-1">
                          {garment.sizes.map((row) => {
                            const disabled = row.stock <= 0;
                            return (
                              <button
                                key={row.size}
                                type="button"
                                disabled={disabled}
                                onClick={(e) => handleQuickAddSize(e, garment, row.size)}
                                className={`h-8 flex-1 border text-[11px] font-medium transition-colors ${
                                  disabled
                                    ? 'cursor-not-allowed border-[#E6E6E2] text-[#B8B8B2] line-through'
                                    : 'border-[#E6E6E2] bg-white text-[#111111] hover:border-[#111111] hover:bg-[#111111] hover:text-white'
                                }`}
                              >
                                {row.size}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#686865]">
                      <span>{garment.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {totalStock > 0 ? `${availableSizes.length} tallas` : 'Agotado'}
                      </span>
                      {hasVideo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#7C6A4C]">Video</span>
                        </>
                      )}
                    </div>

                    <div className="mt-1.5 flex items-baseline justify-between gap-3">
                      <h3 className="text-[15px] font-medium text-[#111111] transition-colors group-hover:text-[#7C6A4C]">
                        {garment.name}
                      </h3>
                      <span className="font-mono text-sm font-medium tabular-nums text-[#111111] shrink-0">
                        {formatCurrency(garment.price, seo.currency)}
                      </span>
                    </div>

                    {/* Visual Color Swatches */}
                    {garment.colors.length > 0 && (
                      <div className="mt-2.5 flex items-center gap-1.5">
                        {garment.colors.map((color) => (
                          <span
                            key={color.name}
                            title={color.name}
                            className="h-3.5 w-3.5 rounded-full border border-[#D4D4CE]"
                            style={{ backgroundColor: color.hex }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Lookbook en Movimiento & El Taller */}
      <section id="lookbook" className="border-t border-[#E6E6E2] bg-[#F7F7F5]">
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-stretch gap-10 px-6 py-16 sm:py-24 lg:grid-cols-12 lg:px-10">
          {/* Left: Lookbook Motion Showcase */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs text-[#686865]">Editorial audiovisual</p>
              <h2 className="mt-2 font-editorial text-4xl font-medium text-[#111111]">
                {appearance.lookbookTitle}
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#454542]">
                {appearance.lookbookSubtitle}
              </p>
            </div>

            <div className="mt-8 overflow-hidden">
              <MediaFrame
                media={appearance.lookbookMedia}
                aspectClassName="aspect-[4/3]"
                altFallback={appearance.lookbookTitle}
                autoPlayVideo
                editMode={editMode}
                editLabel="Cambiar video de lookbook"
                onEditClick={onQuickEditLookbook}
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenAdminTab('video')}
                className="inline-flex h-11 items-center gap-2 bg-[#111111] px-5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A28] whitespace-nowrap shrink-0"
              >
                <Film className="h-4 w-4" />
                <span>Crear video con tus prendas</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAdminTab('inventory')}
                className="inline-flex h-11 items-center gap-2 border border-[#111111] px-5 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Gestionar inventario</span>
              </button>
            </div>
          </div>

          {/* Right: Boutique & Direct WhatsApp Advice */}
          <div
            id="boutique"
            className="flex flex-col justify-between border-t border-[#E6E6E2] pt-10 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0"
          >
            <div className="overflow-hidden">
              <MediaFrame
                media={appearance.atelierMedia}
                aspectClassName="aspect-[4/3]"
                altFallback={appearance.atelierTitle}
                autoPlayVideo
                editMode={editMode}
                editLabel="Cambiar foto de la boutique"
                onEditClick={onQuickEditAtelier}
              />
            </div>

            <div className="mt-8">
              <p className="text-xs text-[#686865]">Moda mujer · Atención personal</p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#111111] sm:text-4xl">
                {appearance.atelierTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#454542]">
                {appearance.atelierCopy}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E6E6E2] pt-5">
                {appearance.whatsappNumber.replace(/\D/g, '') && (
                  <a
                    href={`https://wa.me/${appearance.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Hola ${appearance.brandName}, me gustaría consultar disponibilidad y tallas de vuestra colección.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 bg-[#111111] px-5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A28] whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Hablar por WhatsApp ({appearance.footerPhone})</span>
                  </a>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!appointmentEmail.trim()) return;
                  setAppointmentSubmitted(true);
                  setAppointmentEmail('');
                }}
                className="mt-5"
              >
                <p className="text-xs font-medium text-[#111111]">
                  Recibe aviso cuando lleguen novedades y reposiciones
                </p>
                {appointmentSubmitted ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#7C6A4C]">
                    <Check className="h-4 w-4" />
                    <span>¡Apuntada! Te avisaremos con las próximas novedades de la tienda.</span>
                  </p>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="email"
                      required
                      value={appointmentEmail}
                      onChange={(e) => setAppointmentEmail(e.target.value)}
                      placeholder="tu@correo.es"
                      aria-label="Tu correo electrónico para novedades"
                      className="h-10 flex-1 border border-[#E6E6E2] bg-white px-3.5 text-xs focus:border-[#111111] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="h-10 border border-[#111111] px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap shrink-0"
                    >
                      Avisarme
                    </button>
                  </div>
                )}
                <p className="mt-3 text-xs text-[#686865]">{appearance.atelierDetailNote}</p>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Editorial Footer */}
      <footer className="border-t border-[#E6E6E2] bg-white">
        <div className="mx-auto max-w-[1380px] px-6 py-14 lg:px-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-editorial text-2xl font-medium text-[#111111]">
                {appearance.brandName}
              </p>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#686865]">
                {seo.metaDescription}
              </p>
              <p className="mt-4 text-xs text-[#686865]">
                {appearance.footerAddress} · {appearance.footerPhone}
              </p>
              {appearance.businessHours && (
                <p className="mt-1.5 text-xs text-[#686865]">{appearance.businessHours}</p>
              )}
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-medium text-[#111111]">Gestión de tienda</p>
              <ul className="mt-3 space-y-2.5 text-xs text-[#686865]">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('inventory')}
                    className="transition-colors hover:text-[#111111]"
                  >
                    Panel de inventario
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('video')}
                    className="transition-colors hover:text-[#111111]"
                  >
                    Estudio de video de prendas
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('appearance')}
                    className="transition-colors hover:text-[#111111]"
                  >
                    Editar fotos y portada
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('seo')}
                    className="transition-colors hover:text-[#111111]"
                  >
                    Centro SEO y plataformas
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-medium text-[#111111]">Plataformas y contacto</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#686865]">
                {seo.instagramUrl && (
                  <a
                    href={seo.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#111111]"
                  >
                    Instagram
                  </a>
                )}
                {seo.tiktokUrl && (
                  <a
                    href={seo.tiktokUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#111111]"
                  >
                    TikTok
                  </a>
                )}
                {seo.pinterestUrl && (
                  <a
                    href={seo.pinterestUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#111111]"
                  >
                    Pinterest
                  </a>
                )}
                {seo.facebookUrl && (
                  <a
                    href={seo.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#111111]"
                  >
                    Facebook
                  </a>
                )}
              </div>
              <p className="mt-4 text-xs text-[#686865]">{appearance.footerEmail}</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col justify-between gap-3 border-t border-[#E6E6E2] pt-6 text-xs text-[#686865] sm:flex-row">
            <span>
              © {new Date().getFullYear()} {appearance.brandName}. Todos los derechos reservados.
            </span>
            <span>SEO multiplataforma · Schema.org · OpenGraph</span>
          </div>
        </div>
      </footer>

      {/* Direct Floating WhatsApp Chat Button */}
      {appearance.whatsappNumber.replace(/\D/g, '') && (
        <a
          href={`https://wa.me/${appearance.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
            `Hola ${appearance.brandName}, me gustaría hacer una consulta sobre vuestras prendas.`
          )}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Hablar por WhatsApp al ${appearance.footerPhone}`}
          className="fixed bottom-5 right-5 z-30 inline-flex h-12 items-center gap-2.5 bg-[#111111] px-5 text-xs font-medium text-white shadow-lg transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#25D366] hover:text-[#111111] whitespace-nowrap"
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span>WhatsApp</span>
        </a>
      )}
    </main>
  );
}
