import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Film,
  Pause,
  Play,
  Plus,
  Upload,
  Video,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatCurrency } from '../../data/initialStore';
import { storeGeneratedVideoBlob, storeUploadedFile } from '../../lib/mediaStorage';
import type { Garment, MediaAsset, SeoConfig } from '../../types/store';

interface VideoStudioProps {
  garments: Garment[];
  brandName: string;
  currency: SeoConfig['currency'];
  initialGarmentId?: string | null;
  onAttachVideoToGarment: (garmentId: string, video: MediaAsset, makePrimary?: boolean) => void;
  onSetHeroVideo: (video: MediaAsset) => void;
  onSetLookbookVideo: (video: MediaAsset) => void;
}

type AspectPreset = '9:16' | '4:5' | '16:9';
type MotionStyle = 'zoom' | 'pan' | 'runway';
type ColorGrade = 'original' | 'warm' | 'noir' | 'editorial';

const ASPECT_DIMENSIONS: Record<
  AspectPreset,
  { width: number; height: number; label: string; hint: string }
> = {
  '9:16': { width: 720, height: 1280, label: '9:16 Vertical', hint: 'Reels, TikTok, Shorts' },
  '4:5': { width: 720, height: 900, label: '4:5 Catálogo', hint: 'Ficha de prenda e Instagram' },
  '16:9': { width: 1280, height: 720, label: '16:9 Portada', hint: 'Hero web y YouTube' },
};

const COLOR_GRADES: Record<ColorGrade, { label: string; filter: string }> = {
  original: { label: 'Estudio', filter: 'none' },
  warm: { label: 'Cine cálido', filter: 'contrast(1.06) sepia(0.14) saturate(1.06)' },
  noir: { label: 'Editorial B&N', filter: 'grayscale(1) contrast(1.14)' },
  editorial: { label: 'Alta moda', filter: 'contrast(1.12) saturate(0.92) brightness(1.02)' },
};

interface SlideSource {
  id: string;
  url: string;
  label: string;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  scale: number,
  offsetXRatio: number,
  offsetYRatio: number,
  alpha: number,
  filterCss: string
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.filter = filterCss;
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = canvasW / canvasH;

  let drawW: number;
  let drawH: number;
  if (imgRatio > canvasRatio) {
    drawH = canvasH * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = canvasW * scale;
    drawH = drawW / imgRatio;
  }

