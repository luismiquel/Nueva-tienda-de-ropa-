import type { Garment, GarmentColor, SeoConfig, SiteAppearance, StoreState } from '../types/store';
import { DEFAULT_THEME } from './themes';

export const ASSET_PATHS = {
  hero: '/src/assets/images/hero_atelier_campaign_1796403503817.jpg',
  trench: '/src/assets/images/garment_trench_siena_1796403506353.jpg',
  dressBlack: '/src/assets/images/garment_vestido_obsidiana_1796403505313.jpg',
  blazerIvory: '/src/assets/images/garment_americana_marfil_1796403507089.jpg',
  knitTaupe: '/src/assets/images/garment_jersey_bruma_1796403506692.jpg',
  dressNavy: '/src/assets/images/mujer_vestido_noche_azul_1796407051157.jpg',
  blousePalazzo: '/src/assets/images/mujer_blusa_seda_palazzo_1796407052958.jpg',
  vestSetPearl: '/src/assets/images/mujer_conjunto_chaleco_sastre_1796407052819.jpg',
  tweedJacket: '/src/assets/images/mujer_chaqueta_tweed_denim_1796407053567.jpg',
  satinSkirt: '/src/assets/images/mujer_falda_satinada_cardigan_1796407054394.jpg',
  boutiqueInterior: '/src/assets/images/boutique_tienda_ropa_mujer_1796407055071.jpg',
} as const;

export const FASHION_COLOR_CATALOG: GarmentColor[] = [
  { name: 'Negro', hex: '#141414' },
  { name: 'Blanco', hex: '#F8F7F4' },
  { name: 'Fucsia', hex: '#D81B60' },
  { name: 'Rojo Pasarela', hex: '#D90429' },
  { name: 'Coral', hex: '#FF5C35' },
  { name: 'Rosa Palo', hex: '#E8A5B8' },
  { name: 'Burdeos', hex: '#6E1423' },
  { name: 'Azul Noche', hex: '#1B2A44' },
  { name: 'Azul Cobalto', hex: '#1D4ED8' },
  { name: 'Verde Esmeralda', hex: '#047857' },
  { name: 'Lila Lavanda', hex: '#9D79D6' },
  { name: 'Mostaza', hex: '#D99B26' },
  { name: 'Champagne', hex: '#DFCBB2' },
  { name: 'Camel', hex: '#B7936B' },
  { name: 'Arena', hex: '#D8CEBC' },
  { name: 'Perla', hex: '#CBC8C1' },
];

export const COLOR_SWATCH_PRESETS: Record<string, string> = {
  Piedra: '#C6BFA9',
  Grafito: '#3B3D40',
  Obsidiana: '#171717',
  Marfil: '#EFECE3',
  Arena: '#D8CEBC',
  Bruma: '#918A81',
  Carbón: '#28282A',
  Negro: '#141414',
  Camel: '#B7936B',
  'Azul Noche': '#1B2A44',
  'Azul Cobalto': '#1D4ED8',
  Perla: '#CBC8C1',
  Crema: '#F1ECE1',
  Champagne: '#DFCBB2',
  Blanco: '#F8F7F4',
  Fucsia: '#D81B60',
  'Rojo Pasarela': '#D90429',
  Coral: '#FF5C35',
  'Rosa Palo': '#E8A5B8',
  Burdeos: '#6E1423',
  'Verde Esmeralda': '#047857',
  'Lila Lavanda': '#9D79D6',
  Mostaza: '#D99B26',
};

export function normalizeGarmentColor(input: string | GarmentColor): GarmentColor {
  if (typeof input !== 'string') return input;
  const trimmed = input.trim();
  return {
    name: trimmed || 'Único',
    hex: COLOR_SWATCH_PRESETS[trimmed] ?? '#8E8B82',
  };
}

