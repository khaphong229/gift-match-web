/**
 * Dịch vụ HTTP gọi các endpoint Quy đổi Gift Coin sang VNĐ (`Quote`), Tài khoản Ngân hàng Thụ hưởng
 * (`Bank Accounts`) và Yêu cầu Rút Tiền (`Withdrawals`) thuộc `SVC-5` qua API Gateway (`:8080/api/v1`).
 */

import { buildIdempotentConfig, createIdempotencyKey } from '@/features/billing/utils/billingHttp';
import type {
  BankAccountItemDto,
  BankAccountListQueryParams,
  BankAccountListResponseDto,
  ConversionQuoteResponseDto,
  ConversionRateResponseDto,
  CreateBankAccountInput,
  CreateConversionQuoteInput,
  DeleteBankAccountInput,
  DeleteBankAccountResponseDto,
  LookupBankAccountInput,
  LookupBankAccountResponseDto,
  SupportedUserBankDto,
  VerifyBankAccountInput,
  VerifyBankAccountResponseDto,
  WithdrawalItemDto,
  WithdrawalListQueryParams,
  WithdrawalListResponseDto,
  WithdrawalPaginationMetaDto,
} from '@/features/wallet/types/withdrawal.types';
import type { AxiosResponseWithMeta } from '@/libs/AxiosClient';
import { axiosClient } from '@/libs/AxiosClient';
import {
  AddBankAccountValidation,
  normalizeBankAccountHolderName,
} from '@/validations/WithdrawalValidation';

/**
 * Checks whether an unknown payload is a plain object record.
 *
 * @param value - Unknown candidate value.
 * @returns `true` when value is a non-null object.
 */
const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Parses a single supported bank item while preserving leading zeros on `bankBin`.
 *
 * @param raw - Unknown item from `GET /wallet/bank-accounts/supported-banks`.
 * @returns Normalized `SupportedUserBankDto` or `null` when invalid or disabled.
 */
