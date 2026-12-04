import type { SiteTheme } from '../types/store';

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  theme: SiteTheme;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'fucsia-coral',
    name: 'Fucsia & Coral Vivo',
    description: 'Femenino, enérgico y editorial de alto impacto.',
    theme: {
      presetId: 'fucsia-coral',
      primaryColor: '#D81B60',
      primaryHover: '#B3124D',
      secondaryColor: '#FF5C35',
      surfaceTint: '#FFF2F6',
      surfaceBorder: '#F7C9D9',
      darkSurface: '#210C1D',
    },
  },
  {
    id: 'rojo-pasarela',
    name: 'Rojo Pasarela & Oro',
    description: 'Carmesí intenso con acentos cálidos de alta moda.',
    theme: {
      presetId: 'rojo-pasarela',
      primaryColor: '#D90429',
      primaryHover: '#AD0320',
      secondaryColor: '#F59E0B',
      surfaceTint: '#FFF3F3',
      surfaceBorder: '#F9C9CE',
      darkSurface: '#210A0E',
    },
  },
  {
    id: 'cobalto-mandarina',
    name: 'Azul Cobalto & Mandarina',
    description: 'Vibrante, fresco y contemporáneo estilo mediterráneo.',
    theme: {
      presetId: 'cobalto-mandarina',
      primaryColor: '#1D4ED8',
      primaryHover: '#1E40AF',
      secondaryColor: '#F97316',
      surfaceTint: '#EFF6FF',
      surfaceBorder: '#BFDBFE',
      darkSurface: '#0F172A',
    },
  },
  {
    id: 'esmeralda-frambuesa',
    name: 'Esmeralda & Frambuesa',
    description: 'Verde joya luminoso con toques frambuesa.',
    theme: {
      presetId: 'esmeralda-frambuesa',
      primaryColor: '#047857',
      primaryHover: '#065F46',
      secondaryColor: '#E11D48',
      surfaceTint: '#ECFDF5',
      surfaceBorder: '#A7F3D0',
      darkSurface: '#071F18',
    },
  },
  {
    id: 'orquidea-rosa',
    name: 'Orquídea & Rosa Eléctrico',
    description: 'Violeta intenso y rosa chic muy llamativo.',
    theme: {
      presetId: 'orquidea-rosa',
      primaryColor: '#7C3AED',
      primaryHover: '#6D28D9',
      secondaryColor: '#EC4899',
      surfaceTint: '#F5F0FF',
      surfaceBorder: '#DDD6FE',
      darkSurface: '#1A0D2B',
    },
  },
];

export const DEFAULT_THEME: SiteTheme = THEME_PRESETS[0].theme;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function buildCustomTheme(primaryColor: string, secondaryColor: string): SiteTheme {
  const [r, g, b] = hexToRgb(primaryColor);
  const primaryHover = rgbToHex(r * 0.82, g * 0.82, b * 0.82);
  const surfaceTint = rgbToHex(255 - (255 - r) * 0.07, 255 - (255 - g) * 0.07, 255 - (255 - b) * 0.07);
  const surfaceBorder = rgbToHex(255 - (255 - r) * 0.24, 255 - (255 - g) * 0.24, 255 - (255 - b) * 0.24);
  const darkSurface = rgbToHex(r * 0.16, g * 0.14, b * 0.18);

  return {
    presetId: 'custom',
    primaryColor: primaryColor.toUpperCase(),
    primaryHover,
    secondaryColor: secondaryColor.toUpperCase(),
    surfaceTint,
    surfaceBorder,
    darkSurface,
  };
}

export function applyThemeToDocument(theme: SiteTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--brand-primary', theme.primaryColor);
  root.style.setProperty('--brand-primary-hover', theme.primaryHover);
  root.style.setProperty('--brand-secondary', theme.secondaryColor);
  root.style.setProperty('--brand-tint', theme.surfaceTint);
  root.style.setProperty('--brand-tint-border', theme.surfaceBorder);
  root.style.setProperty('--brand-dark', theme.darkSurface);
}
