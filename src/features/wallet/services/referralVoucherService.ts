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
  PublicVoucherItemDto,
  PublicVouchersQueryParams,
  PublicVouchersResponseDto,
  RedeemVoucherInput,
  RedeemVoucherResponseDto,
  ReferralHistoryItemDto,
  ReferralHistoryQueryParams,
  ReferralHistoryResponseDto,
  ReferralVoucherPaginationMetaDto,
  RevealOwnedVoucherParams,
  RevealOwnedVoucherResult,
  UserOwnedVoucherItemDto,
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

const parseNonNegativeInt = (candidate: unknown): number | undefined => {
  if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= 0) {
    return Math.trunc(candidate);
  }
  if (typeof candidate === 'string' && candidate.trim().length > 0) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.trunc(parsed);
    }
  }
  return undefined;
};

/**
 * Extracts top-level pagination metadata attached to the Axios response by `AxiosClient`.
 *
 * @param response - Raw Axios response object.
 * @returns Plain metadata record or `undefined`.
 */
const readResponseMeta = (response: unknown): Record<string, unknown> | undefined => {
  if (isPlainRecord(response) && isPlainRecord(response.meta)) {
    return response.meta;
  }
  return undefined;
};

/**
 * Normalizes pagination metadata across both `{ items, meta }` objects and unwrapped envelope responses.
 *
 * @param rawMeta - Optional metadata record from body or Axios response.
 * @param fallback - Requested page, limit, and extracted item count.
 * @returns Complete `ReferralVoucherPaginationMetaDto`.
 */
const normalizePaginationMeta = (
  rawMeta: Record<string, unknown> | undefined,
  fallback: { page: number; limit: number; itemCount: number },
): ReferralVoucherPaginationMetaDto => {
  const page = sanitizePositiveInt(parseNonNegativeInt(rawMeta?.page), fallback.page);
  const limit = sanitizePositiveInt(
    parseNonNegativeInt(rawMeta?.limit ?? rawMeta?.pageSize),
    fallback.limit,
  );
  const total = parseNonNegativeInt(rawMeta?.total) ?? fallback.itemCount;
  const computedTotalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const totalPages = parseNonNegativeInt(rawMeta?.totalPages) ?? computedTotalPages;
  const explicitHasNext = rawMeta?.hasNext ?? rawMeta?.hasNextPage;
  const hasNext = typeof explicitHasNext === 'boolean' ? explicitHasNext : page < totalPages;
  const hasPrev =
    typeof rawMeta?.hasPrev === 'boolean' ? rawMeta.hasPrev : page > 1 && totalPages > 0;

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext,
    hasPrev,
  };
};

type PaginatedEnvelopeInput<T> =
  | T[]
  | {
      items?: T[];
      data?: T[];
      meta?: unknown;
      userId?: number;
      summary?: unknown;
    };

/**
 * Extracts paginated list items and normalized metadata from either a `{ items, meta }` object
 * or an unwrapped array payload (`response.data: T[]` + `response.meta`).
 *
 * @param payload - Unwrapped `response.data` payload.
 * @param envelopeMeta - Optional top-level `meta` preserved by `AxiosClient`.
 * @param fallback - Requested page and limit fallbacks.
 * @returns Raw object payload (when available), extracted items array, and normalized metadata.
 */
const extractPaginatedListPayload = <T>(
  payload: PaginatedEnvelopeInput<T>,
  envelopeMeta: Record<string, unknown> | undefined,
  fallback: { page: number; limit: number },
): {
  rawObject: Exclude<PaginatedEnvelopeInput<T>, T[]> | null;
  items: T[];
  meta: ReferralVoucherPaginationMetaDto;
} => {
  let listItems: T[] = [];
  let rawObject: Exclude<PaginatedEnvelopeInput<T>, T[]> | null = null;
  let rawMeta: Record<string, unknown> | undefined = envelopeMeta;

  if (Array.isArray(payload)) {
    listItems = payload;
  } else if (isPlainRecord(payload)) {
    rawObject = payload;
    if (Array.isArray(payload.items)) {
      listItems = payload.items;
    } else if (Array.isArray(payload.data)) {
      listItems = payload.data;
    }

    if (isPlainRecord(payload.meta)) {
      rawMeta = payload.meta;
    }
  }

  return {
    rawObject,
    items: listItems,
    meta: normalizePaginationMeta(rawMeta, {
      page: fallback.page,
      limit: fallback.limit,
      itemCount: listItems.length,
    }),
  };
};

/**
 * Builds clean query parameters for `GET /vouchers/me`.
 *
 * @param query - Optional owned voucher filter parameters.
 * @param page - Sanitized page number.
 * @param limit - Sanitized page size.
 * @returns Sanitized Axios query params record.
 */
const buildMyVouchersParams = (
  query: MyVouchersQueryParams | undefined,
  page: number,
  limit: number,
): Record<string, string | number | boolean> => {
  const params: Record<string, string | number | boolean> = {
    page,
    limit,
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

  return params;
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
    const page = sanitizePositiveInt(query?.page, 1);
    const limit = sanitizePositiveInt(query?.limit, 10);
    const params: Record<string, string | number> = {
      page,
      limit,
    };

    if (query?.status) {
      params.status = query.status;
    }

    const response = await axiosClient.get<PaginatedEnvelopeInput<ReferralHistoryItemDto>>(
      '/referrals/history',
      { params },
    );
    const { items, meta } = extractPaginatedListPayload(response.data, readResponseMeta(response), {
      page,
      limit,
    });
    return { items, meta };
  },

  /**
   * Fetches paginated catalog vouchers available for Gift Coin exchange (`GET /vouchers`).
   *
   * @param query - Optional pagination, partner source filter, max coin cost, search keyword, and stock flag.
   * @returns Paginated catalog voucher items and metadata.
   */
  async getPublicVouchers(query?: PublicVouchersQueryParams): Promise<PublicVouchersResponseDto> {
    const params = buildPublicVouchersParams(query);
    const page = sanitizePositiveInt(query?.page, 1);
    const limit = sanitizePositiveInt(query?.limit, 8);
    const response = await axiosClient.get<PaginatedEnvelopeInput<PublicVoucherItemDto>>(
      '/vouchers',
      { params },
    );
    const { items, meta } = extractPaginatedListPayload(response.data, readResponseMeta(response), {
      page,
      limit,
    });
    return {
      items: items.map((item) => normalizePublicVoucherItem(item)),
      meta,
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
    const page = sanitizePositiveInt(query?.page, 1);
    const limit = sanitizePositiveInt(query?.limit, 8);
    const params = buildMyVouchersParams(query, page, limit);

    const response = await axiosClient.get<PaginatedEnvelopeInput<UserOwnedVoucherItemDto>>(
      '/vouchers/me',
      { params },
    );
    const { rawObject, items, meta } = extractPaginatedListPayload(
      response.data,
      readResponseMeta(response),
      { page, limit },
    );
    const summary = normalizeMyVouchersSummary(rawObject?.summary);
    const userId = parseNonNegativeInt(rawObject?.userId) ?? 0;

    return {
      userId,
      items: items.map((item) => normalizeOwnedVoucherItem(item)),
      meta,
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
