/**
 * Các schema Zod v4 kiểm tra toàn bộ biểu mẫu quản trị Admin Billing & Gift Coin (`M09` & `M10`),
 * tái sử dụng trực tiếp `BankBinSchema` và `POPULAR_VIETNAM_BANKS` từ `WithdrawalValidation.ts`
 * để bảo toàn tuyệt đối chữ số `0` đầu của `bankBin`.
 */

import * as z from 'zod';
import { BankBinSchema, POPULAR_VIETNAM_BANKS } from './WithdrawalValidation';

/**
 * Preset Vietnam Napas bank option enriched with canonical `bankCode` for Admin Bank forms.
 *
 * @public
 */
export type AdminPresetBankOption = {
  bankBin: string;
  bankCode: string;
  shortName: string;
  bankName: string;
};

const BANK_CODE_BY_BIN: Record<string, string> = {
  '970436': 'VCB',
  '970415': 'CTG',
  '970418': 'BIDV',
  '970407': 'TCB',
  '970422': 'MB',
  '970416': 'ACB',
  '970432': 'VPB',
  '970423': 'TPB',
  '970403': 'STB',
  '970405': 'VBA',
  '970441': 'VIB',
  '970437': 'HDB',
  '970443': 'SHB',
  '970448': 'OCB',
  '970426': 'MSB',
  '970449': 'LPB',
  '970440': 'SEAB',
  '546034': 'CAKE',
};

/**
 * Curated Vietnam banks derived from `POPULAR_VIETNAM_BANKS` with `bankCode` attached.
 */
export const ADMIN_PRESET_BANKS: readonly AdminPresetBankOption[] = POPULAR_VIETNAM_BANKS.map(
  (bank) => ({
    bankBin: bank.bankBin,
    bankCode: BANK_CODE_BY_BIN[bank.bankBin] ?? bank.shortName.slice(0, 8).toUpperCase(),
    shortName: bank.shortName,
    bankName: bank.bankName,
  }),
);

/**
 * Maximum allowed video file upload size for `POST /admin/reward-videos/upload` (100 MB).
 */
export const MAX_REWARD_VIDEO_FILE_BYTES = 104_857_600;

/**
 * Allowed MIME types for `POST /admin/reward-videos/upload`.
 */
export const ALLOWED_REWARD_VIDEO_MIME_TYPES: readonly string[] = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
];

const CERTIFIED_DIRECT_DEBIT_SOURCES = new Set([
  'TINGEE_DIRECT_DEBIT_CERTIFIED',
  'MERCHANT_WHITELIST_CERTIFIED',
]);

/**
 * Validates a browser `File`-like descriptor before uploading to Cloudinary (`POST /admin/reward-videos/upload`).
 *
 * @param file - Object containing MIME `type` and byte `size`.
 * @returns Validation outcome with `valid: true` or error reason code.
 */
