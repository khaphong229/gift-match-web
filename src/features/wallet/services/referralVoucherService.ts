/**
 * Dịch vụ HTTP gọi các endpoint Giới thiệu Bạn bè (`Referral`) và Kho Đổi Quà Voucher (`Voucher`)
 * thuộc `SVC-5` qua API Gateway (`:8080/api/v1`), tuân thủ chặt chẽ quy tắc chống gian lận
 * (`{ referralCode }` whitelist), bảo mật mã voucher (`maskedCode` mặc định) và `Idempotency-Key`.
 */

import { buildIdempotentConfig, createIdempotencyKey } from '@/features/billing/utils/billingHttp';
import type {
  ApplyReferralRequestDto,
  ApplyReferralResponseDto,
  MyReferralOverviewResponseDto,
  MyVouchersQueryParams,
  MyVouchersResponseDto,
  PublicVouchersQueryParams,
  PublicVouchersResponseDto,
  RedeemVoucherInput,
  RedeemVoucherResponseDto,
  ReferralHistoryQueryParams,
  ReferralHistoryResponseDto,
  RevealOwnedVoucherParams,
  RevealOwnedVoucherResult,
} from '@/features/wallet/types/referralVoucher.types';
import {
  normalizeMyVouchersSummary,
  normalizeOwnedVoucherItem,
  normalizePublicVoucherItem,
  normalizeRedeemVoucherResponse,
} from '@/features/wallet/utils/voucherFormatters';
import { axiosClient } from '@/libs/AxiosClient';
import { ApplyReferralValidation } from '@/validations/ReferralValidation';

const NESTED_VOUCHER_KEYS = ['userVoucher', 'ownedVoucher', 'myVoucher', 'item'] as const;

/**
 * Checks whether an unknown value is a non-null plain object record.
 *
 * @param value - Unknown candidate value to inspect.
 * @returns `true` when `value` is a non-array object.
 */
const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Extracts a trimmed non-empty string property from a plain object record, or `null`.
 *
 * @param record - Plain object record to inspect.
 * @param key - Property key to read.
 * @returns Trimmed string value or `null`.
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
 * Finds the first nested owned-voucher record inside a raw response object if present.
 *
 * @param rawData - Top-level plain record returned by Axios.
 * @returns Nested owned-voucher record or `null`.
 */
const pickNestedVoucherRecord = (
  rawData: Record<string, unknown>,
): Record<string, unknown> | null => {
  for (const key of NESTED_VOUCHER_KEYS) {
    const candidate = rawData[key];
    if (isPlainRecord(candidate)) {
      return candidate;
    }
  }
  return null;
};

/**
 * Reads a string field from an optional nested record first, falling back to the top-level record.
 *
 * @param nested - Optional nested owned-voucher record.
 * @param topLevel - Top-level response record.
 * @param key - Field name to read.
 * @returns Trimmed string value or `null`.
 */
const readLayeredString = (
  nested: Record<string, unknown> | null,
  topLevel: Record<string, unknown>,
  key: string,
): string | null => {
  if (nested) {
    const nestedValue = readOptionalString(nested, key);
    if (nestedValue) {
      return nestedValue;
    }
  }
  return readOptionalString(topLevel, key);
};

/**
 * Resolves the boolean `codeRevealed` flag from layered response records or presence of `code`.
 *
 * @param nested - Optional nested owned-voucher record.
 * @param topLevel - Top-level response record.
 * @param code - Extracted revealed code string or `null`.
 * @returns Whether the voucher code is unmasked.
 */
const resolveLayeredCodeRevealed = (
  nested: Record<string, unknown> | null,
  topLevel: Record<string, unknown>,
  code: string | null,
): boolean => {
  if (nested && typeof nested.codeRevealed === 'boolean') {
    return nested.codeRevealed;
  }
  if (typeof topLevel.codeRevealed === 'boolean') {
    return topLevel.codeRevealed;
  }
  return code !== null;
};

/**
 * Normalizes the response payload of `GET /vouchers/:voucherId?userVoucherId=<id>&revealCode=true`.
 *
 * @param rawData - Raw Axios response data from `SVC-5`.
 * @param fallbackParams - Requested `voucherId` and `userVoucherId`.
 * @returns Normalized revealed voucher code payload.
 */
