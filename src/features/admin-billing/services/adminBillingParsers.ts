/**
 * Bộ hàm thu hẹp kiểu an toàn (pure type-narrowing parsers, không dùng `any` hay `as Type`)
 * chuẩn hóa dữ liệu phản hồi từ `SVC-5 (billing-service)` cho `adminBillingService.ts`.
 */

import type {
  AdminDashboardCoinsSummaryDto,
  AdminDeletionMode,
  AdminPaginationMetaDto,
} from '@/features/admin-billing/types/adminCommon.types';
import type {
  AdminLuckySpinConfigDto,
  AdminLuckySpinRewardItemDto,
  AdminLuckySpinRewardType,
  AdminLuckySpinStatisticsDto,
  AdminLuckySpinWheelDto,
  AdminLuckySpinWheelStatus,
  AdminLuckySpinWheelsOverviewDto,
  AdminRewardVideoStatus,
  AdminVideoRewardSettingsDto,
  AdminVoucherBenefitDto,
  AdminVoucherConditionsDto,
  AdminVoucherItemDto,
  AdminVoucherPoolCodeItemDto,
  AdminVoucherPoolCodeStatus,
  AdminVoucherRedemptionItemDto,
  AdminVoucherRedemptionStatus,
  AdminVoucherStatus,
  CloudinaryUploadRewardThumbnailResponseDto,
  CloudinaryUploadRewardVideoResponseDto,
  RewardVideoItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  DEFAULT_MAX_LUCKY_SPIN_DRAFT_WHEELS,
  DEFAULT_MAX_LUCKY_SPIN_TOTAL_PCT,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import type {
  AdminBankItemDto,
  AdminBankLogoUploadResponseDto,
  AdminPaymentListItemDto,
  AdminPlanAuditEntryDto,
  AdminSubscriptionPlanBenefitsDto,
  AdminSubscriptionPlanItemDto,
} from '@/features/admin-billing/types/adminM09.types';
import type {
  AdminCoinConversionRuleItemDto,
  AdminCoinSettingsCheckinDto,
  AdminCoinSettingsReferralDto,
  AdminCoinSettingsVersionItemDto,
  AdminManualTransferInfoDto,
  AdminPayoutTransactionDto,
  AdminReferralEligibleStage,
  AdminReferralEnrichedUserDto,
  AdminReferralListItemDto,
  AdminReferralSummaryDto,
  AdminUserWalletListItemDto,
  AdminWalletLedgerItemDto,
  AdminWithdrawalItemDto,
  AdminWithdrawalSettingsDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import type {
  ConversionFeeType,
  ConversionRoundingMode,
  WithdrawalBankAccountSnapshotDto,
  WithdrawalPayoutMethod,
  WithdrawalStatus,
  WithdrawalTimelineEntryDto,
} from '@/features/wallet/types/withdrawal.types';

/**
 * Checks whether an unknown value is a non-null plain object record.
 *
 * @param value - Unknown candidate value.
 * @returns `true` when value is a non-array object.
 */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Unwraps nested `{ data: ... }` envelope when present while keeping direct payloads intact.
 *
 * @param raw - Raw `response.data` value from `axiosClient`.
 * @returns Unwrapped payload object or array.
 */
export const unwrapDataEnvelope = (raw: unknown): unknown => {
  if (isRecord(raw) && 'data' in raw && (isRecord(raw.data) || Array.isArray(raw.data))) {
    const hasSiblingItems = Array.isArray(raw.items) || 'meta' in raw || 'activeRule' in raw;
    if (!hasSiblingItems) {
      return raw.data;
    }
  }
  return raw;
};

/**
 * Reads a string field or falls back to `fallback`.
 *
 * @param record - Source record.
 * @param key - Property name.
 * @param fallback - Default string value.
 * @returns Trimmed or raw string value.
 */
const readString = (record: Record<string, unknown>, key: string, fallback = ''): string => {
  const val = record[key];
  if (typeof val === 'string') {
    return val;
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    return String(val);
  }
  return fallback;
};

/**
 * Reads an optional nullable string field.
 *
 * @param record - Source record.
 * @param key - Property name.
 * @returns Non-empty string or `null`.
 */
const readNullableString = (record: Record<string, unknown>, key: string): string | null => {
  const val = record[key];
  return typeof val === 'string' && val.length > 0 ? val : null;
};

/**
 * Reads a finite number field or falls back to `fallback`.
 *
 * @param record - Source record.
 * @param key - Property name.
 * @param fallback - Default numeric value.
 * @returns Finite number.
 */
export const readNumber = (record: Record<string, unknown>, key: string, fallback = 0): number => {
  const val = record[key];
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  if (typeof val === 'string' && val.trim().length > 0) {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
};

/**
 * Reads a boolean field or falls back to `fallback`.
 *
 * @param record - Source record.
 * @param key - Property name.
 * @param fallback - Default boolean value.
 * @returns Boolean value.
 */
const readBoolean = (record: Record<string, unknown>, key: string, fallback = false): boolean => {
  const val = record[key];
  return typeof val === 'boolean' ? val : fallback;
};

/**
 * Reads a positive integer field, or `null` when missing/invalid.
 *
 * @param record - Source record.
 * @param key - Property name.
 * @returns Rounded positive integer or `null`.
 */
const readPositiveIntOrNull = (record: Record<string, unknown>, key: string): number | null => {
  const val = readNumber(record, key, 0);
  return val > 0 ? Math.round(val) : null;
};

/**
 * Reads an array of strings from a record field.
 *
 * @param record - Source record.
 * @param key - Property name.
 * @returns Filtered array of non-empty strings.
 */
const readStringArray = (record: Record<string, unknown>, key: string): string[] => {
  const val = record[key];
  if (!Array.isArray(val)) {
    return [];
  }
  const result: string[] = [];
  for (const item of val) {
    if (typeof item === 'string' && item.trim().length > 0) {
      result.push(item.trim());
    }
  }
  return result;
};

/**
 * Extracts an array of items from raw API payload (`items`, `banks`, `plans`, `videos`, `rewards`, `vouchers`, `wallets`, or direct array).
 *
 * @param raw - Unknown response payload.
 * @returns Extracted array of unknown items.
 */
export const extractArrayItems = (raw: unknown): unknown[] => {
  const unwrapped = unwrapDataEnvelope(raw);
  if (Array.isArray(unwrapped)) {
    return unwrapped;
  }
  if (!isRecord(unwrapped)) {
    return [];
  }
  const candidateKeys = [
    'items',
    'banks',
    'plans',
    'payments',
    'videos',
    'rewards',
    'slots',
    'vouchers',
    'redemptions',
    'withdrawals',
    'wallets',
    'ledgers',
    'referrals',
    'rows',
  ];
  for (const key of candidateKeys) {
    const candidate = unwrapped[key];
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }
  return [];
};

/**
 * Resolves the pagination metadata object from an unwrapped response envelope.
 *
 * @param unwrapped - Unwrapped response value.
 * @returns Record containing pagination metadata fields.
 */
const resolveMetaSource = (unwrapped: unknown): Record<string, unknown> => {
  if (!isRecord(unwrapped)) {
    return {};
  }
  if (isRecord(unwrapped.meta)) {
    return unwrapped.meta;
  }
  if (isRecord(unwrapped.pagination)) {
    return unwrapped.pagination;
  }
  return unwrapped;
};

/**
 * Extracts normalized `AdminPaginationMetaDto` from a paginated response payload.
 *
 * @param raw - Unknown response payload.
 * @param itemCount - Fallback item count when `total` is omitted.
 * @returns Normalized pagination metadata.
 */
export const extractPaginationMeta = (raw: unknown, itemCount = 0): AdminPaginationMetaDto => {
  const metaSource = resolveMetaSource(unwrapDataEnvelope(raw));

  const page = Math.max(1, Math.trunc(readNumber(metaSource, 'page', 1)));
  const limit = Math.max(1, Math.trunc(readNumber(metaSource, 'limit', 20)));
  const total = Math.max(0, Math.trunc(readNumber(metaSource, 'total', itemCount)));
  const computedPages = Math.max(1, Math.ceil(total / limit));
  const totalPages = Math.max(1, Math.trunc(readNumber(metaSource, 'totalPages', computedPages)));
  const hasPrev = readBoolean(metaSource, 'hasPrev', page > 1);
  const hasNext = readBoolean(metaSource, 'hasNext', page < totalPages);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext,
    hasPrev,
  };
};

/**
 * Resolves `AdminDeletionMode` from a `DELETE` response payload.
 *
 * @param raw - Unknown delete response body.
 * @param fallback - Default mode when backend omits `deletionMode`.
 * @returns Normalized `AdminDeletionMode`.
 */
export const parseDeletionMode = (
  raw: unknown,
  fallback: AdminDeletionMode = 'SOFT_DELETED',
): { deletionMode: AdminDeletionMode; message: string | null } => {
  const unwrapped = unwrapDataEnvelope(raw);
  if (!isRecord(unwrapped)) {
    return { deletionMode: fallback, message: null };
  }
  const modeRaw = readString(unwrapped, 'deletionMode', '').toUpperCase();
  const message = readNullableString(unwrapped, 'message');
  if (modeRaw === 'HARD_DELETED') {
    return { deletionMode: 'HARD_DELETED', message };
  }
  if (modeRaw === 'ARCHIVED') {
    return { deletionMode: 'ARCHIVED', message };
  }
  if (modeRaw === 'SOFT_DELETED') {
    return { deletionMode: 'SOFT_DELETED', message };
  }
  if (readBoolean(unwrapped, 'hardDeleted', false)) {
    return { deletionMode: 'HARD_DELETED', message };
  }
  if (readString(unwrapped, 'status', '').toUpperCase() === 'ARCHIVED') {
    return { deletionMode: 'ARCHIVED', message };
  }
  return { deletionMode: fallback, message };
};

/**
 * Reads `bankBin` or `bankBIN` as a trimmed string while preserving leading zeros.
 *
 * @param rec - Candidate record.
 * @returns Trimmed BIN string or empty string.
 */
const readBankBinString = (rec: Record<string, unknown>): string => {
  if (typeof rec.bankBin === 'string') {
    return rec.bankBin.trim();
  }
  if (typeof rec.bankBIN === 'string') {
    return rec.bankBIN.trim();
  }
  return '';
};

/**
 * Parses a single `AdminBankItemDto`, strictly preserving `bankBin` leading zeros as string.
 *
 * @param raw - Unknown bank item record.
 * @returns Normalized `AdminBankItemDto` or `null`.
 */
export const parseAdminBankItem = (raw: unknown): AdminBankItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const bankBin = readBankBinString(raw);
  if (bankBin.length === 0) {
    return null;
  }

  return {
    id: readNumber(raw, 'id', 0),
    bankBin,
    bankCode: readString(raw, 'bankCode', bankBin),
    bankName: readString(raw, 'bankName', bankBin),
    shortName: readNullableString(raw, 'shortName'),
    logoUrl: readNullableString(raw, 'logoUrl'),
    provider: readString(raw, 'provider', 'VIETQR'),
    enabled: readBoolean(raw, 'enabled', true),
    supportsWithdrawal: readBoolean(raw, 'supportsWithdrawal', true),
    source: readString(raw, 'source', 'MANUAL_ADMIN_ENTRY'),
    displayOrder: readNumber(raw, 'displayOrder', 0),
    note: readNullableString(raw, 'note'),
    version: Math.max(1, readNumber(raw, 'version', 1)),
    deletedAt: readNullableString(raw, 'deletedAt'),
    updatedAt: readString(raw, 'updatedAt', ''),
  };
};

/**
 * Parses a single `AdminSubscriptionPlanItemDto`.
 *
 * @param raw - Unknown plan record.
 * @returns Normalized `AdminSubscriptionPlanItemDto` or `null`.
 */
export const parseAdminSubscriptionPlanItem = (
  raw: unknown,
): AdminSubscriptionPlanItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const code = readString(raw, 'code', '');
  if (code.length === 0) {
    return null;
  }
  const tierRaw = readString(raw, 'tier', 'PRO').toUpperCase();
  let tier: 'FREE' | 'PLUS' | 'PRO' = 'PRO';
  if (tierRaw === 'FREE') {
    tier = 'FREE';
  } else if (tierRaw === 'PLUS') {
    tier = 'PLUS';
  }

  let rawBenefits: Record<string, unknown> = {};
  if (isRecord(raw.benefits)) {
    rawBenefits = raw.benefits;
  } else if (isRecord(raw.features)) {
    rawBenefits = raw.features;
  }
  const normalizedBenefits: AdminSubscriptionPlanBenefitsDto = {
    ...rawBenefits,
    maxRecipients: readNumber(rawBenefits, 'maxRecipients', 5),
    dailyFreeSpins: readNumber(rawBenefits, 'dailyFreeSpins', 1),
    bonusCoins: readNumber(rawBenefits, 'bonusCoins', 0),
  };

  const priceVnd = readNumber(raw, 'priceVnd', readNumber(raw, 'price', 0));
  const auditTrail: AdminPlanAuditEntryDto[] = [];
  if (Array.isArray(raw.auditTrail)) {
    for (const item of raw.auditTrail) {
      if (isRecord(item)) {
        auditTrail.push({
          version: readNumber(item, 'version', 1),
          action: readString(item, 'action', 'UPDATED'),
          reason: readNullableString(item, 'reason'),
          changedAt: readString(item, 'changedAt', ''),
          changedBy: readNullableString(item, 'changedBy'),
        });
      }
    }
  }

  return {
    id: readNumber(raw, 'id', 0),
    code,
    tier,
    name: readString(raw, 'name', code),
    description: readNullableString(raw, 'description'),
    priceVnd,
    price: readNumber(raw, 'price', priceVnd),
    currency: 'VND',
    billingCycleDays: readNumber(raw, 'billingCycleDays', 30),
    trialDays: readNumber(raw, 'trialDays', 0),
    isActive: readBoolean(raw, 'isActive', true),
    effectiveAt: readNullableString(raw, 'effectiveAt'),
    version: Math.max(1, readNumber(raw, 'version', 1)),
    features: normalizedBenefits,
    benefits: normalizedBenefits,
    auditTrail,
    updatedAt: readString(raw, 'updatedAt', ''),
  };
};