export const validateAdminRewardVideoFile = (file: {
  type: string;
  size: number;
}):
  | { valid: true }
  | { valid: false; errorKey: 'invalid_mime' | 'empty_file' | 'exceeds_max_size' } => {
  if (!ALLOWED_REWARD_VIDEO_MIME_TYPES.includes(file.type.trim().toLowerCase())) {
    return { valid: false, errorKey: 'invalid_mime' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { valid: false, errorKey: 'empty_file' };
  }
  if (file.size > MAX_REWARD_VIDEO_FILE_BYTES) {
    return { valid: false, errorKey: 'exceeds_max_size' };
  }
  return { valid: true };
};

/**
 * Checks whether an optional ISO date/datetime string parses into a valid `Date`.
 *
 * @param candidate - Optional string date candidate.
 * @returns `true` when non-empty and parseable by `Date`.
 */
const isValidDateString = (candidate: string | null | undefined): boolean => {
  if (!candidate || candidate.trim().length === 0) {
    return false;
  }
  return !Number.isNaN(new Date(candidate.trim()).getTime());
};

/**
 * Enforces Direct Debit certification constraints whenever `enabled && supportsAutoRenew` are both active.
 *
 * @param values - Bank flags and certification metadata.
 * @param ctx - Zod refinement context.
 */
const refineDirectDebitCertification = (
  values: {
    enabled?: boolean;
    supportsAutoRenew?: boolean;
    providerSupported?: boolean;
    verifiedAt?: string | null;
    source?: string;
  },
  ctx: z.RefinementCtx,
) => {
  if (values.enabled === true && values.supportsAutoRenew === true) {
    if (values.providerSupported !== true) {
      ctx.addIssue({
        code: 'custom',
        path: ['providerSupported'],
        message: 'Phải xác nhận đối tác hỗ trợ Direct Debit trước khi bật gia hạn tự động',
      });
    }
    if (!isValidDateString(values.verifiedAt)) {
      ctx.addIssue({
        code: 'custom',
        path: ['verifiedAt'],
        message: 'Bắt buộc nhập thời điểm kiểm chứng Direct Debit hợp lệ',
      });
    }
    if (!values.source || !CERTIFIED_DIRECT_DEBIT_SOURCES.has(values.source.trim())) {
      ctx.addIssue({
        code: 'custom',
        path: ['source'],
        message:
          'Nguồn kiểm chứng phải thuộc TINGEE_DIRECT_DEBIT_CERTIFIED hoặc MERCHANT_WHITELIST_CERTIFIED',
      });
    }
  }
};

const bankCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_]{2,20}$/u, {
    message: 'Mã ngân hàng gồm 2–20 ký tự chữ in hoa hoặc số',
  });

const existingMandatePolicySchema = z.enum({
  PAUSE_RENEWAL_NOTIFY_USER: 'PAUSE_RENEWAL_NOTIFY_USER',
  ALLOW_EXISTING_ACTIVE_MANDATES: 'ALLOW_EXISTING_ACTIVE_MANDATES',
});

/**
 * Validates `POST /admin/banks` (`bankBin` preserved as 6–12 digit string including leading `'0'`).
 */
