import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { FEATURED_COLLECTIONS } from '@/constants/preview-catalog';

/**
 * Phase 4 sitemap foundation — lists implemented storefront routes only.
 * Live DB-backed product URLs populate when Supabase staging/production connects.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_CONFIG.siteUrl;
  const staticRoutes = [
    '',
    '/shop',
    '/collections',
    '/wishlist',
    '/about',
    '/contact',
    '/visit-store',
  ];
  const collectionRoutes = FEATURED_COLLECTIONS.map(
    (col) => `/collections/${col.slug}`,
  );
  const allRoutes = [...staticRoutes, ...collectionRoutes];

  return allRoutes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/shop' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route === '/shop' ? 0.9 : 0.7,
  }));
}