/**
 * Parses enriched user snippet (`SVC-1` enrichment) from an object `{ fullName, email }`.
 *
 * @param raw - Unknown user snippet.
 * @returns Normalized `AdminReferralEnrichedUserDto`.
 */
const parseReferralUserSnippet = (raw: unknown): AdminReferralEnrichedUserDto => {
  if (!isRecord(raw)) {
    return null;
  }
  const fullName =
    readNullableString(raw, 'fullName') ??
    readNullableString(raw, 'name') ??
    ([readNullableString(raw, 'firstName'), readNullableString(raw, 'lastName')]
      .filter(Boolean)
      .join(' ') ||
      null);
  const email = readNullableString(raw, 'email');
  if (!fullName && !email) {
    return null;
  }
  return { fullName, email };
};

/**
 * Extracts enriched `user`, `userFullName`, and `userEmail` fields from any Admin Billing row,
 * supporting both nested `user: { fullName, email }` and flat `userFullName` / `userEmail` fields.
 *
 * @param raw - Source Admin Billing record.
 * @returns Normalized user identity fields.
 */
const parseEnrichedUserFields = (
  raw: Record<string, unknown>,
): {
  user: AdminReferralEnrichedUserDto;
  userFullName: string | null;
  userEmail: string | null;
} => {
  const nested = parseReferralUserSnippet(raw.user);
  const userFullName = readNullableString(raw, 'userFullName') ?? nested?.fullName ?? null;
  const userEmail = readNullableString(raw, 'userEmail') ?? nested?.email ?? null;
  const user: AdminReferralEnrichedUserDto =
    userFullName || userEmail ? { fullName: userFullName, email: userEmail } : null;
  return { user, userFullName, userEmail };
};

/**
 * Parses optional `WithdrawalPayoutMethod` (`'AUTO'` or `'MANUAL'`).
 *
 * @param raw - Unknown payout method value.
 * @returns Normalized `'AUTO' | 'MANUAL' | null`.
 */
const parseWithdrawalPayoutMethod = (raw: unknown): WithdrawalPayoutMethod | null => {
  if (typeof raw !== 'string') {
    return null;
  }
  const upper = raw.trim().toUpperCase();
  if (upper === 'MANUAL') {
    return 'MANUAL';
  }
  if (upper === 'AUTO') {
    return 'AUTO';
  }
  return null;
};

/**
 * Parses a single read-only `AdminPaymentListItemDto`.
 *
 * @param raw - Unknown payment record.
 * @returns Normalized `AdminPaymentListItemDto` or `null`.
 */