export const AdminCreateBankValidation = z
  .object({
    bankBin: BankBinSchema,
    bankCode: bankCodeSchema,
    bankName: z.string().trim().min(2).max(150),
    shortName: z.string().trim().max(60).optional().nullable(),
    logoUrl: z.string().trim().max(500).optional().nullable(),
    enabled: z.boolean(),
    supportsWithdrawal: z.boolean(),
    supportsAutoRenew: z.boolean(),
    providerSupported: z.boolean(),
    verifiedAt: z.string().trim().optional().nullable(),
    source: z.string().trim().min(2).max(80),
    existingMandatePolicy: existingMandatePolicySchema,
    displayOrder: z.number().int().min(0).max(10_000),
    note: z.string().trim().max(500).optional().nullable(),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine(refineDirectDebitCertification);

/**
 * Validates `PATCH /admin/banks/:id` (`expectedVersion >= 1`, `bankBin` immutable).
 */
export const AdminUpdateBankValidation = z
  .object({
    expectedVersion: z.number().int().min(1),
    bankCode: bankCodeSchema,
    bankName: z.string().trim().min(2).max(150),
    shortName: z.string().trim().max(60).optional().nullable(),
    logoUrl: z.string().trim().max(500).optional().nullable(),
    enabled: z.boolean(),
    supportsWithdrawal: z.boolean(),
    supportsAutoRenew: z.boolean(),
    providerSupported: z.boolean(),
    verifiedAt: z.string().trim().optional().nullable(),
    source: z.string().trim().min(2).max(80),
    existingMandatePolicy: existingMandatePolicySchema,
    displayOrder: z.number().int().min(0).max(10_000),
    note: z.string().trim().max(500).optional().nullable(),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine(refineDirectDebitCertification);

/**
 * Validates a single row in `POST /admin/banks/bulk`.
 */
export const AdminBulkBankRowValidation = z
  .object({
    bankBin: BankBinSchema,
    bankCode: bankCodeSchema,
    bankName: z.string().trim().min(2).max(150),
    shortName: z.string().trim().max(60).optional().nullable(),
    enabled: z.boolean(),
    supportsWithdrawal: z.boolean(),
    supportsAutoRenew: z.boolean(),
    providerSupported: z.boolean().optional(),
    verifiedAt: z.string().trim().optional().nullable(),
    source: z.string().trim().max(80).optional(),
    displayOrder: z.number().int().min(0).max(10_000).optional(),
    note: z.string().trim().max(500).optional().nullable(),
  })
  .superRefine(refineDirectDebitCertification);

/**
 * Validates the bulk bank upsert payload (`POST /admin/banks/bulk`).
 */
export const AdminBulkBanksValidation = z.object({
  banks: z.array(AdminBulkBankRowValidation).min(1).max(200),
  reason: z.string().trim().max(300).optional(),
});

/**
 * Validates Pro Subscription Plan creation/editing (`POST / PATCH /admin/subscription-plans`),
 * strictly locking `tier` to `'PRO'` and `billingCycleDays` to `30 | 365`.
 */
export const AdminProSubscriptionPlanValidation = z
  .object({
    expectedVersion: z.number().int().min(1).optional(),
    code: z.enum({
      PRO_MONTHLY: 'PRO_MONTHLY',
      PRO_YEARLY: 'PRO_YEARLY',
    }),
    tier: z.literal('PRO'),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).optional().nullable(),
    priceVnd: z.number().int().min(1).max(100_000_000),
    billingCycleDays: z.union([z.literal(30), z.literal(365)]),
    trialDays: z.number().int().min(0).max(365),
    isActive: z.boolean(),
    benefits: z.object({
      maxRecipients: z.number().int().min(0).max(100_000),
      dailyFreeSpins: z.number().int().min(0).max(1000),
      bonusCoins: z.number().int().min(0).max(1_000_000),
    }),
    effectiveAt: z.string().trim().optional().nullable(),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.code === 'PRO_MONTHLY' && values.billingCycleDays !== 30) {
      ctx.addIssue({
        code: 'custom',
        path: ['billingCycleDays'],
        message: 'Gói PRO_MONTHLY bắt buộc chu kỳ 30 ngày',
      });
    }
    if (values.code === 'PRO_YEARLY' && values.billingCycleDays !== 365) {
      ctx.addIssue({
        code: 'custom',
        path: ['billingCycleDays'],
        message: 'Gói PRO_YEARLY bắt buộc chu kỳ 365 ngày',
      });
    }
  });

const httpsUrlSchema = z
  .string()
  .trim()
  .refine((val) => val.startsWith('https://') && val.length >= 12, {
    message: 'Đường dẫn phải bắt đầu bằng https://',
  });

/**
 * Validates Reward Video creation/editing (`POST / PATCH /admin/reward-videos`),
 * enforcing `rewardCoin > 0` and valid `durationSeconds` (`1..3600`).
 */
export const AdminRewardVideoFormValidation = z.object({
  expectedVersion: z.number().int().min(1).optional(),
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(500).optional().nullable(),
  videoUrl: httpsUrlSchema,
  thumbnailUrl: httpsUrlSchema,
  cloudinaryPublicId: z.string().trim().max(255).optional().nullable(),
  durationSeconds: z.number().int().min(1).max(3600),
  rewardCoin: z.number().int().min(1).max(100_000),
  aspectRatio: z.string().trim().min(3).max(16),
  displayOrder: z.number().int().min(0).max(10_000),
  status: z.enum({
    DRAFT: 'DRAFT',
    PUBLISHED: 'PUBLISHED',
    PAUSED: 'PAUSED',
    UNPUBLISHED: 'UNPUBLISHED',
  }),
  reason: z.string().trim().max(300).optional(),
});

/**
 * Validates `PUT /admin/video-reward-settings` (`repeatRewardAllowed` locked to `false`).
 */
export const AdminVideoRewardSettingsValidation = z
  .object({
    expectedVersion: z.number().int().min(1).optional(),
    enabled: z.boolean(),
    coinPerView: z.number().int().min(1).max(50_000),
    minWatchSeconds: z.number().int().min(1).max(3600),
    maxCoinPerDay: z.number().int().min(1).max(500_000),
    repeatRewardAllowed: z.literal(false),
    effectiveAt: z.string().trim().optional().nullable(),
    changeReason: z.string().trim().max(300).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.maxCoinPerDay < values.coinPerView) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxCoinPerDay'],
        message: 'Hạn mức xu mỗi ngày phải lớn hơn hoặc bằng số xu mặc định mỗi lượt xem',
      });
    }
  });

