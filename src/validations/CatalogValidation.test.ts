/**
 * Unit test cho các Zod validation schemas của Catalog & Discovery.
 */

import { describe, expect, it } from 'vitest';
import {
  DiscoveryCollectionFormSchema,
  MeaningFormSchema,
  ProductFormSchema,
  TagFormSchema,
} from './CatalogValidation';

const UNSAFE_SCRIPT_URL = ['java', 'script:alert(1)'].join('');

describe('CatalogValidation', () => {
  describe('Product form validation', () => {
    it('accepts a compliant product payload', () => {
      const result = ProductFormSchema.safeParse({
        sku: 'GM-TEA-501',
        name: 'Bộ quà Trà Sen Hồ Tây',
        price: 350_000,
        originalPrice: 420_000,
        merchantSource: 'SHOPEE',
        affiliateUrl: 'https://shopee.vn/giftmatch-tea-501',
        thumbnailUrl: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574',
        customMeaningText: 'Chúc người thân luôn bình an và mạnh khỏe',
        tagSlugs: ['tra-thao-moc'],
        meaningSlugs: ['suc-khoe'],
      });

      expect(result.success).toBeTruthy();
    });

    it('rejects non-https affiliate urls', () => {
      const result = ProductFormSchema.safeParse({
        sku: 'GM-TEA-502',
        name: 'Bộ quà Trà Hoa',
        price: 250_000,
        merchantSource: 'SHOPEE',
        affiliateUrl: UNSAFE_SCRIPT_URL,
        customMeaningText: 'Món quà ý nghĩa',
        tagSlugs: [],
        meaningSlugs: [],
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects zero or negative prices and missing meaning text', () => {
      const result = ProductFormSchema.safeParse({
        sku: 'GM-TEA-503',
        name: 'Bộ quà Trà Hoa',
        price: 0,
        merchantSource: 'TIKTOK',
        affiliateUrl: 'https://shop.tiktok.com/tea',
        customMeaningText: '   ',
        tagSlugs: [],
        meaningSlugs: [],
      });

      expect(result.success).toBeFalsy();
    });
  });

  describe('Taxonomy and discovery schemas', () => {
    it('accepts tag, meaning, and discovery collection inputs', () => {
      expect(
        TagFormSchema.safeParse({ name: 'Đồ gốm', category: 'INTEREST', isActive: true }).success,
      ).toBeTruthy();
      expect(
        MeaningFormSchema.safeParse({
          name: 'Tri ân',
          description: 'Thể hiện tấm lòng biết ơn sâu sắc',
          isActive: true,
        }).success,
      ).toBeTruthy();
      expect(
        DiscoveryCollectionFormSchema.safeParse({
          sectionType: 'UNDER_300K',
          title: 'Quà dưới 300K',
          sortOrder: 2,
          isActive: true,
        }).success,
      ).toBeTruthy();
    });
  });
});