export const INITIAL_GARMENTS: Garment[] = [
  {
    id: 'g-vestido-azul-noche',
    sku: 'VB-VES-101',
    name: 'Vestido Cruzado Satén Azul Noche',
    slug: 'vestido-cruzado-saten-azul-noche',
    category: 'Vestidos',
    price: 129,
    compareAtPrice: 155,
    description:
      'Vestido midi cruzado de caída fluida con lazada lateral ajustable y manga larga con puño abotonado. Ideal para eventos, cenas y ocasiones especiales.',
    details: [
      'Escote cruzado favorecedor con lazada regulable a la cintura',
      'Tejido satinado fluido con movimiento elegante al caminar',
      'Largo midi asimétrico sutil que estiliza la silueta',
      'Disponible para envío inmediato 24–48 h',
    ],
    composition: '97% Poliéster satinado de alta densidad, 3% Elastano.',
    care: 'Lavar en ciclo delicado a 30 °C. Planchar del revés con vapor suave.',
    colors: [
      { name: 'Azul Noche', hex: '#1B2A44' },
      { name: 'Fucsia', hex: '#D81B60' },
      { name: 'Rojo Pasarela', hex: '#D90429' },
      { name: 'Verde Esmeralda', hex: '#047857' },
      { name: 'Obsidiana', hex: '#171717' },
    ],
    sizes: [
      { size: 'XS', stock: 3 },
      { size: 'S', stock: 6 },
      { size: 'M', stock: 8 },
      { size: 'L', stock: 5 },
      { size: 'XL', stock: 2 },
    ],
    media: [
      {
        id: 'm-vestido-azul-1',
        type: 'image',
        url: ASSET_PATHS.dressNavy,
        alt: 'Vestido Cruzado Satén Azul Noche de mujer con lazada en cintura',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T10:00:00.000Z',
  },
  {
    id: 'g-chaqueta-tweed-crema',
    sku: 'VB-ABR-102',
    name: 'Chaqueta Corta Tweed Crema',
    slug: 'chaqueta-corta-tweed-crema',
    category: 'Abrigos y Chaquetas',
    price: 115,
    description:
      'Chaqueta estructurada de tweed bouclé en tono crema con botones metálicos dorados mate y bolsillos frontales. Combina a la perfección con vaqueros rectos o pantalón de vestir.',
    details: [
      'Cuello redondo limpio con ribete ligeramente deshilachado',
      'Botones dorados cepillados en cierre frontal y bolsillos',
      'Forro interior completo para mayor comodidad',
      'Corte a la cadera que equilibra cualquier look diario',
    ],
    composition: '65% Algodón, 28% Poliéster reciclado, 7% Viscosa.',
    care: 'Limpieza en seco o lavado delicado en frío.',
    colors: [
      { name: 'Crema', hex: '#F1ECE1' },
      { name: 'Fucsia', hex: '#D81B60' },
      { name: 'Rosa Palo', hex: '#E8A5B8' },
      { name: 'Azul Cobalto', hex: '#1D4ED8' },
      { name: 'Negro', hex: '#141414' },
    ],
    sizes: [
      { size: 'XS', stock: 4 },
      { size: 'S', stock: 7 },
      { size: 'M', stock: 6 },
      { size: 'L', stock: 4 },
      { size: 'XL', stock: 2 },
    ],
    media: [
      {
        id: 'm-tweed-1',
        type: 'image',
        url: ASSET_PATHS.tweedJacket,
        alt: 'Chaqueta Corta Tweed Crema de mujer combinada con vaqueros',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T10:15:00.000Z',
  },
  {
    id: 'g-conjunto-chaleco-perla',
    sku: 'VB-CON-103',
    name: 'Conjunto Chaleco y Pantalón Perla',
    slug: 'conjunto-chaleco-pantalon-perla',
    category: 'Conjuntos y Blusas',
    price: 149,
    description:
      'Total look de dos piezas compuesto por chaleco entallado de doble botonadura y pantalón de pinzas de pierna ancha en tono gris perla luminoso.',
    details: [
      'Incluye chaleco entallado y pantalón palazzo de tiro alto',
      'Pinzas delanteras que alargan visualmente la pierna',
      'Tejido con caída impecable que apenas se arruga',
      'Puedes llevar ambas piezas juntas o combinarlas por separado',
    ],
    composition: '72% Poliéster sastre, 24% Viscosa, 4% Elastano.',
    care: 'Lavar a 30 °C en programa suave. No usar secadora.',
    colors: [
      { name: 'Perla', hex: '#CBC8C1' },
      { name: 'Arena', hex: '#D8CEBC' },
      { name: 'Coral', hex: '#FF5C35' },
      { name: 'Azul Noche', hex: '#1B2A44' },
      { name: 'Negro', hex: '#141414' },
    ],
    sizes: [
      { size: 'XS', stock: 2 },
      { size: 'S', stock: 5 },
      { size: 'M', stock: 7 },
      { size: 'L', stock: 4 },
      { size: 'XL', stock: 1 },
    ],
    media: [
      {
        id: 'm-conjunto-1',
        type: 'image',
        url: ASSET_PATHS.vestSetPearl,
        alt: 'Conjunto femenino de chaleco sastre y pantalón ancho gris perla',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T10:30:00.000Z',
  },
  {
    id: 'g-blusa-seda-palazzo',
    sku: 'VB-CON-104',
    name: 'Blusa Fluida Marfil & Palazzo Negro',
    slug: 'blusa-fluida-marfil-palazzo-negro',
    category: 'Conjuntos y Blusas',
    price: 94,
    description:
      'Blusa cruzada de caída sedosa con cuello drapeado suave, pensada para llevar con pantalón palazzo negro de tiro alto tanto en oficina como en planes de tarde.',
    details: [
      'Cuello en pico suave con solapa fluida',
      'Puños amplios con botón forrado',
      'Tacto fresco y ligero con caída elegante',
      'Básico imprescindible de fondo de armario femenino',
    ],
    composition: '100% Viscosa satinada de tacto seda.',
    care: 'Lavar a mano o a máquina en frío con bolsa protectora.',
    colors: [
      { name: 'Blanco', hex: '#F8F7F4' },
      { name: 'Champagne', hex: '#DFCBB2' },
      { name: 'Rosa Palo', hex: '#E8A5B8' },
      { name: 'Coral', hex: '#FF5C35' },
      { name: 'Lila Lavanda', hex: '#9D79D6' },
      { name: 'Negro', hex: '#141414' },
    ],
    sizes: [
      { size: 'XS', stock: 5 },
      { size: 'S', stock: 8 },
      { size: 'M', stock: 9 },
      { size: 'L', stock: 5 },
      { size: 'XL', stock: 3 },
    ],
    media: [
      {
        id: 'm-blusa-1',
        type: 'image',
        url: ASSET_PATHS.blousePalazzo,
        alt: 'Blusa fluida marfil combinada con pantalón palazzo negro de mujer',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T10:45:00.000Z',
  },
  {
    id: 'g-falda-satinada-champagne',
    sku: 'VB-PUN-105',
    name: 'Falda Midi Satinada Champagne',
    slug: 'falda-midi-satinada-champagne',
    category: 'Punto y Faldas',
    price: 69,
    description:
      'Falda midi cortada al bies en tejido satinado color champagne con cintura elástica oculta. Versátil para combinar con cárdigan fino, camiseta básica o americana.',
    details: [
      'Corte al bies que se adapta con suavidad sin marcar',
      'Cintura limpia con goma interior invisible',
      'Brillo satinado discreto apto para día y noche',
      'Ideal con mocasines, botines o sandalias',
    ],
    composition: '100% Satén fluido de poliéster premium.',
    care: 'Lavar a 30 °C en programa delicado. Planchar con vapor.',
    colors: [
      { name: 'Champagne', hex: '#DFCBB2' },
      { name: 'Fucsia', hex: '#D81B60' },
      { name: 'Verde Esmeralda', hex: '#047857' },
      { name: 'Burdeos', hex: '#6E1423' },
      { name: 'Obsidiana', hex: '#171717' },
    ],
    sizes: [
      { size: 'XS', stock: 4 },
      { size: 'S', stock: 7 },
      { size: 'M', stock: 8 },
      { size: 'L', stock: 4 },
      { size: 'XL', stock: 2 },
    ],
    media: [
      {
        id: 'm-falda-1',
        type: 'image',
        url: ASSET_PATHS.satinSkirt,
        alt: 'Falda midi satinada champagne de mujer con cárdigan negro',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T11:00:00.000Z',
  },
  {
    id: 'g-trench-siena',
    sku: 'VB-ABR-106',
    name: 'Gabardina Clásica Piedra',
    slug: 'gabardina-clasica-piedra',
    category: 'Abrigos y Chaquetas',
    price: 169,
    compareAtPrice: 195,
    description:
      'Gabardina midi de doble botonadura en sarga de algodón resistente al agua, con solapa amplia y cinturón a juego. La prenda estrella de entretiempo.',
    details: [
      'Corte midi recto con abertura trasera para mayor comodidad',
      'Cinturón extraíble con hebilla forrada',
      'Bolsillos laterales amplios y forro interior transpirable',
      'Tejido con cuerpo que mantiene siempre su forma',
    ],
    composition: '100% Algodón sarga de alto gramaje.',
    care: 'Limpieza en seco suave. Vapor vertical ligero.',
    colors: [
      { name: 'Piedra', hex: '#C6BFA9' },
      { name: 'Camel', hex: '#B7936B' },
      { name: 'Rojo Pasarela', hex: '#D90429' },
      { name: 'Azul Noche', hex: '#1B2A44' },
      { name: 'Grafito', hex: '#3B3D40' },
    ],
    sizes: [
      { size: 'XS', stock: 3 },
      { size: 'S', stock: 6 },
      { size: 'M', stock: 8 },
      { size: 'L', stock: 4 },
      { size: 'XL', stock: 2 },
    ],
    media: [
      {
        id: 'm-trench-1',
        type: 'image',
        url: ASSET_PATHS.trench,
        alt: 'Gabardina clásica de mujer color piedra con cinturón',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T11:15:00.000Z',
  },
  {
    id: 'g-vestido-obsidiana',
    sku: 'VB-VES-107',
    name: 'Vestido Midi Seda Obsidiana',
    slug: 'vestido-midi-seda-obsidiana',
    category: 'Vestidos',
    price: 139,
    description:
      'Vestido midi negro de escote cuadrado y manga francesa con caída fluida al bies. Una silueta minimalista e infalible para cualquier evento.',
    details: [
      'Escote cuadrado elegante que realza las clavículas',
      'Manga francesa limpia y cremallera lateral invisible',
      'Caída fluida de movimiento ligero',
      'Básico negro de noche listo para llevar',
    ],
    composition: '82% Viscosa seda, 18% Poliamida.',
    care: 'Lavar en frío programa delicado o limpieza en seco.',
    colors: [
      { name: 'Obsidiana', hex: '#171717' },
      { name: 'Rojo Pasarela', hex: '#D90429' },
      { name: 'Fucsia', hex: '#D81B60' },
      { name: 'Burdeos', hex: '#6E1423' },
      { name: 'Marfil', hex: '#EFECE3' },
    ],
    sizes: [
      { size: 'XS', stock: 4 },
      { size: 'S', stock: 5 },
      { size: 'M', stock: 7 },
      { size: 'L', stock: 3 },
      { size: 'XL', stock: 1 },
    ],
    media: [
      {
        id: 'm-dress-1',
        type: 'image',
        url: ASSET_PATHS.dressBlack,
        alt: 'Vestido midi negro de mujer con escote cuadrado',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T11:30:00.000Z',
  },
  {
    id: 'g-americana-marfil',
    sku: 'VB-ABR-108',
    name: 'Americana Sastre Marfil',
    slug: 'americana-sastre-marfil',
    category: 'Abrigos y Chaquetas',
    price: 135,
    description:
      'Americana blanca marfil de corte relajado con botones efecto carey y bolsillos de plastón. Perfecta sobre camiseta blanca, vestidos o conjunto sastre.',
    details: [
      'Hombro estructurado ligero para un ajuste favorecedor',
      'Botones efecto carey y bolsillos frontales prácticos',
      'Forro interior suave que facilita ponerla sobre punto o blusas',
      'Tono marfil luminoso que eleva cualquier estilismo',
    ],
    composition: '62% Lana ligera, 38% Lino natural.',
    care: 'Limpieza en seco. Cepillar suavemente tras su uso.',
    colors: [
      { name: 'Marfil', hex: '#EFECE3' },
      { name: 'Fucsia', hex: '#D81B60' },
      { name: 'Azul Cobalto', hex: '#1D4ED8' },
      { name: 'Arena', hex: '#D8CEBC' },
      { name: 'Negro', hex: '#141414' },
    ],
    sizes: [
      { size: 'XS', stock: 2 },
      { size: 'S', stock: 4 },
      { size: 'M', stock: 6 },
      { size: 'L', stock: 3 },
      { size: 'XL', stock: 1 },
    ],
    media: [
      {
        id: 'm-blazer-1',
        type: 'image',
        url: ASSET_PATHS.blazerIvory,
        alt: 'Americana sastre color marfil de mujer',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T11:45:00.000Z',
  },
  {
    id: 'g-jersey-bruma',
    sku: 'VB-PUN-109',
    name: 'Jersey Punto Canalé Bruma',
    slug: 'jersey-punto-canale-bruma',
    category: 'Punto y Faldas',
    price: 89,
    description:
      'Jersey de cuello vuelto en punto canalé fino de tacto ultra suave en tono topo bruma. Ligero, cálido y fácil de llevar solo o bajo abrigos y americanas.',
    details: [
      'Punto canalé fino elástico que estiliza sin apretar',
      'Cuello vuelto suave que mantiene la forma',
      'Tacto cálido y agradable sobre la piel',
      'Imprescindible de temporada en colores neutros',
    ],
    composition: '50% Cashmere y lana merino, 50% Algodón peinado.',
    care: 'Lavar a mano en agua fría y secar en plano.',
    colors: [
      { name: 'Bruma', hex: '#918A81' },
      { name: 'Coral', hex: '#FF5C35' },
      { name: 'Lila Lavanda', hex: '#9D79D6' },
      { name: 'Mostaza', hex: '#D99B26' },
      { name: 'Rosa Palo', hex: '#E8A5B8' },
      { name: 'Carbón', hex: '#28282A' },
    ],
    sizes: [
      { size: 'XS', stock: 2 },
      { size: 'S', stock: 5 },
      { size: 'M', stock: 6 },
      { size: 'L', stock: 3 },
      { size: 'XL', stock: 2 },
    ],
    media: [
      {
        id: 'm-knit-1',
        type: 'image',
        url: ASSET_PATHS.knitTaupe,
        alt: 'Jersey de punto canalé color topo bruma para mujer',
      },
    ],
    featured: true,
    status: 'published',
    updatedAt: '2026-12-03T12:00:00.000Z',
  },
];

export const INITIAL_APPEARANCE: SiteAppearance = {
  brandName: 'Vera Boutique',
  theme: DEFAULT_THEME,
  announcementText: '',
  showAnnouncement: false,
  heroEyebrow: 'Nueva Colección Mujer · Tienda Online',
  heroHeadline: 'Moda femenina actual',
  heroHeadlineItalic: 'lista para estrenar hoy.',
  heroSubheadline:
    'Vestidos, conjuntos, abrigos y básicos seleccionados con el mejor estilo y calidad. Compra online en segundos o escríbenos por WhatsApp para asesorarte con tu talla.',
  heroCtaLabel: 'Ver colección mujer',
  heroMedia: {
    id: 'site-hero',
    type: 'image',
    url: ASSET_PATHS.hero,
    alt: 'Nueva colección de moda mujer en Vera Boutique',
  },
  lookbookTitle: 'Prendas en movimiento',
  lookbookSubtitle:
    'Descubre la caída real de cada prenda en video o crea tus propios reels desde tus fotos en el Estudio de Video para compartir en Instagram, TikTok y WhatsApp.',
  lookbookMedia: {
    id: 'site-lookbook',
    type: 'image',
    url: ASSET_PATHS.dressNavy,
    alt: 'Lookbook en movimiento de moda mujer',
  },
  atelierTitle: 'Tu boutique de moda y asesoramiento directo',
  atelierCopy:
    'Seleccionamos cada semana las prendas más favorecedoras y versátiles para tu armario: desde looks diarios hasta vestidos para ocasiones especiales. Si dudas entre dos tallas o buscas cómo combinar una prenda, te atendemos al momento por WhatsApp.',
  atelierDetailNote: 'Atención personalizada y pedidos por WhatsApp · +34 624 907 124',
  atelierMedia: {
    id: 'site-boutique',
    type: 'image',
    url: ASSET_PATHS.boutiqueInterior,
    alt: 'Interior de nuestra boutique de moda mujer con percheros seleccionados',
  },
  footerAddress: 'España · Envíos a toda la península en 24–48 h',
  footerEmail: 'hola@veraboutique.es',
  footerPhone: '+34 624 907 124',
  whatsappNumber: '34624907124',
  businessHours: 'Lunes a Sábado · 10:00 – 20:30',
  freeShippingThreshold: 120,
  shippingCost: 6,
  shippingSummary: 'Envío rápido 24–48 h',
  returnPolicySummary: 'Cambios de talla fáciles y devoluciones en 30 días.',
};

export const INITIAL_SEO: SeoConfig = {
  siteTitle: 'Vera Boutique — Tienda de Ropa de Mujer, Vestidos y Moda Actual',
  metaDescription:
    'Compra online ropa de mujer: vestidos, chaquetas tweed, conjuntos, blusas y punto seleccionados. Envío 24–48 h y atención directa por WhatsApp al +34 624 907 124.',
  keywords:
    'tienda de ropa mujer, vestidos mujer online, chaqueta tweed, conjuntos mujer, blusas elegantes, falda satinada, moda mujer España, comprar ropa WhatsApp',
  canonicalUrl: '',
  ogImage: {
    id: 'seo-og-image',
    type: 'image',
    url: ASSET_PATHS.hero,
    alt: 'Vera Boutique tienda de ropa de mujer',
  },
  twitterHandle: '@veraboutique',
  instagramUrl: 'https://instagram.com/veraboutique',
  facebookUrl: 'https://facebook.com/veraboutique',
  pinterestUrl: 'https://pinterest.com/veraboutique',
  tiktokUrl: 'https://tiktok.com/@veraboutique',
  storeCity: 'España',
  storeCountry: 'ES',
  currency: 'EUR',
  priceRange: '€€',
  enableIndexing: true,
};

export const INITIAL_STORE_STATE: StoreState = {
  garments: INITIAL_GARMENTS,
  appearance: INITIAL_APPEARANCE,
  seo: INITIAL_SEO,
  orders: [],
};

export function getTotalStock(garment: Garment): number {
  return garment.sizes.reduce((sum, entry) => sum + Math.max(0, entry.stock), 0);
}

export function formatCurrency(amount: number, currency: SeoConfig['currency'] = 'EUR'): string {
  const locale = currency === 'EUR' ? 'es-ES' : currency === 'MXN' ? 'es-MX' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}
