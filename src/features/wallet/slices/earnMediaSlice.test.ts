import { describe, expect, it, vi } from 'vitest';
import { setUser } from '@/features/auth/slices/authSlice';
import { earnMediaService } from '@/features/wallet/services/earnMediaService';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  ClaimVideoRewardResponseDto,
  CompleteProductViewResponseDto,
  StartProductViewResponseDto,
  StartVideoViewSessionResponseDto,
  VideoFeedItemDto,
  VideoFeedResponseDto,
  VideoHeartbeatResponseDto,
  VideoRewardStatusResponseDto,
} from '@/features/wallet/types/earnMedia.types';
import {
  buildVideoHeartbeatPayload,
  calculateSvgCircleDashOffset,
  computeMascotRingProgress,
  computeSwipeTickDecision,
  computeVideoWatchStep,
  resolveEarnMediaErrorCode,
  resolveTikTokSwipeIndex,
} from '@/features/wallet/types/earnMedia.types';
import type { WalletResponseDto } from '@/features/wallet/types/wallet.types';
import { makeStore } from '@/stores/store';
import {
  advanceSwipeTimerTick,
  applyShuffledSwipeProducts,
  claimVideoSessionReward,
  clearSwipeModalSession,
  completeSwipeProductView,
  earnMediaReducer,
  fetchSwipeProducts,
  fetchVideoFeed,
  fetchVideoRewardStatus,
  preserveSwipeForProductDetail,
  resetEarnMediaState,
  resetSwipeSession,
  selectActiveVideo,
  selectSwipeProduct,
  sendVideoSessionHeartbeat,
  setSwipeModalOpen,
  startSwipeProductView,
  startVideoSession,
  syncSwipeTimerSession,
} from './earnMediaSlice';

const sampleWallet: WalletResponseDto = {
  userId: 42,
  coinBalance: 1250,
  availableCoin: 1250,
  lockedCoin: 0,
  totalCoin: 1250,
  currentStreak: 2,
  lastCheckinDate: '2026-11-14',
  todayCheckedIn: true,
  todaySpinsLeft: 1,
  ledgers: [],
  deadLetterQueueCount: 0,
};

const startProductView: StartProductViewResponseDto = {
  sessionId: 'pv-1',
  userId: 42,
  productId: 7,
  viewDate: '2026-11-14',
  startedAt: '2026-11-14T04:00:00.000Z',
  expiresAt: '2026-11-14T04:10:00.000Z',
  minDurationSeconds: 30,
  rewardCoin: 10,
  dailyRewardCap: 5,
  rewardedTodayCount: 2,
  remainingDailyRewards: 3,
  alreadyRewardedForProductToday: false,
  isProvisionalPolicy: false,
};

const completeProductView: CompleteProductViewResponseDto = {
  sessionId: 'pv-1',
  userId: 42,
  productId: 7,
  viewDate: '2026-11-14',
  startedAt: '2026-11-14T04:00:00.000Z',
  completedAt: '2026-11-14T04:00:32.000Z',
  elapsedSeconds: 32,
  rewardCoin: 10,
  ledgerId: 900,
  balanceAfter: 1260,
  rewardedTodayCount: 3,
  remainingDailyRewards: 2,
  idempotentReplay: false,
};

const buildVideoItem = (videoId: string, displayOrder: number): VideoFeedItemDto => ({
  videoId,
  title: `Video ${videoId}`,
  description: null,
  videoUrl: `https://cdn.giftmatch.vn/${videoId}.mp4`,
  thumbnailUrl: null,
  durationSeconds: 30,
  aspectRatio: '9:16',
  displayOrder,
  version: 1,
  coinReward: 15,
  minWatchSeconds: 25,
  publishedAt: null,
});

const buildFeed = (items: VideoFeedItemDto[], nextCursor: string | null): VideoFeedResponseDto => ({
  enabled: true,
  settings: {
    version: 1,
    enabled: true,
    coinPerView: 15,
    minWatchSeconds: 30,
    maxCoinPerDay: 75,
    repeatRewardAllowed: false,
  },
  items,
  nextCursor,
  hasMore: nextCursor !== null,
});