export const parseAdminPaymentItem = (raw: unknown): AdminPaymentListItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const paymentId = readString(raw, 'paymentId', readString(raw, 'id', ''));
  const orderCode = readString(raw, 'orderCode', paymentId);
  if (paymentId.length === 0 && orderCode.length === 0) {
    return null;
  }
  const txTypeRaw = readString(raw, 'transactionType', 'INITIAL').toUpperCase();
  const methodRaw = readString(raw, 'paymentMethod', 'BANK_TRANSFER').toUpperCase();

  return {
    paymentId: paymentId || orderCode,
    orderCode,
    userId: readNumber(raw, 'userId', 0),
    ...parseEnrichedUserFields(raw),
    subscriptionId: typeof raw.subscriptionId === 'number' ? raw.subscriptionId : null,
    planId: typeof raw.planId === 'number' ? raw.planId : null,
    planCode: readString(raw, 'planCode', '—'),
    planName: readNullableString(raw, 'planName'),
    transactionType: txTypeRaw === 'RENEWAL' ? 'RENEWAL' : 'INITIAL',
    paymentMethod: methodRaw === 'DIRECT_DEBIT' ? 'DIRECT_DEBIT' : 'BANK_TRANSFER',
    provider: readString(raw, 'provider', 'PAYOS'),
    providerTxId: readNullableString(raw, 'providerTxId'),
    status: readString(raw, 'status', 'PENDING'),
    isVerifiedPaid: readBoolean(raw, 'isVerifiedPaid', false),
    amount: readNumber(raw, 'amount', 0),
    amountPaid: readNumber(raw, 'amountPaid', 0),
    currency: 'VND',
    planSnapshot: isRecord(raw.planSnapshot) ? raw.planSnapshot : null,
    paymentMetadataMasked: isRecord(raw.paymentMetadataMasked) ? raw.paymentMetadataMasked : null,
    createdAt: readString(raw, 'createdAt', ''),
    paidAt: readNullableString(raw, 'paidAt'),
    expiresAt: readNullableString(raw, 'expiresAt'),
    updatedAt: readString(raw, 'updatedAt', ''),
  };
};

/**
 * Parses `CloudinaryUploadRewardVideoResponseDto` from `POST /admin/reward-videos/upload`.
 *
 * @param raw - Unknown upload response body.
 * @returns Normalized Cloudinary upload metadata.
 */
export const parseCloudinaryUploadResponse = (
  raw: unknown,
): CloudinaryUploadRewardVideoResponseDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const rec = isRecord(unwrapped) ? unwrapped : {};
  const driverRaw = readString(rec, 'storageDriver', 'CLOUDINARY').toUpperCase();
  const storageDriver = driverRaw === 'LOCAL' ? 'LOCAL' : 'CLOUDINARY';
  return {
    videoUrl: readString(rec, 'videoUrl', ''),
    thumbnailUrl: readString(rec, 'thumbnailUrl', ''),
    cloudinaryPublicId: readString(rec, 'cloudinaryPublicId', ''),
    durationSeconds: Math.max(1, Math.round(readNumber(rec, 'durationSeconds', 15))),
    aspectRatio: readString(rec, 'aspectRatio', '9:16'),
    width: readPositiveIntOrNull(rec, 'width'),
    height: readPositiveIntOrNull(rec, 'height'),
    bytes: readNumber(rec, 'bytes', 0),
    format: readString(rec, 'format', 'mp4'),
    storageDriver,
  };
};

/**
 * Parses `CloudinaryUploadRewardThumbnailResponseDto` from `POST /admin/reward-videos/upload-thumbnail`.
 *
 * @param raw - Unknown upload response body.
 * @returns Normalized thumbnail upload metadata.
 */
export const parseCloudinaryThumbnailUploadResponse = (
  raw: unknown,
): CloudinaryUploadRewardThumbnailResponseDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const rec = isRecord(unwrapped) ? unwrapped : {};
  const driverRaw = readString(rec, 'storageDriver', 'CLOUDINARY').toUpperCase();
  return {
    thumbnailUrl: readString(rec, 'thumbnailUrl', ''),
    cloudinaryPublicId: readString(rec, 'cloudinaryPublicId', ''),
    bytes: readNumber(rec, 'bytes', 0),
    format: readString(rec, 'format', 'jpg'),
    storageDriver: driverRaw === 'LOCAL' ? 'LOCAL' : 'CLOUDINARY',
  };
};

/**
 * Parses `POST /admin/banks/upload-logo` response (`AdminBankLogoUploadResponseDto`).
 *
 * @param raw - Unknown upload response payload.
 * @returns Normalized bank logo upload metadata.
 */
export const parseAdminBankLogoUploadResponse = (raw: unknown): AdminBankLogoUploadResponseDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const rec = isRecord(unwrapped) ? unwrapped : {};
  const driverRaw = readString(rec, 'storageDriver', 'CLOUDINARY').toUpperCase();
  return {
    logoUrl: readString(rec, 'logoUrl', ''),
    cloudinaryPublicId: readString(rec, 'cloudinaryPublicId', ''),
    bytes: readNumber(rec, 'bytes', 0),
    format: readString(rec, 'format', 'png'),
    storageDriver: driverRaw === 'LOCAL' ? 'LOCAL' : 'CLOUDINARY',
  };
};

/**
 * Parses a single `RewardVideoItemDto`.
 *
 * @param raw - Unknown video record.
 * @returns Normalized `RewardVideoItemDto` or `null`.
 */
export const parseRewardVideoItem = (raw: unknown): RewardVideoItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const videoId = readString(raw, 'videoId', readString(raw, 'id', ''));
  if (videoId.length === 0) {
    return null;
  }
  const statusRaw = readString(raw, 'status', 'DRAFT').toUpperCase();
  let status: AdminRewardVideoStatus = 'DRAFT';
  if (statusRaw === 'PUBLISHED') {
    status = 'PUBLISHED';
  } else if (statusRaw === 'PAUSED') {
    status = 'PAUSED';
  } else if (statusRaw === 'UNPUBLISHED') {
    status = 'UNPUBLISHED';
  } else if (statusRaw === 'ARCHIVED') {
    status = 'ARCHIVED';
  }

  return {
    videoId,
    title: readString(raw, 'title', ''),
    description: readNullableString(raw, 'description'),
    videoUrl: readString(raw, 'videoUrl', ''),
    thumbnailUrl: readString(raw, 'thumbnailUrl', ''),
    cloudinaryPublicId: readNullableString(raw, 'cloudinaryPublicId'),
    durationSeconds: Math.max(1, readNumber(raw, 'durationSeconds', 15)),
    rewardCoin: typeof raw.rewardCoin === 'number' ? raw.rewardCoin : null,
    aspectRatio: readString(raw, 'aspectRatio', '9:16'),
    displayOrder: readNumber(raw, 'displayOrder', 0),
    status,
    version: Math.max(1, readNumber(raw, 'version', 1)),
    publishedAt: readNullableString(raw, 'publishedAt'),
    createdAt: readString(raw, 'createdAt', ''),
    updatedAt: readString(raw, 'updatedAt', ''),
  };
};

/**
 * Parses `AdminVideoRewardSettingsDto` from `GET / PUT /admin/video-reward-settings`.
 *
 * @param raw - Unknown settings response.
 * @returns Normalized `AdminVideoRewardSettingsDto`.
 */
export const parseVideoRewardSettings = (raw: unknown): AdminVideoRewardSettingsDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const root = isRecord(unwrapped) ? unwrapped : {};
  const rec = isRecord(root.activeSettings) ? root.activeSettings : root;

  return {
    version: Math.max(1, readNumber(rec, 'version', readNumber(root, 'latestVersion', 1))),
    enabled: readBoolean(rec, 'enabled', true),
    maxViewsPerDay: Math.max(1, Math.trunc(readNumber(rec, 'maxViewsPerDay', 5))),
    repeatRewardAllowed: false,
    effectiveAt: readNullableString(rec, 'effectiveAt'),
    updatedAt: readNullableString(rec, 'updatedAt'),
  };
};

/**
 * Reads an optional numeric property from either a primary or secondary record.
 *
 * @param primary - Outer record checked first.
 * @param secondary - Nested record checked second.
 * @param key - Property key.
 * @returns Finite number or `null`.
 */
const readOptionalNumberFromPair = (
  primary: Record<string, unknown>,
  secondary: Record<string, unknown>,
  key: string,
): number | null => {
  if (typeof primary[key] === 'number' && Number.isFinite(primary[key])) {
    return primary[key];
  }
  if (typeof secondary[key] === 'number' && Number.isFinite(secondary[key])) {
    return secondary[key];
  }
  return null;
};

