import { getTotalStock } from '../data/initialStore';
import type { Garment, SeoConfig, SiteAppearance } from '../types/store';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function resolveSiteUrl(seo: SeoConfig): string {
  if (seo.canonicalUrl.trim()) {
    return seo.canonicalUrl.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '');
  }
  return 'https://veraatelier.es';
}

export function resolveAbsoluteMediaUrl(url: string, siteUrl: string): string {
  if (!url) return `${siteUrl}/src/assets/images/hero_atelier_campaign_1796403503817.jpg`;
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('blob:') ||
    url.startsWith('data:')
  ) {
    return url;
  }
  return `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function buildSchemaJsonLd(
  seo: SeoConfig,
  appearance: SiteAppearance,
  garments: Garment[]
): Record<string, unknown> {
  const siteUrl = resolveSiteUrl(seo);
  const ogImageUrl = resolveAbsoluteMediaUrl(seo.ogImage.url, siteUrl);
  const published = garments.filter((g) => g.status === 'published');

  const sameAs = [seo.instagramUrl, seo.facebookUrl, seo.pinterestUrl, seo.tiktokUrl].filter(
    (u) => u && u.trim().length > 0
  );

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ClothingStore',
        '@id': `${siteUrl}#store`,
        name: appearance.brandName,
        url: siteUrl,
        description: seo.metaDescription,
        image: ogImageUrl,
        telephone: appearance.footerPhone,
        email: appearance.footerEmail,
        priceRange: seo.priceRange,
        address: {
          '@type': 'PostalAddress',
          streetAddress: appearance.footerAddress,
          addressLocality: seo.storeCity,
          addressCountry: seo.storeCountry,
        },
        sameAs,
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}#website`,
        url: siteUrl,
        name: appearance.brandName,
        inLanguage: 'es',
      },
      {
        '@type': 'ItemList',
        name: `Catálogo de ${appearance.brandName}`,
        numberOfItems: published.length,
        itemListElement: published.map((g, index) => {
          const totalStock = getTotalStock(g);
          const firstImage = g.media.find((m) => m.type === 'image') ?? g.media[0];
          return {
            '@type': 'ListItem',
            position: index + 1,
            item: {
              '@type': 'Product',
              name: g.name,
              sku: g.sku,
              category: g.category,
              description: g.description,
              image: firstImage ? resolveAbsoluteMediaUrl(firstImage.url, siteUrl) : ogImageUrl,
              brand: {
                '@type': 'Brand',
                name: appearance.brandName,
              },
              offers: {
                '@type': 'Offer',
                price: String(g.price),
                priceCurrency: seo.currency,
                availability:
                  totalStock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
                url: `${siteUrl}#prenda-${g.slug}`,
              },
            },
          };
        }),
      },
    ],
  };
}

export function buildHtmlMetaSnippet(seo: SeoConfig, appearance: SiteAppearance): string {
  const siteUrl = resolveSiteUrl(seo);
  const ogImage = resolveAbsoluteMediaUrl(seo.ogImage.url, siteUrl);
  return [
    `<title>${seo.siteTitle}</title>`,
    `<meta name="description" content="${seo.metaDescription}" />`,
    `<meta name="keywords" content="${seo.keywords}" />`,
    `<meta name="robots" content="${seo.enableIndexing ? 'index, follow' : 'noindex, nofollow'}" />`,
    `<link rel="canonical" href="${siteUrl}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${appearance.brandName}" />`,
    `<meta property="og:url" content="${siteUrl}" />`,
    `<meta property="og:title" content="${seo.siteTitle}" />`,
    `<meta property="og:description" content="${seo.metaDescription}" />`,
    `<meta property="og:image" content="${ogImage}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="${seo.twitterHandle}" />`,
    `<meta name="twitter:title" content="${seo.siteTitle}" />`,
    `<meta name="twitter:description" content="${seo.metaDescription}" />`,
    `<meta name="twitter:image" content="${ogImage}" />`,
  ].join('\n');
}

export function buildSitemapXml(seo: SeoConfig, garments: Garment[]): string {
  const siteUrl = resolveSiteUrl(seo);
  const today = new Date().toISOString().slice(0, 10);
  const published = garments.filter((g) => g.status === 'published');

  const urls = [
    `  <url>\n    <loc>${siteUrl}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    ...published.map(
      (g) =>
        `  <url>\n    <loc>${siteUrl}/#prenda-${g.slug}</loc>\n    <lastmod>${(g.updatedAt || today).slice(0, 10)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
    ),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function buildRobotsTxt(seo: SeoConfig): string {
  const siteUrl = resolveSiteUrl(seo);
  if (!seo.enableIndexing) {
    return `User-agent: *\nDisallow: /\n`;
  }
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}

function escapeFeedCsv(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildMultiPlatformCatalogFeedCsv(
  seo: SeoConfig,
  appearance: SiteAppearance,
  garments: Garment[]
): string {
  const siteUrl = resolveSiteUrl(seo);
  const published = garments.filter((g) => g.status === 'published');
  const headers = [
    'id',
    'title',
    'description',
    'availability',
    'condition',
    'price',
    'link',
    'image_link',
    'brand',
    'google_product_category',
  ];

  const rows = published.map((g) => {
    const stock = getTotalStock(g);
    const firstImg = g.media.find((m) => m.type === 'image') ?? g.media[0];
    const imageLink = resolveAbsoluteMediaUrl(firstImg?.url ?? seo.ogImage.url, siteUrl);
    return [
      g.sku,
      g.name,
      g.description,
      stock > 0 ? 'in stock' : 'out of stock',
      'new',
      `${g.price.toFixed(2)} ${seo.currency}`,
      `${siteUrl}/#prenda-${g.slug}`,
      imageLink,
      appearance.brandName,
      `Apparel & Accessories > Clothing > ${g.category}`,
    ]
      .map(escapeFeedCsv)
      .join(',');
  });

  return `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
}

export function syncSeoToDocument(
  seo: SeoConfig,
  appearance: SiteAppearance,
  garments: Garment[]
): void {
  if (typeof document === 'undefined') return;
  const siteUrl = resolveSiteUrl(seo);
  const ogImageUrl = resolveAbsoluteMediaUrl(seo.ogImage.url, siteUrl);

  document.title = seo.siteTitle;
  upsertCanonical(siteUrl);
  upsertMeta('name', 'description', seo.metaDescription);
  upsertMeta('name', 'keywords', seo.keywords);
  upsertMeta('name', 'robots', seo.enableIndexing ? 'index, follow' : 'noindex, nofollow');

  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:site_name', appearance.brandName);
  upsertMeta('property', 'og:url', siteUrl);
  upsertMeta('property', 'og:title', seo.siteTitle);
  upsertMeta('property', 'og:description', seo.metaDescription);
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('property', 'og:image:alt', seo.ogImage.alt || appearance.brandName);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:site', seo.twitterHandle);
  upsertMeta('name', 'twitter:title', seo.siteTitle);
  upsertMeta('name', 'twitter:description', seo.metaDescription);
  upsertMeta('name', 'twitter:image', ogImageUrl);

  let script = document.getElementById('vera-schema-ldjson') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'vera-schema-ldjson';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(buildSchemaJsonLd(seo, appearance, garments), null, 2);
}
