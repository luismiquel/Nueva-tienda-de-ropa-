import { ShoppingBag, ArrowLeft } from 'lucide-react';
import type { MediaAsset } from '../types/store';

interface NavbarProps {
  brandName: string;
  logoMedia?: MediaAsset;
  activeView: 'store' | 'admin';
  cartCount: number;
  onNavigateView: (view: 'store' | 'admin') => void;
  onOpenCart: () => void;
  onScrollToSection: (sectionId: string) => void;
}

export function Navbar({
  brandName,
  logoMedia,
  activeView,
  cartCount,
  onNavigateView,
  onOpenCart,
  onScrollToSection,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-t-[3px] border-t-[var(--brand-primary)] border-b border-b-[var(--brand-tint-border)] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[74px] sm:h-20 max-w-[1380px] items-center justify-between gap-8 px-6 lg:px-10">
        {/* Zone 1: Single-line Brand Wordmark or Uploaded Logo */}
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            onNavigateView('store');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center font-editorial text-2xl font-semibold tracking-[0.04em] text-[var(--brand-primary)] whitespace-nowrap shrink-0"
        >
          {logoMedia?.url ? (
            <img
              src={logoMedia.url}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="h-8 max-w-[180px] object-contain"
            />
          ) : (
            brandName
          )}
        </a>

        {/* Zone 2: 4 Clean Single-Line Navigation Links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#5C5158]"
        >
          <a
            href="#coleccion"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('store');
              onScrollToSection('coleccion');
            }}
            className="border-b-2 border-transparent py-1 transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] whitespace-nowrap shrink-0"
          >
            Colección
          </a>
          <a
            href="#lookbook"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('store');
              onScrollToSection('lookbook');
            }}
            className="border-b-2 border-transparent py-1 transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] whitespace-nowrap shrink-0"
          >
            Lookbook
          </a>
          <a
            href="#boutique"
            onClick={(e) => {
              e.preventDefault();
              onNavigateView('store');
              onScrollToSection('boutique');
            }}
            className="border-b-2 border-transparent py-1 transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] whitespace-nowrap shrink-0"
          >
            Boutique
          </a>
          <button
            type="button"
            onClick={() => onNavigateView(activeView === 'admin' ? 'store' : 'admin')}
            className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'admin'
                ? 'border-[var(--brand-primary)] text-[var(--brand-primary)]'
                : 'border-transparent hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
            }`}
          >
            Panel Admin
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          {activeView === 'admin' ? (
            <button
              type="button"
              onClick={() => onNavigateView('store')}
              className="inline-flex h-10 items-center gap-2 bg-[var(--brand-primary)] px-4 text-xs font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Ver tienda</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Abrir bolsa de compra con ${cartCount} prendas`}
              className="inline-flex h-10 items-center gap-2 bg-[var(--brand-primary)] px-4 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[var(--brand-primary-hover)] whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="tabular-nums">Bolsa ({cartCount})</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
