/**
 * Unit test cho các hàm tiện ích của phân hệ Catalog & Discovery.
 */

import { describe, expect, it } from 'vitest';
import { ApiError } from '@/libs/AxiosClient';
import {
  buildSampleImportCsv,
  computeDiscountPercent,
  formatMerchantDisplayName,
  isSafeHttpsUrl,
  resolveCatalogErrorMessage,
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

  it('builds a sample csv containing required headers and suffix', () => {
    const csv = buildSampleImportCsv('9999');

    expect(csv).toContain('sku,name,price,originalPrice,thumbnailUrl,affiliateUrl');
    expect(csv).toContain('GM-CSV-9999-A');
  });
});