const videoSession: StartVideoViewSessionResponseDto = {
  sessionId: 'vs-1',
  userId: 42,
  videoId: 'vid-1',
  watchDate: '2026-11-14',
  status: 'STARTED',
  startedAt: '2026-11-14T04:00:00.000Z',
  expiresAt: '2026-11-14T04:10:00.000Z',
  watchedSeconds: 0,
  rewardSnapshot: { coinReward: 15, minWatchSeconds: 25 },
};

const createRewardReadyStore = () => {
  const store = makeStore();
  store.dispatch(
    setUser({
      id: 42,
      email: 'user@giftmatch.vn',
      name: 'Thu Minh',
      initials: 'TM',
      coinBalance: 1250,
      tier: 'FREE',
      notificationsCount: 0,
    }),
  );
  store.dispatch({ type: fetchWalletOverview.fulfilled.type, payload: sampleWallet });
  return store;
};

describe(computeSwipeTickDecision, () => {
  describe('real interaction seconds', () => {
    it('advances one second while the tab is visible and the user is active', () => {
      const decision = computeSwipeTickDecision({
        activeSeconds: 10,
        minDurationSeconds: 30,
        isDocumentVisible: true,
        nowMs: 20_000,
        lastInteractionAtMs: 18_000,
        sessionStartedAtMs: 0,
      });

      expect(decision.isCounting).toBeTruthy();
      expect(decision.nextActiveSeconds).toBe(11);
      expect(decision.remainingSeconds).toBe(19);
      expect(decision.canCompleteOnServer).toBeFalsy();
    });

    it('pauses when the tab is hidden or the user is idle over 5 seconds', () => {
      const hidden = computeSwipeTickDecision({
        activeSeconds: 10,
        minDurationSeconds: 30,
        isDocumentVisible: false,
        nowMs: 20_000,
        lastInteractionAtMs: 19_500,
        sessionStartedAtMs: 0,
      });
      const idle = computeSwipeTickDecision({
        activeSeconds: 10,
        minDurationSeconds: 30,
        isDocumentVisible: true,
        nowMs: 20_000,
        lastInteractionAtMs: 14_000,
        sessionStartedAtMs: 0,
      });

      expect(hidden.pauseReason).toBe('hidden');
      expect(hidden.nextActiveSeconds).toBe(10);
      expect(idle.pauseReason).toBe('idle');
      expect(idle.nextActiveSeconds).toBe(10);
    });

    it('allows completion only once active and wall-clock seconds both reach the policy', () => {
      const tooEarly = computeSwipeTickDecision({
        activeSeconds: 29,
        minDurationSeconds: 30,
        isDocumentVisible: true,
        nowMs: 29_000,
        lastInteractionAtMs: 28_500,
        sessionStartedAtMs: 0,
      });
      const ready = computeSwipeTickDecision({
        activeSeconds: 29,
        minDurationSeconds: 30,
        isDocumentVisible: true,
        nowMs: 31_000,
        lastInteractionAtMs: 30_500,
        sessionStartedAtMs: 0,
      });

      expect(tooEarly.nextActiveSeconds).toBe(30);
      expect(tooEarly.canCompleteOnServer).toBeFalsy();
      expect(ready.canCompleteOnServer).toBeTruthy();
      expect(ready.progressRatio).toBe(1);
    });
  });
});

