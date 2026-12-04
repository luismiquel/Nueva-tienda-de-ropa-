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
    name: 'Frambuesa & Coral Sunset',
    description: 'Fucsia alta moda con degradado coral luminoso y fondo seda rosa.',
    theme: {
      presetId: 'fucsia-coral',
      primaryColor: '#D81B60',
      primaryHover: '#B0124C',
      secondaryColor: '#DF3A25',
      surfaceTint: '#FFF0F5',
      surfaceBorder: '#F7BFD5',
      darkSurface: '#24091D',
    },
  },
  {
    id: 'orquidea-rosa',
    name: 'Orquídea & Rosa Eléctrico',
    description: 'Magenta orquídea vibrante combinado con rosa frambuesa chic.',
    theme: {
      presetId: 'orquidea-rosa',
      primaryColor: '#A21CAF',
      primaryHover: '#86198F',
      secondaryColor: '#E11D48',
      surfaceTint: '#FDF2FF',
      surfaceBorder: '#EAB8F8',
      darkSurface: '#210A2E',
    },
  },
  {
    id: 'turquesa-coral',
    name: 'Turquesa Riviera & Coral',
    description: 'Turquesa mediterráneo fresco con contraste coral cálido.',
    theme: {
      presetId: 'turquesa-coral',
      primaryColor: '#0F766E',
      primaryHover: '#115E59',
      secondaryColor: '#DF3A25',
      surfaceTint: '#ECFEFF',
      surfaceBorder: '#99F6E4',
      darkSurface: '#082424',
    },
  },
  {
    id: 'rojo-pasarela',
    name: 'Rojo Pasarela & Ámbar',
    description: 'Carmesí intenso de pasarela con destellos ámbar cálidos.',
    theme: {
      presetId: 'rojo-pasarela',
      primaryColor: '#C8082E',
      primaryHover: '#A00624',
      secondaryColor: '#C2410C',
      surfaceTint: '#FFF1F2',
      surfaceBorder: '#FECDD3',
      darkSurface: '#24080E',
    },
  },
  {
    id: 'cobalto-mandarina',
    name: 'Azul Cobalto & Mandarina',
    description: 'Cobalto eléctrico contemporáneo con acento mandarina vivo.',
    theme: {
      presetId: 'cobalto-mandarina',
      primaryColor: '#1D4ED8',
      primaryHover: '#1E40AF',
      secondaryColor: '#C2410C',
      surfaceTint: '#EFF6FF',
      surfaceBorder: '#BFDBFE',
      darkSurface: '#0E1730',
    },
  },
  {
    id: 'esmeralda-frambuesa',
    name: 'Esmeralda Joya & Frambuesa',
    description: 'Verde esmeralda luminoso realzado con fucsia frambuesa.',
    theme: {
      presetId: 'esmeralda-frambuesa',
      primaryColor: '#047857',
      primaryHover: '#065F46',
      secondaryColor: '#D81B60',
      surfaceTint: '#ECFDF5',
      surfaceBorder: '#A7F3D0',
      darkSurface: '#072119',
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
  if (Number.isNaN(num)) return [216, 27, 96];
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

function mixWithWhite(hex: string, colorRatio: number): string {
  const [r, g, b] = hexToRgb(hex);
  const whiteRatio = 1 - colorRatio;
  return rgbToHex(
    r * colorRatio + 255 * whiteRatio,
    g * colorRatio + 255 * whiteRatio,
    b * colorRatio + 255 * whiteRatio
  );
}

export function buildCustomTheme(primaryColor: string, secondaryColor: string): SiteTheme {
  const [r, g, b] = hexToRgb(primaryColor);
  const primaryHover = rgbToHex(r * 0.8, g * 0.8, b * 0.8);
  const surfaceTint = mixWithWhite(primaryColor, 0.08);
  const surfaceBorder = mixWithWhite(primaryColor, 0.28);
  const darkSurface = rgbToHex(r * 0.16, g * 0.12, b * 0.18);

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

export function resolveActiveTheme(theme?: Partial<SiteTheme> | null): SiteTheme {
  if (!theme || !theme.primaryColor) return DEFAULT_THEME;
  const presetMatch =
    theme.presetId && theme.presetId !== 'custom'
      ? THEME_PRESETS.find((p) => p.id === theme.presetId)
      : undefined;
  if (presetMatch) return presetMatch.theme;
  return {
    ...DEFAULT_THEME,
    ...theme,
  };
}

export function applyThemeToDocument(themeInput: SiteTheme): void {
  if (typeof document === 'undefined') return;
  const theme = resolveActiveTheme(themeInput);
  const [pr, pg, pb] = hexToRgb(theme.primaryColor);
  const [dr, dg, db] = hexToRgb(theme.darkSurface);
  const surfaceTintAlt = mixWithWhite(theme.secondaryColor, 0.09);
  const surfaceTintStrong = mixWithWhite(theme.primaryColor, 0.14);
  const lightAccent = mixWithWhite(theme.secondaryColor, 0.28);

  const root = document.documentElement;
  root.style.setProperty('--brand-primary', theme.primaryColor);
  root.style.setProperty('--brand-primary-hover', theme.primaryHover);
  root.style.setProperty('--brand-secondary', theme.secondaryColor);
  root.style.setProperty('--brand-tint', theme.surfaceTint);
  root.style.setProperty('--brand-tint-alt', surfaceTintAlt);
  root.style.setProperty('--brand-tint-strong', surfaceTintStrong);
  root.style.setProperty('--brand-tint-border', theme.surfaceBorder);
  root.style.setProperty('--brand-dark', theme.darkSurface);
  root.style.setProperty('--brand-light-accent', lightAccent);
  root.style.setProperty(
    '--brand-gradient',
    `linear-gradient(135deg, ${theme.primaryColor} 0%, ${theme.secondaryColor} 100%)`
  );
  root.style.setProperty(
    '--brand-gradient-hover',
    `linear-gradient(135deg, ${theme.primaryHover} 0%, ${theme.primaryColor} 100%)`
  );
  root.style.setProperty(
    '--brand-stripe',
    `linear-gradient(90deg, ${theme.primaryColor} 0%, ${theme.secondaryColor} 55%, ${theme.primaryColor} 100%)`
  );
  root.style.setProperty('--brand-glow', `rgba(${pr}, ${pg}, ${pb}, 0.32)`);
  root.style.setProperty('--brand-dark-scrim', `rgba(${dr}, ${dg}, ${db}, 0.88)`);
  root.style.setProperty('--brand-dark-scrim-mid', `rgba(${dr}, ${dg}, ${db}, 0.38)`);

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', theme.primaryColor);
  }
}
