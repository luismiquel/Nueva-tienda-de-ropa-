import {
  ArrowLeft,
  ArrowRight,
  Film,
  Link as LinkIcon,
  Minus,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FASHION_COLOR_CATALOG } from '../../data/initialStore';
import { detectMediaKindFromUrl, storeUploadedFile } from '../../lib/mediaStorage';
import type {
  Garment,
  GarmentCategory,
  GarmentColor,
  GarmentSize,
  GarmentStatus,
  MediaAsset,
  SizeStock,
} from '../../types/store';

interface GarmentEditorModalProps {
  isOpen: boolean;
  garment: Garment | null;
  onClose: () => void;
  onSave: (garment: Garment) => void;
  onOpenVideoStudioWithGarment?: (garment: Garment) => void;
}

const DEFAULT_SIZES: SizeStock[] = [
  { size: 'XS', stock: 2 },
  { size: 'S', stock: 4 },
  { size: 'M', stock: 6 },
  { size: 'L', stock: 4 },
  { size: 'XL', stock: 2 },
];

const CATEGORIES: GarmentCategory[] = [
  'Vestidos',
  'Abrigos y Chaquetas',
  'Conjuntos y Blusas',
  'Punto y Faldas',
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function GarmentEditorModal({
  isOpen,
  garment,
  onClose,
  onSave,
  onOpenVideoStudioWithGarment,
}: GarmentEditorModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('Vestidos');
  const [price, setPrice] = useState('89');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [description, setDescription] = useState('');
  const [detailsText, setDetailsText] = useState('');
  const [composition, setComposition] = useState('');
  const [care, setCare] = useState('');
  const [colors, setColors] = useState<GarmentColor[]>([
    { name: 'Negro', hex: '#171717' },
    { name: 'Marfil', hex: '#EFECE3' },
  ]);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#7C6A4C');
  const [sizes, setSizes] = useState<SizeStock[]>(DEFAULT_SIZES);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [featured, setFeatured] = useState(true);
  const [status, setStatus] = useState<GarmentStatus>('published');
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setUrlInput('');
    setNewColorName('');
    if (garment) {
      setName(garment.name);
      setSku(garment.sku);
      setCategory(garment.category);
      setPrice(String(garment.price));
      setCompareAtPrice(garment.compareAtPrice ? String(garment.compareAtPrice) : '');
      setDescription(garment.description);
      setDetailsText(garment.details.join('\n'));
      setComposition(garment.composition);
      setCare(garment.care);
      setColors(garment.colors.map((c) => ({ ...c })));
      setSizes(garment.sizes.map((s) => ({ ...s })));
      setMedia(garment.media.map((m) => ({ ...m })));
      setFeatured(garment.featured);
      setStatus(garment.status);
    } else {
      const randomSku = `VB-${Math.floor(100 + Math.random() * 900)}`;
      setName('');
      setSku(randomSku);
      setCategory('Vestidos');
      setPrice('89');
      setCompareAtPrice('');
      setDescription('');
      setDetailsText(
        'Corte favorecedor y tejido fluido\nDisponible para envío inmediato 24–48 h'
      );
      setComposition('Tejido seleccionado de alta calidad.');
      setCare('Lavar en programa delicado a 30 °C.');
      setColors([
        { name: 'Obsidiana', hex: '#171717' },
        { name: 'Arena', hex: '#D8CEBC' },
      ]);
      setSizes(DEFAULT_SIZES.map((s) => ({ ...s })));
      setMedia([]);
      setFeatured(true);
      setStatus('published');
    }
  }, [isOpen, garment]);

  if (!isOpen) return null;

  const totalStock = sizes.reduce((sum, s) => sum + s.stock, 0);

  const handleSizeStockChange = (size: GarmentSize, nextValue: number) => {
    setSizes((prev) =>
      prev.map((row) => (row.size === size ? { ...row, stock: Math.max(0, nextValue) } : row))
    );
  };

  const handleAddColor = () => {
    const trimmed = newColorName.trim();
    if (!trimmed) return;
    setColors((prev) => {
      if (prev.length >= 12) return prev;
      if (prev.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) return prev;
      return [...prev, { name: trimmed, hex: newColorHex }];
    });
    setNewColorName('');
  };

  const handleTogglePresetColor = (preset: GarmentColor) => {
    setColors((prev) => {
      const idx = prev.findIndex((c) => c.name.toLowerCase() === preset.name.toLowerCase());
      if (idx >= 0) {
        return prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (prev.length >= 12) return prev;
      return [...prev, preset];
    });
  };

  const handleRemoveColor = (index: number) => {
    setColors((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded: MediaAsset[] = [];
      for (const file of Array.from(files)) {
        const asset = await storeUploadedFile(file, name.trim() || file.name);
        uploaded.push(asset);
      }
      setMedia((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron subir los archivos.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const kind = detectMediaKindFromUrl(trimmed);
    setMedia((prev) => [
      ...prev,
      {
        id: `url_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: kind,
        url: trimmed,
        alt: name.trim() || 'Prenda Vera Atelier',
        createdAt: new Date().toISOString(),
      },
    ]);
    setUrlInput('');
  };

  const moveMedia = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= media.length) return;
    setMedia((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeMedia = (id: string) => {
    setMedia((prev) => prev.filter((m) => m.id !== id));
  };

  const buildGarmentPayload = (): Garment => {
    const parsedPrice = Math.max(1, Number(price) || 0);
    const parsedCompare = compareAtPrice.trim() ? Number(compareAtPrice) : undefined;
    const parsedDetails = detailsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    return {
      id: garment?.id ?? `g-${Date.now()}`,
      sku: sku.trim() || `VB-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      slug: slugify(name.trim() || sku.trim()),
      category,
      price: parsedPrice,
      compareAtPrice:
        parsedCompare && parsedCompare > parsedPrice ? parsedCompare : undefined,
      description:
        description.trim() || 'Prenda de colección de temporada lista para envío.',
      details:
        parsedDetails.length > 0
          ? parsedDetails
          : ['Corte actual de temporada', 'Disponible en boutique y tienda online'],
      composition: composition.trim() || 'Tejido natural seleccionado.',
      care: care.trim() || 'Seguir indicaciones de la etiqueta interior.',
      colors: colors.length > 0 ? colors : [{ name: 'Único', hex: '#8E8B82' }],
      sizes,
      media,
      featured,
      status,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Introduce el nombre de la prenda.');
      return;
    }
    const payload = buildGarmentPayload();
    onSave(payload);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111111]/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex h-full w-full max-w-2xl flex-col border-l border-[#E6E6E2] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E6E2] px-6 py-5">
          <div>
            <p className="text-xs text-[#686865]">Gestión de catálogo</p>
            <h2 className="mt-0.5 font-editorial text-2xl font-medium text-[#111111]">
              {garment ? 'Editar prenda' : 'Añadir nueva prenda'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor"
            className="flex h-10 w-10 items-center justify-center text-[#686865] hover:bg-[#F7F7F5] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
            {/* Media Gallery Section */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#111111]">
                    Fotos y videos de la prenda
                  </h3>
                  <p className="mt-0.5 text-xs text-[#686865]">
                    El primer elemento es la portada. Sube múltiples fotos y videos MP4/WebM.
                  </p>
                </div>
                {garment && onOpenVideoStudioWithGarment && (
                  <button
                    type="button"
                    onClick={() => {
                      const saved = buildGarmentPayload();
                      if (saved.name) onSave(saved);
                      onClose();
                      onOpenVideoStudioWithGarment(saved);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 border border-[#E6E6E2] bg-[#F7F7F5] px-3 text-xs font-medium text-[#111111] hover:border-[#111111] whitespace-nowrap"
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>Crear video con estas fotos</span>
                  </button>
                )}
              </div>

              {media.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {media.map((asset, idx) => (
                    <div
                      key={asset.id}
                      className="border border-[#E6E6E2] bg-[#F7F7F5] p-1.5"
                    >
                      <div className="relative aspect-[3/4] overflow-hidden bg-[#ECECE8]">
                        {asset.type === 'video' ? (
                          <video
                            src={asset.url}
                            muted
                            loop
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={asset.url}
                            alt={asset.alt}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        )}
                        {asset.type === 'video' && (
                          <div className="absolute left-1.5 top-1.5 flex items-center gap-1 bg-[#111111]/80 px-1.5 py-0.5 text-[10px] text-white">
                            <Play className="h-2.5 w-2.5" />
                            <span>Video</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#686865]">
                        <span>{idx === 0 ? 'Portada' : `#${idx + 1}`}</span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveMedia(idx, -1)}
                            aria-label="Mover a la izquierda"
                            className="p-1 text-[#111111] disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === media.length - 1}
                            onClick={() => moveMedia(idx, 1)}
                            aria-label="Mover a la derecha"
                            className="p-1 text-[#111111] disabled:opacity-30"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeMedia(asset.id)}
                            aria-label="Eliminar medio"
                            className="p-1 text-red-700"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) => void handleUploadFiles(e.target.files)}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-10 items-center justify-center gap-2 border border-[#111111] bg-white px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white disabled:opacity-50 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Subiendo...' : 'Subir fotos o videos'}</span>
                </button>

                <div className="flex flex-1 gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#686865]" />
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="Pegar URL de foto o video..."
                      className="h-10 w-full border border-[#E6E6E2] pl-8 pr-3 text-xs focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddUrl}
                    className="h-10 border border-[#E6E6E2] px-3.5 text-xs font-medium text-[#111111] hover:border-[#111111] whitespace-nowrap"
                  >
                    Añadir
                  </button>
                </div>
              </div>
            </section>

            {/* General Info */}
            <section className="space-y-4 border-t border-[#E6E6E2] pt-6">
              <h3 className="text-sm font-semibold text-[#111111]">Datos de la prenda</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#111111]">Nombre</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Abrigo Cruzado Lana Grafito"
                    className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111]">Referencia SKU</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 font-mono text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#111111]">Categoría</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                    className="mt-1.5 w-full border border-[#E6E6E2] bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111]">Precio (€)</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111]">
                    Precio anterior (opcional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    placeholder="—"
                    className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              {/* Visual Color Swatches Manager */}
              <div className="space-y-3 border border-[var(--brand-tint-border)] bg-[var(--brand-tint)]/45 p-4">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-[#171216]">
                    Colores disponibles en esta prenda
                  </label>
                  <span className="font-mono text-[11px] tabular-nums text-[#5C5158]">
                    {colors.length} / 12 tonos
                  </span>
                </div>

                {/* Selected Colors */}
                <div className="flex flex-wrap items-center gap-2">
                  {colors.map((c, idx) => (
                    <div
                      key={`${c.name}-${idx}`}
                      className="inline-flex items-center gap-2 border border-[var(--brand-tint-border)] bg-white px-2.5 py-1.5 text-xs"
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="font-medium text-[#171216]">{c.name}</span>
                      {colors.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveColor(idx)}
                          aria-label={`Quitar color ${c.name}`}
                          className="text-[#5C5158] hover:text-red-700"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* 1-Click Quick Fashion Palette */}
                <div>
                  <p className="text-[11px] font-medium text-[#5C5158]">
                    Paleta rápida (pulsa cualquier color para añadirlo o quitarlo):
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {FASHION_COLOR_CATALOG.map((preset) => {
                      const active = colors.some(
                        (c) => c.name.toLowerCase() === preset.name.toLowerCase()
                      );
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleTogglePresetColor(preset)}
                          title={preset.name}
                          className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[11px] transition-colors ${
                            active
                              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] font-medium text-white'
                              : 'border-[#E6E6E2] bg-white text-[#171216] hover:border-[var(--brand-primary)]'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Color Picker */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    aria-label="Elegir tono personalizado"
                    className="h-9 w-11 cursor-pointer border border-[#E6E6E2] bg-white p-0.5"
                  />
                  <input
                    type="text"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddColor();
                      }
                    }}
                    placeholder="Otro tono personalizado (ej. Turquesa, Dorado...)"
                    className="h-9 flex-1 border border-[#E6E6E2] bg-white px-3 text-xs focus:border-[var(--brand-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={colors.length >= 12}
                    onClick={handleAddColor}
                    className="h-9 bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 whitespace-nowrap"
                  >
                    Añadir tono
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#111111]">Estado en tienda</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as GarmentStatus)}
                    className="mt-1.5 w-full border border-[#E6E6E2] bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                  >
                    <option value="published">Publicado (visible en catálogo)</option>
                    <option value="draft">Borrador (oculto al público)</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#111111]">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="h-4 w-4 accent-[#111111]"
                    />
                    <span>Mostrar como prenda destacada</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111111]">Descripción</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe corte, caída, ocasión de uso y detalles clave..."
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111111]">
                  Detalles de la prenda (uno por línea)
                </label>
                <textarea
                  rows={3}
                  value={detailsText}
                  onChange={(e) => setDetailsText(e.target.value)}
                  className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-xs leading-relaxed focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#111111]">Composición</label>
                  <input
                    type="text"
                    value={composition}
                    onChange={(e) => setComposition(e.target.value)}
                    className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111]">Cuidado</label>
                  <input
                    type="text"
                    value={care}
                    onChange={(e) => setCare(e.target.value)}
                    className="mt-1.5 w-full border border-[#E6E6E2] px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Stock Matrix by Size */}
            <section className="border-t border-[#E6E6E2] pt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#111111]">Inventario por talla</h3>
                <span className="font-mono text-xs tabular-nums text-[#686865]">
                  Total: {totalStock} unidades
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {sizes.map((row) => (
                  <div key={row.size} className="border border-[#E6E6E2] bg-[#FAFAF8] p-3">
                    <div className="text-center text-xs font-semibold text-[#111111]">
                      Talla {row.size}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => handleSizeStockChange(row.size, row.stock - 1)}
                        aria-label={`Restar stock talla ${row.size}`}
                        className="flex h-8 w-8 items-center justify-center border border-[#E6E6E2] bg-white hover:border-[#111111]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={row.stock}
                        onChange={(e) =>
                          handleSizeStockChange(row.size, parseInt(e.target.value, 10) || 0)
                        }
                        className="h-8 w-10 border border-[#E6E6E2] bg-white text-center font-mono text-xs tabular-nums focus:border-[#111111] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSizeStockChange(row.size, row.stock + 1)}
                        aria-label={`Sumar stock talla ${row.size}`}
                        className="flex h-8 w-8 items-center justify-center border border-[#E6E6E2] bg-white hover:border-[#111111]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {error && (
              <p className="text-xs font-medium text-red-700" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E6E6E2] bg-white px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 border border-[#E6E6E2] px-5 text-xs font-medium text-[#111111] hover:border-[#111111]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-11 bg-[#111111] px-6 text-xs font-medium text-white hover:bg-[#2A2A28]"
            >
              {garment ? 'Guardar cambios' : 'Publicar prenda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