  const dx = (canvasW - drawW) / 2 + offsetXRatio * canvasW;
  const dy = (canvasH - drawH) / 2 + offsetYRatio * canvasH;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

export function VideoStudio({
  garments,
  brandName,
  currency,
  initialGarmentId,
  onAttachVideoToGarment,
  onSetHeroVideo,
  onSetLookbookVideo,
}: VideoStudioProps) {
  const [selectedGarmentId, setSelectedGarmentId] = useState<string>(
    initialGarmentId || garments[0]?.id || ''
  );
  const [customSlides, setCustomSlides] = useState<SlideSource[]>([]);
  const [selectedSlideIds, setSelectedSlideIds] = useState<string[]>([]);
  const [aspect, setAspect] = useState<AspectPreset>('4:5');
  const [motionStyle, setMotionStyle] = useState<MotionStyle>('zoom');
  const [colorGrade, setColorGrade] = useState<ColorGrade>('original');
  const [secondsPerSlide, setSecondsPerSlide] = useState<number>(3);
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [overlayTitle, setOverlayTitle] = useState<string>('');
  const [overlaySubtitle, setOverlaySubtitle] = useState<string>('');
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(true);

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [renderedVideo, setRenderedVideo] = useState<MediaAsset | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const uploadPhotosRef = useRef<HTMLInputElement | null>(null);
  const uploadDirectVideoRef = useRef<HTMLInputElement | null>(null);

  const selectedGarment = useMemo(
    () => garments.find((g) => g.id === selectedGarmentId) ?? garments[0],
    [garments, selectedGarmentId]
  );

  const allAvailableSlides = useMemo<SlideSource[]>(() => {
    const garmentPhotos: SlideSource[] = garments.flatMap((g) =>
      g.media
        .filter((m) => m.type === 'image')
        .map((m) => ({
          id: `${g.id}::${m.id}`,
          url: m.url,
          label: g.name,
        }))
    );
    return [...customSlides, ...garmentPhotos];
  }, [garments, customSlides]);

  useEffect(() => {
    if (!selectedGarment) return;
    setOverlayTitle(selectedGarment.name);
    setOverlaySubtitle(
      `${selectedGarment.category} · ${formatCurrency(selectedGarment.price, currency)}`
    );

    const primaryIds = allAvailableSlides
      .filter((s) => s.id.startsWith(`${selectedGarment.id}::`))
      .map((s) => s.id);

    const extras = allAvailableSlides
      .filter((s) => !primaryIds.includes(s.id))
      .slice(0, Math.max(0, 3 - primaryIds.length))
      .map((s) => s.id);

    setSelectedSlideIds([...primaryIds, ...extras]);
  }, [selectedGarment?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeSlides = useMemo(
    () =>
      selectedSlideIds
        .map((id) => allAvailableSlides.find((s) => s.id === id))
        .filter((s): s is SlideSource => Boolean(s)),
    [selectedSlideIds, allAvailableSlides]
  );

  useEffect(() => {
    activeSlides.forEach((slide) => {
      if (loadedImagesRef.current.has(slide.url)) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadedImagesRef.current.set(slide.url, img);
      };
      img.src = slide.url;
    });
  }, [activeSlides]);

  const drawFrameAtTime = (
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    canvasH: number,
    elapsedSec: number
  ) => {
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, canvasW, canvasH);

    if (activeSlides.length === 0) {
      ctx.fillStyle = '#F7F7F5';
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.fillStyle = '#686865';
      ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Selecciona al menos una foto para crear el video', canvasW / 2, canvasH / 2);
      return;
    }

    const filterCss = COLOR_GRADES[colorGrade].filter;
    const totalDuration = Math.max(1, activeSlides.length * secondsPerSlide);
    const loopTime = elapsedSec % totalDuration;
    const slideIndex = Math.floor(loopTime / secondsPerSlide) % activeSlides.length;
    const nextIndex = (slideIndex + 1) % activeSlides.length;
    const localProgress = (loopTime % secondsPerSlide) / secondsPerSlide;

    const currentSlide = activeSlides[slideIndex];
    const nextSlide = activeSlides[nextIndex];
    const currentImg = loadedImagesRef.current.get(currentSlide.url);
    const nextImg = loadedImagesRef.current.get(nextSlide.url);

    const computeTransform = (progress: number, index: number) => {
      if (motionStyle === 'zoom') {
        const direction = index % 2 === 0 ? 1 : -1;
        const scale = direction > 0 ? 1.02 + progress * 0.12 : 1.14 - progress * 0.12;
        return { scale, ox: 0, oy: 0 };
      }
      if (motionStyle === 'pan') {
        const dir = index % 2 === 0 ? 1 : -1;
        return { scale: 1.12, ox: dir * (-0.04 + progress * 0.08), oy: 0 };
      }
      const ease = Math.sin(progress * Math.PI);
      return { scale: 1.04 + ease * 0.08, ox: 0, oy: -0.02 + progress * 0.04 };
    };

    const fadeWindow = 0.22;
    const isFading = activeSlides.length > 1 && localProgress > 1 - fadeWindow;
    const fadeRatio = isFading ? (localProgress - (1 - fadeWindow)) / fadeWindow : 0;

    if (currentImg) {
      const t = computeTransform(localProgress, slideIndex);
      drawCoverImage(ctx, currentImg, canvasW, canvasH, t.scale, t.ox, t.oy, 1, filterCss);
    }

    if (isFading && nextImg) {
      const tNext = computeTransform(0, nextIndex);
      drawCoverImage(
        ctx,
        nextImg,
        canvasW,
        canvasH,
        tNext.scale,
        tNext.ox,
        tNext.oy,
        fadeRatio,
        filterCss
      );
    }

    if (showOverlay) {
      const grad = ctx.createLinearGradient(0, canvasH * 0.55, 0, canvasH);
      grad.addColorStop(0, 'rgba(17,17,17,0)');
      grad.addColorStop(1, 'rgba(17,17,17,0.74)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, canvasH * 0.55, canvasW, canvasH * 0.45);

      const pad = Math.round(canvasW * 0.065);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = `500 ${Math.round(canvasW * 0.026)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(brandName.toUpperCase(), pad, pad + 12);

      // Subtle slide index indicator
      ctx.textAlign = 'right';
      ctx.font = `400 ${Math.round(canvasW * 0.022)}px "IBM Plex Mono", monospace`;
      ctx.fillText(
        `${String(slideIndex + 1).padStart(2, '0')} / ${String(activeSlides.length).padStart(2, '0')}`,
        canvasW - pad,
        pad + 12
      );
      ctx.textAlign = 'left';

      if (overlaySubtitle.trim()) {
        ctx.fillStyle = 'rgba(255,255,255,0.84)';
        ctx.font = `400 ${Math.round(canvasW * 0.025)}px "IBM Plex Mono", monospace`;
        ctx.fillText(overlaySubtitle, pad, canvasH - pad - Math.round(canvasW * 0.075));
      }

      if (overlayTitle.trim()) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `500 ${Math.round(canvasW * 0.056)}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(overlayTitle, pad, canvasH - pad - Math.round(canvasW * 0.015));
      }
    }
  };

  useEffect(() => {
    if (isRecording) return;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const elapsed = isPlayingPreview ? (now - startTime) / 1000 : 0.4;
          drawFrameAtTime(ctx, canvas.width, canvas.height, elapsed);
        }
      }
      if (isPlayingPreview) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  });

  const toggleSlideSelection = (slideId: string) => {
    setSelectedSlideIds((prev) =>
      prev.includes(slideId) ? prev.filter((id) => id !== slideId) : [...prev, slideId]
    );
  };

  const moveSelectedSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= selectedSlideIds.length) return;
    setSelectedSlideIds((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleUploadExtraPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMessage(null);
    const added: SlideSource[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const asset = await storeUploadedFile(file, file.name);
      added.push({
        id: `custom::${asset.id}`,
        url: asset.url,
        label: file.name.replace(/\.[^.]+$/, ''),
      });
    }
    if (added.length > 0) {
      setCustomSlides((prev) => [...added, ...prev]);
      setSelectedSlideIds((prev) => [...prev, ...added.map((a) => a.id)]);
    }
  };

  const handleDirectVideoUpload = async (file: File | null) => {
    if (!file) return;
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const asset = await storeUploadedFile(
        file,
        selectedGarment ? `Video de ${selectedGarment.name}` : file.name
      );
      if (asset.type !== 'video') {
        setErrorMessage('Selecciona un archivo de video válido (MP4, WebM o MOV).');
        return;
      }
      setRenderedVideo(asset);
      setStatusMessage('Video subido y listo para asignar a una prenda o portada.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'No se pudo cargar el video.');
    }
  };

  const handleRecordVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (activeSlides.length === 0) {
      setErrorMessage('Selecciona al menos una foto de prenda antes de grabar el video.');
      return;
    }
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setErrorMessage(
        'Tu navegador no permite grabar video desde canvas. Puedes subir un archivo MP4/WebM directamente.'
      );
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setIsRecording(true);
    setRecordProgress(0);

    try {
      await Promise.all(
        activeSlides.map(
          (slide) =>
            new Promise<void>((resolve) => {
              if (loadedImagesRef.current.has(slide.url)) {
                resolve();
                return;
              }
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                loadedImagesRef.current.set(slide.url, img);
                resolve();
              };
              img.onerror = () => resolve();
              img.src = slide.url;
            })
        )
      );

      const stream = canvas.captureStream(30);
      const preferredMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime, videoBitsPerSecond: 3_500_000 })
        : new MediaRecorder(stream);

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const totalMs = activeSlides.length * secondsPerSlide * 1000;
      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: preferredMime || 'video/webm' }));
        };
      });

      recorder.start();
      const startTime = performance.now();

      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const elapsedMs = now - startTime;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            drawFrameAtTime(ctx, canvas.width, canvas.height, elapsedMs / 1000);
          }
          setRecordProgress(Math.min(100, Math.round((elapsedMs / totalMs) * 100)));
          if (elapsedMs < totalMs) {
            requestAnimationFrame(step);
          } else {
            recorder.stop();
            resolve();
          }
        };
        requestAnimationFrame(step);
      });

      const blob = await donePromise;
      const posterUrl = activeSlides[0]?.url;
      const savedAsset = await storeGeneratedVideoBlob(
        blob,
        overlayTitle.trim() || `Lookbook ${brandName}`,
        posterUrl
      );
      setRenderedVideo(savedAsset);
      setStatusMessage(
        'Video generado y guardado correctamente. Ahora puedes asignarlo a tu prenda, portada o descargarlo.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No se pudo generar el video en este navegador.'
      );
    } finally {
      setIsRecording(false);
    }
  };

  const dims = ASPECT_DIMENSIONS[aspect];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Video Configuration Controls */}
      <div className="space-y-6 lg:col-span-7">
        {/* Direct Upload Bar */}
        <section className="border border-[#E6E6E2] bg-white p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-[#111111]">
                ¿Ya grabaste un video de tu prenda?
              </h3>
              <p className="mt-1 text-xs text-[#686865]">
                Sube directamente tu archivo MP4, WebM o MOV para asignarlo a cualquier prenda o a la portada.
              </p>
            </div>
            <input
              ref={uploadDirectVideoRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => void handleDirectVideoUpload(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              onClick={() => uploadDirectVideoRef.current?.click()}
              className="inline-flex h-10 items-center justify-center gap-2 border border-[#111111] bg-white px-4 text-xs font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Subir video propio</span>
            </button>
          </div>
        </section>

        {/* Studio Reel Creator */}
        <section className="space-y-6 border border-[#E6E6E2] bg-white p-6">
          <div>
            <p className="text-xs text-[#686865]">Creador audiovisual integrado</p>
            <h3 className="mt-1 font-editorial text-2xl font-medium text-[#111111]">
              Crear video lookbook a partir de tus fotos
            </h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111111]">
              Prenda protagonista
            </label>
            <select
              value={selectedGarment?.id ?? ''}
              onChange={(e) => setSelectedGarmentId(e.target.value)}
              className="mt-1.5 h-10 w-full border border-[#E6E6E2] bg-white px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            >
              {garments.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.sku}) — {formatCurrency(g.price, currency)}
                </option>
              ))}
            </select>
          </div>

          {/* Photo Selector + Reorder Strip */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#111111]">
                Fotos en la secuencia ({selectedSlideIds.length} seleccionadas)
              </label>
              <div>
                <input
                  ref={uploadPhotosRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleUploadExtraPhotos(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => uploadPhotosRef.current?.click()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#111111] underline underline-offset-4 hover:text-[#7C6A4C]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Subir más fotos</span>
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {allAvailableSlides.map((slide) => {
                const orderIndex = selectedSlideIds.indexOf(slide.id);
                const isSelected = orderIndex !== -1;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => toggleSlideSelection(slide.id)}
                    className={`relative aspect-[3/4] overflow-hidden border text-left transition-all ${
                      isSelected
                        ? 'border-[#111111] ring-1 ring-[#111111]'
                        : 'border-[#E6E6E2] opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={slide.url}
                      alt={slide.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    {isSelected && (
                      <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center bg-[#111111] font-mono text-[11px] font-medium text-white">
                        {orderIndex + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {activeSlides.length > 1 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E6E6E2] pt-3">
                <span className="text-[11px] text-[#686865]">Orden del guion:</span>
                {activeSlides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="inline-flex items-center gap-1 border border-[#E6E6E2] bg-[#FAFAF8] px-2 py-1 text-[11px]"
                  >
                    <span className="font-mono text-[#686865]">{idx + 1}.</span>
                    <span className="max-w-24 truncate text-[#111111]">{slide.label}</span>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSelectedSlide(idx, -1)}
                      aria-label="Mover antes"
                      className="p-0.5 text-[#111111] disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeSlides.length - 1}
                      onClick={() => moveSelectedSlide(idx, 1)}
                      aria-label="Mover después"
                      className="p-0.5 text-[#111111] disabled:opacity-30"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Format, Motion, Duration & Color Grading */}
          <div className="grid grid-cols-1 gap-5 border-t border-[#E6E6E2] pt-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-[#111111]">Formato de salida</p>
              <div className="mt-2 space-y-2">
                {(Object.keys(ASPECT_DIMENSIONS) as AspectPreset[]).map((key) => {
                  const preset = ASPECT_DIMENSIONS[key];
                  const active = aspect === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAspect(key)}
                      className={`flex w-full items-center justify-between border px-3.5 py-2.5 text-left text-xs transition-colors ${
                        active
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E6E6E2] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      <span className="font-medium">{preset.label}</span>
                      <span className={active ? 'text-white/75' : 'text-[#686865]'}>
                        {preset.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-[#111111]">Movimiento de cámara</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['zoom', 'Zoom'],
                      ['pan', 'Paneo'],
                      ['runway', 'Pasarela'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMotionStyle(id)}
                      className={`h-9 border text-xs font-medium transition-colors ${
                        motionStyle === id
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E6E6E2] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#111111]">Etalonaje de color</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {(Object.keys(COLOR_GRADES) as ColorGrade[]).map((gradeKey) => (
                    <button
                      key={gradeKey}
                      type="button"
                      onClick={() => setColorGrade(gradeKey)}
                      className={`h-9 border text-xs font-medium transition-colors ${
                        colorGrade === gradeKey
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E6E6E2] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      {COLOR_GRADES[gradeKey].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#111111]">Duración por foto</p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {[2, 3, 4].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setSecondsPerSlide(sec)}
                      className={`h-9 border font-mono text-xs tabular-nums transition-colors ${
                        secondsPerSlide === sec
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#E6E6E2] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Typography Overlay */}
          <div className="space-y-3 border-t border-[#E6E6E2] pt-5">
            <label className="flex items-center gap-2 text-xs font-medium text-[#111111]">
              <input
                type="checkbox"
                checked={showOverlay}
                onChange={(e) => setShowOverlay(e.target.checked)}
                className="h-4 w-4 accent-[#111111]"
              />
              <span>Incluir título editorial y precio sobre el video</span>
            </label>

            {showOverlay && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={overlayTitle}
                  onChange={(e) => setOverlayTitle(e.target.value)}
                  placeholder="Título sobre el video"
                  className="h-10 border border-[#E6E6E2] px-3 text-xs focus:border-[#111111] focus:outline-none"
                />
                <input
                  type="text"
                  value={overlaySubtitle}
                  onChange={(e) => setOverlaySubtitle(e.target.value)}
                  placeholder="Subtítulo o precio"
                  className="h-10 border border-[#E6E6E2] px-3 text-xs focus:border-[#111111] focus:outline-none"
                />
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Right: Live Canvas Preview & Publish Actions */}
      <div className="space-y-6 lg:col-span-5">
        <div className="border border-[#E6E6E2] bg-white p-6">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#111111]">
              Vista previa ({dims.label} · {activeSlides.length * secondsPerSlide}s)
            </p>
            <button
              type="button"
              onClick={() => setIsPlayingPreview((p) => !p)}
              className="inline-flex h-8 items-center gap-1.5 border border-[#E6E6E2] px-3 text-xs text-[#111111] hover:border-[#111111]"
            >
              {isPlayingPreview ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlayingPreview ? 'Pausar' : 'Reproducir'}</span>
            </button>
          </div>

          <div className="mt-4 flex justify-center bg-[#F7F7F5] p-4">
            <canvas
              ref={canvasRef}
              width={dims.width}
              height={dims.height}
              className="max-h-[420px] w-auto max-w-full bg-[#111111] shadow-sm"
            />
          </div>

          <button
            type="button"
            disabled={isRecording || activeSlides.length === 0}
            onClick={() => void handleRecordVideo()}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 bg-[#111111] px-5 text-xs font-medium text-white transition-colors hover:bg-[#2A2A28] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Film className="h-4 w-4" />
            <span>
              {isRecording
                ? `Renderizando video... ${recordProgress}%`
                : 'Generar y guardar video'}
            </span>
          </button>

          {isRecording && (
            <div className="mt-3 h-1.5 w-full overflow-hidden bg-[#E6E6E2]">
              <div
                className="h-full bg-[#111111] transition-all duration-150"
                style={{ width: `${recordProgress}%` }}
              />
            </div>
          )}

          {errorMessage && (
            <p className="mt-3 text-xs font-medium text-red-700" role="alert">
              {errorMessage}
            </p>
          )}
          {statusMessage && (
            <p className="mt-3 flex items-start gap-2 text-xs text-[#111111]">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7C6A4C]" />
              <span>{statusMessage}</span>
            </p>
          )}
        </div>

        {/* Rendered / Uploaded Video Ready to Publish */}
        {renderedVideo && (
          <div className="space-y-4 border border-[#111111] bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                <Video className="h-4 w-4" />
                <span>Video listo para publicar</span>
              </div>
              <a
                href={renderedVideo.url}
                download={`${(overlayTitle || 'lookbook').toLowerCase().replace(/\s+/g, '-')}.webm`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111111] underline underline-offset-4 hover:text-[#7C6A4C]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Descargar</span>
              </a>
            </div>

            <video
              src={renderedVideo.url}
              controls
              loop
              playsInline
              className="max-h-64 w-full bg-[#111111] object-contain"
            />

            <div className="grid grid-cols-1 gap-2">
              {selectedGarment && (
                <button
                  type="button"
                  onClick={() => {
                    onAttachVideoToGarment(selectedGarment.id, renderedVideo, false);
                    setStatusMessage(
                      `Video añadido a la galería y vista hover de "${selectedGarment.name}".`
                    );
                  }}
                  className="h-10 bg-[#111111] px-4 text-xs font-medium text-white hover:bg-[#2A2A28]"
                >
                  Asignar a "{selectedGarment.name}"
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSetLookbookVideo(renderedVideo);
                    setStatusMessage('Video publicado en la sección Lookbook de la portada.');
                  }}
                  className="h-10 border border-[#111111] px-3 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white"
                >
                  Usar en Lookbook
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetHeroVideo(renderedVideo);
                    setStatusMessage('Video publicado como portada principal (Hero) de la tienda.');
                  }}
                  className="h-10 border border-[#111111] px-3 text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white"
                >
                  Usar en Portada Hero
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