const normalizeRevealedVoucherPayload = (
  rawData: unknown,
  fallbackParams: RevealOwnedVoucherParams,
): RevealOwnedVoucherResult => {
  if (!isPlainRecord(rawData)) {
    return {
      voucherId: fallbackParams.voucherId,
      userVoucherId: fallbackParams.userVoucherId,
      code: null,
      maskedCode: null,
      codeRevealed: false,
    };
  }

  const nested = pickNestedVoucherRecord(rawData);
  const code = readLayeredString(nested, rawData, 'code');

  return {
    voucherId: readLayeredString(nested, rawData, 'voucherId') ?? fallbackParams.voucherId,
    userVoucherId:
      readLayeredString(nested, rawData, 'userVoucherId') ?? fallbackParams.userVoucherId,
    code,
    maskedCode: readLayeredString(nested, rawData, 'maskedCode'),
    codeRevealed: resolveLayeredCodeRevealed(nested, rawData, code),
  };
};

/**
 * Resolves a positive integer pagination parameter or falls back to a default value.
 *
 * @param candidate - Optional raw numeric parameter.
 * @param fallback - Default positive integer when undefined or non-positive.
 * @returns Sanitized positive integer.
 */
const sanitizePositiveInt = (candidate: number | undefined, fallback: number): number => {
  if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0) {
    return Math.trunc(candidate);
  }
  return fallback;
};

/**
 * Builds clean query parameters for `GET /vouchers`.
 *
 * @param query - Optional catalog filter parameters.
 * @returns Sanitized Axios query params record.
 */
const buildPublicVouchersParams = (
  query: PublicVouchersQueryParams | undefined,
): Record<string, string | number | boolean> => {
  const params: Record<string, string | number | boolean> = {
    page: sanitizePositiveInt(query?.page, 1),
    limit: sanitizePositiveInt(query?.limit, 8),
  };

  if (query?.sourceType === 'INTERNAL' || query?.sourceType === 'THIRD_PARTY') {
    params.sourceType = query.sourceType;
  }

  if (
    typeof query?.maxCostCoin === 'number' &&
    Number.isFinite(query.maxCostCoin) &&
    query.maxCostCoin >= 0
  ) {
    params.maxCostCoin = Math.trunc(query.maxCostCoin);
  }

  const cleanSearch = query?.search?.trim();
  if (cleanSearch) {
    params.search = cleanSearch;
  }

  if (typeof query?.includeOutOfStock === 'boolean') {
    params.includeOutOfStock = query.includeOutOfStock;
  }

  return params;
};

/**
 * HTTP client methods for Friend Referral (`Referral`) and Voucher Catalog / Redemption (`Voucher`).
 */