describe('video watch helpers', () => {
  describe(computeVideoWatchStep, () => {
    it('counts capped real playback time only while playing in a visible open modal', () => {
      const playing = computeVideoWatchStep({
        accumulatedMs: 4000,
        deltaMs: 1000,
        isModalOpen: true,
        isPlaying: true,
        isDocumentVisible: true,
      });
      const throttled = computeVideoWatchStep({
        accumulatedMs: 4000,
        deltaMs: 9000,
        isModalOpen: true,
        isPlaying: true,
        isDocumentVisible: true,
      });
      const hidden = computeVideoWatchStep({
        accumulatedMs: 4000,
        deltaMs: 1000,
        isModalOpen: true,
        isPlaying: true,
        isDocumentVisible: false,
      });

      expect(playing.watchedSecond).toBe(5);
      expect(throttled.nextAccumulatedMs).toBe(5250);
      expect(hidden.counted).toBeFalsy();
      expect(hidden.watchedSecond).toBe(4);
    });
  });

  describe(buildVideoHeartbeatPayload, () => {
    it('skips heartbeats when paused, hidden, or without new progress', () => {
      const base = { watchedSecond: 8, lastSentWatchedSecond: 4, maxDeltaSeconds: 6 };

      expect(
        buildVideoHeartbeatPayload({ ...base, isPlaying: false, isDocumentVisible: true }),
      ).toBeNull();
      expect(
        buildVideoHeartbeatPayload({ ...base, isPlaying: true, isDocumentVisible: false }),
      ).toBeNull();
      expect(
        buildVideoHeartbeatPayload({
          ...base,
          lastSentWatchedSecond: 8,
          isPlaying: true,
          isDocumentVisible: true,
        }),
      ).toBeNull();
    });

    it('sends monotonic seconds and clamps synthetic leaps', () => {
      expect(
        buildVideoHeartbeatPayload({
          watchedSecond: 8,
          lastSentWatchedSecond: 4,
          isPlaying: true,
          isDocumentVisible: true,
          maxDeltaSeconds: 6,
        }),
      ).toStrictEqual({ watchedSecond: 8, playing: true, visible: true });

      expect(
        buildVideoHeartbeatPayload({
          watchedSecond: 25,
          lastSentWatchedSecond: 4,
          isPlaying: true,
          isDocumentVisible: true,
          maxDeltaSeconds: 6,
        })?.watchedSecond,
      ).toBe(10);
    });
  });

  describe(calculateSvgCircleDashOffset, () => {
    it('maps progress into a clamped dash offset', () => {
      expect(calculateSvgCircleDashOffset(100, 0, 30)).toBe(100);
      expect(calculateSvgCircleDashOffset(100, 15, 30)).toBe(50);
      expect(calculateSvgCircleDashOffset(100, 45, 30)).toBe(0);
    });
  });

  describe(computeMascotRingProgress, () => {
    it('advances up to 97 percent before server eligibility and snaps to 100 percent when eligible or rewarded', () => {
      expect(
        computeMascotRingProgress({
          watchedMs: 5000,
          targetWatchMs: 10_000,
          canEarn: true,
          eligibleToClaim: false,
          isRewarded: false,
        }),
      ).toBe(0.5);
      expect(
        computeMascotRingProgress({
          watchedMs: 12_000,
          targetWatchMs: 10_000,
          canEarn: true,
          eligibleToClaim: false,
          isRewarded: false,
        }),
      ).toBe(0.97);
      expect(
        computeMascotRingProgress({
          watchedMs: 10_000,
          targetWatchMs: 10_000,
          canEarn: true,
          eligibleToClaim: true,
          isRewarded: false,
        }),
      ).toBe(1);
    });
  });

  describe(resolveTikTokSwipeIndex, () => {
    it('steps forward on upward swipe and backward on downward swipe within feed bounds', () => {
      expect(resolveTikTokSwipeIndex({ activeIndex: 0, totalItems: 4, deltaY: -80 })).toBe(1);
      expect(resolveTikTokSwipeIndex({ activeIndex: 0, totalItems: 4, deltaY: 80 })).toBe(0);
      expect(resolveTikTokSwipeIndex({ activeIndex: 2, totalItems: 4, deltaY: 75 })).toBe(1);
      expect(
        resolveTikTokSwipeIndex({
          activeIndex: 1,
          totalItems: 4,
          deltaY: -25,
          velocityYPxPerMs: -0.65,
        }),
      ).toBe(2);
    });
  });

  describe(resolveEarnMediaErrorCode, () => {
    it('detects known codes from errorCode or message text', () => {
      expect(
        resolveEarnMediaErrorCode({
          status: 422,
          errorCode: 'VIEW_DURATION_TOO_SHORT',
          message: '',
        }),
      ).toBe('VIEW_DURATION_TOO_SHORT');
      expect(
        resolveEarnMediaErrorCode({
          status: 422,
          errorCode: 'UNPROCESSABLE_ENTITY',
          message: 'VIDEO_HEARTBEAT_NON_MONOTONIC: 5 < 8',
        }),
      ).toBe('VIDEO_HEARTBEAT_NON_MONOTONIC');
      expect(resolveEarnMediaErrorCode(null)).toBeNull();
    });
  });
});

