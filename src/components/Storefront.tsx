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
import { PWAInstallButton } from './PWAInstallButton';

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
    <main id="inicio" className="bg-white text-[#171216]">
      {/* Section 1: Vivid Editorial Hero Campaign */}
      <section className="bg-brand-silk pt-6 pb-8 sm:pt-9 sm:pb-12 border-b border-[var(--brand-tint-border)]">
        <div className="mx-auto max-w-[1380px] px-6 lg:px-10">
          <div className="relative min-h-[64vh] w-full overflow-hidden border border-[var(--brand-tint-border)] bg-[var(--brand-dark)] shadow-[0_22px_50px_-24px_var(--brand-glow)] lg:min-h-[76vh]">
            <MediaFrame
              media={appearance.heroMedia}
              aspectClassName="h-[64vh] lg:h-[76vh] w-full"
              altFallback={appearance.brandName}
              autoPlayVideo
              priority
              editMode={editMode}
              editLabel="Cambiar foto o video de portada"
              onEditClick={onQuickEditHero}
            />

            <div
              aria-hidden="true"
              className="hero-brand-scrim pointer-events-none absolute inset-0"
            />

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-6 pb-10 pt-24 sm:px-10 sm:pb-14 lg:px-14">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto max-w-2xl"
              >
                <p className="text-xs font-semibold tracking-[0.08em] text-[var(--brand-light-accent)]">
                  {appearance.heroEyebrow}
                </p>
                <h1
                  className="mt-3 font-editorial font-medium leading-[1.03] text-white"
                  style={{ fontSize: 'clamp(2.35rem, 4.6vw, 4.25rem)' }}
                >
                  {appearance.heroHeadline}
                  {appearance.heroHeadlineItalic && (
                    <>
                      <br />
                      <em className="font-normal italic text-[var(--brand-light-accent)]">
                        {appearance.heroHeadlineItalic}
                      </em>
                    </>
                  )}
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/92 sm:text-base">
                  {appearance.heroSubheadline}
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={scrollToCollection}
                    className="btn-brand-gradient inline-flex h-12 items-center gap-2.5 px-7 text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <span>{appearance.heroCtaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <PWAInstallButton brandName={appearance.brandName} variant="hero" />
                  <a
                    href="#lookbook"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('lookbook')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="border-b-2 border-[var(--brand-light-accent)] pb-1 text-xs font-semibold text-white transition-colors hover:border-white whitespace-nowrap shrink-0"
                  >
                    Ver lookbook en movimiento
                  </a>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Colección & Catálogo Interactivo */}
      <section
        id="coleccion"
        className="mx-auto max-w-[1380px] px-6 py-16 sm:py-24 lg:px-10"
      >
        <div className="flex flex-col gap-6 border-b border-[var(--brand-tint-border)] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--brand-primary)]">
              Catálogo disponible · {publishedGarments.length} prendas · {appearance.shippingSummary}
            </p>
            <h2 className="mt-2 font-editorial text-4xl font-medium text-[#171216]">
              Colección <em className="font-normal italic text-brand-gradient">de temporada</em>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand-primary)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar prenda o SKU..."
                aria-label="Buscar prendas en el catálogo"
                className="h-10 w-52 border border-[var(--brand-tint-border)] bg-white pl-9 pr-3 text-xs text-[#171216] placeholder:text-[#8E7F87] focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar prendas"
              className="h-10 border border-[var(--brand-tint-border)] bg-white px-3 text-xs text-[#171216] focus:border-[var(--brand-primary)] focus:outline-none"
            >
              <option value="featured">Orden: Destacados</option>
              <option value="video_first">Con video primero</option>
              <option value="price_asc">Precio: menor a mayor</option>
              <option value="price_desc">Precio: mayor a menor</option>
            </select>

            <button
              type="button"
              onClick={onToggleEditMode}
              className={`inline-flex h-10 items-center gap-2 border px-4 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                editMode
                  ? 'btn-brand-gradient border-transparent'
                  : 'border-[var(--brand-tint-border)] bg-[var(--brand-tint)] text-[#171216] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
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
            className="bg-brand-silk flex flex-wrap items-center gap-1.5 border border-[var(--brand-tint-border)] p-1.5"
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
                  className={`h-9 px-4 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'btn-brand-gradient'
                      : 'text-[#52464D] hover:bg-white/80 hover:text-[var(--brand-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {quickAddedNotice ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-primary)]">
              <Check className="h-3.5 w-3.5" />
              <span>{quickAddedNotice}</span>
            </p>
          ) : editMode ? (
            <p className="text-xs font-medium text-[var(--brand-primary)]">
              Modo edición visual activo: haz clic en cualquier foto o video para reemplazarlo al instante.
            </p>
          ) : null}
        </div>

        {/* Uniform Editorial Product Grid */}
        {filteredGarments.length === 0 ? (
          <div className="mt-12 border border-[var(--brand-tint-border)] bg-[var(--brand-tint)] px-6 py-16 text-center">
            <p className="font-editorial text-2xl text-[#171216]">
              {activeCategory === 'Guardados'
                ? 'Todavía no has guardado ninguna prenda'
                : 'No encontramos prendas con ese filtro'}
            </p>
            <p className="mt-2 text-xs text-[#5C5158]">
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
              className="mt-5 h-10 bg-[var(--brand-primary)] px-5 text-xs font-medium text-white hover:bg-[var(--brand-primary-hover)]"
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
              const isDiscounted =
                Boolean(garment.compareAtPrice) && (garment.compareAtPrice ?? 0) > garment.price;

              return (
                <article
                  key={garment.id}
                  id={`prenda-${garment.slug}`}
                  onMouseEnter={() => setHoveredId(garment.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectGarment(garment)}
                  className="group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="card-brand-hover relative overflow-hidden border border-[var(--brand-tint-border)]/70 bg-[var(--brand-tint)]/40 group-hover:border-[var(--brand-primary)]">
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
                        className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center transition-all ${
                          isWishlisted
                            ? 'btn-brand-gradient'
                            : 'bg-white/92 text-[#171216] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-[var(--brand-primary)]'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                      </button>
                    )}

                    {/* Quick-Add Size Bar on Hover */}
                    {!editMode && availableSizes.length > 0 && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 translate-y-2 border-t border-[var(--brand-tint-border)] bg-white/96 px-3 py-2.5 opacity-0 backdrop-blur-xs transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
                        <p className="text-[10px] font-semibold text-[var(--brand-primary)]">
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
                                className={`h-8 flex-1 border text-[11px] font-semibold transition-colors ${
                                  disabled
                                    ? 'cursor-not-allowed border-[#E6E6E2] text-[#B8B8B2] line-through'
                                    : 'border-[var(--brand-tint-border)] bg-[var(--brand-tint)]/45 text-[#171216] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white'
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
                    <div className="flex items-center gap-1.5 text-[11px] text-[#5C5158]">
                      <span>{garment.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {totalStock > 0 ? `${availableSizes.length} tallas` : 'Agotado'}
                      </span>
                      {hasVideo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--brand-primary)]">Video</span>
                        </>
                      )}
                    </div>

                    <div className="mt-1.5 flex items-baseline justify-between gap-3">
                      <h3 className="text-[15px] font-medium text-[#171216] transition-colors group-hover:text-[var(--brand-primary)]">
                        {garment.name}
                      </h3>
                      <div className="flex items-baseline gap-2 shrink-0">
                        {isDiscounted && garment.compareAtPrice && (
                          <span className="font-mono text-xs tabular-nums text-[#8E7F87] line-through">
                            {formatCurrency(garment.compareAtPrice, seo.currency)}
                          </span>
                        )}
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            isDiscounted ? 'text-[var(--brand-primary)]' : 'text-[#171216]'
                          }`}
                        >
                          {formatCurrency(garment.price, seo.currency)}
                        </span>
                      </div>
                    </div>

                    {/* Visual Color Swatches */}
                    {garment.colors.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {garment.colors.map((color) => (
                          <span
                            key={color.name}
                            title={color.name}
                            className="h-4 w-4 rounded-full border border-[#D4C5CD] shadow-2xs"
                            style={{ backgroundColor: color.hex }}
                          />
                        ))}
                        <span className="ml-1 text-[11px] text-[#5C5158]">
                          {garment.colors.length}{' '}
                          {garment.colors.length === 1 ? 'color' : 'colores'}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Lookbook en Movimiento & Boutique */}
      <section
        id="lookbook"
        className="bg-brand-editorial-band border-t border-[var(--brand-tint-border)]"
      >
        <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-stretch gap-10 px-6 py-16 sm:py-24 lg:grid-cols-12 lg:px-10">
          {/* Left: Lookbook Motion Showcase */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs font-semibold text-[var(--brand-primary)]">
                Editorial audiovisual
              </p>
              <h2 className="mt-2 font-editorial text-4xl font-medium text-[#171216]">
                {appearance.lookbookTitle}
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#4C4248]">
                {appearance.lookbookSubtitle}
              </p>
            </div>

            <div className="mt-8 overflow-hidden border border-[var(--brand-tint-border)] bg-white p-2 shadow-sm">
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
                className="btn-brand-gradient inline-flex h-11 items-center gap-2 px-5 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Film className="h-4 w-4" />
                <span>Crear video con tus prendas</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAdminTab('inventory')}
                className="inline-flex h-11 items-center gap-2 border border-[var(--brand-primary)] bg-white px-5 text-xs font-semibold text-[var(--brand-primary)] transition-colors hover:bg-[var(--brand-primary)] hover:text-white whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Gestionar inventario</span>
              </button>
            </div>
          </div>

          {/* Right: Boutique & Direct WhatsApp Advice */}
          <div
            id="boutique"
            className="flex flex-col justify-between border-t border-[var(--brand-tint-border)] pt-10 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0"
          >
            <div className="overflow-hidden border border-[var(--brand-tint-border)] bg-white p-2 shadow-sm">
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
              <p className="text-xs font-semibold text-[var(--brand-primary)]">
                Moda mujer · Atención personal
              </p>
              <h2 className="mt-2 font-editorial text-3xl font-medium text-[#171216] sm:text-4xl">
                {appearance.atelierTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#4C4248]">
                {appearance.atelierCopy}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--brand-tint-border)] pt-5">
                {appearance.whatsappNumber.replace(/\D/g, '') && (
                  <a
                    href={`https://wa.me/${appearance.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Hola ${appearance.brandName}, me gustaría consultar disponibilidad y tallas de vuestra colección.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 bg-[#15803D] px-5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#166534] whitespace-nowrap shrink-0"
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
                <p className="text-xs font-semibold text-[#171216]">
                  Recibe aviso cuando lleguen novedades y reposiciones
                </p>
                {appointmentSubmitted ? (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)]">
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
                      className="h-10 flex-1 border border-[var(--brand-tint-border)] bg-white px-3.5 text-xs focus:border-[var(--brand-primary)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="btn-brand-gradient h-10 px-5 text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Avisarme
                    </button>
                  </div>
                )}
                <p className="mt-3 text-xs text-[#5C5158]">{appearance.atelierDetailNote}</p>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Rich Colored-Dark Editorial Footer */}
      <footer className="bg-[var(--brand-dark)] text-white">
        <div aria-hidden="true" className="h-1 w-full bg-brand-stripe" />
        <div className="mx-auto max-w-[1380px] px-6 py-14 lg:px-10">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-editorial text-2xl font-semibold text-white">
                {appearance.brandName}
              </p>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-white/78">
                {seo.metaDescription}
              </p>
              <p className="mt-4 text-xs text-white/88">
                {appearance.footerAddress} · {appearance.footerPhone}
              </p>
              {appearance.businessHours && (
                <p className="mt-1.5 text-xs text-white/70">{appearance.businessHours}</p>
              )}
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-semibold text-[var(--brand-light-accent)]">Gestión de tienda</p>
              <ul className="mt-3 space-y-2.5 text-xs text-white/75">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('inventory')}
                    className="transition-colors hover:text-white"
                  >
                    Panel de inventario
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('video')}
                    className="transition-colors hover:text-white"
                  >
                    Estudio de video de prendas
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('appearance')}
                    className="transition-colors hover:text-white"
                  >
                    Cambiar colores, fotos y portada
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAdminTab('seo')}
                    className="transition-colors hover:text-white"
                  >
                    Centro SEO y plataformas
                  </button>
                </li>
                <li>
                  <PWAInstallButton brandName={appearance.brandName} variant="footer" />
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-semibold text-[var(--brand-light-accent)]">Plataformas y contacto</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/75">
                {seo.instagramUrl && (
                  <a
                    href={seo.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    Instagram
                  </a>
                )}
                {seo.tiktokUrl && (
                  <a
                    href={seo.tiktokUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    TikTok
                  </a>
                )}
                {seo.pinterestUrl && (
                  <a
                    href={seo.pinterestUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    Pinterest
                  </a>
                )}
                {seo.facebookUrl && (
                  <a
                    href={seo.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    Facebook
                  </a>
                )}
              </div>
              <p className="mt-4 text-xs text-white/75">{appearance.footerEmail}</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col justify-between gap-3 border-t border-white/15 pt-6 text-xs text-white/65 sm:flex-row">
            <span>
              © {new Date().getFullYear()} {appearance.brandName}. Todos los derechos reservados.
            </span>
            <span>SEO multiplataforma · Schema.org · OpenGraph</span>
          </div>
        </div>
      </footer>

      {/* Always-reachable Floating Install App Button (auto-hides once installed) */}
      <PWAInstallButton brandName={appearance.brandName} variant="floating" />

      {/* Vibrant Direct Floating WhatsApp Chat Button */}
      {appearance.whatsappNumber.replace(/\D/g, '') && (
        <a
          href={`https://wa.me/${appearance.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
            `Hola ${appearance.brandName}, me gustaría hacer una consulta sobre vuestras prendas.`
          )}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Hablar por WhatsApp al ${appearance.footerPhone}`}
          className="fixed bottom-5 right-5 z-30 inline-flex h-12 items-center gap-2.5 bg-[#15803D] px-5 text-xs font-semibold text-white shadow-xl transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#166534] whitespace-nowrap"
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span>WhatsApp</span>
        </a>
      )}
    </main>
  );
}
