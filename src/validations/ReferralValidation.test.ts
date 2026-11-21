import { describe, expect, it } from 'vitest';
import {
  ApplyReferralValidation,
  isValidReferralCode,
  OwnedVoucherChannelFilterSchema,
  OwnedVoucherStatusFilterSchema,
  ReferralCodeSchema,
  ReferralHistoryStatusFilterSchema,
  VoucherSourceFilterSchema,
} from './ReferralValidation';

describe('referral and voucher validation schemas', () => {
  describe('referral code validation', () => {
    it('accepts alphanumeric codes with hyphens and underscores between 4 and 32 characters', () => {
      expect(ReferralCodeSchema.safeParse('GIFT').success).toBeTruthy();
      expect(ReferralCodeSchema.safeParse('GIGI_2026-VIP').success).toBeTruthy();
      expect(ReferralCodeSchema.safeParse('A1234567890123456789012345678901').success).toBeTruthy();
      expect(isValidReferralCode('  PHUC_2026  ')).toBeTruthy();
    });

    it('trims surrounding whitespace when parsing apply referral payload', () => {
      const parsed = ApplyReferralValidation.parse({
        referralCode: '  GIGI-FRIEND_09  ',
      });

      expect(parsed.referralCode).toBe('GIGI-FRIEND_09');
    });

    it('rejects codes shorter than 4 or longer than 32 characters', () => {
      expect(ReferralCodeSchema.safeParse('ABC').success).toBeFalsy();
      expect(ReferralCodeSchema.safeParse('A'.repeat(33)).success).toBeFalsy();
      expect(isValidReferralCode('')).toBeFalsy();
      expect(isValidReferralCode(null)).toBeFalsy();
    });

    it('rejects codes containing spaces or special characters', () => {
      expect(ReferralCodeSchema.safeParse('GIFT CODE').success).toBeFalsy();
      expect(ReferralCodeSchema.safeParse('GIFT@2026').success).toBeFalsy();
      expect(ReferralCodeSchema.safeParse('MÃ_VIỆT').success).toBeFalsy();
    });
  });

  describe('status and source filter schemas', () => {
    it('parses referral history status filter values', () => {
      expect(ReferralHistoryStatusFilterSchema.safeParse('ALL').success).toBeTruthy();
      expect(ReferralHistoryStatusFilterSchema.safeParse('REWARDED').success).toBeTruthy();
      expect(
        ReferralHistoryStatusFilterSchema.safeParse('PENDING_ELIGIBILITY').success,
      ).toBeTruthy();
      expect(ReferralHistoryStatusFilterSchema.safeParse('UNKNOWN').success).toBeFalsy();
    });

    it('parses voucher catalog source and owned status filter values', () => {
      expect(VoucherSourceFilterSchema.safeParse('INTERNAL').success).toBeTruthy();
      expect(VoucherSourceFilterSchema.safeParse('THIRD_PARTY').success).toBeTruthy();
      expect(OwnedVoucherStatusFilterSchema.safeParse('ISSUED').success).toBeTruthy();
      expect(OwnedVoucherStatusFilterSchema.safeParse('EXPIRED').success).toBeTruthy();
      expect(OwnedVoucherStatusFilterSchema.safeParse('DELETED').success).toBeFalsy();
    });

    it('parses owned voucher channel filter values', () => {
      expect(OwnedVoucherChannelFilterSchema.safeParse('ALL').success).toBeTruthy();
      expect(OwnedVoucherChannelFilterSchema.safeParse('WALLET_EXCHANGE').success).toBeTruthy();
      expect(OwnedVoucherChannelFilterSchema.safeParse('LUCKY_SPIN').success).toBeTruthy();
      expect(OwnedVoucherChannelFilterSchema.safeParse('INVALID').success).toBeFalsy();
    });
  });
});
