/**
 * Bộ hàm chuẩn hóa và định dạng dữ liệu Voucher từ `SVC-5 (billing-service)` sang chuỗi hiển thị an toàn,
 * tránh lỗi React khi backend trả `benefit` / `conditions` dạng JSONB object, đồng thời phân biệt rõ
 * voucher đã đổi bằng xu (`WALLET_EXCHANGE`) và voucher trúng thưởng (`LUCKY_SPIN`).
 */

import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type {
  MyVouchersSummaryDto,
  OwnedVoucherStatus,
  PublicVoucherItemDto,
  RedeemVoucherResponseDto,
  UserOwnedVoucherItemDto,
  VoucherSourceType,
} from '@/features/wallet/types/referralVoucher.types';

/**
 * Checks whether an unknown value is a non-null plain object record.
 *
 * @param value - Unknown candidate value.
 * @returns `true` when `value` is a plain non-array object.
 */
const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Extracts a trimmed non-empty string field from a record, or `null`.
 *
 * @param record - Plain object record to read.
 * @param key - Property key name.
 * @returns Trimmed non-empty string or `null`.
 */
const readOptionalString = (record: Record<string, unknown>, key: string): string | null => {
  const raw = record[key];
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
};

/**
 * Reads a finite numeric value from a record field, or `null`.
 *
 * @param record - Plain object record to read.
 * @param key - Property key name.
 * @returns Finite number or `null`.
 */
const readOptionalNumber = (record: Record<string, unknown>, key: string): number | null => {
  const raw = record[key];
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
};

/**
 * Formats a positive VND currency value using Vietnamese dot thousand separators (`50.000đ`).
 *
 * @param amount - Monetary value in VND.
 * @returns Formatted VND string.
 */
const formatVndText = (amount: number): string => `${formatCoinAmount(Math.max(0, amount))}đ`;

/**
 * Formats structured discount benefit metadata (`PERCENT`, `FIXED_VND`, `GIFT_ITEM`) into display text.
 *
 * @param record - Plain benefit JSONB object without an explicit summary string.
 * @returns Human-readable benefit phrase or `null`.
 */
const formatStructuredBenefitRecord = (record: Record<string, unknown>): string | null => {
  const discountType = (readOptionalString(record, 'discountType') ?? '').toUpperCase();
  const discountValue =
    readOptionalNumber(record, 'discountValueVnd') ?? readOptionalNumber(record, 'discountValue');
  const maxDiscountVnd = readOptionalNumber(record, 'maxDiscountVnd');

  if (discountType === 'PERCENT' && discountValue !== null && discountValue > 0) {
    const baseText = `Giảm ${discountValue}%`;
    return maxDiscountVnd !== null && maxDiscountVnd > 0
      ? `${baseText} (tối đa ${formatVndText(maxDiscountVnd)})`
      : baseText;
  }

  if (discountType === 'FIXED_VND' && discountValue !== null && discountValue > 0) {
    return `Giảm trực tiếp ${formatVndText(discountValue)}`;
  }

  if (discountType === 'GIFT_ITEM') {
    const giftName =
      readOptionalString(record, 'giftItemName') ?? readOptionalString(record, 'itemName');
    return giftName ? `Tặng kèm: ${giftName}` : 'Ưu đãi quà tặng kèm đặc biệt';
  }

  if (discountValue !== null && discountValue > 0) {
    return `Ưu đãi trị giá ${formatVndText(discountValue)}`;
  }

  return null;
};

/**
 * Formats a voucher `benefit` payload (either a display string or backend JSONB object)
 * into a concise human-readable Vietnamese benefit summary.
 *
 * @param raw - Raw `benefit` field returned by `SVC-5`.
 * @returns Concise benefit text or `null` when absent/empty.
 */
export const formatVoucherBenefit = (raw: unknown): string | null => {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (!isPlainRecord(raw)) {
    return null;
  }

  const explicitSummary =
    readOptionalString(raw, 'summary') ??
    readOptionalString(raw, 'label') ??
    readOptionalString(raw, 'description');

  return explicitSummary ?? formatStructuredBenefitRecord(raw);
};

/**
 * Formats a voucher `conditions` payload (either a display string or backend JSONB object)
 * into readable terms clauses.
 *
 * @param raw - Raw `conditions` field returned by `SVC-5`.
 * @returns Readable conditions string or `null` when empty.
 */
export const formatVoucherConditions = (raw: unknown): string | null => {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (!isPlainRecord(raw)) {
    return null;
  }

  const parts: string[] = [];
  const termsText =
    readOptionalString(raw, 'termsText') ??
    readOptionalString(raw, 'terms') ??
    readOptionalString(raw, 'note');
  if (termsText) {
    parts.push(termsText);
  }

  const minOrderVnd = readOptionalNumber(raw, 'minOrderVnd');
  if (minOrderVnd !== null && minOrderVnd > 0) {
    parts.push(`Áp dụng cho đơn từ ${formatVndText(minOrderVnd)}`);
  }

  const applicablePlatform = readOptionalString(raw, 'applicablePlatform');
  if (applicablePlatform) {
    parts.push(`Kênh áp dụng: ${applicablePlatform}`);
  }

  if (Array.isArray(raw.applicableCategories)) {
    const categories = raw.applicableCategories
      .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
      .map((entry) => entry.trim());
    if (categories.length > 0) {
      parts.push(`Danh mục: ${categories.join(', ')}`);
    }
  }

  if (raw.stackable === false) {
    parts.push('Không áp dụng đồng thời với ưu đãi khác');
  }

  if (raw.nonRefundable === true) {
    parts.push('Không hoàn xu sau khi quy đổi');
  }

  return parts.length > 0 ? parts.join(' · ') : null;
};