/**
 * Picks the most relevant wheel record from a `GET /admin/lucky-spin/config` overview payload.
 *
 * @param root - Unwrapped overview record.
 * @returns Selected, draft, or published wheel record, or `null` when the payload is not an overview.
 */
const resolveLuckySpinOverviewConfigRecord = (
  root: Record<string, unknown>,
): Record<string, unknown> | null => {
  const isOverview =
    'publishedConfig' in root ||
    'draftConfig' in root ||
    'selectedConfig' in root ||
    'draftConfigs' in root;
  if (!isOverview) {
    return null;
  }
  for (const key of ['selectedConfig', 'draftConfig', 'publishedConfig']) {
    const candidate = root[key];
    if (isRecord(candidate)) {
      return candidate;
    }
  }
  return {};
};

/**
 * Parses `AdminLuckySpinConfigDto` from `GET / PUT /admin/lucky-spin/config`.
 *
 * @param raw - Unknown wheel config response.
 * @returns Normalized `AdminLuckySpinConfigDto`.
 */
export const parseLuckySpinConfig = (raw: unknown): AdminLuckySpinConfigDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const root = isRecord(unwrapped) ? unwrapped : {};
  const overviewRec = resolveLuckySpinOverviewConfigRecord(root);
  const rec = overviewRec ?? (isRecord(root.config) ? root.config : root);
  const configVersion = Math.max(
    1,
    readNumber(rec, 'configVersion', readNumber(rec, 'version', 1)),
  );
  const publishedConfig = isRecord(root.publishedConfig) ? root.publishedConfig : null;
  const draftConfig = isRecord(root.draftConfig) ? root.draftConfig : null;

  let publishedVersion = readOptionalNumberFromPair(root, rec, 'publishedVersion');
  let draftVersion = readOptionalNumberFromPair(root, rec, 'draftVersion');
  if (overviewRec) {
    publishedVersion = publishedConfig ? readNumber(publishedConfig, 'configVersion', 1) : null;
    draftVersion = draftConfig ? readNumber(draftConfig, 'configVersion', 1) : null;
  }

  return {
    configVersion,
    publishedVersion,
    draftVersion: overviewRec ? draftVersion : (draftVersion ?? configVersion),
    name: readString(rec, 'name', 'Vòng quay GiftMatch'),
    dailyFreeSpins: readNumber(rec, 'dailyFreeSpins', 1),
    freeSpinEnabled: readBoolean(rec, 'freeSpinEnabled', true),
    paidSpinEnabled: readBoolean(rec, 'paidSpinEnabled', false),
    paidSpinCostCoin: Math.max(1, readNumber(rec, 'paidSpinCostCoin', 20)),
    dailyPaidSpinLimit: readNumber(rec, 'dailyPaidSpinLimit', 0),
    exposeWeightsPublicly: readBoolean(rec, 'exposeWeightsPublicly', true),
    effectiveAt: readNullableString(rec, 'effectiveAt'),
    updatedAt: readNullableString(rec, 'updatedAt'),
  };
};

/**
 * Parses a single `AdminLuckySpinRewardItemDto`.
 *
 * @param raw - Unknown slot record.
 * @returns Normalized `AdminLuckySpinRewardItemDto` or `null`.
 */
export const parseLuckySpinRewardItem = (raw: unknown): AdminLuckySpinRewardItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readNumber(raw, 'id', 0);
  const typeRaw = readString(raw, 'rewardType', 'COIN').toUpperCase();
  let rewardType: AdminLuckySpinRewardType = 'COIN';
  if (typeRaw === 'VOUCHER') {
    rewardType = 'VOUCHER';
  } else if (typeRaw === 'EXTRA_SPIN') {
    rewardType = 'EXTRA_SPIN';
  } else if (typeRaw === 'NONE') {
    rewardType = 'NONE';
  }

  return {
    id,
    configVersion: Math.max(1, readNumber(raw, 'configVersion', 1)),
    name: readString(raw, 'name', ''),
    label: readNullableString(raw, 'label'),
    rewardType,
    coinAmount: readNumber(raw, 'coinAmount', 0),
    extraSpins: readNumber(raw, 'extraSpins', 0),
    voucherId: readNullableString(raw, 'voucherId'),
    probabilityWeight: readNumber(raw, 'probabilityWeight', 1),
    normalizedProbabilityPct: readNumber(raw, 'normalizedProbabilityPct', 0),
    sortOrder: readNumber(raw, 'sortOrder', 0),
    isActive: readBoolean(raw, 'isActive', true),
  };
};

/**
 * Parses a complete Lucky Spin wheel version (`AdminLuckySpinConfigVersionDto`).
 *
 * @param raw - Unknown wheel version record.
 * @returns Normalized `AdminLuckySpinWheelDto` or `null`.
 */
export const parseLuckySpinWheel = (raw: unknown): AdminLuckySpinWheelDto | null => {
  const unwrapped = unwrapDataEnvelope(raw);
  if (!isRecord(unwrapped)) {
    return null;
  }
  const configVersion = readNumber(unwrapped, 'configVersion', readNumber(unwrapped, 'version', 0));
  if (configVersion <= 0) {
    return null;
  }
  const statusRaw = readString(unwrapped, 'status', 'DRAFT').toUpperCase();
  let status: AdminLuckySpinWheelStatus = 'DRAFT';
  if (statusRaw === 'PUBLISHED') {
    status = 'PUBLISHED';
  } else if (statusRaw === 'ARCHIVED') {
    status = 'ARCHIVED';
  }
  const rawSlots = Array.isArray(unwrapped.slots) ? unwrapped.slots : [];
  const slots = rawSlots
    .map((item) => parseLuckySpinRewardItem(item))
    .filter((item): item is AdminLuckySpinRewardItemDto => item !== null)
    .toSorted((a, b) => a.sortOrder - b.sortOrder);

  return {
    id: readNumber(unwrapped, 'id', 0),
    configVersion,
    name: readString(unwrapped, 'name', `Vòng quay v${configVersion}`),
    status,
    dailyFreeSpins: readNumber(unwrapped, 'dailyFreeSpins', 1),
    freeSpinEnabled: readBoolean(unwrapped, 'freeSpinEnabled', true),
    paidSpinEnabled: readBoolean(unwrapped, 'paidSpinEnabled', false),
    paidSpinCostCoin: Math.max(1, readNumber(unwrapped, 'paidSpinCostCoin', 20)),
    dailyPaidSpinLimit: readNumber(unwrapped, 'dailyPaidSpinLimit', 0),
    exposeWeightsPublicly: readBoolean(unwrapped, 'exposeWeightsPublicly', true),
    effectiveAt: readNullableString(unwrapped, 'effectiveAt'),
    publishedAt: readNullableString(unwrapped, 'publishedAt'),
    changeReason: readNullableString(unwrapped, 'changeReason'),
    totalActiveWeight: readNumber(unwrapped, 'totalActiveWeight', 0),
    totalNormalizedPct: readNumber(unwrapped, 'totalNormalizedPct', 0),
    slots,
    createdAt: readNullableString(unwrapped, 'createdAt'),
    updatedAt: readNullableString(unwrapped, 'updatedAt'),
  };
};

/**
 * Parses the multi-wheel overview from `GET /admin/lucky-spin/config`
 * (`publishedConfig`, `draftConfigs`, `maxDraftWheels`, `maxTotalProbabilityPct`).
 *
 * @param raw - Unknown overview payload.
 * @returns Normalized `AdminLuckySpinWheelsOverviewDto`.
 */
export const parseLuckySpinWheelsOverview = (raw: unknown): AdminLuckySpinWheelsOverviewDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const root = isRecord(unwrapped) ? unwrapped : {};
  const publishedWheel = parseLuckySpinWheel(root.publishedConfig);

  let draftWheels: AdminLuckySpinWheelDto[] = [];
  if (Array.isArray(root.draftConfigs)) {
    draftWheels = root.draftConfigs
      .map((item) => parseLuckySpinWheel(item))
      .filter((item): item is AdminLuckySpinWheelDto => item !== null);
  } else {
    const legacyDraft = parseLuckySpinWheel(root.draftConfig);
    draftWheels = legacyDraft ? [legacyDraft] : [];
  }

  return {
    publishedWheel: publishedWheel?.status === 'PUBLISHED' ? publishedWheel : null,
    draftWheels: draftWheels
      .filter((wheel) => wheel.status === 'DRAFT')
      .toSorted((a, b) => b.configVersion - a.configVersion),
    maxDraftWheels: Math.max(
      1,
      readNumber(root, 'maxDraftWheels', DEFAULT_MAX_LUCKY_SPIN_DRAFT_WHEELS),
    ),
    maxTotalProbabilityPct: readNumber(
      root,
      'maxTotalProbabilityPct',
      DEFAULT_MAX_LUCKY_SPIN_TOTAL_PCT,
    ),
  };
};