/**
 * Validates Lucky Spin general config (`PUT /admin/lucky-spin/config`).
 */
export const AdminLuckySpinConfigValidation = z.object({
  configVersion: z.number().int().min(1).optional(),
  expectedVersion: z.number().int().min(1).optional(),
  name: z.string().trim().min(2).max(120),
  dailyFreeSpins: z.number().int().min(0).max(100),
  freeSpinEnabled: z.boolean(),
  paidSpinEnabled: z.boolean(),
  paidSpinCostCoin: z.number().int().min(1).max(100_000),
  dailyPaidSpinLimit: z.number().int().min(0).max(1000),
  exposeWeightsPublicly: z.boolean(),
  effectiveAt: z.string().trim().optional().nullable(),
  clonePublishedSlots: z.boolean().optional(),
  changeReason: z.string().trim().max(300).optional(),
});

/**
 * Validates Lucky Spin DRAFT reward slot (`POST / PATCH /admin/lucky-spin/rewards`)
 * with strict cross-field validation by `rewardType`.
 */
export const AdminLuckySpinRewardValidation = z
  .object({
    configVersion: z.number().int().min(1).optional(),
    name: z.string().trim().min(2).max(120),
    label: z.string().trim().max(60).optional().nullable(),
    rewardType: z.enum({
      COIN: 'COIN',
      VOUCHER: 'VOUCHER',
      EXTRA_SPIN: 'EXTRA_SPIN',
      NONE: 'NONE',
    }),
    coinAmount: z.number().int().min(0).max(1_000_000),
    extraSpins: z.number().int().min(0).max(100),
    voucherId: z.string().trim().optional().nullable(),
    probabilityWeight: z.number().gt(0).max(999.99),
    sortOrder: z.number().int().min(0).max(1000),
    isActive: z.boolean(),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.rewardType === 'COIN') {
      if (values.coinAmount <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['coinAmount'],
          message: 'Ô thưởng Xu bắt buộc coinAmount > 0',
        });
      }
      if (values.extraSpins !== 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['extraSpins'],
          message: 'Ô thưởng Xu bắt buộc extraSpins = 0',
        });
      }
    } else if (values.rewardType === 'EXTRA_SPIN') {
      if (values.extraSpins <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['extraSpins'],
          message: 'Ô thêm lượt quay bắt buộc extraSpins > 0',
        });
      }
      if (values.coinAmount !== 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['coinAmount'],
          message: 'Ô thêm lượt quay bắt buộc coinAmount = 0',
        });
      }
    } else if (values.rewardType === 'VOUCHER') {
      if (!values.voucherId || values.voucherId.trim().length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['voucherId'],
          message: 'Ô thưởng Voucher bắt buộc chọn voucher đang hoạt động',
        });
      }
      if (values.coinAmount !== 0 || values.extraSpins !== 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['coinAmount'],
          message: 'Ô thưởng Voucher bắt buộc coinAmount = 0 và extraSpins = 0',
        });
      }
    } else if (values.coinAmount !== 0 || values.extraSpins !== 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['coinAmount'],
        message: 'Ô chúc may mắn (NONE) bắt buộc coinAmount = 0 và extraSpins = 0',
      });
    }
  });

/**
 * Validates Voucher campaign creation/editing (`POST / PATCH /admin/vouchers`).
 */