/**
 * Determines whether an owned voucher was won as a reward (e.g., Lucky Spin) rather than exchanged with coins.
 *
 * @param item - Owned voucher item containing `channel` and `costCoinPaid`.
 * @returns `true` for prize/reward vouchers (`LUCKY_SPIN` or non-exchange zero-coin rewards).
 */
export const isRewardWonVoucher = (item: {
  channel?: string | null;
  costCoinPaid?: number;
}): boolean => {
  const normalizedChannel = (item.channel ?? '').trim().toUpperCase();
  if (normalizedChannel === 'LUCKY_SPIN') {
    return true;
  }
  if (normalizedChannel === 'WALLET_EXCHANGE') {
    return false;
  }
  return typeof item.costCoinPaid === 'number' && item.costCoinPaid === 0;
};

/**
 * Safely narrows an unknown `sourceType` string into `'INTERNAL' | 'THIRD_PARTY'`.
 *
 * @param raw - Unknown source type candidate.
 * @returns Normalized `VoucherSourceType`.
 */
const normalizeVoucherSourceType = (raw: unknown): VoucherSourceType =>
  typeof raw === 'string' && raw.trim().toUpperCase() === 'THIRD_PARTY'
    ? 'THIRD_PARTY'
    : 'INTERNAL';

/**
 * Safely narrows an unknown status string into an `OwnedVoucherStatus`.
 *
 * @param raw - Unknown status candidate.
 * @returns Normalized `OwnedVoucherStatus`.
 */
const normalizeOwnedStatus = (raw: unknown): OwnedVoucherStatus => {
  const upper = typeof raw === 'string' ? raw.trim().toUpperCase() : 'ISSUED';
  if (upper === 'REDEEMED' || upper === 'EXPIRED' || upper === 'REVOKED') {
    return upper;
  }
  return 'ISSUED';
};

/**
 * Normalizes a `PublicVoucherItemDto` from `GET /vouchers`, safely flattening JSONB `benefit` and `conditions`.
 *
 * @param item - Raw catalog voucher DTO returned by Axios.
 * @returns Render-safe `PublicVoucherItemDto`.
 */
export const normalizePublicVoucherItem = (item: PublicVoucherItemDto): PublicVoucherItemDto => ({
  ...item,
  sourceType: normalizeVoucherSourceType(item.sourceType),
  benefit: formatVoucherBenefit(item.benefit),
  conditions: formatVoucherConditions(item.conditions),
});

/**
 * Normalizes a `UserOwnedVoucherItemDto` from `GET /vouchers/me`, safely flattening JSONB `benefit` and `conditions`.
 *
 * @param item - Raw owned voucher DTO returned by Axios.
 * @returns Render-safe `UserOwnedVoucherItemDto`.
 */
export const normalizeOwnedVoucherItem = (
  item: UserOwnedVoucherItemDto,
): UserOwnedVoucherItemDto => ({
  ...item,
  sourceType: item.sourceType ? normalizeVoucherSourceType(item.sourceType) : undefined,
  status: normalizeOwnedStatus(item.status),
  benefit: formatVoucherBenefit(item.benefit),
  conditions: formatVoucherConditions(item.conditions),
});

/**
 * Normalizes a `RedeemVoucherResponseDto` from `POST /vouchers/:id/redeem`.
 *
 * @param item - Raw redemption DTO returned by Axios.
 * @returns Render-safe `RedeemVoucherResponseDto`.
 */
export const normalizeRedeemVoucherResponse = (
  item: RedeemVoucherResponseDto,
): RedeemVoucherResponseDto => ({
  ...item,
  ...normalizeOwnedVoucherItem(item),
  walletBalance: item.walletBalance,
  remainingAvailableQuantity: item.remainingAvailableQuantity,
  userRedeemedCountForVoucher: item.userRedeemedCountForVoucher,
  remainingUserQuota: item.remainingUserQuota,
});

/**
 * Extracts a safe `MyVouchersSummaryDto` when present in `GET /vouchers/me`.
 *
 * @param raw - Candidate summary payload from API response.
 * @returns Normalized `MyVouchersSummaryDto` or `undefined` when absent.
 */
export const normalizeMyVouchersSummary = (raw: unknown): MyVouchersSummaryDto | undefined => {
  if (!isPlainRecord(raw)) {
    return undefined;
  }

  return {
    totalAll: Math.max(0, Math.trunc(readOptionalNumber(raw, 'totalAll') ?? 0)),
    exchangedCount: Math.max(0, Math.trunc(readOptionalNumber(raw, 'exchangedCount') ?? 0)),
    rewardWonCount: Math.max(0, Math.trunc(readOptionalNumber(raw, 'rewardWonCount') ?? 0)),
    usableCount: Math.max(0, Math.trunc(readOptionalNumber(raw, 'usableCount') ?? 0)),
    usedCount: Math.max(0, Math.trunc(readOptionalNumber(raw, 'usedCount') ?? 0)),
    expiredCount: Math.max(0, Math.trunc(readOptionalNumber(raw, 'expiredCount') ?? 0)),
  };
};
