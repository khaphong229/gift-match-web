import { useState } from 'react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import { earnMediaService } from '@/features/wallet/services/earnMediaService';
import {
  advanceSwipeTimerTick,
  syncSwipeTimerSession,
} from '@/features/wallet/slices/earnMediaSlice';
import type {
  StartProductViewResponseDto,
  SwipeCatalogProduct,
} from '@/features/wallet/types/earnMedia.types';
import { ApiError } from '@/libs/AxiosClient';
import { makeStore } from '@/stores/store';
import { GiftSwipeModal } from './GiftSwipeModal';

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
    useSearchParams: () => new actual.ReadonlyURLSearchParams(new URLSearchParams()),
  };
});

const catalogPageOne: SwipeCatalogProduct[] = [
  { productId: 101, title: 'Gift Alpha 101', price: 150_000 },
  { productId: 102, title: 'Gift Beta 102', price: 250_000 },
  { productId: 103, title: 'Gift Gamma 103', price: 350_000 },
  { productId: 104, title: 'Gift Delta 104', price: 450_000 },
];

const catalogPageTwo: SwipeCatalogProduct[] = [
  { productId: 103, title: 'Gift Gamma 103', price: 350_000 },
  { productId: 105, title: 'Gift Epsilon 105', price: 550_000 },
  { productId: 106, title: 'Gift Zeta 106', price: 650_000 },
];

const buildStartSession = (productId: number, seq: number): StartProductViewResponseDto => ({
  sessionId: `pv-session-${seq}`,
  userId: 42,
  productId,
  viewDate: '2026-11-28',
  startedAt: '2026-11-28T04:00:00.000Z',
  expiresAt: '2026-11-28T04:10:00.000Z',
  minDurationSeconds: 30,
  rewardCoin: 10,
  dailyRewardCap: 5,
  rewardedTodayCount: 0,
  remainingDailyRewards: 5,
  alreadyRewardedForProductToday: false,
  isProvisionalPolicy: false,
});

const ModalHarness = (props: { initialOpen?: boolean }) => {
  const [isOpen, setIsOpen] = useState(props.initialOpen ?? false);
  const [rerenderCount, setRerenderCount] = useState(0);

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
        }}
      >
        Open swipe modal
      </button>
      <button
        type="button"
        onClick={() => {
          setRerenderCount((count) => count + 1);
        }}
      >
        Trigger parent rerender ({rerenderCount})
      </button>
      <GiftSwipeModal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
        }}
      />
    </div>
  );
};

