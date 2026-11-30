import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  CheckinStatusResponseDto,
  CheckinSubmitResponseDto,
  WalletLedgerResponseDto,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import { axiosClient } from '@/libs/AxiosClient';
import { walletService } from './walletService';

describe('wallet HTTP service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getWallet', () => {
    it('fetches wallet overview from GET /wallet', async () => {
      const mockData: WalletResponseDto = {
        userId: 7,
        coinBalance: 500,
        availableCoin: 500,
        lockedCoin: 0,
        totalCoin: 500,
        currentStreak: 2,
        lastCheckinDate: '2026-11-14',
        todayCheckedIn: true,
        todaySpinsLeft: 1,
        ledgers: [],
        deadLetterQueueCount: 0,
      };

      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockData });
      const result = await walletService.getWallet();

      expect(spy).toHaveBeenCalledWith('/wallet');
      expect(result).toStrictEqual(mockData);
    });
  });

  describe('submitCheckin', () => {
    it('sends strictly empty object body to POST /wallet/checkin', async () => {
      const mockResponse: CheckinSubmitResponseDto = {
        userId: 7,
        coinsEarned: 15,
        currentStreak: 3,
        coinBalance: 515,
        ledger: {
          id: 101,
          userId: 7,
          amount: 15,
          balanceAfter: 515,
          reasonCode: 'DAILY_CHECKIN',
          refId: null,
          idempotencyKey: null,
          createdAt: '2026-11-14T02:00:00.000Z',
        },
      };

      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockResponse });
      const result = await walletService.submitCheckin();

      expect(spy).toHaveBeenCalledWith('/wallet/checkin', {});
      expect(result.coinsEarned).toBe(15);
    });
  });

  describe('getCheckinStatus and getLedger query filtering', () => {
    it('passes validated YYYY-MM month query to GET /wallet/checkin/status', async () => {
      const mockStatus = {
        userId: 7,
        month: '2026-11',
      } satisfies Partial<CheckinStatusResponseDto>;
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockStatus });

      await walletService.getCheckinStatus({ month: '2026-11' });
      expect(spy).toHaveBeenCalledWith('/wallet/checkin/status', {
        params: { month: '2026-11' },
      });
    });

    it('omits ALL type and invalid month from GET /wallet/ledger query params', async () => {
      const mockLedger: WalletLedgerResponseDto = {
        userId: 7,
        items: [],
        page: 1,
        pageSize: 10,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
      };
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockLedger });

      await walletService.getLedger({
        page: 2,
        pageSize: 10,
        type: 'ALL',
        month: 'invalid',
        sort: 'amount:desc',
      });

      expect(spy).toHaveBeenCalledWith('/wallet/ledger', {
        params: {
          page: 2,
          pageSize: 10,
          sort: 'amount:desc',
        },
      });
    });

    it('normalizes unwrapped array ledger data and response meta from GET /wallet/ledger', async () => {
      vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: [
          {
            id: 501,
            userId: 7,
            amount: -200,
            balanceAfter: 300,
            reasonCode: 'VOUCHER_REDEEM',
            refId: 'red-1',
            idempotencyKey: 'voucher-1',
            createdAt: '2026-11-28T05:00:00.000Z',
          },
        ],
        meta: {
          page: 1,
          pageSize: 10,
          total: 1,
          totalPages: 1,
          hasNextPage: false,
        },
      });

      const result = await walletService.getLedger({ page: 1, pageSize: 10 });

      expect(result.items).toHaveLength(1);
      expect(result.items?.[0]?.id).toBe(501);
      expect(result.total).toBe(1);
      expect(result.meta?.totalPages).toBe(1);
    });
  });
});
