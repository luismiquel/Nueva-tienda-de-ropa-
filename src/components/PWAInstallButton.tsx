import {
  Check,
  Download,
  Laptop,
  Share,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { type DevicePlatform, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  brandName?: string;
  variant?: 'nav' | 'hero' | 'footer' | 'floating';
}

export function PWAInstallButton({
  brandName = 'Vera Boutique',
  variant = 'hero',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [guideTab, setGuideTab] = useState<DevicePlatform>(platform);
  const [installing, setInstalling] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // Automatically suppress once running as an installed standalone app
  if (isInstalled || (variant === 'floating' && dismissed)) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        const accepted = await install();
        if (!accepted) {
          setGuideTab(platform);
        }
      } finally {
        setInstalling(false);
      }
      return;
    }
    setGuideTab(platform);
    setShowGuide(true);
  };

  const buttonNode =
    variant === 'nav' ? (
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={installing}
        className="inline-flex items-center gap-1.5 border-b-2 border-transparent py-1 font-semibold text-[var(--brand-primary)] transition-colors hover:border-[var(--brand-primary)] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Instalar App</span>
      </button>
    ) : variant === 'footer' ? (
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={installing}
        className="inline-flex items-center gap-1.5 text-left transition-colors hover:text-white whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5 text-[var(--brand-light-accent)]" />
        <span>Instalar como App (iOS, Android, PC)</span>
      </button>
    ) : variant === 'floating' ? (
      <div className="fixed bottom-5 left-5 z-30 inline-flex h-12 items-center overflow-hidden border border-[var(--brand-tint-border)] bg-white shadow-xl">
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={installing}
          className="btn-brand-gradient inline-flex h-full items-center gap-2 px-4 text-xs font-semibold whitespace-nowrap"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{installing ? 'Instalando...' : 'Instalar App'}</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Ocultar botón de instalar app"
          className="flex h-full w-9 items-center justify-center text-[#5C5158] transition-colors hover:bg-[var(--brand-tint)] hover:text-[var(--brand-primary)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    ) : (
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={installing}
        className="inline-flex h-12 items-center gap-2 bg-white px-5 text-xs font-semibold text-[var(--brand-primary)] shadow-lg transition-colors hover:bg-[var(--brand-tint)] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" />
        <span>{installing ? 'Instalando...' : 'Instalar App'}</span>
      </button>
    );

  const modalNode =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#171216]/65 p-4 backdrop-blur-xs"
            onClick={() => setShowGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pwa-install-guide-title"
              className="w-full max-w-md overflow-hidden border border-[var(--brand-tint-border)] bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div aria-hidden="true" className="h-1 w-full bg-brand-stripe" />

              <div className="flex items-start justify-between gap-4 border-b border-[var(--brand-tint-border)] px-6 py-5">
                <div className="flex items-center gap-3.5">
                  <img
                    src="/pwa-192x192.png"
                    alt={brandName}
                    className="h-12 w-12 shrink-0 rounded-xl border border-[var(--brand-tint-border)] shadow-xs"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[var(--brand-primary)]">
                      App instalable · Gratis
                    </p>
                    <h3
                      id="pwa-install-guide-title"
                      className="font-editorial text-2xl font-medium text-[#171216]"
                    >
                      Instalar {brandName}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Cerrar instrucciones de instalación"
                  className="flex h-9 w-9 items-center justify-center text-[#5C5158] transition-colors hover:bg-[var(--brand-tint)] hover:text-[var(--brand-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="px-6 py-5">
                <p className="text-xs leading-relaxed text-[#5C5158]">
                  Instala la tienda en tu pantalla de inicio o escritorio para abrirla a pantalla
                  completa como una aplicación nativa, incluso sin conexión.
                </p>

                {/* Device Selector Tabs */}
                <div
                  role="tablist"
                  aria-label="Elegir tipo de dispositivo"
                  className="bg-brand-silk mt-4 grid grid-cols-3 gap-1 border border-[var(--brand-tint-border)] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={guideTab === 'ios'}
                    onClick={() => setGuideTab('ios')}
                    className={`inline-flex h-9 items-center justify-center gap-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                      guideTab === 'ios'
                        ? 'btn-brand-gradient'
                        : 'text-[#52464D] hover:text-[var(--brand-primary)]'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span>iPhone / iPad</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={guideTab === 'android'}
                    onClick={() => setGuideTab('android')}
                    className={`inline-flex h-9 items-center justify-center gap-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                      guideTab === 'android'
                        ? 'btn-brand-gradient'
                        : 'text-[#52464D] hover:text-[var(--brand-primary)]'
                    }`}
                  >
                    <Tablet className="h-3.5 w-3.5" />
                    <span>Android</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={guideTab === 'desktop'}
                    onClick={() => setGuideTab('desktop')}
                    className={`inline-flex h-9 items-center justify-center gap-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                      guideTab === 'desktop'
                        ? 'btn-brand-gradient'
                        : 'text-[#52464D] hover:text-[var(--brand-primary)]'
                    }`}
                  >
                    <Laptop className="h-3.5 w-3.5" />
                    <span>Ordenador</span>
                  </button>
                </div>

                {/* Instructions per Platform */}
                <div className="mt-5 space-y-3 text-xs leading-relaxed text-[#171216]">
                  {guideTab === 'ios' && (
                    <>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          01.
                        </span>
                        <span>
                          Abre la web en <strong>Safari</strong> desde tu iPhone o iPad.
                        </span>
                      </p>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          02.
                        </span>
                        <span className="inline-flex flex-wrap items-center gap-1">
                          Pulsa el botón <strong>Compartir</strong>
                          <Share className="inline h-3.5 w-3.5 text-[var(--brand-primary)]" />
                          en la barra de Safari.
                        </span>
                      </p>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          03.
                        </span>
                        <span>
                          Desliza hacia abajo, pulsa <strong>«Añadir a pantalla de inicio»</strong>{' '}
                          y confirma en <strong>Añadir</strong>.
                        </span>
                      </p>
                    </>
                  )}

                  {guideTab === 'android' && (
                    <>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          01.
                        </span>
                        <span>
                          Abre la tienda en <strong>Google Chrome</strong> o{' '}
                          <strong>Samsung Internet</strong> en tu móvil o tablet Android.
                        </span>
                      </p>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          02.
                        </span>
                        <span>
                          Pulsa el menú <strong>⋮</strong> (tres puntos arriba a la derecha).
                        </span>
                      </p>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          03.
                        </span>
                        <span>
                          Selecciona <strong>«Instalar aplicación»</strong> o{' '}
                          <strong>«Añadir a pantalla de inicio»</strong>.
                        </span>
                      </p>
                    </>
                  )}

                  {guideTab === 'desktop' && (
                    <>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          01.
                        </span>
                        <span>
                          Abre la web en <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>{' '}
                          o <strong>Safari (Mac)</strong> en una pestaña directa.
                        </span>
                      </p>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          02.
                        </span>
                        <span>
                          En Chrome o Edge, pulsa el icono de <strong>Instalar</strong> a la derecha
                          de la barra de direcciones (o menú → <strong>Instalar {brandName}</strong>).
                        </span>
                      </p>
                      <p className="flex items-start gap-2.5">
                        <span className="font-mono font-semibold text-[var(--brand-primary)]">
                          03.
                        </span>
                        <span>
                          En Mac con Safari, pulsa <strong>Archivo → Añadir al Dock</strong> para
                          tenerla como app de escritorio.
                        </span>
                      </p>
                    </>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--brand-tint-border)] pt-4">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[#5C5158]">
                    <Check className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                    <span>Compatible con modo sin conexión</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowGuide(false)}
                    className="btn-brand-gradient h-10 px-5 text-xs font-semibold whitespace-nowrap"
                  >
                    Entendido
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {buttonNode}
      {modalNode}
    </>
  );
}
