import { describe, expect, it } from 'vitest';
import {
  calculateDraftSlotProbabilities,
  sumActiveSlotProbabilityPct,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  parseFormFloat,
  parseFormInt,
  parseNullableFormInt,
  parseOptionalFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { splitWheelPctEvenly } from '@/features/admin-billing/utils/luckySpinWheelForm';
import {
  AdminApproveWithdrawalValidation,
  AdminBulkBankRowValidation,
  AdminBulkBanksValidation,
  AdminCoinConversionRuleValidation,
  AdminCoinSettingsValidation,
  AdminCreateBankValidation,
  AdminFreeSubscriptionPlanValidation,
  AdminLuckySpinConfigValidation,
  AdminLuckySpinRewardValidation,
  AdminLuckySpinWheelSlotValidation,
  AdminLuckySpinWheelValidation,
  AdminProSubscriptionPlanValidation,
  AdminRejectWithdrawalValidation,
  AdminRewardVideoFormValidation,
  AdminUpdateBankValidation,
  AdminVideoRewardSettingsValidation,
  AdminVoucherFormValidation,
  AdminVoucherImportCodesValidation,
  AdminWithdrawalSettingsValidation,
  MAX_REWARD_THUMBNAIL_FILE_BYTES,
  MAX_REWARD_VIDEO_FILE_BYTES,
  validateAdminRewardThumbnailFile,
  validateAdminRewardVideoFile,
} from './AdminBillingValidation';

describe('admin billing validation schemas and form helpers', () => {
  describe('bank management schemas', () => {
    it('preserves leading zero in bankBin and enforces Direct Debit certification rules', () => {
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

      const validFreeUpdate = AdminFreeSubscriptionPlanValidation.safeParse({
        expectedVersion: 1,
        code: 'FREE',
        tier: 'FREE',
        name: 'Gói Miễn Phí Nâng Cấp',
        description: 'Gói mặc định cho mọi tài khoản mới',
        priceVnd: 0,
        billingCycle: null,
        billingCycleDays: 45,
        trialDays: 0,
        isActive: true,
        benefits: { maxRecipients: 5, dailyFreeSpins: 2, bonusCoins: 50 },
      });
      expect(validFreeUpdate.success).toBeTruthy();

      const invalidFreeZeroRecipients = AdminFreeSubscriptionPlanValidation.safeParse({
        expectedVersion: 1,
        code: 'FREE',
        tier: 'FREE',
        name: 'Gói Miễn Phí',
        priceVnd: 0,
        billingCycle: null,
        billingCycleDays: 30,
        trialDays: 0,
        isActive: true,
        benefits: { maxRecipients: 0, dailyFreeSpins: 1, bonusCoins: 0 },
      });
      expect(invalidFreeZeroRecipients.success).toBeFalsy();

      const invalidFreeDeactivated = AdminFreeSubscriptionPlanValidation.safeParse({
        expectedVersion: 1,
        code: 'FREE',
        tier: 'FREE',
        name: 'Gói Miễn Phí',
        priceVnd: 0,
        billingCycle: null,
        billingCycleDays: 30,
        trialDays: 0,
        isActive: false,
        benefits: { maxRecipients: 3, dailyFreeSpins: 1, bonusCoins: 0 },
      });
      expect(invalidFreeDeactivated.success).toBeFalsy();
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
        maxViewsPerDay: 5,
        repeatRewardAllowed: false,
      });
      expect(validSettings.success).toBeTruthy();
    });

    it('requires daily free reward views between 1 and 1000 and strips deprecated coin fields', () => {
      const base = { expectedVersion: 1, enabled: true, repeatRewardAllowed: false };

      expect(
        [0, 1001, 2.5].map(
          (maxViewsPerDay) =>
            AdminVideoRewardSettingsValidation.safeParse({ ...base, maxViewsPerDay }).success,
        ),
      ).toStrictEqual([false, false, false]);
      expect(AdminVideoRewardSettingsValidation.safeParse(base).success).toBeFalsy();

      const parsed = AdminVideoRewardSettingsValidation.safeParse({
        ...base,
        maxViewsPerDay: 1000,
        coinPerView: 20,
        maxCoinPerDay: 100,
      });
      expect(parsed.data).toStrictEqual({ ...base, maxViewsPerDay: 1000 });
    });

    it('requires a positive rewardCoin and the uploaded original duration for reward videos', () => {
      const video = {
        title: 'Video nhận xu Tết',
        videoUrl: 'https://res.cloudinary.com/demo/video/upload/v1/sample.mp4',
        thumbnailUrl: 'https://res.cloudinary.com/demo/video/upload/v1/sample.jpg',
        durationSeconds: 30,
        rewardCoin: 25,
        aspectRatio: '9:16',
        displayOrder: 1,
        status: 'PUBLISHED',
      };

      expect(
        [0, 100_001].map(
          (rewardCoin) =>
            AdminRewardVideoFormValidation.safeParse({ ...video, rewardCoin }).success,
        ),
      ).toStrictEqual([false, false]);
      expect(
        AdminRewardVideoFormValidation.safeParse({ ...video, durationSeconds: 0 }).success,
      ).toBeFalsy();
      expect(
        ['3:4', '1:1', '16:9', '9x16', ''].map(
          (aspectRatio) =>
            AdminRewardVideoFormValidation.safeParse({ ...video, aspectRatio }).success,
        ),
      ).toStrictEqual([true, true, false, false, false]);
    });

    it('accepts custom thumbnail images and local fallback media URLs while rejecting invalid files', () => {
      expect(
        validateAdminRewardThumbnailFile({ type: 'image/png', size: 2048 }).valid,
      ).toBeTruthy();
      expect(validateAdminRewardThumbnailFile({ type: 'video/mp4', size: 2048 })).toStrictEqual({
        valid: false,
        errorKey: 'invalid_mime',
      });
      expect(
        validateAdminRewardThumbnailFile({
          type: 'image/webp',
          size: MAX_REWARD_THUMBNAIL_FILE_BYTES + 1,
        }),
      ).toStrictEqual({
        valid: false,
        errorKey: 'exceeds_max_size',
      });

      const validLocalFallbackVideo = AdminRewardVideoFormValidation.safeParse({
        title: 'Video tải lên cục bộ',
        videoUrl: 'http://localhost:8080/api/v1/videos/media/rv_vid_abcdef123456.mp4',
        thumbnailUrl: 'http://localhost:8080/api/v1/videos/media/rv_thumb_abcdef123456.png',
        durationSeconds: 18,
        rewardCoin: 10,
        aspectRatio: '9:16',
        displayOrder: 0,
        status: 'DRAFT',
      });
      expect(validLocalFallbackVideo.success).toBeTruthy();
    });
  });

  describe('lucky spin and voucher schemas', () => {
    it('enforces rewardType cross-field constraints and calculates normalized slot probabilities', () => {
      expect(
        AdminLuckySpinConfigValidation.safeParse({
          name: 'Vòng quay mùa lễ hội',
          freeSpinEnabled: true,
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

    it('accepts a whole new wheel up to 100% and rejects wheels exceeding 100%', () => {
      const baseWheel = {
        name: 'Vòng quay Tết',
        freeSpinEnabled: true,
        exposeWeightsPublicly: true,
      };
      const coinSlot = {
        name: '10 xu',
        rewardType: 'COIN',
        probabilityPct: 60,
        coinAmount: 10,
        extraSpins: 0,
        voucherId: null,
        sortOrder: 1,
        isActive: true,
      };
      const noneSlot = {
        ...coinSlot,
        name: 'Chúc may mắn',
        rewardType: 'NONE',
        coinAmount: 0,
        sortOrder: 2,
      };

      expect(
        [40, 20].map(
          (pct) =>
            AdminLuckySpinWheelValidation.safeParse({
              ...baseWheel,
              slots: [coinSlot, { ...noneSlot, probabilityPct: pct }],
            }).success,
        ),
      ).toStrictEqual([true, true]);

      const exceeded = AdminLuckySpinWheelValidation.safeParse({
        ...baseWheel,
        slots: [coinSlot, { ...noneSlot, probabilityPct: 40.01 }],
      });
      expect(exceeded.success).toBeFalsy();
      expect(exceeded.error?.issues[0]?.path).toStrictEqual(['slots']);

      expect(
        AdminLuckySpinWheelValidation.safeParse({
          ...baseWheel,
          slots: [coinSlot, { ...noneSlot, probabilityPct: 80, isActive: false }],
        }).success,
      ).toBeTruthy();

      expect(
        AdminLuckySpinWheelValidation.safeParse({ ...baseWheel, slots: [] }).success,
      ).toBeFalsy();
    });

    it('rejects wheel slot rows with invalid rates or reward values', () => {
      const slot = {
        name: 'Ô thêm lượt',
        rewardType: 'EXTRA_SPIN',
        probabilityPct: 10,
        coinAmount: 0,
        extraSpins: 1,
        sortOrder: 1,
        isActive: true,
      };

      expect(AdminLuckySpinWheelSlotValidation.safeParse(slot).success).toBeTruthy();
      expect(
        AdminLuckySpinWheelSlotValidation.safeParse({ ...slot, probabilityPct: 0 }).success,
      ).toBeFalsy();
      expect(
        AdminLuckySpinWheelSlotValidation.safeParse({ ...slot, probabilityPct: 10.123 }).success,
      ).toBeFalsy();
      expect(
        AdminLuckySpinWheelSlotValidation.safeParse({ ...slot, extraSpins: 0 }).success,
      ).toBeFalsy();
      expect(
        AdminLuckySpinRewardValidation.safeParse({
          ...slot,
          probabilityWeight: 100.5,
          name: 'Ô quá tỉ lệ',
        }).success,
      ).toBeFalsy();
    });

    it('sums active slot percentages and splits 100% evenly across active rows', () => {
      expect(
        sumActiveSlotProbabilityPct([
          { isActive: true, probabilityPct: 33.33 },
          { isActive: true, probabilityPct: 33.33 },
          { isActive: false, probabilityPct: 50 },
        ]),
      ).toBe(66.66);

      const rows = splitWheelPctEvenly([
        { isActive: true, probabilityPct: '' },
        { isActive: false, probabilityPct: '5' },
        { isActive: true, probabilityPct: '' },
        { isActive: true, probabilityPct: '' },
      ]);
      expect(rows.map((row) => row.probabilityPct)).toStrictEqual(['33.33', '5', '33.33', '33.34']);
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

    it('enforces singleCode and positive quota rules for SINGLE_CODE vouchers', () => {
      const baseSingle = {
        codePrefix: 'GMV',
        title: 'Ưu đãi chào mừng 1 mã chung',
        sourceType: 'INTERNAL' as const,
        codeMode: 'SINGLE_CODE' as const,
        costCoin: 200,
        quantity: 100,
        maxPerUser: 1,
        validFrom: '2026-11-01T00:00:00.000Z',
        validUntil: '2026-12-01T00:00:00.000Z',
        benefit: { discountType: 'PERCENT' as const, discountValue: 10 },
        conditions: { minOrderVnd: 100_000 },
        status: 'ACTIVE' as const,
      };

      expect(
        AdminVoucherFormValidation.safeParse({ ...baseSingle, singleCode: '' }).success,
      ).toBeFalsy();
      expect(
        AdminVoucherFormValidation.safeParse({
          ...baseSingle,
          singleCode: '',
          requireSingleCode: false,
        }).success,
      ).toBeTruthy();
      expect(
        AdminVoucherFormValidation.safeParse({
          ...baseSingle,
          singleCode: 'GMV-CHAOMUNG-2026',
        }).success,
      ).toBeTruthy();
      expect(
        AdminVoucherFormValidation.safeParse({
          ...baseSingle,
          singleCode: 'GMV-CHAOMUNG-2026',
          quantity: 0,
        }).success,
      ).toBeFalsy();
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
