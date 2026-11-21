import { describe, expect, it } from 'vitest';
import { calculateDraftSlotProbabilities } from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  parseFormFloat,
  parseFormInt,
  parseNullableFormInt,
  parseOptionalFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import {
  ADMIN_PRESET_BANKS,
  AdminApproveWithdrawalValidation,
  AdminBulkBankRowValidation,
  AdminBulkBanksValidation,
  AdminCoinConversionRuleValidation,
  AdminCoinSettingsValidation,
  AdminCreateBankValidation,
  AdminLuckySpinConfigValidation,
  AdminLuckySpinRewardValidation,
  AdminProSubscriptionPlanValidation,
  AdminRejectWithdrawalValidation,
  AdminRewardVideoFormValidation,
  AdminUpdateBankValidation,
  AdminVideoRewardSettingsValidation,
  AdminVoucherFormValidation,
  AdminVoucherImportCodesValidation,
  AdminWithdrawalSettingsValidation,
  MAX_REWARD_VIDEO_FILE_BYTES,
  validateAdminRewardVideoFile,
} from './AdminBillingValidation';

describe('admin billing validation schemas and form helpers', () => {
  describe('bank management schemas', () => {
    it('preserves leading zero in bankBin and enforces Direct Debit certification rules', () => {
      expect(ADMIN_PRESET_BANKS.length).toBeGreaterThan(0);

      const validWithdrawalOnly = AdminCreateBankValidation.safeParse({
        bankBin: '01201001',
        bankCode: 'sbv',
        bankName: 'Ngân hàng UAT',
        shortName: 'SBV',
        logoUrl: null,
        enabled: true,
        supportsWithdrawal: true,
        supportsAutoRenew: false,
        providerSupported: true,
        verifiedAt: null,
        source: 'ADMIN_MANUAL',
        existingMandatePolicy: 'PAUSE_RENEWAL_NOTIFY_USER',
        displayOrder: 1,
        note: null,
      });
      expect(validWithdrawalOnly.success).toBeTruthy();
      expect(validWithdrawalOnly.data?.bankBin).toBe('01201001');
      expect(validWithdrawalOnly.data?.bankCode).toBe('SBV');

      const invalidAutoRenew = AdminUpdateBankValidation.safeParse({
        expectedVersion: 2,
        bankCode: 'VCB',
        bankName: 'Vietcombank',
        enabled: true,
        supportsWithdrawal: true,
        supportsAutoRenew: true,
        providerSupported: false,
        verifiedAt: null,
        source: 'ADMIN_MANUAL',
        existingMandatePolicy: 'PAUSE_RENEWAL_NOTIFY_USER',
        displayOrder: 0,
      });
      expect(invalidAutoRenew.success).toBeFalsy();
    });

    it('accepts valid bulk bank rows and rejects empty bulk arrays', () => {
      const row = AdminBulkBankRowValidation.safeParse({
        bankBin: '01203001',
        bankCode: 'UATB',
        bankName: 'Ngân hàng UAT 2',
        enabled: true,
        supportsWithdrawal: true,
        supportsAutoRenew: false,
      });
      expect(row.success).toBeTruthy();

      const emptyBulk = AdminBulkBanksValidation.safeParse({ banks: [] });
      expect(emptyBulk.success).toBeFalsy();
    });
  });

  describe('pro subscription plan and reward video schemas', () => {
    it('locks tier to PRO and matches billingCycleDays to PRO_MONTHLY or PRO_YEARLY', () => {
      const validMonthly = AdminProSubscriptionPlanValidation.safeParse({
        code: 'PRO_MONTHLY',
        tier: 'PRO',
        name: 'GiftMatch Pro Tháng',
        priceVnd: 99_000,
        billingCycleDays: 30,
        trialDays: 0,
        isActive: true,
        benefits: { maxRecipients: 50, dailyFreeSpins: 3, bonusCoins: 300 },
      });
      expect(validMonthly.success).toBeTruthy();

      const mismatchedCycle = AdminProSubscriptionPlanValidation.safeParse({
        code: 'PRO_YEARLY',
        tier: 'PRO',
        name: 'GiftMatch Pro Năm',
        priceVnd: 990_000,
        billingCycleDays: 30,
        trialDays: 7,
        isActive: true,
        benefits: { maxRecipients: 100, dailyFreeSpins: 5, bonusCoins: 1000 },
      });
      expect(mismatchedCycle.success).toBeFalsy();
    });

    it('rejects unsupported video MIME or oversized files and locks repeatRewardAllowed to false', () => {
      expect(validateAdminRewardVideoFile({ type: 'video/mp4', size: 1024 }).valid).toBeTruthy();
      expect(validateAdminRewardVideoFile({ type: 'image/png', size: 1024 })).toStrictEqual({
        valid: false,
        errorKey: 'invalid_mime',
      });
      expect(
        validateAdminRewardVideoFile({
          type: 'video/webm',
          size: MAX_REWARD_VIDEO_FILE_BYTES + 1,
        }),
      ).toStrictEqual({
        valid: false,
        errorKey: 'exceeds_max_size',
      });

      const validVideo = AdminRewardVideoFormValidation.safeParse({
        title: 'Video nhận xu Tết',
        videoUrl: 'https://res.cloudinary.com/demo/video/upload/v1/sample.mp4',
        thumbnailUrl: 'https://res.cloudinary.com/demo/video/upload/v1/sample.jpg',
        durationSeconds: 30,
        rewardCoin: 25,
        aspectRatio: '9:16',
        displayOrder: 1,
        status: 'PUBLISHED',
      });
      expect(validVideo.success).toBeTruthy();

      const validSettings = AdminVideoRewardSettingsValidation.safeParse({
        expectedVersion: 1,
        enabled: true,
        coinPerView: 20,
        minWatchSeconds: 15,
        maxCoinPerDay: 100,
        repeatRewardAllowed: false,
      });
      expect(validSettings.success).toBeTruthy();
    });
  });

  describe('lucky spin and voucher schemas', () => {
    it('enforces rewardType cross-field constraints and calculates normalized slot probabilities', () => {
      expect(
        AdminLuckySpinConfigValidation.safeParse({
          name: 'Vòng quay mùa lễ hội',
          dailyFreeSpins: 1,
          freeSpinEnabled: true,
          paidSpinEnabled: true,
          paidSpinCostCoin: 50,
          dailyPaidSpinLimit: 5,
          exposeWeightsPublicly: true,
        }).success,
      ).toBeTruthy();

      expect(
        AdminLuckySpinRewardValidation.safeParse({
          name: 'Ô 100 xu',
          rewardType: 'COIN',
          coinAmount: 100,
          extraSpins: 0,
          probabilityWeight: 25,
          sortOrder: 1,
          isActive: true,
        }).success,
      ).toBeTruthy();

      expect(
        AdminLuckySpinRewardValidation.safeParse({
          name: 'Ô Voucher thiếu ID',
          rewardType: 'VOUCHER',
          coinAmount: 0,
          extraSpins: 0,
          voucherId: '',
          probabilityWeight: 10,
          sortOrder: 2,
          isActive: true,
        }).success,
      ).toBeFalsy();

      const summary = calculateDraftSlotProbabilities([
        { id: 1, rewardType: 'COIN', probabilityWeight: 30, isActive: true },
        { id: 2, rewardType: 'NONE', probabilityWeight: 70, isActive: true },
        { id: 3, rewardType: 'COIN', probabilityWeight: 50, isActive: false },
      ]);
      expect(summary).toStrictEqual({
        totalActiveWeight: 100,
        totalCoinProbabilityPct: 30,
        activeSlotCount: 2,
        slotPercentages: { 1: 30, 2: 70, 3: 0 },
      });
    });

    it('requires partner metadata for THIRD_PARTY vouchers and non-empty code imports', () => {
      const missingPartner = AdminVoucherFormValidation.safeParse({
        codePrefix: 'PARTNER50',
        title: 'Giảm 50K đối tác',
        sourceType: 'THIRD_PARTY',
        partnerName: '',
        partnerLicenseRef: '',
        costCoin: 500,
        quantity: 100,
        maxPerUser: 1,
        validFrom: '2026-11-01T00:00:00.000Z',
        validUntil: '2026-12-01T00:00:00.000Z',
        benefit: { discountType: 'FIXED_VND', discountValue: 50_000 },
        conditions: { minOrderVnd: 200_000 },
        status: 'ACTIVE',
      });
      expect(missingPartner.success).toBeFalsy();

      expect(AdminVoucherImportCodesValidation.safeParse({}).success).toBeFalsy();
      expect(
        AdminVoucherImportCodesValidation.safeParse({ codes: ['GIFT2026AA'] }).success,
      ).toBeTruthy();
    });
  });

  describe('conversion, withdrawal review, coin settings, and form parsers', () => {
    it('rejects inverted min/max coin bounds and short withdrawal rejection reasons', () => {
      expect(
        AdminCoinConversionRuleValidation.safeParse({
          expectedVersion: 1,
          enabled: true,
          coinUnit: 1,
          vndUnit: 100,
          roundingMode: 'FLOOR',
          minCoinAmount: 5000,
          maxCoinAmount: 1000,
          feeType: 'FLAT',
          flatFeeVnd: 2000,
          feeBps: 0,
          minNetVnd: 10_000,
          quoteTtlSeconds: 180,
        }).success,
      ).toBeFalsy();

      expect(
        AdminWithdrawalSettingsValidation.safeParse({
          expectedVersion: 1,
          enabled: true,
          minCoinAmount: 500,
          maxCoinAmount: 10_000,
          dailyMaxCoin: 50_000,
          dailyMaxCount: 3,
          cooldownSeconds: 60,
          autoRejectEnabled: true,
          pendingAutoRejectAfterHours: null,
        }).success,
      ).toBeFalsy();

      expect(
        AdminApproveWithdrawalValidation.safeParse({ expectedStatus: 'PENDING' }).success,
      ).toBeTruthy();
      expect(
        AdminRejectWithdrawalValidation.safeParse({ expectedStatus: 'PENDING', reason: 'ab' })
          .success,
      ).toBeFalsy();
      expect(
        AdminCoinSettingsValidation.safeParse({
          expectedVersion: 1,
          referral: {
            enabled: true,
            eligibleStage: 'BOTH',
            referrerRewardCoin: 100,
            refereeRewardCoin: 50,
          },
        }).success,
      ).toBeTruthy();
    });

    it('coerces numeric and nullable string form inputs without Number.parseInt', () => {
      expect(parseFormInt(' 42.9 ', 0)).toBe(42);
      expect(parseFormFloat(' 12.5 ', 0)).toBe(12.5);
      expect(parseOptionalFormInt('   ')).toBeUndefined();
      expect(parseNullableFormInt('')).toBeNull();
      expect({ nulled: trimToNull('  '), undef: trimToUndefined(' ok ') }).toStrictEqual({
        nulled: null,
        undef: 'ok',
      });
    });
  });
});
