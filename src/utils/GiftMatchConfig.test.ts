import { describe, expect, it } from 'vitest';
import {
  formatCurrencyVnd,
  getGiftMatchModulesByPillar,
  GiftMatchLimits,
  GiftMatchModules,
  isCharLimitReached,
} from './GiftMatchConfig';

describe('GiftMatchConfig', () => {
  describe('Module registry', () => {
    it('contains all 12 FRS MVP modules from M00 to M11', () => {
      expect(GiftMatchModules).toHaveLength(12);
      expect(GiftMatchModules[0]?.code).toBe('M00');
      expect(GiftMatchModules[11]?.code).toBe('M11');
    });

    it('filters modules by Give pillar', () => {
      const giveModules = getGiftMatchModulesByPillar('Give');

      expect(giveModules.map((item) => item.code)).toStrictEqual(['M02', 'M03', 'M04', 'M05']);
    });
  });

  describe('Currency formatting', () => {
    it('formats VND integer with dot thousand separators and currency suffix', () => {
      expect(formatCurrencyVnd(409_000)).toBe('409.000đ');
      expect(formatCurrencyVnd(1_250_000)).toBe('1.250.000đ');
    });

    it('clamps negative amounts to zero', () => {
      expect(formatCurrencyVnd(-500)).toBe('0đ');
    });
  });

  describe('Character limit detection', () => {
    it('returns true when trimmed NFC string reaches maximum length', () => {
      expect(isCharLimitReached('Chị Lan', 7)).toBeTruthy();
      expect(isCharLimitReached('Chị Lan', 10)).toBeFalsy();
    });

    it('enforces standard FRS limits', () => {
      expect(GiftMatchLimits.apiTimeoutMs).toBe(15_000);
      expect(GiftMatchLimits.maxRecipientsPerUser).toBe(50);
      expect(GiftMatchLimits.maxWishlistItemsPerUser).toBe(200);
    });
  });
});
