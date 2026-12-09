import type { MetadataRoute } from 'next';
import { getBaseUrl } from '@/utils/Helpers';
import { SITEMAP_ROUTES } from '@/utils/Seo';

/**
 * Sitemap chỉ gồm các trang công khai; trang cần đăng nhập không được lập chỉ mục.
 *
 * @returns Danh sách URL cho sitemap.xml.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();

  return SITEMAP_ROUTES.map((route) => ({
    url: `${baseUrl}${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