/**
 * Parses `AdminLuckySpinStatisticsDto` from `GET /admin/lucky-spin/statistics`.
 *
 * @param raw - Unknown statistics payload.
 * @returns Normalized `AdminLuckySpinStatisticsDto`.
 */
export const parseLuckySpinStatistics = (raw: unknown): AdminLuckySpinStatisticsDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const rec = isRecord(unwrapped) ? unwrapped : {};
  const byRewardType: AdminLuckySpinStatisticsDto['byRewardType'] = [];

  if (Array.isArray(rec.byRewardType)) {
    for (const item of rec.byRewardType) {
      if (isRecord(item)) {
        byRewardType.push({
          rewardType: readString(item, 'rewardType', 'COIN'),
          count: readNumber(item, 'count', 0),
          percentage: readNumber(item, 'percentage', 0),
        });
      }
    }
  }

  return {
    totalSpins: readNumber(rec, 'totalSpins', 0),
    freeSpins: readNumber(rec, 'freeSpins', 0),
    paidSpins: readNumber(rec, 'paidSpins', 0),
    totalCoinsSpent: readNumber(rec, 'totalCoinsSpent', 0),
    totalCoinsRewarded: readNumber(rec, 'totalCoinsRewarded', 0),
    totalVouchersIssued: readNumber(rec, 'totalVouchersIssued', 0),
    byRewardType,
  };
};

/**
 * Parses a single pool code item inside `GET /admin/vouchers/:id`.
 *
 * @param raw - Unknown pool code record.
 * @returns Normalized `AdminVoucherPoolCodeItemDto` or `null`.
 */
const parseAdminVoucherPoolCodeItem = (raw: unknown): AdminVoucherPoolCodeItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readString(raw, 'id', '');
  if (id.length === 0) {
    return null;
  }
  const statusRaw = readString(raw, 'status', 'AVAILABLE').toUpperCase();
  let status: AdminVoucherPoolCodeStatus = 'AVAILABLE';
  if (statusRaw === 'ISSUED') {
    status = 'ISSUED';
  } else if (statusRaw === 'REDEEMED') {
    status = 'REDEEMED';
  } else if (statusRaw === 'EXPIRED') {
    status = 'EXPIRED';
  } else if (statusRaw === 'VOIDED') {
    status = 'VOIDED';
  }

  const maskedCode = readString(raw, 'maskedCode', '********0000');
  const code = readString(raw, 'code', maskedCode);
  const defaultIsUsed = status === 'ISSUED' || status === 'REDEEMED';

  return {
    id,
    code,
    maskedCode,
    status,
    isUsed: readBoolean(raw, 'isUsed', defaultIsUsed),
    sourceBatchRef: readNullableString(raw, 'sourceBatchRef'),
    issuedToUserId: typeof raw.issuedToUserId === 'number' ? raw.issuedToUserId : null,
    issuedAt: readNullableString(raw, 'issuedAt'),
    redeemedAt: readNullableString(raw, 'redeemedAt'),
    channel: readNullableString(raw, 'channel'),
    orderOrUsageRef: readNullableString(raw, 'orderOrUsageRef'),
    createdAt: readString(raw, 'createdAt', ''),
  };
};

/**
 * Parses a single `AdminVoucherItemDto`.
 *
 * @param raw - Unknown voucher record.
 * @returns Normalized `AdminVoucherItemDto` or `null`.
 */
export const parseAdminVoucherItem = (raw: unknown): AdminVoucherItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readString(raw, 'id', readString(raw, 'voucherId', ''));
  if (id.length === 0) {
    return null;
  }
  const statusRaw = readString(raw, 'status', 'DRAFT').toUpperCase();
  let status: AdminVoucherStatus = 'DRAFT';
  if (statusRaw === 'ACTIVE') {
    status = 'ACTIVE';
  } else if (statusRaw === 'PAUSED') {
    status = 'PAUSED';
  } else if (statusRaw === 'EXPIRED') {
    status = 'EXPIRED';
  } else if (statusRaw === 'DEPLETED') {
    status = 'DEPLETED';
  } else if (statusRaw === 'ARCHIVED') {
    status = 'ARCHIVED';
  }

  const rawBenefit = isRecord(raw.benefit) ? raw.benefit : {};
  const discountTypeRaw = readString(rawBenefit, 'discountType', 'FIXED_VND').toUpperCase();
  let discountType: AdminVoucherBenefitDto['discountType'] = 'FIXED_VND';
  if (discountTypeRaw === 'PERCENT') {
    discountType = 'PERCENT';
  } else if (discountTypeRaw === 'GIFT_ITEM') {
    discountType = 'GIFT_ITEM';
  }

  const benefit: AdminVoucherBenefitDto = {
    discountType,
    discountValue: readNumber(rawBenefit, 'discountValue', 0),
    maxDiscountVnd:
      typeof rawBenefit.maxDiscountVnd === 'number' ? rawBenefit.maxDiscountVnd : null,
    summary: readNullableString(rawBenefit, 'summary'),
  };

  const rawCond = isRecord(raw.conditions) ? raw.conditions : {};
  const conditions: AdminVoucherConditionsDto = {
    minOrderVnd: typeof rawCond.minOrderVnd === 'number' ? rawCond.minOrderVnd : null,
    applicablePlatform: readNullableString(rawCond, 'applicablePlatform'),
    termsText: readNullableString(rawCond, 'termsText'),
  };

  const quantity = readNumber(raw, 'quantity', readNumber(raw, 'totalQuantity', 0));
  const totalQuantity = readNumber(raw, 'totalQuantity', quantity);
  const issuedCount = readNumber(raw, 'issuedCount', 0);
  const availableQuantity = readNumber(
    raw,
    'availableQuantity',
    Math.max(0, totalQuantity - issuedCount),
  );
  const codeMode =
    readString(raw, 'codeMode', 'MULTI_CODE').toUpperCase() === 'SINGLE_CODE'
      ? 'SINGLE_CODE'
      : 'MULTI_CODE';
  const stockRec = isRecord(raw.codeStockStats) ? raw.codeStockStats : raw;
  const poolCodes: AdminVoucherPoolCodeItemDto[] = [];
  if (Array.isArray(raw.poolCodes)) {
    for (const entry of raw.poolCodes) {
      const parsedCode = parseAdminVoucherPoolCodeItem(entry);
      if (parsedCode) {
        poolCodes.push(parsedCode);
      }
    }
  }

  return {
    id,
    voucherId: readString(raw, 'voucherId', id),
    codePrefix: readString(raw, 'codePrefix', 'GIFT'),
    title: readString(raw, 'title', ''),
    description: readNullableString(raw, 'description'),
    sourceType:
      readString(raw, 'sourceType', 'INTERNAL').toUpperCase() === 'THIRD_PARTY'
        ? 'THIRD_PARTY'
        : 'INTERNAL',
    codeMode,
    singleCodeMasked: readNullableString(raw, 'singleCodeMasked'),
    singleCode: readNullableString(raw, 'singleCode'),
    partnerName: readNullableString(raw, 'partnerName'),
    partnerLicenseRef: readNullableString(raw, 'partnerLicenseRef'),
    costCoin: readNumber(raw, 'costCoin', 0),
    quantity,
    totalQuantity,
    availableQuantity,
    issuedCount,
    redeemedCount: readNumber(raw, 'redeemedCount', 0),
    availablePoolCodes: readNumber(stockRec, 'availablePoolCodes', availableQuantity),
    assignedPoolCodes: readNumber(stockRec, 'assignedPoolCodes', issuedCount),
    totalPoolCodes: readNumber(stockRec, 'totalPoolCodes', totalQuantity),
    remainingQuota: readNumber(stockRec, 'remainingQuota', availableQuantity),
    poolCodes,
    maxPerUser: Math.max(1, readNumber(raw, 'maxPerUser', 1)),
    validFrom: readString(raw, 'validFrom', ''),
    validUntil: readString(raw, 'validUntil', ''),
    benefit,
    conditions,
    status,
    version: Math.max(1, readNumber(raw, 'version', 1)),
    updatedAt: readString(raw, 'updatedAt', ''),
  };
};

/**
 * Parses a single `AdminVoucherRedemptionItemDto`.
 *
 * @param raw - Unknown redemption record.
 * @returns Normalized `AdminVoucherRedemptionItemDto` or `null`.
 */
