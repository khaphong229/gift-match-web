import { describe, expect, it } from 'vitest';
import {
  formatVoucherBenefit,
  formatVoucherConditions,
  isRewardWonVoucher,
  normalizeMyVouchersSummary,
} from './voucherFormatters';

describe('voucher formatters', () => {
  describe('benefit formatting', () => {
    it('returns trimmed plain text benefit strings untouched', () => {
      expect(formatVoucherBenefit('  Giảm 50.000đ đơn quà tặng  ')).toBe(
        'Giảm 50.000đ đơn quà tặng',
      );
      expect(formatVoucherBenefit('   ')).toBeNull();
    });

    it('formats backend JSONB benefit objects for fixed VND, percent, and gift items', () => {
      expect(
        formatVoucherBenefit({
          discountType: 'FIXED_VND',
          discountValueVnd: 50_000,
        }),
      ).toBe('Giảm trực tiếp 50.000đ');

      expect(
        formatVoucherBenefit({
          discountType: 'PERCENT',
          discountValue: 15,
          maxDiscountVnd: 100_000,
        }),
      ).toBe('Giảm 15% (tối đa 100.000đ)');

      expect(
        formatVoucherBenefit({
          discountType: 'GIFT_ITEM',
          giftItemName: 'Hộp nến thơm',
        }),
      ).toBe('Tặng kèm: Hộp nến thơm');

      expect(
        formatVoucherBenefit({
          discountType: 'FIXED_VND',
          discountValue: 50_000,
          summary: 'Giảm ngay 50K tại Highlands',
        }),
      ).toBe('Giảm ngay 50K tại Highlands');
    });
  });

  describe('conditions formatting', () => {
    it('combines structured JSONB condition clauses into readable Vietnamese text', () => {
      const formatted = formatVoucherConditions({
        minOrderVnd: 200_000,
        applicablePlatform: 'GiftMatch App',
        stackable: false,
        nonRefundable: true,
      });

      expect(formatted).toContain('Áp dụng cho đơn từ 200.000đ');
      expect(formatted).toContain('Kênh áp dụng: GiftMatch App');
      expect(formatted).toContain('Không áp dụng đồng thời với ưu đãi khác');
      expect(formatted).toContain('Không hoàn xu sau khi quy đổi');
    });

    it('returns null when conditions object has no displayable fields', () => {
      expect(formatVoucherConditions({})).toBeNull();
      expect(formatVoucherConditions(null)).toBeNull();
    });
  });

  describe('reward channel detection and summary normalization', () => {
    it('distinguishes lucky-spin won vouchers from coin-exchanged vouchers', () => {
      expect(isRewardWonVoucher({ channel: 'LUCKY_SPIN', costCoinPaid: 0 })).toBeTruthy();
      expect(isRewardWonVoucher({ channel: 'WALLET_EXCHANGE', costCoinPaid: 100 })).toBeFalsy();
      expect(isRewardWonVoucher({ channel: 'WALLET_EXCHANGE', costCoinPaid: 0 })).toBeFalsy();
      expect(isRewardWonVoucher({ channel: 'PROMO_REWARD', costCoinPaid: 0 })).toBeTruthy();
    });

    it('normalizes voucher vault summary numbers safely', () => {
      expect(
        normalizeMyVouchersSummary({
          totalAll: 5,
          exchangedCount: 3,
          rewardWonCount: 2,
          usableCount: 4,
          usedCount: 1,
          expiredCount: 0,
        }),
      ).toStrictEqual({
        totalAll: 5,
        exchangedCount: 3,
        rewardWonCount: 2,
        usableCount: 4,
        usedCount: 1,
        expiredCount: 0,
      });
      expect(normalizeMyVouchersSummary(null)).toBeUndefined();
    });
  });
});