const parseSupportedBankItem = (raw: unknown): SupportedUserBankDto | null => {
  if (!isPlainRecord(raw)) {
    return null;
  }

  if (raw.enabled === false || raw.supportsWithdrawal === false) {
    return null;
  }

  const rawBin = typeof raw.bankBin === 'string' ? raw.bankBin : raw.bankBIN;
  if (typeof rawBin !== 'string' || !/^\d{6,12}$/u.test(rawBin.trim())) {
    return null;
  }

  const bankBin = rawBin.trim();
  const bankCode = typeof raw.bankCode === 'string' ? raw.bankCode.trim() : undefined;
  const bankName =
    typeof raw.bankName === 'string' && raw.bankName.trim().length > 0
      ? raw.bankName.trim()
      : (bankCode ?? bankBin);
  const shortName =
    typeof raw.shortName === 'string' && raw.shortName.trim().length > 0
      ? raw.shortName.trim()
      : (bankCode ?? bankName);
  const logoUrl = typeof raw.logoUrl === 'string' ? raw.logoUrl : null;

  return {
    bankBin,
    bankCode,
    bankName,
    shortName,
    logoUrl,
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

type RawWithdrawalListPayload =
  | WithdrawalListResponseDto
  | WithdrawalItemDto[]
  | {
      items?: WithdrawalItemDto[];
      data?: WithdrawalItemDto[];
      meta?: Record<string, unknown>;
    };

const extractWithdrawalItems = (
  payload: RawWithdrawalListPayload | null | undefined,
): WithdrawalItemDto[] => {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (!payload || typeof payload !== 'object') {
    return [];
  }
  if ('items' in payload && Array.isArray(payload.items)) {
    return payload.items;
  }
  if ('data' in payload && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
};

const extractWithdrawalMeta = (
  payload: RawWithdrawalListPayload | null | undefined,
  envelopeMeta: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined => {
  if (payload && typeof payload === 'object' && 'meta' in payload && isPlainRecord(payload.meta)) {
    return payload.meta;
  }
  return envelopeMeta;
};

/**
 * Normalizes `GET /wallet/withdrawals` responses across both object (`{ items, meta }`)
 * and unwrapped paginated envelope (`data: WithdrawalItemDto[]` + `response.meta`) formats.
 *
 * @param payload - Unwrapped `response.data` payload.
 * @param envelopeMeta - Optional top-level `meta` preserved by `AxiosClient`.
 * @param requestedPage - Requested 1-based page number fallback.
 * @param requestedLimit - Requested page size fallback.
 * @returns Normalized `{ items, meta }` pagination response.
 */
const normalizeWithdrawalListResponse = (
  payload: RawWithdrawalListPayload | null | undefined,
  envelopeMeta: Record<string, unknown> | undefined,
  requestedPage: number,
  requestedLimit: number,
): WithdrawalListResponseDto => {
  const items = extractWithdrawalItems(payload);
  const rawMeta = extractWithdrawalMeta(payload, envelopeMeta);

  const page = sanitizePositiveInt(parseNonNegativeInt(rawMeta?.page), requestedPage);
  const limit = sanitizePositiveInt(
    parseNonNegativeInt(rawMeta?.limit ?? rawMeta?.pageSize),
    requestedLimit,
  );
  const total = parseNonNegativeInt(rawMeta?.total) ?? items.length;
  const computedTotalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const totalPages = parseNonNegativeInt(rawMeta?.totalPages) ?? computedTotalPages;
  const hasNext = typeof rawMeta?.hasNext === 'boolean' ? rawMeta.hasNext : page < totalPages;
  const hasPrev =
    typeof rawMeta?.hasPrev === 'boolean' ? rawMeta.hasPrev : page > 1 && totalPages > 0;

  const meta: WithdrawalPaginationMetaDto = {
    page,
    limit,
    total,
    totalPages,
    hasNext,
    hasPrev,
  };

  return { items, meta };
};

/**
 * Resolves a synchronized non-empty `Idempotency-Key` string.
 *
 * @param candidate - Optional caller-supplied idempotency key.
 * @param prefix - Namespace prefix when generating a new UUID key.
 * @returns Trimmed idempotency key string.
 */
const resolveIdempotencyKey = (candidate: string | undefined, prefix: string): string => {
  const trimmed = candidate?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : createIdempotencyKey(prefix);
};

/**
 * HTTP client methods for Gift Coin Conversion Quote, Beneficiary Bank Accounts, and Withdrawals (`SVC-5`).
 */
export const withdrawalService = {
  /**
   * Fetches the active conversion rate, fee structure, and withdrawable coin balance (`GET /wallet/conversion-rate`).
   *
   * @returns Conversion rate policy and user eligibility snapshot.
   */
  async getConversionRate(): Promise<ConversionRateResponseDto> {
    const response = await axiosClient.get<ConversionRateResponseDto>('/wallet/conversion-rate');
    return response.data;
  },

  /**
   * Requests a locked-in conversion quote (`POST /wallet/conversion/quote`) without locking user coins.
   * Synchronizes `Idempotency-Key` across both HTTP header and request body.
   *
   * @param input - Positive integer `coinAmount`, optional existing `quoteId`, and optional `idempotencyKey`.
   * @returns Server conversion quote with `quoteId`, `grossVnd`, `feeVnd`, `netVnd`, and `expiresAt`.
   */
  async createConversionQuote(
    input: CreateConversionQuoteInput,
  ): Promise<ConversionQuoteResponseDto> {
    const idempotencyKey = resolveIdempotencyKey(input.idempotencyKey, 'wallet-quote');
    const cleanQuoteId = input.quoteId?.trim();
    const body: {
      coinAmount: number;
      quoteId?: string;
      idempotencyKey: string;
    } = {
      coinAmount: Math.trunc(input.coinAmount),
      idempotencyKey,
    };

    if (cleanQuoteId && cleanQuoteId.length > 0) {
      body.quoteId = cleanQuoteId;
    }

    const response = await axiosClient.post<ConversionQuoteResponseDto>(
      '/wallet/conversion/quote',
      body,
      buildIdempotentConfig(idempotencyKey),
    );
    return response.data;
  },

  /**
   * Fetches Admin-enabled beneficiary banks allowed for user cashout (`GET /wallet/bank-accounts/supported-banks`).
   *
   * @returns Normalized list of supported user banks preserving string `bankBin` leading zeros.
   */
  async getSupportedBanks(): Promise<SupportedUserBankDto[]> {
    const response = await axiosClient.get<unknown>('/wallet/bank-accounts/supported-banks');
    const payload = response.data;
    let rawList: unknown[] = [];

    if (Array.isArray(payload)) {
      rawList = payload;
    } else if (isPlainRecord(payload)) {
      if (Array.isArray(payload.items)) {
        rawList = payload.items;
      } else if (Array.isArray(payload.banks)) {
        rawList = payload.banks;
      } else if (Array.isArray(payload.data)) {
        rawList = payload.data;
      }
    }

    const parsedItems: SupportedUserBankDto[] = [];
    for (const entry of rawList) {
      const normalized = parseSupportedBankItem(entry);
      if (normalized) {
        parsedItems.push(normalized);
      }
    }

    return parsedItems;
  },

  /**
   * Fetches the user's beneficiary bank accounts and active slot quota (`GET /wallet/bank-accounts`).
   *
   * @param query - Optional `{ includeDisabled }` filter flag.
   * @returns Bank account items, `activeCount`, and `maxAllowedActiveAccounts`.
   */
  async getBankAccounts(query?: BankAccountListQueryParams): Promise<BankAccountListResponseDto> {
    const config =
      typeof query?.includeDisabled === 'boolean'
        ? { params: { includeDisabled: query.includeDisabled } }
        : undefined;
    const response = await axiosClient.get<BankAccountListResponseDto>(
      '/wallet/bank-accounts',
      config,
    );
    return response.data;
  },

  /**
   * Registers a new beneficiary bank account (`POST /wallet/bank-accounts`),
   * strictly preserving string `bankBin` and `accountNumber` leading zeros.
   *
   * @param input - Bank BIN, bank name, account holder name, account number, and optional `idempotencyKey`.
   * @returns Newly created beneficiary bank account record.
   */
  async createBankAccount(input: CreateBankAccountInput): Promise<BankAccountItemDto> {
    const parsed = AddBankAccountValidation.parse({
      bankBin: input.bankBin,
      bankName: input.bankName,
      accountName: input.accountName,
      accountNumber: input.accountNumber,
    });
    const idempotencyKey = resolveIdempotencyKey(input.idempotencyKey, 'wallet-bank');

    const response = await axiosClient.post<BankAccountItemDto>(
      '/wallet/bank-accounts',
      {
        bankBin: parsed.bankBin,
        bankName: parsed.bankName,
        accountName: parsed.accountName,
        accountNumber: parsed.accountNumber,
        idempotencyKey,
      },
      buildIdempotentConfig(idempotencyKey),
    );
    return response.data;
  },

  /**
   * Disables or permanently deletes a beneficiary bank account (`DELETE /wallet/bank-accounts/:id`).
   *
   * @param input - Target bank account `id`, optional deletion `reason`, and optional `permanent` flag.
   * @returns Deletion confirmation response.
   */
  async deleteBankAccount(input: DeleteBankAccountInput): Promise<DeleteBankAccountResponseDto> {
    const cleanId = input.id.trim();
    const cleanReason = input.reason?.trim();
    const dataPayload: { reason?: string; permanent?: boolean } = {};
    if (cleanReason && cleanReason.length > 0) {
      dataPayload.reason = cleanReason;
    }
    if (input.permanent === true) {
      dataPayload.permanent = true;
    }

    const config: {
      data: { reason?: string; permanent?: boolean };
      params?: { permanent: true };
    } =
      input.permanent === true
        ? { params: { permanent: true }, data: dataPayload }
        : { data: dataPayload };

    const response = await axiosClient.delete<DeleteBankAccountResponseDto>(
      `/wallet/bank-accounts/${encodeURIComponent(cleanId)}`,
      config,
    );
    return response.data;
  },

  /**
   * Looks up and matches a beneficiary bank account number & holder name via VietQR before saving
   * (`POST /wallet/bank-accounts/lookup`).
   *
   * @param input - Bank BIN (preserving leading zeros), account number, and holder name.
   * @returns VietQR lookup result including `found`, `matched`, `reasonCode`, and `accountName`.
   */
  async lookupBankAccount(input: LookupBankAccountInput): Promise<LookupBankAccountResponseDto> {
    const response = await axiosClient.post<LookupBankAccountResponseDto>(
      '/wallet/bank-accounts/lookup',
      {
        bankBin: input.bankBin.trim(),
        accountNumber: input.accountNumber.trim(),
        accountName: normalizeBankAccountHolderName(input.accountName),
      },
    );
    return response.data;
  },

  /**
   * Verifies a beneficiary bank account holder name directly via provider account inquiry
   * (`POST /wallet/bank-accounts/:id/verify`).
   *
   * @param input - Target bank account `id` and optional `forceRecheck` flag.
   * @returns Updated bank account item and provider verification outcome (`VERIFIED` or `FAILED`).
   */
  async verifyBankAccount(input: VerifyBankAccountInput): Promise<VerifyBankAccountResponseDto> {
    const cleanId = input.id.trim();
    const payload =
      typeof input.forceRecheck === 'boolean' ? { forceRecheck: input.forceRecheck } : {};
    const response = await axiosClient.post<VerifyBankAccountResponseDto>(
      `/wallet/bank-accounts/${encodeURIComponent(cleanId)}/verify`,
      payload,
    );
    return response.data;
  },

  /**
   * Submits a cashout withdrawal request (`POST /wallet/withdrawals`) using an active `quoteId`
   * and `bankAccountId`. Coins are locked upon acceptance and updated `walletBalance` is returned.
   *
   * @param input - Active `quoteId`, selected `bankAccountId`, and optional `idempotencyKey`.
   * @returns Created withdrawal order item including `walletBalance` and initial `timeline`.
   */
  async createWithdrawal(input: {
    quoteId: string;
    bankAccountId: string;
    idempotencyKey?: string;
  }): Promise<WithdrawalItemDto> {
    const idempotencyKey = resolveIdempotencyKey(input.idempotencyKey, 'wallet-withdraw');
    const body = {
      quoteId: input.quoteId.trim(),
      bankAccountId: input.bankAccountId.trim(),
      idempotencyKey,
    };

    const response = await axiosClient.post<WithdrawalItemDto>(
      '/wallet/withdrawals',
      body,
      buildIdempotentConfig(idempotencyKey),
    );
    return response.data;
  },

  /**
   * Fetches paginated withdrawal history records (`GET /wallet/withdrawals`).
   *
   * @param query - Optional `page`, `limit`, and `status` filter.
   * @returns Paginated withdrawal order items and metadata.
   */
  async getWithdrawals(query?: WithdrawalListQueryParams): Promise<WithdrawalListResponseDto> {
    const page = sanitizePositiveInt(query?.page, 1);
    const limit = sanitizePositiveInt(query?.limit, 8);
    const params: Record<string, string | number> = {
      page,
      limit,
    };

    if (query?.status) {
      params.status = query.status;
    }

    const response: AxiosResponseWithMeta<RawWithdrawalListPayload> =
      await axiosClient.get<RawWithdrawalListPayload>('/wallet/withdrawals', {
        params,
      });
    return normalizeWithdrawalListResponse(response.data, response.meta, page, limit);
  },

  /**
   * Fetches full details and chronological audit timeline of a single withdrawal (`GET /wallet/withdrawals/:id`).
   *
   * @param withdrawalId - Target withdrawal identifier.
   * @returns Complete `WithdrawalItemDto` with timeline and bank snapshot.
   */
  async getWithdrawalDetail(withdrawalId: string): Promise<WithdrawalItemDto> {
    const cleanId = withdrawalId.trim();
    const response = await axiosClient.get<WithdrawalItemDto>(
      `/wallet/withdrawals/${encodeURIComponent(cleanId)}`,
    );
    return response.data;
  },
};
