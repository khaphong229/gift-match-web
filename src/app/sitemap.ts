import type { MetadataRoute } from 'next';
import { getBaseUrl } from '@/utils/Helpers';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();

  const routes = [
    '',
    '/trang-chu',
    '/nguoi-nhan',
    '/lich',
    '/vi-xu',
    '/danh-sach-uoc',
    '/dang-nhap',
    '/dang-ky',
    '/dashboard',
    '/admin',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));
}
