import {
  ArrowRight,
  Check,
  ChevronDown,
  Film,
  Heart,
  MessageCircle,
  Play,
  Ruler,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatCurrency, getTotalStock } from '../data/initialStore';
import type { Garment, GarmentSize, SeoConfig } from '../types/store';
import { MediaFrame } from './MediaFrame';
import { SizeGuideModal } from './SizeGuideModal';

interface ProductDetailModalProps {
  garment: Garment | null;
  nextGarment?: Garment | null;
  currency: SeoConfig['currency'];
  whatsappNumber?: string;
  shippingSummary: string;
  returnPolicySummary: string;
  freeShippingThreshold: number;
  editMode: boolean;
  isWishlisted: boolean;
  onToggleWishlist: (garmentId: string) => void;
  onSelectGarment: (garment: Garment) => void;
  onClose: () => void;
  onAddToCart: (garment: Garment, size: GarmentSize, color: string) => void;
  onQuickReplaceGarmentMedia: (garment: Garment) => void;
  onOpenGarmentInVideoStudio: (garment: Garment) => void;
}

export function ProductDetailModal({
  garment,
  nextGarment,
  currency,
  whatsappNumber,
  shippingSummary,
  returnPolicySummary,
  freeShippingThreshold,
  editMode,
  isWishlisted,
  onToggleWishlist,
  onSelectGarment,
  onClose,
  onAddToCart,
  onQuickReplaceGarmentMedia,
  onOpenGarmentInVideoStudio,
}: ProductDetailModalProps) {
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<GarmentSize>('M');
  const [selectedColor, setSelectedColor] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

  useEffect(() => {
    if (!garment) return;
    setSelectedMediaIdx(0);
    const firstInStock = garment.sizes.find((s) => s.stock > 0);
    setSelectedSize(firstInStock ? firstInStock.size : garment.sizes[0]?.size ?? 'M');
    setSelectedColor(garment.colors[0]?.name ?? 'Único');
    setAddedFeedback(false);
    setCopiedShare(false);
  }, [garment]);

  if (!garment) return null;

  const activeMedia = garment.media[selectedMediaIdx] ?? garment.media[0];
  const selectedSizeEntry = garment.sizes.find((s) => s.size === selectedSize);
  const selectedSizeStock = selectedSizeEntry?.stock ?? 0;
  const totalStock = getTotalStock(garment);
  const mediaCount = Math.max(1, garment.media.length);

  const handleAdd = () => {
    if (selectedSizeStock <= 0) return;
    onAddToCart(garment, selectedSize, selectedColor);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#prenda-${garment.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      setCopiedShare(false);
    }
  };

  const cleanWhatsapp = (whatsappNumber ?? '').replace(/\D/g, '');
  const whatsappHref = cleanWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
        `Hola, me interesa la prenda "${garment.name}" (${garment.sku}) en talla ${selectedSize} y color ${selectedColor}.`
      )}`
    : null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/60 p-4 sm:p-6 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-garment-title"
          className="relative grid max-h-[92vh] w-full max-w-5xl grid-cols-1 overflow-y-auto border border-[#E6E6E2] bg-white lg:grid-cols-12"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de prenda"
            className="absolute right-4 top-4 z-30 flex h-10 w-10 items-center justify-center bg-white/90 text-[#111111] transition-colors hover:bg-[#F7F7F5]"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Left: Interactive Photo & Video Gallery */}
          <div className="bg-[var(--brand-tint)] p-4 sm:p-6 lg:col-span-7">
            <MediaFrame
              media={activeMedia}
              aspectClassName="aspect-[3/4]"
              altFallback={garment.name}
              autoPlayVideo
              showVideoControls={activeMedia?.type === 'video'}
              editMode={editMode}
              editLabel="Cambiar portada"
              onEditClick={() => onQuickReplaceGarmentMedia(garment)}
            />

            {garment.media.length > 1 && (
              <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                {garment.media.map((asset, index) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => setSelectedMediaIdx(index)}
                    className={`relative h-20 w-16 shrink-0 overflow-hidden border-2 transition-colors ${
                      index === selectedMediaIdx
                        ? 'border-[var(--brand-primary)]'
                        : 'border-[var(--brand-tint-border)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    {asset.type === 'video' ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#111111] text-white">
                        <Play className="h-4 w-4" />
                        <span className="mt-1 text-[10px]">Video</span>
                      </div>
                    ) : (
                      <img
                        src={asset.url}
                        alt={asset.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}

            {editMode && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E6E6E2] pt-4">
                <button
                  type="button"
                  onClick={() => onQuickReplaceGarmentMedia(garment)}
                  className="inline-flex h-10 items-center gap-2 border border-[#111111] bg-white px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Cambiar foto o video</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenGarmentInVideoStudio(garment);
                  }}
                  className="inline-flex h-10 items-center gap-2 border border-[#E6E6E2] bg-white px-4 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] whitespace-nowrap"
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>Crear video de esta prenda</span>
                </button>
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-4 pr-10 text-xs text-[#686865]">
                <div className="flex items-center gap-2">
                  <span>{garment.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{garment.sku}</span>
                </div>
                <span className="font-mono tabular-nums">
                  {String(selectedMediaIdx + 1).padStart(2, '0')} /{' '}
                  {String(mediaCount).padStart(2, '0')}
                </span>
              </div>

              <h2
                id="pdp-garment-title"
                className="mt-3 font-editorial text-3xl font-medium leading-tight text-[#111111]"
              >
                {garment.name}
              </h2>

              <div className="mt-3 flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xl font-medium tabular-nums text-[#111111]">
                    {formatCurrency(garment.price, currency)}
                  </span>
                  {garment.compareAtPrice && garment.compareAtPrice > garment.price && (
                    <span className="font-mono text-sm tabular-nums text-[#686865] line-through">
                      {formatCurrency(garment.compareAtPrice, currency)}
                    </span>
                  )}
                </div>
                <span className={`text-xs ${totalStock > 0 ? 'text-[#686865]' : 'text-red-700'}`}>
                  {totalStock > 0 ? `${totalStock} ud. en stock` : 'Agotado'}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#454542]">{garment.description}</p>

              {/* Visual Color Swatches */}
              <div className="mt-6 border-t border-[#E6E6E2] pt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111111]">Color</span>
                  <span className="text-[#686865]">{selectedColor}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {garment.colors.map((color) => {
                    const active = selectedColor === color.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setSelectedColor(color.name)}
                        aria-label={`Seleccionar color ${color.name}`}
                        title={color.name}
                        className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
                          active
                            ? 'border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)] ring-offset-2'
                            : 'border-[#D4C5CD] hover:border-[var(--brand-primary)]'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Size selector with live stock per size + Size Guide */}
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111111]">
                    Talla{' '}
                    <span className="font-normal text-[#686865]">
                      ({selectedSizeStock > 0 ? `${selectedSizeStock} disp.` : 'Sin stock'})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#686865] underline underline-offset-4 transition-colors hover:text-[#111111]"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    <span>Guía de tallas</span>
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {garment.sizes.map((row) => {
                    const soldOut = row.stock <= 0;
                    const active = selectedSize === row.size;
                    return (
                      <button
                        key={row.size}
                        type="button"
                        disabled={soldOut}
                        onClick={() => setSelectedSize(row.size)}
                        className={`flex h-11 items-center justify-center border text-xs font-medium transition-colors ${
                          soldOut
                            ? 'cursor-not-allowed border-[#E6E6E2] bg-[#F7F7F5] text-[#A3A39E] line-through'
                            : active
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                              : 'border-[var(--brand-tint-border)] bg-white text-[#171216] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
                        }`}
                      >
                        {row.size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA + Wishlist + Share */}
              <div className="mt-7 flex gap-2.5">
                <button
                  type="button"
                  disabled={selectedSizeStock <= 0}
                  onClick={handleAdd}
                  className="flex h-12 flex-1 items-center justify-center gap-2 bg-[var(--brand-primary)] px-5 text-xs font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:bg-[#B8B0B5] whitespace-nowrap"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Añadido a la bolsa</span>
                    </>
                  ) : selectedSizeStock > 0 ? (
                    <span>Añadir · {formatCurrency(garment.price, currency)}</span>
                  ) : (
                    <span>Talla agotada</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(garment.id)}
                  aria-label={isWishlisted ? 'Quitar de guardados' : 'Guardar prenda'}
                  className={`flex h-12 w-12 shrink-0 items-center justify-center border transition-colors ${
                    isWishlisted
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                      : 'border-[var(--brand-tint-border)] text-[#171216] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  aria-label="Copiar enlace de la prenda"
                  className="flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--brand-tint-border)] text-[#171216] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                >
                  {copiedShare ? <Check className="h-4 w-4 text-[var(--brand-primary)]" /> : <Share2 className="h-4 w-4" />}
                </button>
              </div>

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 flex h-11 w-full items-center justify-center gap-2 bg-[#15803D] text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Consultar disponibilidad por WhatsApp</span>
                </a>
              )}

              {/* Editorial Accordions */}
              <div className="mt-6 divide-y divide-[#E6E6E2] border-y border-[#E6E6E2] text-xs">
                <details open className="group py-3.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-[#111111]">
                    <span>Detalles de la prenda</span>
                    <ChevronDown className="h-4 w-4 text-[#686865] transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="mt-3 space-y-1.5 pl-4 text-[#686865] list-disc">
                    {garment.details.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </details>

                <details className="group py-3.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-[#111111]">
                    <span>Composición y cuidado</span>
                    <ChevronDown className="h-4 w-4 text-[#686865] transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="mt-3 space-y-2 leading-relaxed text-[#686865]">
                    <p>{garment.composition}</p>
                    <p>{garment.care}</p>
                  </div>
                </details>

                <details className="group py-3.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-[#111111]">
                    <span>Envíos y devoluciones</span>
                    <ChevronDown className="h-4 w-4 text-[#686865] transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 leading-relaxed text-[#686865]">
                    {shippingSummary}
                    {freeShippingThreshold > 0
                      ? ` gratuito a partir de ${formatCurrency(freeShippingThreshold, currency)}. `
                      : '. '}
                    {returnPolicySummary}
                  </p>
                </details>
              </div>
            </div>

            {/* Next Piece Navigation */}
            {nextGarment && nextGarment.id !== garment.id && (
              <div className="mt-6 flex items-center justify-between border-t border-[#E6E6E2] pt-4 text-xs">
                <span className="text-[#686865]">También puede gustarte</span>
                <button
                  type="button"
                  onClick={() => onSelectGarment(nextGarment)}
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
                >
                  <span>{nextGarment.name}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <SizeGuideModal isOpen={isSizeGuideOpen} onClose={() => setIsSizeGuideOpen(false)} />
    </>
  );
}
