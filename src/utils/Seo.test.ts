import { describe, expect, it } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { buildPageMetadata, DEFAULT_OG_IMAGE, serializeJsonLd } from './Seo';

describe('Seo', () => {
  describe(buildPageMetadata, () => {
    it('sets canonical and Open Graph URL from the path', () => {
      const metadata = buildPageMetadata({
        title: 'Đăng nhập',
        description: 'Đăng nhập vào GiftMatch.',
        path: '/dang-nhap',
      });

      expect(metadata.alternates?.canonical).toBe('/dang-nhap');
      expect(metadata.openGraph).toMatchObject({
        title: 'Đăng nhập',
        description: 'Đăng nhập vào GiftMatch.',
        url: '/dang-nhap',
        siteName: 'GiftMatch',
        images: [DEFAULT_OG_IMAGE],
      });
      expect(metadata.robots).toBeUndefined();
    });

    it('adds noindex when the page opts out of indexing', () => {
      const metadata = buildPageMetadata({
        title: 'Quên mật khẩu',
        description: 'Khôi phục mật khẩu.',
        path: '/quen-mat-khau',
        noIndex: true,
      });

      expect(metadata.robots).toStrictEqual({ index: false, follow: false });
    });
  });

  describe(serializeJsonLd, () => {
    it('escapes angle brackets to prevent script injection', () => {
      const json = serializeJsonLd({ name: '</script><script>alert(1)</script>' });

      expect(json).not.toContain('<');
      expect(JSON.parse(json)).toStrictEqual({ name: '</script><script>alert(1)</script>' });
    });
  });

  describe(robots, () => {
    it('allows only guest-visible routes and points to the sitemap', () => {
      const config = robots();

      expect(config.rules).toMatchObject({
        allow: expect.arrayContaining(['/$', '/dang-nhap', '/dang-ky', '/opengraph-image']),
        disallow: '/',
      });
      expect(config.sitemap).toMatch(/\/sitemap\.xml$/u);
    });
  });

  describe(sitemap, () => {
    it('lists only public pages', () => {
      const paths = sitemap().map((entry) => new URL(entry.url).pathname);

      expect(paths).toStrictEqual(['/', '/dang-ky', '/dang-nhap']);
    });
  });
});
