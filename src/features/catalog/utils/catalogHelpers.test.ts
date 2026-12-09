/**
 * Unit test cho các hàm tiện ích của phân hệ Catalog & Discovery.
 */

import { describe, expect, it } from 'vitest';
import { ApiError } from '@/libs/AxiosClient';
import {
  buildSampleImportCsv,
  buildTikTokMobileDeepLink,
  computeDiscountPercent,
  formatMerchantDisplayName,
  isSafeHttpsUrl,
  normalizeCatalogProduct,
  normalizeDiscoveryHome,
  resolveCatalogErrorMessage,
  resolveMarketplaceProductUrl,
} from './catalogHelpers';

const UNSAFE_SCRIPT_URL = ['java', 'script:alert(1)'].join('');

describe('catalogHelpers', () => {
  it('accepts only https urls in isSafeHttpsUrl', () => {
    expect(isSafeHttpsUrl('https://shopee.vn/item-1')).toBeTruthy();
    expect(isSafeHttpsUrl('http://shopee.vn/item-1')).toBeFalsy();
    expect(isSafeHttpsUrl(UNSAFE_SCRIPT_URL)).toBeFalsy();
    expect(isSafeHttpsUrl('')).toBeFalsy();
  });

  it('formats merchant display labels accurately', () => {
    expect(formatMerchantDisplayName('SHOPEE')).toBe('Shopee Mall');
    expect(formatMerchantDisplayName('tiktok')).toBe('TikTok Shop');
    expect(formatMerchantDisplayName('LAZADA')).toBe('Lazada Mall');
    expect(formatMerchantDisplayName('WEBSITE')).toBe('Website Chính hãng');
  });

  it('computes rounded discount percentages only when original price is higher', () => {
    expect(computeDiscountPercent(300_000, 400_000)).toBe(25);
    expect(computeDiscountPercent(300_000, 300_000)).toBeUndefined();
    expect(computeDiscountPercent(300_000, null)).toBeUndefined();
  });

  it('maps backend ApiError codes into clear messages', () => {
    const apiErr = new ApiError('Request failed with status code 409', {
      status: 409,
      code: 'DUPLICATE_SKU',
    });
    const resolved = resolveCatalogErrorMessage(apiErr, 'Lỗi mặc định');

    expect(resolved.code).toBe('DUPLICATE_SKU');
    expect(resolved.message).toContain('SKU');
  });

  it('fills defaults for product fields omitted by the backend', () => {
    const product = normalizeCatalogProduct({
      id: 7,
      name: 'Nến thơm',
      price: 89_000,
      status: 'ACTIVE',
    });

    expect(product).toMatchObject({
      description: null,
      originalPrice: null,
      reviewCount: 0,
      images: [],
      tags: [],
      meanings: [],
    });
  });

  it('fills empty lists for discovery sections omitted by the backend', () => {
    const home = normalizeDiscoveryHome({
      todaysMeaning: { slug: 'biet-on', title: 'Biết ơn', quote: 'Cảm ơn' },
      collections: [
        { id: 1, sectionType: 'CUSTOM', title: 'Quà Tết', sortOrder: 1, isActive: true },
      ],
    });

    expect(home).toMatchObject({
      todaysMeaning: { description: '', featuredProducts: [] },
      dailyGiftIdeas: [],
      under100kCollection: [],
      collections: [{ items: [], subtitle: null }],
    });
  });

  it('builds a sample csv containing required headers and suffix', () => {
    const csv = buildSampleImportCsv('9999');

    expect(csv).toContain('sku,name,price,originalPrice,thumbnailUrl,affiliateUrl');
    expect(csv).toContain('GM-CSV-9999-A');
  });

  it('appends Vietnam region and locale params to bare TikTok Shop product URLs', () => {
    expect(
      resolveMarketplaceProductUrl({
        affiliateUrl: 'https://shop.tiktok.com/view/product/1730099135378262803',
        merchantName: 'TikTok Shop',
        productTitle: 'Hộp Quà Tặng',
      }),
    ).toBe('https://shop.tiktok.com/view/product/1730099135378262803?region=VN&locale=vi-VN');
  });

  it('builds Android intent deep link for TikTok Shop mobile taps', () => {
    const targetUrl =
      'https://shop.tiktok.com/view/product/1730099135378262803?region=VN&locale=vi-VN';

    const androidLink = buildTikTokMobileDeepLink({
      targetUrl,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile',
    });

    expect(androidLink?.platform).toBe('android');
    expect(androidLink?.deepLinkUrl).toContain('intent://ec/pdp?');
    expect(androidLink?.deepLinkUrl).toContain('package=com.ss.android.ugc.trill');
    expect(androidLink?.deepLinkUrl).toContain('1730099135378262803');
  });

  it('builds iOS scheme deep link and skips desktop user agents for TikTok Shop', () => {
    const targetUrl =
      'https://shop.tiktok.com/view/product/1730099135378262803?region=VN&locale=vi-VN';

    const iosLink = buildTikTokMobileDeepLink({
      targetUrl,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Safari/604.1',
    });

    expect(iosLink?.platform).toBe('ios');
    expect(iosLink?.deepLinkUrl).toContain('snssdk1180://ec/pdp?');
    expect(iosLink?.deepLinkUrl).toContain('1730099135378262803');

    const desktopLink = buildTikTokMobileDeepLink({
      targetUrl,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0',
    });

    expect(desktopLink).toBeNull();
  });
});