export const referralVoucherService = {
  /**
   * Fetches the authenticated user's referral code, invitation counters, and reward policy (`GET /referrals/me`).
   *
   * @returns Current user's referral overview and active policy snapshot.
   */
  async getMyReferralOverview(): Promise<MyReferralOverviewResponseDto> {
    const response = await axiosClient.get<MyReferralOverviewResponseDto>('/referrals/me');
    return response.data;
  },

  /**
   * Applies a friend's referral code (`POST /referrals/apply`) with strict anti-cheat whitelisting.
   * Only sends `{ referralCode }` — never `eligible`, `coinsEarned`, or `grantNow`.
   *
   * @param referralCode - Friend's referral code string (`4–32` chars).
   * @returns Created pending referral record and server message.
   */
  async applyReferralCode(referralCode: string): Promise<ApplyReferralResponseDto> {
    const parsed = ApplyReferralValidation.parse({ referralCode });
    const safeBody: ApplyReferralRequestDto = {
      referralCode: parsed.referralCode,
    };

    const response = await axiosClient.post<ApplyReferralResponseDto>('/referrals/apply', safeBody);
    return response.data;
  },

  /**
   * Fetches paginated referral records for the authenticated user (`GET /referrals/history`).
   *
   * @param query - Optional page, limit, and referral status filter.
   * @returns Paginated referral history items and pagination metadata.
   */
  async getReferralHistory(
    query?: ReferralHistoryQueryParams,
  ): Promise<ReferralHistoryResponseDto> {
    const params: Record<string, string | number> = {
      page: sanitizePositiveInt(query?.page, 1),
      limit: sanitizePositiveInt(query?.limit, 10),
    };

    if (query?.status) {
      params.status = query.status;
    }

    const response = await axiosClient.get<ReferralHistoryResponseDto>('/referrals/history', {
      params,
    });
    return response.data;
  },

  /**
   * Fetches paginated catalog vouchers available for Gift Coin exchange (`GET /vouchers`).
   *
   * @param query - Optional pagination, partner source filter, max coin cost, search keyword, and stock flag.
   * @returns Paginated catalog voucher items and metadata.
   */
  async getPublicVouchers(query?: PublicVouchersQueryParams): Promise<PublicVouchersResponseDto> {
    const params = buildPublicVouchersParams(query);
    const response = await axiosClient.get<PublicVouchersResponseDto>('/vouchers', { params });
    const rawItems = Array.isArray(response.data.items) ? response.data.items : [];
    return {
      ...response.data,
      items: rawItems.map((item) => normalizePublicVoucherItem(item)),
    };
  },

  /**
   * Fetches the authenticated user's owned voucher vault (`GET /vouchers/me`) containing both
   * coin-exchanged vouchers (`WALLET_EXCHANGE`) and prize/won vouchers (`LUCKY_SPIN`).
   * Preserves voucher security by omitting `revealCode` unless explicitly requested.
   *
   * @param query - Optional pagination, status, channel, search keyword, and voucherId filter.
   * @returns Paginated owned vouchers with `maskedCode` by default and optional vault summary.
   */
  async getMyVouchers(query?: MyVouchersQueryParams): Promise<MyVouchersResponseDto> {
    const params: Record<string, string | number | boolean> = {
      page: sanitizePositiveInt(query?.page, 1),
      limit: sanitizePositiveInt(query?.limit, 8),
    };

    if (query?.status) {
      params.status = query.status;
    }

    if (query?.channel === 'WALLET_EXCHANGE' || query?.channel === 'LUCKY_SPIN') {
      params.channel = query.channel;
    }

    const cleanSearch = query?.search?.trim();
    if (cleanSearch) {
      params.search = cleanSearch;
    }

    const cleanVoucherId = query?.voucherId?.trim();
    if (cleanVoucherId) {
      params.voucherId = cleanVoucherId;
    }

    if (query?.revealCode === true) {
      params.revealCode = true;
    }

    const response = await axiosClient.get<MyVouchersResponseDto>('/vouchers/me', { params });
    const rawItems = Array.isArray(response.data.items) ? response.data.items : [];
    const summary = normalizeMyVouchersSummary(response.data.summary);

    return {
      ...response.data,
      items: rawItems.map((item) => normalizeOwnedVoucherItem(item)),
      ...(summary ? { summary } : {}),
    };
  },

  /**
   * Explicitly reveals the real voucher code on user demand via
   * `GET /vouchers/:voucherId?userVoucherId=<id>&revealCode=true`.
   *
   * @param input - Target `voucherId` and `userVoucherId` to reveal.
   * @returns Normalized revealed `code` and `codeRevealed` status.
   */
  async revealOwnedVoucherCode(input: RevealOwnedVoucherParams): Promise<RevealOwnedVoucherResult> {
    const cleanVoucherId = input.voucherId.trim();
    const cleanUserVoucherId = input.userVoucherId.trim();

    const response = await axiosClient.get<unknown>(
      `/vouchers/${encodeURIComponent(cleanVoucherId)}`,
      {
        params: {
          userVoucherId: cleanUserVoucherId,
          revealCode: true,
        },
      },
    );

    return normalizeRevealedVoucherPayload(response.data, {
      voucherId: cleanVoucherId,
      userVoucherId: cleanUserVoucherId,
    });
  },

  /**
   * Redeems Gift Coins for a catalog voucher (`POST /vouchers/:id/redeem`) with
   * synchronized `Idempotency-Key` header and `{ idempotencyKey }` body.
   *
   * @param input - Target catalog `voucherId` and optional pre-generated `idempotencyKey`.
   * @returns Issued voucher record, real-time `walletBalance`, and updated stock/quota counters.
   */
  async redeemVoucher(input: RedeemVoucherInput): Promise<RedeemVoucherResponseDto> {
    const cleanVoucherId = input.voucherId.trim();
    const cleanKey = input.idempotencyKey?.trim();
    const idempotencyKey =
      cleanKey && cleanKey.length > 0 ? cleanKey : createIdempotencyKey('voucher-redeem');

    const response = await axiosClient.post<RedeemVoucherResponseDto>(
      `/vouchers/${encodeURIComponent(cleanVoucherId)}/redeem`,
      { idempotencyKey },
      buildIdempotentConfig(idempotencyKey),
    );
    return normalizeRedeemVoucherResponse(response.data);
  },
};
