import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  ClaimVideoRewardResponseDto,
  CompleteProductViewResponseDto,
  VideoHeartbeatResponseDto,
} from '@/features/wallet/types/earnMedia.types';
import { axiosClient } from '@/libs/AxiosClient';
import { earnMediaService } from './earnMediaService';

const completeResponse: CompleteProductViewResponseDto = {
  sessionId: 'pv-1',
  userId: 42,
  productId: 7,
  viewDate: '2026-11-14',
  startedAt: '2026-11-14T04:00:00.000Z',
  completedAt: '2026-11-14T04:00:31.000Z',
  elapsedSeconds: 31,
  rewardCoin: 10,
  ledgerId: 900,
  balanceAfter: 1260,
  rewardedTodayCount: 1,
  remainingDailyRewards: 4,
  idempotentReplay: false,
};

describe('earnMedia HTTP service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getSwipeProducts', () => {
    it('normalizes product records and derives hasMore from pagination meta', async () => {
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          items: [
            { id: 7, name: 'Set trà Shan Tuyết', price: 289_000, originalPrice: 360_000 },
            { id: 'invalid', name: '' },
          ],
          meta: { page: 1, totalPages: 3 },
        },
      });

      const result = await earnMediaService.getSwipeProducts({ page: 1, limit: 12 });

      expect(spy).toHaveBeenCalledWith('/products', { params: { page: 1, limit: 12 } });
      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.productId).toBe(7);
      expect(result.items[0]?.discountPercent).toBe(20);
      expect(result.hasMore).toBeTruthy();
    });

    it('reads pagination metadata from axios response meta when data is an unwrapped array', async () => {
      vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: [{ id: 9, name: 'Hộp quà trung thu', price: 320_000 }],
        meta: { page: 1, totalPages: 2 },
      });

      const result = await earnMediaService.getSwipeProducts({ page: 1, limit: 12 });

      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.productId).toBe(9);
      expect(result.page).toBe(1);
      expect(result.hasMore).toBeTruthy();
    });
  });

  describe('product views', () => {
    it('sends only productId when starting a product view', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: {} });

      await earnMediaService.startProductView({ productId: 7.9 });

      expect(spy).toHaveBeenCalledWith('/wallet/product-views/start', { productId: 7 });
    });

    it('completes with Idempotency-Key and no client timing or reward fields', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: completeResponse });

      const result = await earnMediaService.completeProductView({
        sessionId: 'pv-1',
        idempotencyKey: 'product-view-pv-1',
      });

      expect(spy).toHaveBeenCalledWith(
        '/wallet/product-views/pv-1/complete',
        { idempotencyKey: 'product-view-pv-1' },
        { headers: { 'Idempotency-Key': 'product-view-pv-1' } },
      );
      expect(result.balanceAfter).toBe(1260);
    });
  });

  describe('video rewards', () => {
    it('passes the cursor when loading the next feed page', async () => {
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: {} });

      await earnMediaService.getVideoFeed({ cursor: 'cursor-2', limit: 5 });

      expect(spy).toHaveBeenCalledWith('/videos/feed', {
        params: { cursor: 'cursor-2', limit: 5 },
      });
    });

    it('starts a view session with an empty body', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: {} });

      await earnMediaService.startVideoViewSession('vid-1');

      expect(spy).toHaveBeenCalledWith('/videos/vid-1/view-sessions', {});
    });

    it('sends an integer watched second with playback flags in heartbeats', async () => {
      const heartbeat: VideoHeartbeatResponseDto = {
        sessionId: 'vs-1',
        userId: 42,
        videoId: 'vid-1',
        status: 'STARTED',
        watchedSeconds: 8,
        minWatchSeconds: 30,
        serverElapsedSeconds: 9,
        playing: true,
        visible: true,
        progressAccepted: true,
        eligibleToClaim: false,
        lastHeartbeatAt: '2026-11-14T04:00:09.000Z',
      };
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: heartbeat });

      const result = await earnMediaService.sendVideoHeartbeat('vs-1', {
        watchedSecond: 8.7,
        playing: true,
        visible: true,
      });

      expect(spy).toHaveBeenCalledWith('/videos/view-sessions/vs-1/heartbeat', {
        watchedSecond: 8,
        playing: true,
        visible: true,
      });
      expect(result.progressAccepted).toBeTruthy();
    });

    it('claims a reward with an empty body', async () => {
      const claim: ClaimVideoRewardResponseDto = {
        sessionId: 'vs-1',
        userId: 42,
        videoId: 'vid-1',
        watchDate: '2026-11-14',
        status: 'COMPLETED',
        isRewarded: true,
        coinsEarned: 15,
        earnedToday: 15,
        dailyLimit: 75,
        remaining: 60,
        balance: 1275,
        coinBalance: 1275,
        ledgerId: 901,
        settingsVersion: 1,
        videoVersion: 1,
        completedAt: '2026-11-14T04:01:00.000Z',
      };
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: claim });

      const result = await earnMediaService.claimVideoReward('vs-1');

      expect(spy).toHaveBeenCalledWith('/videos/view-sessions/vs-1/claim', {});
      expect(result.coinsEarned).toBe(15);
    });
  });
});
