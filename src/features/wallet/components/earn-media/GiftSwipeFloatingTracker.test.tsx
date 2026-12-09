import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { earnMediaService } from '@/features/wallet/services/earnMediaService';
import { walletService } from '@/features/wallet/services/walletService';
import {
  advanceSwipeTimerTick,
  applyShuffledSwipeProducts,
  preserveSwipeForProductDetail,
  startSwipeProductView,
  syncSwipeTimerSession,
} from '@/features/wallet/slices/earnMediaSlice';
import type {
  CompleteProductViewResponseDto,
  StartProductViewResponseDto,
} from '@/features/wallet/types/earnMedia.types';
import { makeStore } from '@/stores/store';
import { GiftSwipeFloatingTracker } from './GiftSwipeFloatingTracker';

const { mockRouterPush } = vi.hoisted(() => ({
  mockRouterPush: vi.fn<(url: string) => void>(),
}));

vi.mock(import('next/navigation'), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useRouter: () => ({
      push: mockRouterPush,
      replace: vi.fn<() => void>(),
      back: vi.fn<() => void>(),
      forward: vi.fn<() => void>(),
      refresh: vi.fn<() => void>(),
      prefetch: vi.fn<() => void>(),
      bfcacheId: '',
    }),
  };
});

const sampleSession: StartProductViewResponseDto = {
  sessionId: 'pv-detail-1',
  userId: 42,
  productId: 103,
  viewDate: '2026-12-09',
  startedAt: '2026-12-09T04:00:00.000Z',
  expiresAt: '2026-12-09T04:10:00.000Z',
  minDurationSeconds: 30,
  rewardCoin: 10,
  dailyRewardCap: 5,
  rewardedTodayCount: 0,
  remainingDailyRewards: 5,
  alreadyRewardedForProductToday: false,
  isProvisionalPolicy: false,
};

const sampleCompleted: CompleteProductViewResponseDto = {
  sessionId: 'pv-detail-1',
  userId: 42,
  productId: 103,
  viewDate: '2026-12-09',
  startedAt: '2026-12-09T04:00:00.000Z',
  completedAt: '2026-12-09T04:00:31.000Z',
  elapsedSeconds: 31,
  rewardCoin: 10,
  ledgerId: 501,
  balanceAfter: 320,
  rewardedTodayCount: 1,
  remainingDailyRewards: 4,
  idempotentReplay: false,
};

const createPreservedStore = (activeSeconds: number) => {
  const store = makeStore();
  store.dispatch(
    applyShuffledSwipeProducts({
      products: [{ productId: 103, title: 'Gift Gamma 103', price: 350_000 }],
      modalSessionId: 9,
    }),
  );
  store.dispatch({
    type: startSwipeProductView.fulfilled.type,
    payload: sampleSession,
    meta: { arg: { productId: 103 } },
  });
  const baseMs = Date.now() - activeSeconds * 1000;
  store.dispatch(syncSwipeTimerSession({ sessionId: 'pv-detail-1', nowMs: baseMs }));
  for (let second = 1; second <= activeSeconds; second += 1) {
    store.dispatch(
      advanceSwipeTimerTick({
        sessionId: 'pv-detail-1',
        minDurationSeconds: 30,
        isDocumentVisible: true,
        nowMs: baseMs + second * 1000,
        lastInteractionAtMs: baseMs + second * 1000,
        idleThresholdMs: 6000,
      }),
    );
  }
  store.dispatch(preserveSwipeForProductDetail());
  return store;
};

describe(GiftSwipeFloatingTracker, () => {
  afterEach(() => {
    mockRouterPush.mockReset();
    vi.restoreAllMocks();
  });

  it('stays hidden when no swipe session is preserved for product detail', async () => {
    const store = makeStore();

    await render(
      <Provider store={store}>
        <GiftSwipeFloatingTracker />
      </Provider>,
    );

    await expect
      .element(page.getByRole('complementary', { name: 'Tiến trình lướt quà nhận xu' }))
      .not.toBeInTheDocument();
  });

  it('displays preserved countdown progress and returns to swipe modal on click', async () => {
    const store = createPreservedStore(12);

    await render(
      <Provider store={store}>
        <GiftSwipeFloatingTracker />
      </Provider>,
    );

    await expect.element(page.getByText('+10 xu · 18s · Lượt 1/5')).toBeVisible();

    await page.getByRole('button', { name: 'Quay lại Lướt quà' }).click();

    expect(mockRouterPush).toHaveBeenCalledExactlyOnceWith('/vi-xu?modal=swipe');
    expect(store.getState().earnMedia.swipe.session?.sessionId).toBe('pv-detail-1');
  });

  it('claims coins directly from the floating tracker when eligible and clears on dismiss', async () => {
    const completeSpy = vi
      .spyOn(earnMediaService, 'completeProductView')
      .mockResolvedValueOnce(sampleCompleted);
    vi.spyOn(earnMediaService, 'startProductView').mockResolvedValueOnce({
      ...sampleSession,
      sessionId: 'pv-detail-2',
      minDurationSeconds: 40,
      rewardCoin: 20,
      rewardedTodayCount: 1,
      remainingDailyRewards: 4,
    });
    vi.spyOn(walletService, 'getWallet').mockResolvedValue({
      userId: 42,
      coinBalance: 320,
      availableCoin: 320,
      lockedCoin: 0,
      totalCoin: 320,
      currentStreak: 1,
      lastCheckinDate: '2026-12-09',
      todayCheckedIn: true,
      todaySpinsLeft: 1,
      ledgers: [],
      deadLetterQueueCount: 0,
    });

    const store = createPreservedStore(30);

    await render(
      <Provider store={store}>
        <GiftSwipeFloatingTracker />
      </Provider>,
    );

    await expect.element(page.getByRole('button', { name: '+10 xu · Chạm nhận' })).toBeVisible();
    await page.getByRole('button', { name: '+10 xu · Chạm nhận' }).click();

    await vi.waitFor(() => {
      expect(completeSpy).toHaveBeenCalledExactlyOnceWith({
        sessionId: 'pv-detail-1',
        idempotencyKey: 'product-view-pv-detail-1',
      });
    });

    await page.getByRole('button', { name: 'Dừng đếm giờ lướt quà' }).click();

    expect(store.getState().earnMedia.swipe.session).toBeNull();
    expect(store.getState().earnMedia.swipe.preservedForDetail).toBeFalsy();
  });
});