describe('earnMediaSlice', () => {
  describe('swipe product views', () => {
    it('selects the first product and accepts the session of the selected product', () => {
      const withProducts = earnMediaReducer(undefined, {
        type: fetchSwipeProducts.fulfilled.type,
        payload: {
          items: [
            { productId: 7, title: 'Set trà', price: 289_000 },
            { productId: 8, title: 'Nến thơm', price: 199_000 },
          ],
          page: 1,
          hasMore: true,
        },
        meta: { arg: { page: 1 } },
      });
      expect(withProducts.swipe.selectedProductId).toBe(7);

      const started = earnMediaReducer(withProducts, {
        type: startSwipeProductView.fulfilled.type,
        payload: startProductView,
        meta: { arg: { productId: 7 } },
      });
      expect(started.swipe.session?.sessionId).toBe('pv-1');
      expect(started.swipe.dailyRewardCap).toBe(5);
      expect(started.swipe.rewardedTodayCount).toBe(2);
    });

    it('preserves the active swipe session when selecting another gift and only clears on resetSwipeSession', () => {
      const started = earnMediaReducer(earnMediaReducer(undefined, selectSwipeProduct(7)), {
        type: startSwipeProductView.fulfilled.type,
        payload: startProductView,
        meta: { arg: { productId: 7 } },
      });
      const switchedGift = earnMediaReducer(started, selectSwipeProduct(8));

      expect(switchedGift.swipe.selectedProductId).toBe(8);
      expect(switchedGift.swipe.session?.sessionId).toBe('pv-1');

      const closedModal = earnMediaReducer(switchedGift, resetSwipeSession());
      expect(closedModal.swipe.session).toBeNull();
    });

    it('restores the initial state on resetEarnMediaState', () => {
      const selected = earnMediaReducer(undefined, selectSwipeProduct(8));
      const reset = earnMediaReducer(selected, resetEarnMediaState());

      expect(reset.swipe.selectedProductId).toBeNull();
      expect(reset.video.activeVideoId).toBeNull();
    });

    it('syncs balance across wallet and header after completing a view', async () => {
      vi.spyOn(earnMediaService, 'completeProductView').mockResolvedValueOnce(completeProductView);
      const store = createRewardReadyStore();

      await store.dispatch(
        completeSwipeProductView({ sessionId: 'pv-1', idempotencyKey: 'product-view-pv-1' }),
      );

      const state = store.getState();
      expect(state.earnMedia.swipe).toMatchObject({
        rewardedProductIds: [7],
        remainingDailyRewards: 2,
        session: null,
        rewardCoin: 40,
        minDurationSeconds: 60,
      });
      expect(state.wallet.wallet?.availableCoin).toBe(1260);
      expect(state.auth.user?.coinBalance).toBe(1260);

      vi.restoreAllMocks();
    });

    it('zeros remaining rewards on 403 DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED', () => {
      const started = earnMediaReducer(earnMediaReducer(undefined, selectSwipeProduct(7)), {
        type: startSwipeProductView.fulfilled.type,
        payload: startProductView,
        meta: { arg: { productId: 7 } },
      });
      const rejected = earnMediaReducer(started, {
        type: completeSwipeProductView.rejected.type,
        payload: { status: 403, errorCode: 'DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED', message: 'Quota' },
        error: { message: 'Rejected' },
      });

      expect(rejected.swipe.completeErrorCode).toBe('DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED');
      expect(rejected.swipe.remainingDailyRewards).toBe(0);
    });

    it('marks the product rewarded on 409 VIEW_ALREADY_REWARDED', () => {
      const started = earnMediaReducer(earnMediaReducer(undefined, selectSwipeProduct(7)), {
        type: startSwipeProductView.fulfilled.type,
        payload: startProductView,
        meta: { arg: { productId: 7 } },
      });
      const rejected = earnMediaReducer(started, {
        type: completeSwipeProductView.rejected.type,
        payload: { status: 409, errorCode: 'VIEW_ALREADY_REWARDED', message: 'Already' },
        error: { message: 'Rejected' },
      });

      expect(rejected.swipe.rewardedProductIds).toStrictEqual([7]);
    });

    it('shuffles and deduplicates swipe products and starts from index 0 when shuffle is enabled', async () => {
      vi.spyOn(Math, 'random').mockReturnValue(0);
      vi.spyOn(earnMediaService, 'getSwipeProducts').mockResolvedValueOnce({
        items: [
          { productId: 1, title: 'Gift 1', price: 100_000 },
          { productId: 2, title: 'Gift 2', price: 200_000 },
          { productId: 1, title: 'Gift 1 duplicate', price: 100_000 },
          { productId: 3, title: 'Gift 3', price: 300_000 },
        ],
        page: 1,
        hasMore: true,
      });

      const store = makeStore();
      await store.dispatch(fetchSwipeProducts({ page: 1, shuffle: true, modalSessionId: 5 }));

      const { swipe } = store.getState().earnMedia;
      expect(swipe.products.map((item) => item.productId)).toStrictEqual([2, 3, 1]);
      expect(swipe.selectedProductId).toBe(2);
      expect(swipe.activeModalSessionId).toBe(5);

      vi.restoreAllMocks();
    });

    it('replaces deck order on applyShuffledSwipeProducts and clears session metadata on clearSwipeModalSession', () => {
      const shuffled = earnMediaReducer(
        undefined,
        applyShuffledSwipeProducts({
          products: [
            { productId: 9, title: 'Gift 9', price: 100_000 },
            { productId: 4, title: 'Gift 4', price: 200_000 },
            { productId: 9, title: 'Gift 9 duplicate', price: 100_000 },
          ],
          modalSessionId: 7,
        }),
      );

      expect(shuffled.swipe.products.map((item) => item.productId)).toStrictEqual([9, 4]);
      expect(shuffled.swipe).toMatchObject({
        selectedProductId: 9,
        activeModalSessionId: 7,
      });

      const cleared = earnMediaReducer(shuffled, clearSwipeModalSession());
      expect(cleared.swipe).toMatchObject({
        selectedProductId: null,
        activeModalSessionId: null,
      });
      expect(cleared.swipe.products.map((item) => item.productId)).toStrictEqual([9, 4]);
    });

    it('preserves active swipe timer progress across product detail navigation and modal resume', () => {
      const started = earnMediaReducer(
        earnMediaReducer(
          earnMediaReducer(undefined, setSwipeModalOpen(true)),
          applyShuffledSwipeProducts({
            products: [
              { productId: 7, title: 'Set trà', price: 289_000 },
              { productId: 8, title: 'Nến thơm', price: 199_000 },
            ],
            modalSessionId: 3,
          }),
        ),
        {
          type: startSwipeProductView.fulfilled.type,
          payload: startProductView,
          meta: { arg: { productId: 7 } },
        },
      );

      const synced = earnMediaReducer(
        started,
        syncSwipeTimerSession({ sessionId: 'pv-1', nowMs: 1000 }),
      );
      const ticked = earnMediaReducer(
        synced,
        advanceSwipeTimerTick({
          sessionId: 'pv-1',
          minDurationSeconds: 30,
          isDocumentVisible: true,
          nowMs: 2000,
          lastInteractionAtMs: 2000,
          idleThresholdMs: 6000,
        }),
      );
      expect(ticked.swipe.timer.activeSeconds).toBe(1);

      const preserved = earnMediaReducer(ticked, preserveSwipeForProductDetail());
      const unmountedModal = earnMediaReducer(preserved, setSwipeModalOpen(false));
      expect(unmountedModal.swipe).toMatchObject({
        preservedForDetail: true,
        isModalOpen: false,
        timer: { startedAtMs: 1000, activeSeconds: 1 },
      });

      // Re-syncing the same session ID on the product detail page keeps elapsed seconds intact
      const resumedOnDetail = earnMediaReducer(
        unmountedModal,
        syncSwipeTimerSession({ sessionId: 'pv-1', nowMs: 2500 }),
      );
      expect(resumedOnDetail.swipe.timer).toMatchObject({
        startedAtMs: 1000,
        activeSeconds: 1,
      });

      const tickedOnDetail = earnMediaReducer(
        resumedOnDetail,
        advanceSwipeTimerTick({
          sessionId: 'pv-1',
          minDurationSeconds: 30,
          isDocumentVisible: true,
          nowMs: 3500,
          lastInteractionAtMs: 3500,
          idleThresholdMs: 6000,
        }),
      );
      expect(tickedOnDetail.swipe.timer.activeSeconds).toBe(2);

      const reset = earnMediaReducer(tickedOnDetail, resetSwipeSession());
      expect(reset.swipe.timer).toMatchObject({
        sessionId: null,
        activeSeconds: 0,
      });
    });
  });

  describe('short video rewards', () => {
    it('appends the next feed page by cursor without duplicates', () => {
      const firstPage = earnMediaReducer(undefined, {
        type: fetchVideoFeed.fulfilled.type,
        payload: buildFeed([buildVideoItem('vid-1', 1), buildVideoItem('vid-2', 2)], 'cursor-2'),
        meta: { arg: undefined },
      });
      expect(firstPage.video.activeVideoId).toBe('vid-1');
      expect(firstPage.video.hasMore).toBeTruthy();

      const secondPage = earnMediaReducer(firstPage, {
        type: fetchVideoFeed.fulfilled.type,
        payload: buildFeed([buildVideoItem('vid-2', 2), buildVideoItem('vid-3', 3)], null),
        meta: { arg: { cursor: 'cursor-2' } },
      });

      expect(secondPage.video.items.map((item) => item.videoId)).toStrictEqual([
        'vid-1',
        'vid-2',
        'vid-3',
      ]);
      expect(secondPage.video.hasMore).toBeFalsy();
    });

    it('unlocks claiming only when a heartbeat reports eligibleToClaim', () => {
      const withFeed = earnMediaReducer(undefined, {
        type: fetchVideoFeed.fulfilled.type,
        payload: buildFeed([buildVideoItem('vid-1', 1)], null),
        meta: { arg: undefined },
      });
      const withSession = earnMediaReducer(withFeed, {
        type: startVideoSession.fulfilled.type,
        payload: videoSession,
        meta: { arg: { videoId: 'vid-1' } },
      });
      expect(withSession.video.minWatchSeconds).toBe(25);
      expect(withSession.video.eligibleToClaim).toBeFalsy();

      const heartbeat: VideoHeartbeatResponseDto = {
        sessionId: 'vs-1',
        userId: 42,
        videoId: 'vid-1',
        status: 'STARTED',
        watchedSeconds: 25,
        minWatchSeconds: 25,
        serverElapsedSeconds: 26,
        playing: true,
        visible: true,
        progressAccepted: true,
        eligibleToClaim: true,
        lastHeartbeatAt: '2026-11-14T04:00:26.000Z',
      };
      const eligible = earnMediaReducer(withSession, {
        type: sendVideoSessionHeartbeat.fulfilled.type,
        payload: heartbeat,
      });

      expect(eligible.video.serverWatchedSeconds).toBe(25);
      expect(eligible.video.eligibleToClaim).toBeTruthy();
    });

    it('records non-monotonic heartbeat rejections for the active session', () => {
      const withFeed = earnMediaReducer(undefined, {
        type: fetchVideoFeed.fulfilled.type,
        payload: buildFeed([buildVideoItem('vid-1', 1)], null),
        meta: { arg: undefined },
      });
      const withSession = earnMediaReducer(withFeed, {
        type: startVideoSession.fulfilled.type,
        payload: videoSession,
        meta: { arg: { videoId: 'vid-1' } },
      });
      const rejected = earnMediaReducer(withSession, {
        type: sendVideoSessionHeartbeat.rejected.type,
        payload: { status: 422, errorCode: 'VIDEO_HEARTBEAT_NON_MONOTONIC', message: 'Bad' },
        error: { message: 'Rejected' },
        meta: {
          arg: { sessionId: 'vs-1', payload: { watchedSecond: 3, playing: true, visible: true } },
        },
      });

      expect(rejected.video.heartbeatErrorCode).toBe('VIDEO_HEARTBEAT_NON_MONOTONIC');
    });

    it('clears the session and marks the video rewarded after a successful claim', () => {
      const claim: ClaimVideoRewardResponseDto = {
        sessionId: 'vs-1',
        userId: 42,
        videoId: 'vid-1',
        watchDate: '2026-11-14',
        status: 'COMPLETED',
        isRewarded: true,
        coinsEarned: 15,
        earnedToday: 75,
        dailyLimit: 75,
        remaining: 0,
        balance: 1265,
        coinBalance: 1265,
        ledgerId: 901,
        settingsVersion: 1,
        videoVersion: 1,
        completedAt: '2026-11-14T04:01:00.000Z',
      };
      const withSession = earnMediaReducer(
        earnMediaReducer(undefined, selectActiveVideo('vid-1')),
        {
          type: startVideoSession.fulfilled.type,
          payload: videoSession,
          meta: { arg: { videoId: 'vid-1' } },
        },
      );
      const claimed = earnMediaReducer(withSession, {
        type: claimVideoSessionReward.fulfilled.type,
        payload: claim,
      });

      expect(claimed.video.session).toBeNull();
      expect(claimed.video.rewardedVideoIds).toStrictEqual(['vid-1']);
      expect(claimed.video.lastClaim?.coinsEarned).toBe(15);
    });

    it('marks the daily cap on 403 DAILY_VIDEO_REWARD_QUOTA_EXCEEDED claims', () => {
      const rewardStatus: VideoRewardStatusResponseDto = {
        userId: 42,
        watchDate: '2026-11-14',
        timeZone: 'Asia/Ho_Chi_Minh',
        enabled: true,
        settingsVersion: 1,
        coinPerView: 15,
        minWatchSeconds: 30,
        dailyLimit: 75,
        earnedToday: 60,
        remaining: 15,
        rewardedSessionsToday: 4,
        repeatRewardAllowed: false,
        dailyCapReached: false,
        balance: 1250,
      };
      const withStatus = earnMediaReducer(undefined, {
        type: fetchVideoRewardStatus.fulfilled.type,
        payload: rewardStatus,
      });
      const rejected = earnMediaReducer(withStatus, {
        type: claimVideoSessionReward.rejected.type,
        payload: { status: 403, errorCode: 'DAILY_VIDEO_REWARD_QUOTA_EXCEEDED', message: 'Cap' },
        error: { message: 'Rejected' },
      });

      expect(rejected.video.eligibleToClaim).toBeFalsy();
      expect(rejected.video.rewardStatus?.dailyCapReached).toBeTruthy();
      expect(rejected.video.rewardStatus?.remaining).toBe(0);
    });

    it('unlocks previously rewarded videos when watchDate advances to a new day', () => {
      const baseStatus: VideoRewardStatusResponseDto = {
        userId: 42,
        watchDate: '2026-11-18',
        timeZone: 'Asia/Ho_Chi_Minh',
        enabled: true,
        settingsVersion: 1,
        coinPerView: 15,
        minWatchSeconds: 30,
        dailyLimit: 5,
        earnedToday: 15,
        remaining: 4,
        rewardedSessionsToday: 1,
        repeatRewardAllowed: false,
        dailyCapReached: false,
        balance: 1250,
      };
      const dayOneFeed = earnMediaReducer(undefined, {
        type: fetchVideoFeed.fulfilled.type,
        payload: buildFeed([{ ...buildVideoItem('vid-1', 1), alreadyRewarded: true }], null),
        meta: { arg: undefined },
      });
      const withDayOneStatus = earnMediaReducer(dayOneFeed, {
        type: fetchVideoRewardStatus.fulfilled.type,
        payload: baseStatus,
      });
      expect(withDayOneStatus.video.rewardedVideoIds).toStrictEqual(['vid-1']);

      const nextDay = earnMediaReducer(withDayOneStatus, {
        type: fetchVideoRewardStatus.fulfilled.type,
        payload: { ...baseStatus, watchDate: '2026-11-19', earnedToday: 0, remaining: 5 },
      });
      expect(nextDay.video.rewardedVideoIds).toStrictEqual([]);
    });
  });
});
