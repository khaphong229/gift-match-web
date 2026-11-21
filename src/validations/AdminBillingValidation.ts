/**
 * Các schema Zod v4 kiểm tra toàn bộ biểu mẫu quản trị Admin Billing & Gift Coin (`M09` & `M10`),
 * tái sử dụng trực tiếp `BankBinSchema` từ `WithdrawalValidation.ts`
 * để bảo toàn tuyệt đối chữ số `0` đầu của `bankBin`.
 */

import * as z from 'zod';
import { BankBinSchema } from './WithdrawalValidation';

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

/**
 * Maximum allowed thumbnail image upload size for `POST /admin/reward-videos/upload-thumbnail` (10 MB).
 */
export const MAX_REWARD_THUMBNAIL_FILE_BYTES = 10_485_760;

/**
 * Allowed MIME types for `POST /admin/reward-videos/upload-thumbnail`.
 */
export const ALLOWED_REWARD_THUMBNAIL_MIME_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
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
 * Validates a browser `File`-like descriptor before uploading a custom thumbnail (`POST /admin/reward-videos/upload-thumbnail`).
 *
 * @param file - Object containing MIME `type` and byte `size`.
 * @returns Validation outcome with `valid: true` or error reason code.
 */
export const validateAdminRewardThumbnailFile = (file: {
  type: string;
  size: number;
}):
  | { valid: true }
  | { valid: false; errorKey: 'invalid_mime' | 'empty_file' | 'exceeds_max_size' } => {
  if (!ALLOWED_REWARD_THUMBNAIL_MIME_TYPES.includes(file.type.trim().toLowerCase())) {
    return { valid: false, errorKey: 'invalid_mime' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { valid: false, errorKey: 'empty_file' };
  }
  if (file.size > MAX_REWARD_THUMBNAIL_FILE_BYTES) {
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

/**
 * Validates editing the default `FREE` subscription plan (`PATCH /admin/subscription-plans/:id`),
 * allowing display info, `billingCycleDays` (`1..3650`), and entitlement updates while keeping
 * `tier = 'FREE'`, `priceVnd = 0`, `billingCycle = null`, `trialDays = 0`, and `isActive = true`.
 */
export const AdminFreeSubscriptionPlanValidation = z.object({
  expectedVersion: z.number().int().min(1),
  code: z.string().trim().min(1).max(60),
  tier: z.literal('FREE'),
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().max(1000).optional().nullable(),
  priceVnd: z.literal(0),
  billingCycle: z.null(),
  billingCycleDays: z.number().int().min(1).max(3650),
  trialDays: z.literal(0),
  isActive: z.literal(true),
  benefits: z.object({
    maxRecipients: z.number().int().min(1).max(10_000),
    dailyFreeSpins: z.number().int().min(0).max(1000),
    bonusCoins: z.number().int().min(0).max(1_000_000),
  }),
  effectiveAt: z.string().trim().optional().nullable(),
  reason: z.string().trim().max(300).optional(),
});

const LOCAL_FALLBACK_MEDIA_URL_REGEX =
  /^(?:https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)?\/api\/v1\/videos\/media\/rv_(?:vid|thumb)_[a-zA-Z0-9_-]{6,80}\.(?:mp4|webm|mov|jpg|jpeg|png|webp|svg)$/u;

const rewardMediaUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      (val.startsWith('https://') && val.length >= 12) || LOCAL_FALLBACK_MEDIA_URL_REGEX.test(val),
    {
      message: 'Đường dẫn media phải là https:// hoặc tệp vừa tải lên hệ thống',
    },
  );

/**
 * Validates Reward Video creation/editing (`POST / PATCH /admin/reward-videos`),
 * requiring the video's own `rewardCoin` (`1..100000`) and the original `durationSeconds` (`1..3600`)
 * detected from the uploaded file.
 */
export const AdminRewardVideoFormValidation = z.object({
  expectedVersion: z.number().int().min(1).optional(),
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().max(500).optional().nullable(),
  videoUrl: rewardMediaUrlSchema,
  thumbnailUrl: rewardMediaUrlSchema,
  cloudinaryPublicId: z.string().trim().max(255).optional().nullable(),
  durationSeconds: z
    .number({ message: 'Hãy tải lên tệp video để hệ thống lấy độ dài gốc' })
    .int()
    .min(1, { message: 'Hãy tải lên tệp video để hệ thống lấy độ dài gốc' })
    .max(3600, { message: 'Độ dài video gốc tối đa 3600 giây' }),
  rewardCoin: z
    .number({ message: 'Xu thưởng là bắt buộc' })
    .int({ message: 'Xu thưởng phải là số nguyên' })
    .min(1, { message: 'Xu thưởng phải từ 1 đến 100.000 xu' })
    .max(100_000, { message: 'Xu thưởng phải từ 1 đến 100.000 xu' }),
  aspectRatio: z
    .string({ message: 'Chưa nhận diện được tỉ lệ khung hình của video' })
    .trim()
    .refine(
      (val) => {
        const match = /^(\d{1,4}):(\d{1,4})$/u.exec(val);
        return match !== null && Number(match[1]) > 0 && Number(match[1]) <= Number(match[2]);
      },
      { message: 'Tỉ lệ khung hình phải dạng W:H của video dọc hoặc vuông (W ≤ H)' },
    ),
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
 * Validates `PUT /admin/video-reward-settings`: only the daily free rewarded views (`maxViewsPerDay`, `1..1000`)
 * are editable, with `repeatRewardAllowed` locked to `false`.
 */
export const AdminVideoRewardSettingsValidation = z.object({
  expectedVersion: z.number().int().min(1).optional(),
  enabled: z.boolean(),
  maxViewsPerDay: z
    .number({ message: 'Lượt nhận xu miễn phí / ngày là bắt buộc' })
    .int({ message: 'Lượt nhận xu miễn phí / ngày phải là số nguyên' })
    .min(1, { message: 'Lượt nhận xu miễn phí / ngày phải từ 1 đến 1000' })
    .max(1000, { message: 'Lượt nhận xu miễn phí / ngày phải từ 1 đến 1000' }),
  repeatRewardAllowed: z.literal(false),
  effectiveAt: z.string().trim().optional().nullable(),
  changeReason: z.string().trim().max(300).optional(),
});

/**
 * Validates Lucky Spin general config (`PUT /admin/lucky-spin/config`).
 */
export const AdminLuckySpinConfigValidation = z.object({
  configVersion: z.number().int().min(1).optional(),
  expectedVersion: z.number().int().min(1).optional(),
  name: z.string().trim().min(2).max(120),
  freeSpinEnabled: z.boolean(),
  exposeWeightsPublicly: z.boolean(),
  effectiveAt: z.string().trim().optional().nullable(),
  clonePublishedSlots: z.boolean().optional(),
  changeReason: z.string().trim().max(300).optional(),
});

/**
 * Maximum total drop rate (%) of active slots inside one Lucky Spin wheel.
 */
export const MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT = 100;

const luckySpinRewardTypeSchema = z.enum({
  COIN: 'COIN',
  VOUCHER: 'VOUCHER',
  EXTRA_SPIN: 'EXTRA_SPIN',
  NONE: 'NONE',
});

/**
 * Enforces Lucky Spin reward value constraints by `rewardType`.
 *
 * @param values - Reward type and value fields of a slot.
 * @param ctx - Zod refinement context.
 */
const refineLuckySpinRewardValues = (
  values: {
    rewardType: 'COIN' | 'VOUCHER' | 'EXTRA_SPIN' | 'NONE';
    coinAmount: number;
    extraSpins: number;
    voucherId?: string | null;
  },
  ctx: z.RefinementCtx,
) => {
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
};

/**
 * Validates Lucky Spin DRAFT reward slot (`POST / PATCH /admin/lucky-spin/rewards`)
 * with strict cross-field validation by `rewardType`; weight is a percentage (`0 < weight <= 100`).
 */
export const AdminLuckySpinRewardValidation = z
  .object({
    configVersion: z.number().int().min(1).optional(),
    name: z.string().trim().min(2).max(100),
    label: z.string().trim().max(60).optional().nullable(),
    rewardType: luckySpinRewardTypeSchema,
    coinAmount: z.number().int().min(0).max(1_000_000),
    extraSpins: z.number().int().min(0).max(100),
    voucherId: z.string().trim().optional().nullable(),
    probabilityWeight: z
      .number()
      .gt(0, { message: 'Tỉ lệ rơi của ô phải lớn hơn 0%' })
      .max(MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT, { message: 'Tỉ lệ rơi của ô không được vượt quá 100%' }),
    sortOrder: z.number().int().min(0).max(1000),
    isActive: z.boolean(),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine(refineLuckySpinRewardValues);

/**
 * Validates one slot row inside `POST /admin/lucky-spin/wheels`.
 */
export const AdminLuckySpinWheelSlotValidation = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { message: 'Tên ô phần thưởng không được để trống' })
      .max(100, { message: 'Tên ô phần thưởng tối đa 100 ký tự' }),
    rewardType: luckySpinRewardTypeSchema,
    probabilityPct: z
      .number()
      .gt(0, { message: 'Tỉ lệ rơi của mỗi ô phải lớn hơn 0%' })
      .max(MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT, { message: 'Tỉ lệ rơi của ô không được vượt quá 100%' })
      .refine((val) => Math.abs(val * 100 - Math.round(val * 100)) < 1e-6, {
        message: 'Tỉ lệ rơi chỉ được tối đa 2 chữ số thập phân',
      }),
    coinAmount: z.number().int().min(0).max(1_000_000),
    extraSpins: z.number().int().min(0).max(100),
    voucherId: z.string().trim().optional().nullable(),
    sortOrder: z.number().int().min(0).max(1000),
    isActive: z.boolean(),
  })
  .superRefine(refineLuckySpinRewardValues);

/**
 * Validates creating a whole new DRAFT wheel with all slots (`POST /admin/lucky-spin/wheels`),
 * rejecting wheels whose active slots total more than 100%.
 */
export const AdminLuckySpinWheelValidation = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: 'Tên vòng quay tối thiểu 2 ký tự' })
      .max(150, { message: 'Tên vòng quay tối đa 150 ký tự' }),
    freeSpinEnabled: z.boolean(),
    exposeWeightsPublicly: z.boolean(),
    changeReason: z.string().trim().max(500).optional(),
    slots: z
      .array(AdminLuckySpinWheelSlotValidation)
      .min(1, { message: 'Vòng quay cần ít nhất 1 ô phần thưởng' })
      .max(20, { message: 'Vòng quay tối đa 20 ô phần thưởng' }),
  })
  .superRefine((values, ctx) => {
    let total = 0;
    for (const slot of values.slots) {
      if (slot.isActive) {
        total += slot.probabilityPct;
      }
    }
    if (Number(total.toFixed(2)) > MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT) {
      ctx.addIssue({
        code: 'custom',
        path: ['slots'],
        message: `Tổng tỉ lệ các ô đang bật là ${Number(total.toFixed(2))}%, không được vượt quá 100%`,
      });
    }
  });

