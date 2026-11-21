import type {
  CheckinStatusQueryParams,
  CheckinStatusResponseDto,
  CheckinSubmitResponseDto,
  WalletLedgerQueryParams,
  WalletLedgerResponseDto,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import { axiosClient } from '@/libs/AxiosClient';
import { isValidWalletMonth } from '@/validations/WalletValidation';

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
    const params: Record<string, string | number> = {
      page: query?.page && query.page > 0 ? Math.trunc(query.page) : 1,
      pageSize: query?.pageSize && query.pageSize > 0 ? Math.trunc(query.pageSize) : 10,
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

    const response = await axiosClient.get<WalletLedgerResponseDto>('/wallet/ledger', { params });
    return response.data;
  },
};