export const AdminVoucherFormValidation = z
  .object({
    expectedVersion: z.number().int().min(1).optional(),
    codePrefix: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{2,24}$/u, {
        message: 'Tiền tố mã gồm 2–24 ký tự in hoa, số, gạch ngang hoặc gạch dưới',
      }),
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().max(600).optional().nullable(),
    sourceType: z.enum({
      INTERNAL: 'INTERNAL',
      THIRD_PARTY: 'THIRD_PARTY',
    }),
    partnerName: z.string().trim().max(120).optional().nullable(),
    partnerLicenseRef: z.string().trim().max(120).optional().nullable(),
    costCoin: z.number().int().min(1).max(1_000_000),
    quantity: z.number().int().min(0).max(1_000_000),
    maxPerUser: z.number().int().min(1).max(1000),
    validFrom: z.string().trim().min(8),
    validUntil: z.string().trim().min(8),
    benefit: z.object({
      discountType: z.enum({
        PERCENT: 'PERCENT',
        FIXED_VND: 'FIXED_VND',
        GIFT_ITEM: 'GIFT_ITEM',
      }),
      discountValue: z.number().min(0).max(100_000_000),
      maxDiscountVnd: z.number().int().min(0).max(100_000_000).optional().nullable(),
      summary: z.string().trim().max(250).optional().nullable(),
    }),
    conditions: z.object({
      minOrderVnd: z.number().int().min(0).max(100_000_000).optional().nullable(),
      applicablePlatform: z.string().trim().max(120).optional().nullable(),
      termsText: z.string().trim().max(1000).optional().nullable(),
    }),
    status: z.enum({
      DRAFT: 'DRAFT',
      ACTIVE: 'ACTIVE',
      PAUSED: 'PAUSED',
      ARCHIVED: 'ARCHIVED',
    }),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.sourceType === 'THIRD_PARTY') {
      if (!values.partnerName || values.partnerName.trim().length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['partnerName'],
          message: 'Voucher đối tác thứ ba bắt buộc nhập tên đối tác',
        });
      }
      if (!values.partnerLicenseRef || values.partnerLicenseRef.trim().length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['partnerLicenseRef'],
          message: 'Voucher đối tác thứ ba bắt buộc nhập mã tham chiếu ủy quyền',
        });
      }
    }

    const fromMs = new Date(values.validFrom).getTime();
    const untilMs = new Date(values.validUntil).getTime();
    if (Number.isNaN(fromMs) || Number.isNaN(untilMs) || untilMs <= fromMs) {
      ctx.addIssue({
        code: 'custom',
        path: ['validUntil'],
        message: 'Thời điểm kết thúc hiệu lực phải sau thời điểm bắt đầu',
      });
    }
  });

/**
 * Validates bulk voucher code import (`POST /admin/vouchers/:id/codes/import`).
 */
export const AdminVoucherImportCodesValidation = z
  .object({
    codes: z.array(z.string().trim().min(6).max(64)).max(5000).optional(),
    csvContent: z.string().max(200_000).optional(),
    sourceBatchRef: z.string().trim().max(120).optional(),
    partnerLicenseRef: z.string().trim().max(120).optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine((values, ctx) => {
    const hasCodes = Array.isArray(values.codes) && values.codes.length > 0;
    const hasCsv = typeof values.csvContent === 'string' && values.csvContent.trim().length > 0;
    if (!hasCodes && !hasCsv) {
      ctx.addIssue({
        code: 'custom',
        path: ['codes'],
        message: 'Cần cung cấp danh sách mã voucher hoặc nội dung tệp CSV',
      });
    }
  });

/**
 * Validates creating a new Coin → VND conversion rule (`POST /admin/coin-conversion-rules`).
 */
export const AdminCoinConversionRuleValidation = z
  .object({
    expectedVersion: z.number().int().min(0),
    enabled: z.boolean(),
    coinUnit: z.number().int().min(1).max(1_000_000),
    vndUnit: z.number().int().min(1).max(100_000_000),
    roundingMode: z.enum({
      FLOOR: 'FLOOR',
      HALF_UP: 'HALF_UP',
      CEIL: 'CEIL',
    }),
    minCoinAmount: z.number().int().min(1).max(10_000_000),
    maxCoinAmount: z.number().int().min(1).max(10_000_000),
    feeType: z.enum({
      FLAT: 'FLAT',
      BPS: 'BPS',
      FLAT_PLUS_BPS: 'FLAT_PLUS_BPS',
    }),
    flatFeeVnd: z.number().int().min(0).max(10_000_000),
    feeBps: z.number().int().min(0).max(5000),
    minNetVnd: z.number().int().min(0).max(100_000_000),
    quoteTtlSeconds: z.number().int().min(30).max(1800),
    withdrawablePolicyEnabled: z.boolean().optional(),
    allowedWithdrawableSources: z.array(z.string().trim().min(1)).optional(),
    effectiveAt: z.string().trim().optional().nullable(),
    expiresAt: z.string().trim().optional().nullable(),
    supersedeOpenEndedActive: z.boolean().optional(),
    changeReason: z.string().trim().max(300).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.maxCoinAmount < values.minCoinAmount) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxCoinAmount'],
        message: 'Số xu tối đa mỗi lệnh phải lớn hơn hoặc bằng số xu tối thiểu',
      });
    }
  });