describe(GiftSwipeModal, () => {
  afterEach(() => {
    mockRouterPush.mockReset();
    vi.restoreAllMocks();
  });

  it('shuffles products with Fisher-Yates on open and starts from the first shuffled item', async () => {
    // Constant 0 rotates [101, 102, 103, 104] -> [102, 103, 104, 101]
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(earnMediaService, 'getSwipeProducts').mockResolvedValueOnce({
      items: catalogPageOne,
      page: 1,
      hasMore: false,
    });
    const startSpy = vi
      .spyOn(earnMediaService, 'startProductView')
      .mockResolvedValueOnce(buildStartSession(102, 1));

    const store = makeStore();

    await render(
      <Provider store={store}>
        <ModalHarness />
      </Provider>,
    );

    await page.getByRole('button', { name: 'Open swipe modal' }).click();
    await expect.element(page.getByText('Gift Beta 102')).toBeVisible();

    expect(store.getState().earnMedia.swipe.products.map((item) => item.productId)).toStrictEqual([
      102, 103, 104, 101,
    ]);
    expect(store.getState().earnMedia.swipe.selectedProductId).toBe(102);
    expect(startSpy).toHaveBeenCalledExactlyOnceWith({ productId: 102 });
  });

  it('keeps the shuffled order across rerenders and swipes without repeating', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(earnMediaService, 'getSwipeProducts').mockResolvedValueOnce({
      items: catalogPageOne,
      page: 1,
      hasMore: false,
    });
    const startSpy = vi
      .spyOn(earnMediaService, 'startProductView')
      .mockResolvedValueOnce(buildStartSession(102, 1));

    const store = makeStore();

    await render(
      <Provider store={store}>
        <ModalHarness initialOpen />
      </Provider>,
    );

    await expect.element(page.getByText('Gift Beta 102')).toBeVisible();

    const firstOrder = store.getState().earnMedia.swipe.products.map((item) => item.productId);

    // Trigger both local wishlist update and parent re-render while open
    await page.getByRole('button', { name: 'Lưu vào wishlist' }).first().click();
    await page.getByRole('button', { name: /Trigger parent rerender/u }).click({ force: true });

    expect(mockRouterPush).not.toHaveBeenCalled();
    expect(store.getState().earnMedia.swipe.products.map((item) => item.productId)).toStrictEqual(
      firstOrder,
    );

    // Swipe across remaining cards without repeating or restarting the view session
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');

    expect(store.getState().earnMedia.swipe.selectedProductId).toBe(104);
    expect(startSpy).toHaveBeenCalledOnce();
  });

  it('generates a new random Fisher-Yates order starting at index 0 after close and reopen', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(earnMediaService, 'getSwipeProducts').mockResolvedValueOnce({
      items: catalogPageOne,
      page: 1,
      hasMore: false,
    });

    const startSpy = vi
      .spyOn(earnMediaService, 'startProductView')
      .mockResolvedValueOnce(buildStartSession(102, 1))
      .mockResolvedValueOnce(buildStartSession(101, 2));

    const store = makeStore();

    await render(
      <Provider store={store}>
        <ModalHarness initialOpen />
      </Provider>,
    );

    await expect.element(page.getByText('Gift Beta 102')).toBeVisible();
    const firstOrder = store.getState().earnMedia.swipe.products.map((item) => item.productId);

    // Close via Escape, then reopen with a distinct RNG sequence: [0.5, 0, 0.99] -> [101, 103, 102, 104]
    await userEvent.keyboard('{Escape}');
    randomSpy.mockReset();
    randomSpy.mockReturnValueOnce(0.5).mockReturnValueOnce(0).mockReturnValueOnce(0.99);

    await page.getByRole('button', { name: 'Open swipe modal' }).click();
    await expect.element(page.getByText('Gift Alpha 101')).toBeVisible();

    const secondOrder = store.getState().earnMedia.swipe.products.map((item) => item.productId);
    expect(secondOrder).toStrictEqual([101, 103, 102, 104]);
    expect(secondOrder).not.toStrictEqual(firstOrder);
    expect(startSpy).toHaveBeenLastCalledWith({ productId: 101 });
  });

  it('appends shuffled pagination items without duplicating products or reordering the active session', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const fetchSpy = vi
      .spyOn(earnMediaService, 'getSwipeProducts')
      .mockResolvedValueOnce({
        items: catalogPageOne,
        page: 1,
        hasMore: true,
      })
      .mockResolvedValueOnce({
        items: catalogPageTwo,
        page: 2,
        hasMore: false,
      });

    vi.spyOn(earnMediaService, 'startProductView').mockResolvedValue(buildStartSession(102, 1));

    const store = makeStore();

    await render(
      <Provider store={store}>
        <ModalHarness initialOpen />
      </Provider>,
    );

    await expect.element(page.getByText('Gift Beta 102')).toBeVisible();

    // Advance to index 2 (length - 2) to trigger page 2 fetch
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(store.getState().earnMedia.swipe.products).toHaveLength(6);
    });

    const ids = store.getState().earnMedia.swipe.products.map((item) => item.productId);
    expect(ids).toStrictEqual([102, 103, 104, 101, 105, 106]);
    expect(store.getState().earnMedia.swipe.selectedProductId).toBe(104);
  });

  it('opens product detail on tap while preserving session and timer progress upon return', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(earnMediaService, 'getSwipeProducts').mockResolvedValueOnce({
      items: catalogPageOne,
      page: 1,
      hasMore: false,
    });
    const startSpy = vi
      .spyOn(earnMediaService, 'startProductView')
      .mockResolvedValueOnce(buildStartSession(102, 1));

    const store = makeStore();

    const firstRender = await render(
      <Provider store={store}>
        <ModalHarness initialOpen />
      </Provider>,
    );

    await expect.element(page.getByText('Gift Beta 102')).toBeVisible();
    await vi.waitFor(() => {
      expect(store.getState().earnMedia.swipe.session?.sessionId).toBe('pv-session-1');
    });

    const startedAt = store.getState().earnMedia.swipe.timer.startedAtMs ?? Date.now();
    store.dispatch(syncSwipeTimerSession({ sessionId: 'pv-session-1', nowMs: startedAt }));
    for (let second = 1; second <= 12; second += 1) {
      store.dispatch(
        advanceSwipeTimerTick({
          sessionId: 'pv-session-1',
          minDurationSeconds: 30,
          isDocumentVisible: true,
          nowMs: startedAt + second * 1000,
          lastInteractionAtMs: startedAt + second * 1000,
          idleThresholdMs: 6000,
        }),
      );
    }

    const orderBeforeDetail = store
      .getState()
      .earnMedia.swipe.products.map((item) => item.productId);

    // Tap the active product card to open its detail page
    await page.getByText('Gift Beta 102').click();

    expect(mockRouterPush).toHaveBeenCalledExactlyOnceWith('/kho-qua/102');
    expect(store.getState().earnMedia.swipe).toMatchObject({
      preservedForDetail: true,
      selectedProductId: 102,
      session: { sessionId: 'pv-session-1' },
      timer: { activeSeconds: 12 },
    });

    // Simulate navigating away (unmount modal) and then returning to /vi-xu?modal=swipe
    await firstRender.unmount();

    await render(
      <Provider store={store}>
        <ModalHarness initialOpen />
      </Provider>,
    );

    await expect.element(page.getByText('+10 xu · 18s · Lượt 1/5')).toBeVisible();
    expect({
      productIds: store.getState().earnMedia.swipe.products.map((item) => item.productId),
      selectedProductId: store.getState().earnMedia.swipe.selectedProductId,
      activeSeconds: store.getState().earnMedia.swipe.timer.activeSeconds,
      startCalls: startSpy.mock.calls.length,
    }).toStrictEqual({
      productIds: orderBeforeDetail,
      selectedProductId: 102,
      activeSeconds: 12,
      startCalls: 1,
    });
  });

  it('switches slides on vertical drag without opening product detail', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(earnMediaService, 'getSwipeProducts').mockResolvedValueOnce({
      items: catalogPageOne,
      page: 1,
      hasMore: false,
    });
    vi.spyOn(earnMediaService, 'startProductView').mockResolvedValueOnce(buildStartSession(102, 1));

    const store = makeStore();

    await render(
      <Provider store={store}>
        <ModalHarness initialOpen />
      </Provider>,
    );

    await expect.element(page.getByText('Gift Beta 102')).toBeVisible();

    const slide = document.querySelector('[data-slide-index="0"]');
    expect(slide).not.toBeNull();
    slide?.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerId: 1,
        pointerType: 'touch',
        clientX: 120,
        clientY: 300,
      }),
    );
    slide?.dispatchEvent(
      new PointerEvent('pointermove', {
        bubbles: true,
        pointerId: 1,
        pointerType: 'touch',
        clientX: 120,
        clientY: 180,
      }),
    );
    slide?.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        pointerId: 1,
        pointerType: 'touch',
        clientX: 120,
        clientY: 180,
      }),
    );

    await vi.waitFor(() => {
      expect(store.getState().earnMedia.swipe.selectedProductId).toBe(103);
    });
    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it('shows a paused state without retrying when product-view reward policy is disabled', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.spyOn(earnMediaService, 'getSwipeProducts').mockResolvedValueOnce({
      items: catalogPageOne,
      page: 1,
      hasMore: false,
    });
    const startSpy = vi.spyOn(earnMediaService, 'startProductView').mockRejectedValueOnce(
      new ApiError('Chính sách nhận thưởng xem sản phẩm chưa được kích hoạt.', {
        status: 403,
        code: 'PRODUCT_VIEW_REWARD_POLICY_NOT_ENABLED',
      }),
    );

    const store = makeStore();

    await render(
      <Provider store={store}>
        <ModalHarness initialOpen />
      </Provider>,
    );

    await expect.element(page.getByText('Tính năng lướt quà đang tạm dừng')).toBeVisible();
    expect(startSpy).toHaveBeenCalledOnce();
    expect(store.getState().earnMedia.swipe.startErrorCode).toBe(
      'PRODUCT_VIEW_REWARD_POLICY_NOT_ENABLED',
    );
  });
});
