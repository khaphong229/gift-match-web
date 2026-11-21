import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  ExecuteLuckySpinResponseDto,
  LuckySpinConfigResponseDto,
  LuckySpinHistoryResponseDto,
} from '@/features/wallet/types/luckySpin.types';
import { axiosClient } from '@/libs/AxiosClient';
import { luckySpinService } from './luckySpinService';

const mockConfig: LuckySpinConfigResponseDto = {
  configVersion: 3,
  name: 'Vòng quay tháng 11',
  status: 'ACTIVE',
  freeSpinEnabled: true,
  paidSpinEnabled: true,
  paidSpinCostCoin: 30,
  dailyPaidSpinLimit: 5,
  weightsExposed: false,
  slots: [
    {
      slotId: 101,
      name: '+10 Coin',
      rewardType: 'COIN',
      coinAmount: 10,
      extraSpins: 0,
    },
  ],
};

const mockExecuteResponse: ExecuteLuckySpinResponseDto = {
  spinLogId: 9001,
  userId: 42,
  mode: 'FREE',
  configVersion: 3,
  spinDate: '2026-11-14',
  rewardId: 101,
  rewardName: '+10 Coin',
  rewardType: 'COIN',
  paidCostCoin: 0,
  coinsWon: 10,
  netCoinDelta: 10,
  extraSpinsWon: 0,
  coinBalance: 1260,
  lockedCoin: 0,
  availableCoin: 1260,
  dailyFreeSpinsTotal: 1,
  usedFreeSpinsToday: 1,
  remainingFreeSpinsToday: 0,
  debitLedgerId: null,
  rewardLedgerId: 501,
};

describe('luckySpin HTTP service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getConfig', () => {
    it('fetches wheel configuration from GET /wallet/lucky-spin/config', async () => {
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockConfig });

      const result = await luckySpinService.getConfig();

      expect(spy).toHaveBeenCalledWith('/wallet/lucky-spin/config');
      expect(result).toStrictEqual(mockConfig);
    });
  });

  describe('executeSpin', () => {
    it('sends whitelisted userId, mode, and Idempotency-Key without outcome overrides', async () => {
      const spy = vi
        .spyOn(axiosClient, 'post')
        .mockResolvedValueOnce({ data: mockExecuteResponse });

      const result = await luckySpinService.executeSpin({
        userId: 42,
        mode: 'PAID',
        idempotencyKey: 'spin-key-001',
      });

      expect(spy).toHaveBeenCalledWith(
        '/wallet/lucky-spin',
        {
          userId: 42,
          mode: 'PAID',
          idempotencyKey: 'spin-key-001',
        },
        {
          headers: {
            'Idempotency-Key': 'spin-key-001',
          },
        },
      );
      expect(result.rewardId).toBe(101);
    });
  });

  describe('getHistory', () => {
    it('passes mandatory userId and omits invalid date filters on GET /wallet/lucky-spin/history', async () => {
      const mockHistory: LuckySpinHistoryResponseDto = {
        userId: 42,
        todayQuota: {
          todayDate: '2026-11-14',
          baseDailyFreeSpins: 1,
          extraFreeSpinsWonToday: 0,
          totalDailyFreeSpins: 1,
          usedFreeSpinsToday: 1,
          remainingFreeSpinsToday: 0,
          usedPaidSpinsToday: 0,
        },
        items: [],
        page: 2,
        limit: 10,
        total: 12,
        totalPages: 2,
      };
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockHistory });

      const result = await luckySpinService.getHistory({
        userId: 42,
        page: 2,
        limit: 10,
        mode: 'FREE',
        rewardType: 'COIN',
        fromDate: '2026-11-01',
        toDate: 'not-a-date',
      });

      expect(spy).toHaveBeenCalledWith('/wallet/lucky-spin/history', {
        params: {
          userId: 42,
          page: 2,
          limit: 10,
          mode: 'FREE',
          rewardType: 'COIN',
          fromDate: '2026-11-01',
        },
      });
      expect(result.totalPages).toBe(2);
    });
  });
});
