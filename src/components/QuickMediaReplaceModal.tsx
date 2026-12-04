import { Film, Link as LinkIcon, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { detectMediaKindFromUrl, storeUploadedFile } from '../lib/mediaStorage';
import type { MediaAsset } from '../types/store';

interface QuickMediaReplaceModalProps {
  isOpen: boolean;
  slotTitle: string;
  currentMedia?: MediaAsset;
  onClose: () => void;
  onSaveMedia: (media: MediaAsset) => void;
  onOpenVideoStudio?: () => void;
}

export function QuickMediaReplaceModal({
  isOpen,
  slotTitle,
  currentMedia,
  onClose,
  onSaveMedia,
  onOpenVideoStudio,
}: QuickMediaReplaceModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [altInput, setAltInput] = useState(currentMedia?.alt ?? slotTitle);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    setError(null);
    setUploading(true);
    try {
      const asset = await storeUploadedFile(file, altInput || slotTitle);
      onSaveMedia(asset);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el archivo.');
    } finally {
      setUploading(false);
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError('Introduce una URL válida de imagen o video.');
      return;
    }
    const kind = detectMediaKindFromUrl(trimmed);
    onSaveMedia({
      id: `url_${Date.now()}`,
      type: kind,
      url: trimmed,
      alt: altInput.trim() || slotTitle,
      createdAt: new Date().toISOString(),
    });
    setUrlInput('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg border border-[#E6E6E2] bg-white p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E6E2] pb-4">
          <div>
            <p className="text-xs text-[#686865]">Edición directa de medios</p>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
              {slotTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="flex h-10 w-10 items-center justify-center text-[#686865] transition-colors hover:bg-[#F7F7F5] hover:text-[#111111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <label className="block text-xs font-medium text-[#111111]">
              Texto alternativo (SEO)
            </label>
            <input
              type="text"
              value={altInput}
              onChange={(e) => setAltInput(e.target.value)}
              placeholder="Describe la foto o el video para buscadores"
              className="mt-1.5 w-full border border-[#E6E6E2] bg-white px-3.5 py-2.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            className={`border border-dashed p-6 text-center transition-colors ${
              dragActive
                ? 'border-[#111111] bg-[#F7F7F5]'
                : 'border-[#D4D4CE] bg-[#FAFAF8]'
            }`}
          >
            <Upload className="mx-auto h-6 w-6 text-[#686865]" />
            <p className="mt-3 text-sm font-medium text-[#111111]">
              Arrastra una foto o video desde tu dispositivo
            </p>
            <p className="mt-1 text-xs text-[#686865]">
              JPG, PNG, WebP, MP4, WebM o MOV · Guardado inmediato en la web
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex h-10 items-center justify-center bg-[#111111] px-5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A28] disabled:opacity-50 whitespace-nowrap"
            >
              {uploading ? 'Subiendo archivo...' : 'Seleccionar foto o video'}
            </button>
          </div>

          <form onSubmit={handleUrlSubmit} className="space-y-2.5 border-t border-[#E6E6E2] pt-5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-[#111111]">
              <LinkIcon className="h-3.5 w-3.5 text-[#686865]" />
              <span>O pegar URL directa de imagen o video</span>
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://.../prenda.jpg o video.mp4"
                className="flex-1 border border-[#E6E6E2] px-3.5 py-2 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 border border-[#111111] px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap shrink-0"
              >
                Aplicar URL
              </button>
            </div>
          </form>

          {onOpenVideoStudio && (
            <div className="flex items-center justify-between gap-4 border-t border-[#E6E6E2] pt-5">
              <div className="text-xs text-[#686865]">
                ¿Quieres crear un video animado con tus fotos de prendas?
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVideoStudio();
                }}
                className="inline-flex h-10 items-center gap-2 border border-[#E6E6E2] bg-[#F7F7F5] px-4 text-xs font-medium text-[#111111] transition-colors hover:border-[#111111] whitespace-nowrap shrink-0"
              >
                <Film className="h-3.5 w-3.5" />
                <span>Abrir Estudio de Video</span>
              </button>
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-red-700" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
