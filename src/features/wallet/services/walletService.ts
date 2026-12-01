import type {
  CheckinStatusQueryParams,
  CheckinStatusResponseDto,
  CheckinSubmitResponseDto,
  WalletLedgerItemDto,
  WalletLedgerQueryParams,
  WalletLedgerResponseDto,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import { axiosClient } from '@/libs/AxiosClient';
import { isValidWalletMonth } from '@/validations/WalletValidation';

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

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

const extractLedgerEnvelope = (
  payload: WalletLedgerResponseDto | WalletLedgerItemDto[],
  envelopeMeta: Record<string, unknown> | undefined,
): {
  items: WalletLedgerItemDto[];
  rawRecord: WalletLedgerResponseDto | null;
  rawMeta: Record<string, unknown> | undefined;
} => {
  if (Array.isArray(payload)) {
    return { items: payload, rawRecord: null, rawMeta: envelopeMeta };
  }

  let listItems: WalletLedgerItemDto[] = [];
  if (Array.isArray(payload.items)) {
    listItems = payload.items;
  } else if (Array.isArray(payload.data)) {
    listItems = payload.data;
  }
  const rawMeta = isPlainRecord(payload.meta) ? payload.meta : envelopeMeta;

  return { items: listItems, rawRecord: payload, rawMeta };
};

const pickLedgerInt = (candidates: readonly unknown[], fallback: number): number => {
  for (const candidate of candidates) {
    const parsed = parseNonNegativeInt(candidate);
    if (parsed !== undefined) {
      return parsed;
    }
  }
  return fallback;
};

const pickLedgerHasNext = (candidates: readonly unknown[], fallback: boolean): boolean => {
  for (const candidate of candidates) {
    if (typeof candidate === 'boolean') {
      return candidate;
    }
  }
  return fallback;
};

const buildLedgerQueryParams = (
  query: WalletLedgerQueryParams | undefined,
  page: number,
  pageSize: number,
): Record<string, string | number> => {
  const params: Record<string, string | number> = {
    page,
    pageSize,
    sort: query?.sort ?? 'createdAt:desc',
  };

  if (query?.type && query.type !== 'ALL') {
    params.type = query.type;
  }

  const month = query?.month?.trim();
  if (isValidWalletMonth(month)) {
    params.month = month;
  }

  const source = query?.source?.trim();
  if (source && source.length > 0) {
    params.source = source;
  }

  return params;
};

/**
 * Normalizes `GET /wallet/ledger` across both object (`{ items, meta }`) and unwrapped paginated
 * envelope (`data: WalletLedgerItemDto[]` + `response.meta`) shapes.
 *
 * @param payload - Unwrapped `response.data` payload.
 * @param envelopeMeta - Optional top-level `meta` preserved by `AxiosClient`.
 * @param fallback - Requested pagination fallbacks.
 * @returns Normalized `WalletLedgerResponseDto`.
 */
const normalizeWalletLedgerResponse = (
  payload: WalletLedgerResponseDto | WalletLedgerItemDto[],
  envelopeMeta: Record<string, unknown> | undefined,
  fallback: { page: number; pageSize: number },
): WalletLedgerResponseDto => {
  const { items, rawRecord, rawMeta } = extractLedgerEnvelope(payload, envelopeMeta);
  const page = Math.max(1, pickLedgerInt([rawMeta?.page, rawRecord?.page], fallback.page));
  const pageSize = Math.max(
    1,
    pickLedgerInt([rawMeta?.pageSize, rawMeta?.limit, rawRecord?.pageSize], fallback.pageSize),
  );
  const total = pickLedgerInt([rawMeta?.total, rawRecord?.total], items.length);
  const computedTotalPages = total === 0 ? 0 : Math.ceil(total / pageSize);
  const totalPages = pickLedgerInt(
    [rawMeta?.totalPages, rawRecord?.totalPages],
    computedTotalPages,
  );
  const hasNextPage = pickLedgerHasNext(
    [rawMeta?.hasNextPage, rawMeta?.hasNext, rawRecord?.hasNextPage],
    page < totalPages,
  );

  return {
    userId: rawRecord?.userId ?? 0,
    items,
    page,
    pageSize,
    total,
    totalPages,
    hasNextPage,
    meta: {
      page,
      pageSize,
      total,
      totalPages,
      hasNextPage,
    },
  };
};

/**
 * HTTP client methods for Gift Coin Wallet, Daily Streak Check-in, and Balance Ledger (`SVC-5`).
 */
export const walletService = {
  /**
   * Fetches the authenticated user's wallet overview and recent ledger entries (`GET /wallet`).
   *
   * @returns Wallet balances, streak counters, spin quota, and recent ledger items.
   */
  async getWallet(): Promise<WalletResponseDto> {
    const response = await axiosClient.get<WalletResponseDto>('/wallet');
    return response.data;
  },

  /**
   * Fetches the user's daily check-in status, reward schedule, and monthly calendar (`GET /wallet/checkin/status`).
   *
   * @param query - Optional month filter in `YYYY-MM` format.
   * @returns Check-in streak status, policy schedule, and monthly calendar cells.
   */
  async getCheckinStatus(query?: CheckinStatusQueryParams): Promise<CheckinStatusResponseDto> {
    const month = query?.month?.trim();
    const params = isValidWalletMonth(month) ? { month } : undefined;
    const response = await axiosClient.get<CheckinStatusResponseDto>(
      '/wallet/checkin/status',
      params ? { params } : undefined,
    );
    return response.data;
  },

  /**
   * Submits today's check-in (`POST /wallet/checkin`) with a strictly empty `{}` body.
   * Never sends reward coin amounts from the client.
   *
   * @returns Earned coins, updated streak, updated balance, and newly created ledger entry.
   */
  async submitCheckin(): Promise<CheckinSubmitResponseDto> {
    const response = await axiosClient.post<CheckinSubmitResponseDto>('/wallet/checkin', {});
    return response.data;
  },

  /**
   * Fetches the paginated wallet balance ledger (`GET /wallet/ledger`).
   *
   * @param query - Pagination, entry type, month (`YYYY-MM`), source, and sort options.
   * @returns Paginated ledger entries and pagination metadata.
   */
  async getLedger(query?: WalletLedgerQueryParams): Promise<WalletLedgerResponseDto> {
    const page = query?.page && query.page > 0 ? Math.trunc(query.page) : 1;
    const pageSize = query?.pageSize && query.pageSize > 0 ? Math.trunc(query.pageSize) : 10;
    const params = buildLedgerQueryParams(query, page, pageSize);

    const response = await axiosClient.get<WalletLedgerResponseDto | WalletLedgerItemDto[]>(
      '/wallet/ledger',
      { params },
    );
    const responseMeta =
      'meta' in response && isPlainRecord(response.meta) ? response.meta : undefined;
    return normalizeWalletLedgerResponse(response.data, responseMeta, { page, pageSize });
  },
};
