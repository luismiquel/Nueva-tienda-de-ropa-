import { Camera, Film, ImageOff, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MediaAsset } from '../types/store';

interface MediaFrameProps {
  media?: MediaAsset;
  className?: string;
  aspectClassName?: string;
  altFallback?: string;
  autoPlayVideo?: boolean;
  showVideoControls?: boolean;
  hoverPlayVideo?: MediaAsset;
  isHovered?: boolean;
  editMode?: boolean;
  editLabel?: string;
  onEditClick?: () => void;
  priority?: boolean;
}

export function MediaFrame({
  media,
  className = '',
  aspectClassName = 'aspect-[3/4]',
  altFallback = 'Prenda Vera Atelier',
  autoPlayVideo = true,
  showVideoControls = false,
  hoverPlayVideo,
  isHovered = false,
  editMode = false,
  editLabel = 'Cambiar foto o video',
  onEditClick,
  priority = false,
}: MediaFrameProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(autoPlayVideo);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hoverVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [media?.url]);

  useEffect(() => {
    const el = hoverVideoRef.current;
    if (!el) return;
    if (isHovered) {
      el.currentTime = 0;
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isHovered]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => {});
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const isVideo = media?.type === 'video';

  return (
    <div
      className={`relative overflow-hidden bg-[#F0F0EC] select-none ${aspectClassName} ${className}`}
    >
      {media && isVideo ? (
        <>
          <video
            ref={videoRef}
            src={media.url}
            poster={media.posterUrl}
            autoPlay={autoPlayVideo}
            loop
            muted={isMuted}
            playsInline
            controls={showVideoControls}
            className="h-full w-full object-cover"
          />
          {!showVideoControls && (
            <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pausar video' : 'Reproducir video'}
                className="flex h-9 w-9 items-center justify-center bg-[#111111]/75 text-white backdrop-blur-xs transition-colors hover:bg-[#111111]"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar video'}
                className="flex h-9 w-9 items-center justify-center bg-[#111111]/75 text-white backdrop-blur-xs transition-colors hover:bg-[#111111]"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          )}
        </>
      ) : media && !imgFailed ? (
        <>
          <img
            src={media.url}
            alt={media.alt || altFallback}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-500 ease-out ${
              isHovered ? 'scale-[1.03]' : 'scale-100'
            }`}
          />
          {hoverPlayVideo && (
            <video
              ref={hoverVideoRef}
              src={hoverPlayVideo.url}
              muted
              loop
              playsInline
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                isHovered ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#F4F4F0] to-[#E8E7E1] p-6 text-center text-[#686865]">
          <ImageOff className="h-6 w-6 stroke-[1.4]" />
          <span className="font-editorial text-lg text-[#111111]">{altFallback}</span>
          <span className="text-xs text-[#686865]">Sin imagen asignada</span>
        </div>
      )}

      {editMode && onEditClick && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#111111]/35 transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEditClick();
            }}
            className="inline-flex items-center gap-2 bg-white px-4 py-2.5 text-xs font-medium text-[#111111] shadow-sm transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
          >
            {isVideo ? <Film className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
            <span>{editLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}