export const parseVoucherRedemptionItem = (raw: unknown): AdminVoucherRedemptionItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readString(raw, 'id', '');
  if (id.length === 0) {
    return null;
  }
  const statusRaw = readString(raw, 'status', 'ISSUED').toUpperCase();
  let status: AdminVoucherRedemptionStatus = 'ISSUED';
  if (statusRaw === 'USED') {
    status = 'USED';
  } else if (statusRaw === 'EXPIRED') {
    status = 'EXPIRED';
  } else if (statusRaw === 'REVOKED') {
    status = 'REVOKED';
  }

  return {
    id,
    voucherId: readString(raw, 'voucherId', ''),
    title: readString(raw, 'title', ''),
    userId: readNumber(raw, 'userId', 0),
    ...parseEnrichedUserFields(raw),
    maskedCode: readString(raw, 'maskedCode', '••••••'),
    costCoin: readNumber(raw, 'costCoin', 0),
    source: readString(raw, 'source', 'REWARD_CATALOG'),
    status,
    redeemedAt: readString(raw, 'redeemedAt', ''),
    usedAt: readNullableString(raw, 'usedAt'),
    expiresAt: readNullableString(raw, 'expiresAt'),
  };
};

/**
 * Parses a single `AdminCoinConversionRuleItemDto`.
 *
 * @param raw - Unknown conversion rule record.
 * @returns Normalized `AdminCoinConversionRuleItemDto` or `null`.
 */
export const parseCoinConversionRuleItem = (
  raw: unknown,
): AdminCoinConversionRuleItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const roundingRaw = readString(raw, 'roundingMode', 'FLOOR').toUpperCase();
  let roundingMode: ConversionRoundingMode = 'FLOOR';
  if (roundingRaw === 'HALF_UP') {
    roundingMode = 'HALF_UP';
  } else if (roundingRaw === 'CEIL') {
    roundingMode = 'CEIL';
  }

  const feeRaw = readString(raw, 'feeType', 'FLAT').toUpperCase();
  let feeType: ConversionFeeType = 'FLAT';
  if (feeRaw === 'BPS') {
    feeType = 'BPS';
  } else if (feeRaw === 'FLAT_PLUS_BPS') {
    feeType = 'FLAT_PLUS_BPS';
  }

  return {
    version: Math.max(1, readNumber(raw, 'version', 1)),
    enabled: readBoolean(raw, 'enabled', true),
    coinUnit: Math.max(1, readNumber(raw, 'coinUnit', 1)),
    vndUnit: Math.max(1, readNumber(raw, 'vndUnit', 100)),
    roundingMode,
    minCoinAmount: Math.max(1, readNumber(raw, 'minCoinAmount', 500)),
    maxCoinAmount: Math.max(1, readNumber(raw, 'maxCoinAmount', 50_000)),
    feeType,
    flatFeeVnd: readNumber(raw, 'flatFeeVnd', 0),
    feeBps: readNumber(raw, 'feeBps', 0),
    minNetVnd: readNumber(raw, 'minNetVnd', 0),
    quoteTtlSeconds: Math.max(30, readNumber(raw, 'quoteTtlSeconds', 180)),
    withdrawablePolicyEnabled: readBoolean(raw, 'withdrawablePolicyEnabled', true),
    allowPromoCashout: readBoolean(
      raw,
      'allowPromoCashout',
      isRecord(raw.auditMetadata)
        ? readBoolean(raw.auditMetadata, 'allowPromoCashout', false)
        : false,
    ),
    allowedWithdrawableSources: readStringArray(raw, 'allowedWithdrawableSources'),
    effectiveAt: readString(raw, 'effectiveAt', ''),
    expiresAt: readNullableString(raw, 'expiresAt'),
    changeReason: readNullableString(raw, 'changeReason'),
    createdAt: readNullableString(raw, 'createdAt'),
  };
};

/**
 * Parses a single `AdminWithdrawalSettingsDto`.
 *
 * @param raw - Unknown withdrawal settings record.
 * @returns Normalized `AdminWithdrawalSettingsDto` or `null`.
 */
export const parseWithdrawalSettingsItem = (raw: unknown): AdminWithdrawalSettingsDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  return {
    version: Math.max(1, readNumber(raw, 'version', 1)),
    enabled: readBoolean(raw, 'enabled', true),
    minCoinAmount: Math.max(1, readNumber(raw, 'minCoinAmount', 500)),
    maxCoinAmount: Math.max(1, readNumber(raw, 'maxCoinAmount', 50_000)),
    dailyMaxCoin: Math.max(1, readNumber(raw, 'dailyMaxCoin', 100_000)),
    dailyMaxCount: Math.max(1, readNumber(raw, 'dailyMaxCount', 3)),
    cooldownSeconds: readNumber(raw, 'cooldownSeconds', 0),
    autoRejectEnabled: readBoolean(raw, 'autoRejectEnabled', false),
    pendingAutoRejectAfterHours:
      typeof raw.pendingAutoRejectAfterHours === 'number' ? raw.pendingAutoRejectAfterHours : null,
    withdrawablePolicyEnabled: readBoolean(raw, 'withdrawablePolicyEnabled', true),
    allowPromoCashout: readBoolean(
      raw,
      'allowPromoCashout',
      isRecord(raw.auditMetadata)
        ? readBoolean(raw.auditMetadata, 'allowPromoCashout', false)
        : false,
    ),
    allowedWithdrawableSources: readStringArray(raw, 'allowedWithdrawableSources'),
    changeReason: readNullableString(raw, 'changeReason'),
    updatedAt: readNullableString(raw, 'updatedAt'),
  };
};

/**
 * Parses a `WithdrawalStatus` value safely.
 *
 * @param raw - Raw status string.
 * @returns Typed `WithdrawalStatus`.
 */
const parseWithdrawalStatusValue = (raw: string): WithdrawalStatus => {
  const upper = raw.toUpperCase();
  if (upper === 'APPROVED') {
    return 'APPROVED';
  }
  if (upper === 'REJECTED') {
    return 'REJECTED';
  }
  if (upper === 'AUTO_REJECTED') {
    return 'AUTO_REJECTED';
  }
  if (upper === 'PROCESSING_PAYOUT') {
    return 'PROCESSING_PAYOUT';
  }
  if (upper === 'PAID') {
    return 'PAID';
  }
  if (upper === 'FAILED') {
    return 'FAILED';
  }
  if (upper === 'CANCELLED') {
    return 'CANCELLED';
  }
  return 'PENDING';
};

/**
 * Parses beneficiary bank snapshot inside an Admin withdrawal item.
 *
 * @param rawSnap - Unknown `bankAccountSnapshot` property.
 * @returns Normalized `WithdrawalBankAccountSnapshotDto`.
 */
const parseWithdrawalBankSnapshot = (rawSnap: unknown): WithdrawalBankAccountSnapshotDto => {
  if (!isRecord(rawSnap)) {
    return null;
  }
  const binStr = readBankBinString(rawSnap);
  const snapBin = binStr.length > 0 ? binStr : undefined;
  return {
    id: readNullableString(rawSnap, 'id') ?? undefined,
    bankBin: snapBin,
    bankBIN: snapBin,
    bankName: readNullableString(rawSnap, 'bankName') ?? undefined,
    accountName: readNullableString(rawSnap, 'accountName') ?? undefined,
    maskedAccount: readNullableString(rawSnap, 'maskedAccount') ?? undefined,
    last4: readNullableString(rawSnap, 'last4') ?? undefined,
    accountLast4: readNullableString(rawSnap, 'accountLast4') ?? undefined,
  };
};

/**
 * Parses payOS payout transaction metadata inside an Admin withdrawal item.
 *
 * @param rawTx - Unknown `payoutTransaction` property.
 * @returns Normalized `AdminPayoutTransactionDto` or `null`.
 */
const parseWithdrawalPayoutTx = (rawTx: unknown): AdminPayoutTransactionDto | null => {
  if (!isRecord(rawTx)) {
    return null;
  }
  return {
    provider: readString(rawTx, 'provider', 'PAYOS'),
    providerTxId: readNullableString(rawTx, 'providerTxId'),
    status: readString(rawTx, 'status', 'PENDING'),
    bankTransferReference: readNullableString(rawTx, 'bankTransferReference'),
    errorMessage: readNullableString(rawTx, 'errorMessage'),
    updatedAt: readNullableString(rawTx, 'updatedAt'),
  };
};

/**
 * Parses timeline entries inside an Admin withdrawal item.
 *
 * @param rawTimeline - Unknown `timeline` property.
 * @returns Array of `WithdrawalTimelineEntryDto`.
 */