const VOUCHER_SINGLE_CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{4,62}[A-Z0-9]$/u;
const VOUCHER_FORBIDDEN_FAKE_CODE_REGEX =
  /^(TEST|FAKE|DUMMY|SAMPLE|PLACEHOLDER|MOCK|0+|1+|A+)([-_]?[0-9A-Z]*)?$/iu;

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
    codeMode: z
      .enum({
        MULTI_CODE: 'MULTI_CODE',
        SINGLE_CODE: 'SINGLE_CODE',
      })
      .optional(),
    singleCode: z.string().trim().max(64).optional().nullable(),
    requireSingleCode: z.boolean().optional(),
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

    if (values.codeMode === 'SINGLE_CODE') {
      if (values.quantity < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['quantity'],
          message: 'Ưu đãi dùng 1 mã duy nhất phải có tổng hạn ngạch phát hành từ 1 trở lên',
        });
      }

      const cleanedSingle = (values.singleCode ?? '').trim().toUpperCase();
      if (cleanedSingle.length === 0) {
        if (values.requireSingleCode !== false) {
          ctx.addIssue({
            code: 'custom',
            path: ['singleCode'],
            message: 'Vui lòng nhập hoặc bấm tự sinh mã ưu đãi dùng chung (6–64 ký tự)',
          });
        }
      } else if (
        !VOUCHER_SINGLE_CODE_REGEX.test(cleanedSingle) ||
        VOUCHER_FORBIDDEN_FAKE_CODE_REGEX.test(cleanedSingle)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['singleCode'],
          message:
            'Mã ưu đãi dùng chung gồm 6–64 ký tự chữ in hoa, số, gạch ngang và không dùng mã nháp giả',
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
