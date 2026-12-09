import type { MetadataRoute } from 'next';
import { getBaseUrl } from '@/utils/Helpers';
import { CRAWLABLE_PATHS } from '@/utils/Seo';

/**
 * Chỉ cho crawler vào các trang khách xem được; quy tắc `allow` dài hơn thắng `disallow: '/'`.
 *
 * @returns Cấu hình robots.txt.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: CRAWLABLE_PATHS,
      disallow: '/',
    },
    sitemap: `${getBaseUrl()}/sitemap.xml`,
  };
}