const parseWithdrawalTimeline = (rawTimeline: unknown): WithdrawalTimelineEntryDto[] => {
  if (!Array.isArray(rawTimeline)) {
    return [];
  }
  const timeline: WithdrawalTimelineEntryDto[] = [];
  for (const entry of rawTimeline) {
    if (isRecord(entry)) {
      timeline.push({
        status: readString(entry, 'status', ''),
        statusLabel: readNullableString(entry, 'statusLabel') ?? undefined,
        action: readString(entry, 'action', ''),
        actionCode: readNullableString(entry, 'actionCode') ?? undefined,
        actionLabel: readNullableString(entry, 'actionLabel') ?? undefined,
        note: readNullableString(entry, 'note'),
        at: readString(entry, 'at', ''),
      });
    }
  }
  return timeline;
};

/**
 * Parses `reviewedByAdminId` when string or number.
 *
 * @param rawId - Unknown reviewer ID.
 * @returns Reviewer ID or `null`.
 */
const parseReviewedByAdminId = (rawId: unknown): number | string | null => {
  if (typeof rawId === 'number' || typeof rawId === 'string') {
    return rawId;
  }
  return null;
};

/**
 * Parses a single `AdminWithdrawalItemDto`.
 *
 * @param raw - Unknown withdrawal order record.
 * @returns Normalized `AdminWithdrawalItemDto` or `null`.
 */
export const parseAdminWithdrawalItem = (raw: unknown): AdminWithdrawalItemDto | null => {
  const unwrapped = unwrapDataEnvelope(raw);
  const rec =
    isRecord(unwrapped) && isRecord(unwrapped.withdrawal) ? unwrapped.withdrawal : unwrapped;
  if (!isRecord(rec)) {
    return null;
  }
  const id = readString(rec, 'id', readString(rec, 'withdrawalId', ''));
  if (id.length === 0) {
    return null;
  }

  const payoutTransaction = parseWithdrawalPayoutTx(rec.payoutTransaction);
  const payoutEvidence = isRecord(rec.payoutEvidence) ? rec.payoutEvidence : null;
  const wb = isRecord(rec.walletBalance) ? rec.walletBalance : {};
  const availableCoin = readNumber(wb, 'availableCoin', 0);
  const lockedCoin = readNumber(wb, 'lockedCoin', 0);
  const fallbackCoinTotal = readNumber(wb, 'totalCoin', availableCoin + lockedCoin);

  const billImageUrl =
    readNullableString(rec, 'billImageUrl') ??
    (payoutEvidence ? readNullableString(payoutEvidence, 'billImageUrl') : null);

  return {
    id,
    withdrawalId: readString(rec, 'withdrawalId', id),
    userId: readNumber(rec, 'userId', 0),
    ...parseEnrichedUserFields(rec),
    quoteId: readString(rec, 'quoteId', ''),
    bankAccountId: readString(rec, 'bankAccountId', ''),
    reservationId: readNullableString(rec, 'reservationId'),
    coinAmount: readNumber(rec, 'coinAmount', 0),
    rateVersion: readNumber(rec, 'rateVersion', 1),
    coinUnit: Math.max(1, readNumber(rec, 'coinUnit', 1)),
    vndUnit: Math.max(1, readNumber(rec, 'vndUnit', 100)),
    grossVnd: readNumber(rec, 'grossVnd', 0),
    feeVnd: readNumber(rec, 'feeVnd', 0),
    netVnd: readNumber(rec, 'netVnd', 0),
    status: parseWithdrawalStatusValue(readString(rec, 'status', 'PENDING')),
    statusLabel: readNullableString(rec, 'statusLabel'),
    payoutMethod: parseWithdrawalPayoutMethod(rec.payoutMethod),
    payoutMethodLabel: readNullableString(rec, 'payoutMethodLabel'),
    version: typeof rec.version === 'number' ? rec.version : null,
    coinLocked: readBoolean(rec, 'coinLocked', false),
    lockedCoinDelta: readNumber(rec, 'lockedCoinDelta', 0),
    walletBalance: {
      coinBalance: readNumber(wb, 'coinBalance', fallbackCoinTotal),
      availableCoin,
      lockedCoin,
    },
    bankAccountSnapshot: parseWithdrawalBankSnapshot(rec.bankAccountSnapshot),
    payoutTransaction,
    bankTransferReference:
      readNullableString(rec, 'bankTransferReference') ??
      payoutTransaction?.bankTransferReference ??
      null,
    billImageUrl,
    payoutEvidence,
    rejectReason: readNullableString(rec, 'rejectReason'),
    reviewedByAdminId: parseReviewedByAdminId(rec.reviewedByAdminId),
    reviewedAt: readNullableString(rec, 'reviewedAt'),
    completedAt: readNullableString(rec, 'completedAt'),
    paidAt: readNullableString(rec, 'paidAt') ?? readNullableString(rec, 'completedAt'),
    pendingExpireAt: readNullableString(rec, 'pendingExpireAt'),
    timeline: parseWithdrawalTimeline(rec.timeline),
    createdAt: readString(rec, 'createdAt', ''),
    updatedAt: readString(rec, 'updatedAt', ''),
  };
};

/**
 * Parses `AdminManualTransferInfoDto` from `GET /admin/withdrawals/:id/manual-transfer-info`.
 *
 * @param raw - Unknown manual transfer info payload.
 * @returns Normalized `AdminManualTransferInfoDto` or `null`.
 */
export const parseAdminManualTransferInfo = (raw: unknown): AdminManualTransferInfoDto | null => {
  const unwrapped = unwrapDataEnvelope(raw);
  if (!isRecord(unwrapped)) {
    return null;
  }
  const withdrawalId = readString(unwrapped, 'withdrawalId', readString(unwrapped, 'id', ''));
  const accountNumber = readString(unwrapped, 'accountNumber', '');
  const vietQrImageUrl = readString(unwrapped, 'vietQrImageUrl', '');
  if (withdrawalId.length === 0 || accountNumber.length === 0 || vietQrImageUrl.length === 0) {
    return null;
  }

  return {
    withdrawalId,
    userId: readNumber(unwrapped, 'userId', 0),
    ...parseEnrichedUserFields(unwrapped),
    status: parseWithdrawalStatusValue(readString(unwrapped, 'status', 'PENDING')),
    statusLabel: readString(unwrapped, 'statusLabel', ''),
    version: Math.max(1, readNumber(unwrapped, 'version', 1)),
    coinAmount: readNumber(unwrapped, 'coinAmount', 0),
    grossVnd: readNumber(unwrapped, 'grossVnd', 0),
    feeVnd: readNumber(unwrapped, 'feeVnd', 0),
    netVnd: readNumber(unwrapped, 'netVnd', 0),
    bankBIN: readBankBinString(unwrapped),
    bankCode: readNullableString(unwrapped, 'bankCode'),
    bankName: readString(unwrapped, 'bankName', ''),
    accountNumber,
    maskedAccount: readString(unwrapped, 'maskedAccount', ''),
    accountName: readString(unwrapped, 'accountName', ''),
    transferContent: readString(unwrapped, 'transferContent', ''),
    suggestedBankTransferReference: readString(unwrapped, 'suggestedBankTransferReference', ''),
    vietQrImageUrl,
    payoutMethod: 'MANUAL',
    payoutMethodLabel: readString(unwrapped, 'payoutMethodLabel', 'Thủ công'),
  };
};

/**
 * Resolves the nested coins summary record inside `GET /admin/billing/dashboard`.
 *
 * @param root - Unwrapped dashboard record.
 * @returns Coins summary source record.
 */
const resolveDashboardCoinsRecord = (root: Record<string, unknown>): Record<string, unknown> => {
  if (isRecord(root.coins)) {
    return root.coins;
  }
  if (isRecord(root.wallets)) {
    return root.wallets;
  }
  return root;
};

/**
 * Parses optional coin circulation summary from `GET /admin/billing/dashboard`.
 *
 * @param raw - Unknown dashboard payload.
 * @returns Normalized `AdminDashboardCoinsSummaryDto`.
 */