/**
 * Validates updating withdrawal quota & cooldown settings (`PUT /admin/withdrawal-settings`).
 */
export const AdminWithdrawalSettingsValidation = z
  .object({
    expectedVersion: z.number().int().min(0),
    enabled: z.boolean(),
    minCoinAmount: z.number().int().min(1).max(10_000_000),
    maxCoinAmount: z.number().int().min(1).max(10_000_000),
    dailyMaxCoin: z.number().int().min(1).max(100_000_000),
    dailyMaxCount: z.number().int().min(1).max(1000),
    cooldownSeconds: z.number().int().min(0).max(604_800),
    autoRejectEnabled: z.boolean(),
    pendingAutoRejectAfterHours: z.number().int().min(1).max(720).optional().nullable(),
    withdrawablePolicyEnabled: z.boolean().optional(),
    allowedWithdrawableSources: z.array(z.string().trim().min(1)).optional(),
    changeReason: z.string().trim().max(300).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.maxCoinAmount < values.minCoinAmount) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxCoinAmount'],
        message: 'Hạn mức tối đa mỗi lệnh phải lớn hơn hoặc bằng hạn mức tối thiểu',
      });
    }
    if (values.dailyMaxCoin < values.maxCoinAmount) {
      ctx.addIssue({
        code: 'custom',
        path: ['dailyMaxCoin'],
        message: 'Tổng hạn mức rút mỗi ngày phải lớn hơn hoặc bằng hạn mức tối đa mỗi lệnh',
      });
    }
    if (values.autoRejectEnabled && (values.pendingAutoRejectAfterHours ?? 0) < 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['pendingAutoRejectAfterHours'],
        message: 'Cần nhập số giờ tự động từ chối đơn treo (1–720 giờ)',
      });
    }
  });

/**
 * Validates approving a pending withdrawal (`POST /admin/withdrawals/:id/approve`).
 */
export const AdminApproveWithdrawalValidation = z.object({
  expectedStatus: z.literal('PENDING'),
  expectedVersion: z.number().int().min(1).optional(),
  reason: z.string().trim().max(300).optional(),
  note: z.string().trim().max(500).optional(),
});

/**
 * Validates rejecting a pending withdrawal (`POST /admin/withdrawals/:id/reject`),
 * requiring a non-empty `reason` (`>= 3` characters).
 */
export const AdminRejectWithdrawalValidation = z.object({
  expectedStatus: z.literal('PENDING'),
  expectedVersion: z.number().int().min(1).optional(),
  reason: z.string().trim().min(3, { message: 'Lý do từ chối tối thiểu 3 ký tự' }).max(500),
  note: z.string().trim().max(500).optional(),
});

/**
 * Validates Referral & Coin Settings update (`PUT /admin/coin-settings`).
 */
export const AdminCoinSettingsValidation = z.object({
  expectedVersion: z.number().int().min(0),
  referral: z.object({
    enabled: z.boolean(),
    eligibleStage: z.enum({
      REGISTERED: 'REGISTERED',
      FIRST_QUALIFIED_ACTION: 'FIRST_QUALIFIED_ACTION',
      BOTH: 'BOTH',
    }),
    referrerRewardCoin: z.number().int().min(0).max(50_000),
    refereeRewardCoin: z.number().int().min(0).max(50_000),
  }),
  checkin: z
    .object({
      enabled: z.boolean(),
      baseDailyCoin: z.number().int().min(0).max(50_000),
      day7BonusCoin: z.number().int().min(0).max(50_000),
    })
    .optional(),
  effectiveAt: z.string().trim().optional().nullable(),
  changeReason: z.string().trim().max(300).optional(),
});
