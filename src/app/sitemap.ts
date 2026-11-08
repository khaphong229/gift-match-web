import type { MetadataRoute } from 'next';
import { getBaseUrl } from '@/utils/Helpers';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();

  const routes = [
    '',
    '/recipients',
    '/calendar',
    '/wallet',
    '/wishlist',
    '/sign-in',
    '/sign-up',
    '/dashboard',
    '/admin',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));
}