export const parseDashboardCoinsSummary = (raw: unknown): AdminDashboardCoinsSummaryDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const root = isRecord(unwrapped) ? unwrapped : {};
  const coins = resolveDashboardCoinsRecord(root);

  return {
    totalWallets: readNumber(coins, 'totalWallets', readNumber(root, 'totalWallets', 0)),
    totalCirculatingCoins: readNumber(
      coins,
      'totalCirculatingCoins',
      readNumber(coins, 'totalCoinBalance', 0),
    ),
    totalAvailableCoins: readNumber(coins, 'totalAvailableCoins', 0),
    totalLockedCoins: readNumber(coins, 'totalLockedCoins', 0),
    totalEarnedCoins: readNumber(coins, 'totalEarnedCoins', 0),
    totalSpentCoins: readNumber(coins, 'totalSpentCoins', 0),
    pendingWithdrawalsCount: readNumber(
      coins,
      'pendingWithdrawalsCount',
      readNumber(root, 'pendingWithdrawalsCount', 0),
    ),
  };
};

/**
 * Parses a single `AdminUserWalletListItemDto`.
 *
 * @param raw - Unknown user wallet record.
 * @returns Normalized `AdminUserWalletListItemDto` or `null`.
 */
export const parseAdminUserWalletItem = (raw: unknown): AdminUserWalletListItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const userId = readNumber(raw, 'userId', 0);
  if (userId <= 0) {
    return null;
  }
  const availableCoin = readNumber(raw, 'availableCoin', readNumber(raw, 'coinBalance', 0));
  const lockedCoin = readNumber(raw, 'lockedCoin', 0);

  return {
    userId,
    ...parseEnrichedUserFields(raw),
    coinBalance: readNumber(raw, 'coinBalance', availableCoin + lockedCoin),
    availableCoin,
    lockedCoin,
    totalEarned: readNumber(raw, 'totalEarned', 0),
    totalSpent: readNumber(raw, 'totalSpent', 0),
    updatedAt: readString(raw, 'updatedAt', ''),
  };
};

/**
 * Parses a single immutable `AdminWalletLedgerItemDto`.
 *
 * @param raw - Unknown ledger record.
 * @returns Normalized `AdminWalletLedgerItemDto` or `null`.
 */
export const parseAdminWalletLedgerItem = (raw: unknown): AdminWalletLedgerItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readString(raw, 'id', '');
  if (id.length === 0) {
    return null;
  }
  return {
    id,
    userId: readNumber(raw, 'userId', 0),
    ...parseEnrichedUserFields(raw),
    type: readString(raw, 'type', 'CREDIT').toUpperCase() === 'DEBIT' ? 'DEBIT' : 'CREDIT',
    amount: readNumber(raw, 'amount', 0),
    balanceAfter: readNumber(raw, 'balanceAfter', 0),
    reasonCode: readString(raw, 'reasonCode', '—'),
    source: readNullableString(raw, 'source'),
    refType: readNullableString(raw, 'refType'),
    refId: readNullableString(raw, 'refId'),
    description: readNullableString(raw, 'description'),
    createdAt: readString(raw, 'createdAt', ''),
  };
};

/**
 * Parses `AdminReferralSummaryDto` from `GET /admin/referrals`.
 *
 * @param raw - Unknown referral response root.
 * @returns Normalized `AdminReferralSummaryDto`.
 */
export const parseAdminReferralSummary = (raw: unknown): AdminReferralSummaryDto => {
  const unwrapped = unwrapDataEnvelope(raw);
  const root = isRecord(unwrapped) ? unwrapped : {};
  const sum = isRecord(root.summary) ? root.summary : root;

  return {
    totalRecords: readNumber(sum, 'totalRecords', 0),
    rewardedCount: readNumber(sum, 'rewardedCount', 0),
    pendingEligibilityCount: readNumber(sum, 'pendingEligibilityCount', 0),
    policyBlockedCount: readNumber(sum, 'policyBlockedCount', 0),
    totalReferrerCoinsRewarded: readNumber(sum, 'totalReferrerCoinsRewarded', 0),
    totalRefereeCoinsRewarded: readNumber(sum, 'totalRefereeCoinsRewarded', 0),
  };
};

/**
 * Resolves a referral participant snippet from either nested object (`referrerUser` / `referredUser`)
 * or flat fallback fields (`referrerFullName`/`referrerEmail` or `referredFullName`/`referredEmail`).
 *
 * @param raw - Referral record.
 * @param nestedKey - Nested snippet key.
 * @param flatNameKey - Flat full-name fallback key.
 * @param flatEmailKey - Flat email fallback key.
 * @returns Normalized `AdminReferralEnrichedUserDto`.
 */
const parseReferralParticipant = (
  raw: Record<string, unknown>,
  nestedKey: string,
  flatNameKey: string,
  flatEmailKey: string,
): AdminReferralEnrichedUserDto => {
  const nested = parseReferralUserSnippet(raw[nestedKey]);
  const fullName = nested?.fullName ?? readNullableString(raw, flatNameKey);
  const email = nested?.email ?? readNullableString(raw, flatEmailKey);
  if (!fullName && !email) {
    return null;
  }
  return { fullName, email };
};

/**
 * Parses a single `AdminReferralListItemDto`.
 *
 * @param raw - Unknown referral record.
 * @returns Normalized `AdminReferralListItemDto` or `null`.
 */
export const parseAdminReferralItem = (raw: unknown): AdminReferralListItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readString(raw, 'id', '');
  if (id.length === 0) {
    return null;
  }
  const statusRaw = readString(raw, 'status', 'PENDING_ELIGIBILITY').toUpperCase();
  let status: AdminReferralListItemDto['status'] = 'PENDING_ELIGIBILITY';
  if (statusRaw === 'REWARDED') {
    status = 'REWARDED';
  } else if (statusRaw === 'POLICY_BLOCKED') {
    status = 'POLICY_BLOCKED';
  } else if (statusRaw === 'EXPIRED') {
    status = 'EXPIRED';
  }

  return {
    id,
    referrerUserId: readNumber(raw, 'referrerUserId', 0),
    referrerUser: parseReferralParticipant(
      raw,
      'referrerUser',
      'referrerFullName',
      'referrerEmail',
    ),
    referredUserId: readNumber(raw, 'referredUserId', 0),
    referredUser: parseReferralParticipant(
      raw,
      'referredUser',
      'referredFullName',
      'referredEmail',
    ),
    referralCode: readString(raw, 'referralCode', ''),
    rewardStage: readString(raw, 'rewardStage', 'REGISTERED'),
    status,
    configVersion: typeof raw.configVersion === 'number' ? raw.configVersion : null,
    referrerCoinsRewarded: readNumber(raw, 'referrerCoinsRewarded', 0),
    refereeCoinsRewarded: readNumber(raw, 'refereeCoinsRewarded', 0),
    qualifiedAt: readNullableString(raw, 'qualifiedAt'),
    rewardedAt: readNullableString(raw, 'rewardedAt'),
    createdAt: readString(raw, 'createdAt', ''),
  };
};

/**
 * Parses a single `AdminCoinSettingsVersionItemDto`.
 *
 * @param raw - Unknown coin settings version item.
 * @returns Normalized `AdminCoinSettingsVersionItemDto` or `null`.
 */
export const parseCoinSettingsVersionItem = (
  raw: unknown,
): AdminCoinSettingsVersionItemDto | null => {
  if (!isRecord(raw)) {
    return null;
  }
  const refRec = isRecord(raw.referral) ? raw.referral : raw;
  const stageRaw = readString(refRec, 'eligibleStage', 'FIRST_QUALIFIED_ACTION').toUpperCase();
  let eligibleStage: AdminReferralEligibleStage = 'FIRST_QUALIFIED_ACTION';
  if (stageRaw === 'REGISTERED') {
    eligibleStage = 'REGISTERED';
  } else if (stageRaw === 'BOTH') {
    eligibleStage = 'BOTH';
  }

  const referral: AdminCoinSettingsReferralDto = {
    enabled: readBoolean(refRec, 'enabled', true),
    eligibleStage,
    referrerRewardCoin: readNumber(refRec, 'referrerRewardCoin', 50),
    refereeRewardCoin: readNumber(refRec, 'refereeRewardCoin', 50),
  };

  let checkin: AdminCoinSettingsCheckinDto | null = null;
  if (isRecord(raw.checkin)) {
    checkin = {
      enabled: readBoolean(raw.checkin, 'enabled', true),
      baseDailyCoin: readNumber(raw.checkin, 'baseDailyCoin', 10),
      day7BonusCoin: readNumber(raw.checkin, 'day7BonusCoin', 50),
    };
  }

  return {
    version: Math.max(1, readNumber(raw, 'version', 1)),
    referral,
    checkin,
    luckySpin: isRecord(raw.luckySpin) ? raw.luckySpin : null,
    effectiveAt: readNullableString(raw, 'effectiveAt'),
    changeReason: readNullableString(raw, 'changeReason'),
    updatedAt: readNullableString(raw, 'updatedAt'),
  };
};
