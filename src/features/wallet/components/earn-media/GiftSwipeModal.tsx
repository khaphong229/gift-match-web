'use client';

/**
 * Modal Lướt Quà Nhận Xu theo phong cách TikTok/Reels (`GiftSwipeModal`) mở trực tiếp trên
 * `/vi-xu?modal=swipe` (khung dọc 9:16 căn giữa trên desktop, toàn màn hình trên mobile):
 * - Mỗi màn hình tập trung duy nhất 1 món quà tràn viền (`GiftSwipeCard`), vuốt dọc để chuyển quà.
 * - Góc trên trái: linh vật GiftMatch (`GiftMatchMascotReward`) kèm vòng tiến độ tương tác tròn.
 * - Góc trên phải: nút `X` thoát modal và dừng phiên xem hiện tại ngay lập tức.
 * - Không tự cộng xu: người dùng nhấn trực tiếp vào linh vật sau khi đủ thời gian tương tác hợp lệ.
 */

import { useSearchParams } from 'next/navigation';
import type * as React from 'react';
import { useEffect, useReducer, useRef, useState } from 'react';
import { GigiMascot } from '@/components/icons';
import { Button, Modal } from '@/components/ui';
import {
  applyShuffledSwipeProducts,
  clearSwipeFeedback,
  clearSwipeModalSession,
  completeSwipeProductView,
  fetchSwipeProducts,
  resetSwipeSession,
  selectSwipeProduct,
  startSwipeProductView,
} from '@/features/wallet/slices/earnMediaSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  EarnMediaErrorCode,
  SwipeCatalogProduct,
  SwipeEarnState,
  SwipePauseReason,
} from '@/features/wallet/types/earnMedia.types';
import {
  computeMascotRingProgress,
  computeSwipeTickDecision,
  resolveEarnMediaErrorCode,
} from '@/features/wallet/types/earnMedia.types';
import {
  dedupeSwipeProducts,
  fisherYatesShuffle,
} from '@/features/wallet/utils/fisherYatesShuffle';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { GiftMatchMascotReward } from './GiftMatchMascotReward';
import { GiftSwipeCard } from './GiftSwipeCard';
import { useVerticalFeedGestures } from './useVerticalFeedGestures';

let swipeModalSessionSeq = 0;

/**
 * Generates a unique monotonic identifier for each Gift Swipe modal open session.
 *
 * @returns Monotonic session number.
 */
const createSwipeModalSessionId = (): number => {
  swipeModalSessionSeq += 1;
  return swipeModalSessionSeq;
};

const SWIPE_TICK_MS = 1000;
const GIFT_IDLE_THRESHOLD_MS = 6000;
const CELEBRATION_DURATION_MS = 1600;
const HINT_DURATION_MS = 2400;

const INTERACTION_EVENTS = [
  'pointermove',
  'pointerdown',
  'touchstart',
  'touchmove',
  'wheel',
  'keydown',
] as const;

type ClaimCelebrationState = {
  key: string;
  productId: number;
  coins: number;
};

/**
 * Builds the stable idempotency key for completing a product view session.
 *
 * @param sessionId - Server session identifier.
 * @returns Deterministic idempotency key for `POST /wallet/product-views/:sessionId/complete`.
 */
const buildCompleteIdempotencyKey = (sessionId: string): string => `product-view-${sessionId}`;

/**
 * Parses the optional `productId` deep-link query parameter.
 *
 * @param raw - Raw query string value.
 * @returns Positive integer product ID, or `null`.
 */
const parseProductIdParam = (raw: string | null): number | null => {
  if (!raw) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

/**
 * Checks whether the browser tab is both visible and focused.
 *
 * @returns `true` when document is visible and window is focused.
 */
const isPageVisibleAndFocused = (): boolean =>
  document.visibilityState === 'visible' &&
  (typeof document.hasFocus !== 'function' || document.hasFocus());

/**
 * Tracks active 1-second interaction progress for the current gift session without auto-claiming.
 * Pauses automatically when the user stops interacting too long or leaves tab/window focus.
 *
 * @param options - Active session ID, timer gate flag, and policy minimum duration in seconds.
 * @returns Active seconds, pause reason, server-completion readiness flag, and interaction marker.
 */
const useGiftSwipeProgress = (options: {
  sessionId: string | null;
  isTimerEnabled: boolean;
  minDurationSeconds: number;
}) => {
  const lastInteractionRef = useRef(0);
  const trackerRef = useRef({
    sessionId: '',
    startedAtMs: 0,
    activeSeconds: 0,
  });
  const [tick, setTick] = useState<{
    sessionId: string | null;
    activeSeconds: number;
    pauseReason: SwipePauseReason;
    canComplete: boolean;
  }>({
    sessionId: null,
    activeSeconds: 0,
    pauseReason: null,
    canComplete: false,
  });

  const markInteraction = () => {
    lastInteractionRef.current = Date.now();
    setTick((current) =>
      current.pauseReason === 'idle' ? { ...current, pauseReason: null } : current,
    );
  };

  useEffect(() => {
    const onInteract = () => {
      lastInteractionRef.current = Date.now();
      setTick((current) =>
        current.pauseReason === 'idle' ? { ...current, pauseReason: null } : current,
      );
    };
    const onVisibilityOrFocus = () => {
      if (!isPageVisibleAndFocused()) {
        setTick((current) =>
          current.sessionId !== null && !current.canComplete
            ? { ...current, pauseReason: 'hidden' }
            : current,
        );
        return;
      }
      lastInteractionRef.current = Date.now();
      setTick((current) =>
        current.pauseReason === 'hidden' ? { ...current, pauseReason: null } : current,
      );
    };

    for (const eventName of INTERACTION_EVENTS) {
      window.addEventListener(eventName, onInteract, { capture: true, passive: true });
    }
    window.addEventListener('blur', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    return () => {
      for (const eventName of INTERACTION_EVENTS) {
        window.removeEventListener(eventName, onInteract, { capture: true });
      }
      window.removeEventListener('blur', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, []);

  useEffect(() => {
    const { sessionId } = options;
    let intervalId: number | null = null;

    if (sessionId && options.isTimerEnabled) {
      if (trackerRef.current.sessionId !== sessionId) {
        const nowMs = Date.now();
        trackerRef.current = {
          sessionId,
          startedAtMs: nowMs,
          activeSeconds: 0,
        };
        lastInteractionRef.current = nowMs;
      }

      intervalId = window.setInterval(() => {
        const tracker = trackerRef.current;
        const decision = computeSwipeTickDecision({
          activeSeconds: tracker.activeSeconds,
          minDurationSeconds: options.minDurationSeconds,
          isDocumentVisible: isPageVisibleAndFocused(),
          nowMs: Date.now(),
          lastInteractionAtMs: lastInteractionRef.current,
          sessionStartedAtMs: tracker.startedAtMs,
          idleThresholdMs: GIFT_IDLE_THRESHOLD_MS,
        });

        tracker.activeSeconds = decision.nextActiveSeconds;
        setTick({
          sessionId,
          activeSeconds: decision.nextActiveSeconds,
          pauseReason: decision.pauseReason,
          canComplete: decision.canCompleteOnServer,
        });
      }, SWIPE_TICK_MS);
    }

    return () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [options.sessionId, options.isTimerEnabled, options.minDurationSeconds]);

  const isCurrent = tick.sessionId !== null && tick.sessionId === options.sessionId;

  return {
    activeSeconds: isCurrent ? tick.activeSeconds : 0,
    pauseReason: isCurrent ? tick.pauseReason : null,
    canComplete: isCurrent ? tick.canComplete : false,
    markInteraction,
  };
};

/**
 * Derives active product, matching server session, and reward/quota eligibility flags.
 *
 * @param swipe - Current swipe Redux sub-state.
 * @returns Active gift item, session ID, and derived reward eligibility flags.
 */
const resolveSwipeEarnFlags = (swipe: SwipeEarnState) => {
  const { selectedProductId, session, completeStatus } = swipe;
  const activeIndex = Math.max(
    0,
    swipe.products.findIndex((item) => item.productId === selectedProductId),
  );
  const activeProduct = swipe.products[activeIndex] ?? null;
  const isPolicyDisabled =
    swipe.startErrorCode === 'PRODUCT_VIEW_REWARD_POLICY_NOT_ENABLED' ||
    swipe.completeErrorCode === 'PRODUCT_VIEW_REWARD_POLICY_NOT_ENABLED';
  const isCapReached = swipe.dailyRewardCap > 0 && swipe.remainingDailyRewards <= 0;
  const isActiveRewarded = isCapReached;
  const sessionId = session?.sessionId ?? null;
  const canEarn = !isCapReached && !isPolicyDisabled;
  const isTimerEnabled = canEarn && completeStatus !== 'loading';

  return {
    activeIndex,
    activeProduct,
    sessionId,
    isPolicyDisabled,
    isActiveRewarded,
    isCapReached,
    canEarn,
    isTimerEnabled,
  };
};

/**
 * Resolves a short localized error hint for known `SVC-5` product-view error codes.
 *
 * @param swipe - Current swipe Redux sub-state.
 * @returns Short localized message, or `null` when no error is active.
 */
const resolveGiftSwipeErrorHint = (swipe: SwipeEarnState): string | null => {
  const errorCode = swipe.completeErrorCode ?? swipe.startErrorCode;
  const fallbackMessage = swipe.completeError ?? swipe.startError;
  if (!errorCode && !fallbackMessage) {
    return null;
  }

  const messageByCode: Partial<Record<EarnMediaErrorCode, string>> = {
    PRODUCT_VIEW_REWARD_POLICY_NOT_ENABLED: 'Tính năng lướt quà đang tạm dừng.',
    VIEW_DURATION_TOO_SHORT: 'Thời gian tương tác chưa đủ theo ghi nhận của hệ thống.',
    VIEW_SESSION_EXPIRED: 'Phiên xem quà đã hết hạn, đang mở phiên mới.',
    VIEW_ALREADY_REWARDED: 'Món quà này đã được thưởng hôm nay.',
    DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED: 'Bạn đã dùng hết lượt thưởng lướt quà hôm nay.',
  };
  const mapped = errorCode ? messageByCode[errorCode] : undefined;

  return mapped ?? fallbackMessage ?? 'Chưa thể cộng xu';
};

/**
 * Resolves the transient hint shown when the user taps the mascot before eligibility.
 *
 * @param options - Rewarded/quota flags and remaining interaction seconds.
 * @returns Localized status hint text.
 */
const resolveGiftMascotTapHint = (options: {
  isRewarded: boolean;
  isCapReached: boolean;
  remainingSeconds: number;
}): string => {
  if (options.isRewarded) {
    return 'Đã nhận xu cho món quà này';
  }
  if (options.isCapReached) {
    return 'Đã hết lượt nhận xu hôm nay';
  }
  return `Còn ${options.remainingSeconds} giây tương tác`;
};

/**
 * Resolves the subtle pause hint shown while the interaction timer is paused.
 *
 * @param pauseReason - Active pause reason (`'idle'`, `'hidden'`, or `null`).
 * @returns Localized pause hint, or `null` when actively counting.
 */
const resolveGiftPauseHint = (pauseReason: SwipePauseReason): string | null => {
  if (pauseReason === 'idle') {
    return 'Tạm dừng · Chạm để tiếp tục';
  }
  if (pauseReason === 'hidden') {
    return 'Tạm dừng khi rời màn hình';
  }
  return null;
};

/**
 * Resolves the persistent HUD pill text showing current turn coins, remaining seconds, and daily turn count.
 *
 * @param options - Cap flag, reward coin, remaining seconds, and daily turn counters.
 * @returns Localized HUD status pill text.
 */
const resolveGiftSwipeHudText = (options: {
  isCapReached: boolean;
  rewardCoin: number;
  remainingSeconds: number;
  rewardedTodayCount: number;
  dailyRewardCap: number;
}): string => {
  const cap = Math.max(1, options.dailyRewardCap);
  if (options.isCapReached) {
    return `Đã nhận đủ ${cap}/${cap} lượt hôm nay`;
  }
  const currentTurn = Math.min(cap, Math.max(1, options.rewardedTodayCount + 1));
  return `+${Math.max(0, options.rewardCoin)} xu · ${options.remainingSeconds}s · Lượt ${currentTurn}/${cap}`;
};

/**
 * Renders loading or empty states centered inside the dark 9:16 modal frame.
 *
 * @param props - Swipe sub-state, preparation flag, and reload handler.
 * @returns Centered loading or empty state view.
 */
const GiftSwipePolicyPausedState = () => (
  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gm-ink px-6 text-center">
    <GigiMascot variant="thinking" size={96} />
    <p className="text-base font-semibold text-white">Tính năng lướt quà đang tạm dừng</p>
    <p className="text-xs leading-relaxed font-medium text-white/70">
      Quay lại sau để tiếp tục khám phá quà và nhận xu thưởng.
    </p>
  </div>
);

const GiftSwipeEmptyOrLoadingState = (props: {
  swipe: SwipeEarnState;
  isPreparingOrder?: boolean;
  onReload: () => void;
}) => {
  if (
    props.isPreparingOrder ||
    props.swipe.productsStatus === 'loading' ||
    props.swipe.productsStatus === 'idle'
  ) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-gm-ink px-6 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-3 border-white/20 border-t-gm-coin motion-reduce:animate-none" />
        <p className="text-sm font-semibold text-white/80">Đang tải gợi ý quà...</p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-gm-ink px-6 text-center">
      <GigiMascot variant="empty" size={96} />
      <div>
        <p className="text-base font-semibold text-white">Chưa có quà để lướt</p>
        <p className="mt-1 text-xs leading-relaxed font-medium text-white/70">
          {props.swipe.productsError ?? 'Danh mục quà đang được cập nhật.'}
        </p>
      </div>
      <Button variant="accent" size="sm" onClick={props.onReload}>
        Tải lại
      </Button>
    </div>
  );
};

/**
 * Renders the vertical TikTok-style gift slide track with pointer swipe and wheel gestures.
 *
 * @param props - Gift items, active slide state, tracking/wishlist flags, and gesture callbacks.
 * @returns Full-bleed swipeable vertical gift track.
 */
const GiftSwipeFeedTrack = (props: {
  products: SwipeCatalogProduct[];
  activeIndex: number;
  dragOffsetY: number;
  isDragging: boolean;
  isActiveTracking: boolean;
  rewardedProductIds: readonly number[];
  wishlistedIds: readonly number[];
  onToggleWishlist: (productId: number) => void;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerEnd: (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => void;
  onWheel: (event: React.WheelEvent<HTMLDivElement>) => void;
}) => (
  <div
    onPointerDown={props.onPointerDown}
    onPointerMove={props.onPointerMove}
    onPointerUp={(event) => {
      props.onPointerEnd(event, false);
    }}
    onPointerCancel={(event) => {
      props.onPointerEnd(event, true);
    }}
    onWheel={props.onWheel}
    className="h-full w-full touch-none overflow-hidden"
  >
    <div
      style={{
        transform: `translate3d(0, calc(-${props.activeIndex * 100}% + ${props.dragOffsetY}px), 0)`,
      }}
      className={`flex h-full w-full flex-col will-change-transform ${
        props.isDragging
          ? 'transition-none'
          : 'transition-transform duration-300 ease-out motion-reduce:transition-none'
      }`}
    >
      {props.products.map((product, index) => {
        const isSlideActive = index === props.activeIndex;
        const isNearby = Math.abs(index - props.activeIndex) <= 1;

        if (!isNearby) {
          return <div key={product.productId} className="h-full w-full shrink-0 bg-gm-ink" />;
        }

        const isRewarded = props.rewardedProductIds.includes(product.productId);

        return (
          <GiftSwipeCard
            key={product.productId}
            product={product}
            slideIndex={index}
            isTracking={isSlideActive && props.isActiveTracking && !isRewarded}
            isRewarded={isRewarded}
            isWishlisted={props.wishlistedIds.includes(product.productId)}
            onToggleWishlist={props.onToggleWishlist}
          />
        );
      })}
    </div>
  </div>
);

/**
 * Computes derived eligibility, counting/paused flags, and ring progress for the active gift.
 *
 * @param options - Active session ID, earn/reward flags, policy duration, and timer state.
 * @returns Derived progress flags, remaining seconds, and `[0, 1]` ring progress.
 */
const resolveSwipeProgressStatus = (options: {
  sessionId: string | null;
  canEarn: boolean;
  isActiveRewarded: boolean;
  minDurationSeconds: number;
  activeSeconds: number;
  canComplete: boolean;
  pauseReason: SwipePauseReason;
}) => {
  const hasSession = options.sessionId !== null && options.canEarn;
  const isEligibleNow = options.canComplete && hasSession;
  const isCountingNow = hasSession && !isEligibleNow && options.pauseReason === null;
  const isPausedNow = hasSession && !isEligibleNow && options.pauseReason !== null;
  const remainingSeconds = Math.max(1, options.minDurationSeconds - options.activeSeconds);
  const ringProgress = computeMascotRingProgress({
    watchedMs: options.activeSeconds * 1000,
    targetWatchMs: Math.max(1, options.minDurationSeconds) * 1000,
    canEarn: options.canEarn || options.isActiveRewarded,
    eligibleToClaim: isEligibleNow,
    isRewarded: options.isActiveRewarded,
  });

  return {
    isEligibleNow,
    isCountingNow,
    isPausedNow,
    remainingSeconds,
    ringProgress,
  };
};

/**
 * Renders the open 9:16 TikTok/Reels-style Gift Swipe overlay with mascot progress and claim flow.
 *
 * @param props - Optional deep-link product ID, close callback, and successful claim notifier.
 * @returns Full-bleed 9:16 vertical gift feed modal.
 */
const OpenGiftSwipeModal = (props: {
  deepLinkProductId: number | null;
  onClose: () => void;
  onClaimSucceeded: () => void;
}) => {
  const dispatch = useAppDispatch();

  const [modalSessionId] = useReducer(
    (value: number) => value,
    undefined,
    createSwipeModalSessionId,
  );
  const initializedSessionRef = useRef<number | null>(null);
  const requestedFetchSessionRef = useRef<number | null>(null);
  const appliedDeepLinkSessionRef = useRef<number | null>(null);

  const swipe = useAppSelector((state) => state.earnMedia.swipe);
  const isOrderReady = swipe.activeModalSessionId === modalSessionId;
  const flags = resolveSwipeEarnFlags(swipe);
  const {
    activeIndex,
    activeProduct,
    sessionId,
    isPolicyDisabled,
    isActiveRewarded,
    isCapReached,
  } = flags;

  const [wishlistedIds, setWishlistedIds] = useState<number[]>([]);
  const [tapHint, setTapHint] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<ClaimCelebrationState | null>(null);

  const hintTimerRef = useRef<number | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);

  const progress = useGiftSwipeProgress({
    sessionId: isOrderReady ? sessionId : null,
    isTimerEnabled: isOrderReady && flags.isTimerEnabled,
    minDurationSeconds: swipe.minDurationSeconds,
  });

  useEffect(
    () => () => {
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
      }
      if (celebrationTimerRef.current !== null) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (isOrderReady || initializedSessionRef.current === modalSessionId) {
      return;
    }

    if (swipe.products.length > 0) {
      initializedSessionRef.current = modalSessionId;
      dispatch(clearSwipeFeedback());
      dispatch(
        applyShuffledSwipeProducts({
          products: fisherYatesShuffle(dedupeSwipeProducts(swipe.products)),
          modalSessionId,
        }),
      );
      return;
    }

    if (swipe.productsStatus !== 'loading' && requestedFetchSessionRef.current !== modalSessionId) {
      requestedFetchSessionRef.current = modalSessionId;
      dispatch(clearSwipeFeedback());
      void dispatch(fetchSwipeProducts({ page: 1, shuffle: true, modalSessionId }));
    }
  }, [isOrderReady, modalSessionId, swipe.products, swipe.productsStatus, dispatch]);

  useEffect(() => {
    if (
      !isOrderReady ||
      props.deepLinkProductId === null ||
      appliedDeepLinkSessionRef.current === modalSessionId
    ) {
      return;
    }

    appliedDeepLinkSessionRef.current = modalSessionId;
    if (swipe.products.some((item) => item.productId === props.deepLinkProductId)) {
      dispatch(selectSwipeProduct(props.deepLinkProductId));
    }
  }, [isOrderReady, modalSessionId, props.deepLinkProductId, swipe.products, dispatch]);

  useEffect(() => {
    if (
      !isOrderReady ||
      !activeProduct ||
      !flags.canEarn ||
      sessionId !== null ||
      swipe.startStatus !== 'idle'
    ) {
      return;
    }

    void dispatch(startSwipeProductView({ productId: activeProduct.productId }));
  }, [isOrderReady, activeProduct, flags.canEarn, sessionId, swipe.startStatus, dispatch]);

  useEffect(() => {
    if (
      isOrderReady &&
      swipe.products.length > 0 &&
      activeIndex >= swipe.products.length - 2 &&
      swipe.productsHasMore &&
      swipe.productsStatus !== 'loading'
    ) {
      void dispatch(
        fetchSwipeProducts({ page: swipe.productsPage + 1, shuffle: true, modalSessionId }),
      );
    }
  }, [
    isOrderReady,
    activeIndex,
    swipe.products.length,
    swipe.productsHasMore,
    swipe.productsPage,
    swipe.productsStatus,
    modalSessionId,
    dispatch,
  ]);

  const showTransientHint = (message: string) => {
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
    }
    setTapHint(message);
    hintTimerRef.current = window.setTimeout(() => {
      hintTimerRef.current = null;
      setTapHint(null);
    }, HINT_DURATION_MS);
  };

  const goToGiftIndex = (nextIndex: number) => {
    if (!isOrderReady) {
      return;
    }
    const clamped = Math.min(swipe.products.length - 1, Math.max(0, nextIndex));
    const target = swipe.products[clamped];
    if (!target || target.productId === activeProduct?.productId) {
      return;
    }

    setTapHint(null);
    dispatch(selectSwipeProduct(target.productId));
  };

  const gestures = useVerticalFeedGestures({
    activeIndex,
    totalItems: swipe.products.length,
    onSelectIndex: goToGiftIndex,
    onTap: progress.markInteraction,
  });

  const status = resolveSwipeProgressStatus({
    sessionId: isOrderReady ? sessionId : null,
    canEarn: flags.canEarn,
    isActiveRewarded,
    minDurationSeconds: swipe.minDurationSeconds,
    activeSeconds: progress.activeSeconds,
    canComplete: progress.canComplete,
    pauseReason: progress.pauseReason,
  });
  const { isEligibleNow, isCountingNow, isPausedNow, remainingSeconds, ringProgress } = status;

  const handlePressMascot = async () => {
    if (!isOrderReady || !activeProduct) {
      return;
    }

    progress.markInteraction();
    dispatch(clearSwipeFeedback());

    if (isEligibleNow && sessionId) {
      const action = await dispatch(
        completeSwipeProductView({
          sessionId,
          idempotencyKey: buildCompleteIdempotencyKey(sessionId),
        }),
      );
      if (
        action.meta.requestStatus === 'fulfilled' &&
        completeSwipeProductView.fulfilled.match(action)
      ) {
        props.onClaimSucceeded();
        if (celebrationTimerRef.current !== null) {
          window.clearTimeout(celebrationTimerRef.current);
        }
        setCelebration({
          key: action.payload.sessionId,
          productId: action.payload.productId,
          coins: action.payload.rewardCoin,
        });
        celebrationTimerRef.current = window.setTimeout(() => {
          celebrationTimerRef.current = null;
          setCelebration(null);
        }, CELEBRATION_DURATION_MS);
      } else if (
        completeSwipeProductView.rejected.match(action) &&
        resolveEarnMediaErrorCode(action.payload) === 'VIEW_SESSION_EXPIRED'
      ) {
        dispatch(resetSwipeSession());
      }
      return;
    }

    showTransientHint(
      resolveGiftMascotTapHint({
        isRewarded: isActiveRewarded,
        isCapReached,
        remainingSeconds,
      }),
    );
  };

  const handleToggleWishlist = (productId: number) => {
    progress.markInteraction();
    setWishlistedIds((current) =>
      current.includes(productId)
        ? current.filter((item) => item !== productId)
        : [...current, productId],
    );
  };

  const errorHint = resolveGiftSwipeErrorHint(swipe);
  const pauseHint = isPausedNow ? resolveGiftPauseHint(progress.pauseReason) : null;
  const hudText = resolveGiftSwipeHudText({
    isCapReached,
    rewardCoin: swipe.rewardCoin,
    remainingSeconds,
    rewardedTodayCount: swipe.rewardedTodayCount,
    dailyRewardCap: swipe.dailyRewardCap,
  });
  const capRewardedIds = isCapReached ? swipe.products.map((item) => item.productId) : [];

  return (
    <Modal isOpen onClose={props.onClose} size="media" surface="navy">
      <div className="relative h-full w-full bg-gm-ink select-none">
        {isPolicyDisabled ? (
          <GiftSwipePolicyPausedState />
        ) : (
          <>
            {isOrderReady && activeProduct && (
              <GiftMatchMascotReward
                ringProgress={ringProgress}
                isAnimatingProgress={isCountingNow}
                isPaused={isPausedNow}
                progressStepMs={SWIPE_TICK_MS}
                coinReward={swipe.rewardCoin}
                watchingAriaLabel="Tiến độ lướt quà nhận xu"
                eligibleToClaim={isEligibleNow}
                isRewarded={isActiveRewarded}
                isClaiming={swipe.completeStatus === 'loading'}
                celebrationKey={celebration?.key ?? null}
                celebrationCoins={celebration?.coins ?? null}
                transientHint={tapHint ?? errorHint ?? pauseHint ?? hudText}
                onPressMascot={() => {
                  void handlePressMascot();
                }}
              />
            )}

            {!isOrderReady || swipe.products.length === 0 ? (
              <GiftSwipeEmptyOrLoadingState
                swipe={swipe}
                isPreparingOrder={!isOrderReady && swipe.products.length > 0}
                onReload={() => {
                  void dispatch(fetchSwipeProducts({ page: 1, shuffle: true, modalSessionId }));
                }}
              />
            ) : (
              <GiftSwipeFeedTrack
                products={swipe.products}
                activeIndex={activeIndex}
                dragOffsetY={gestures.dragOffsetY}
                isDragging={gestures.isDragging}
                isActiveTracking={isCountingNow || isEligibleNow}
                rewardedProductIds={capRewardedIds}
                wishlistedIds={wishlistedIds}
                onToggleWishlist={handleToggleWishlist}
                onPointerDown={gestures.handlePointerDown}
                onPointerMove={gestures.handlePointerMove}
                onPointerEnd={gestures.handlePointerEnd}
                onWheel={gestures.handleWheel}
              />
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

/**
 * Coordinates the TikTok/Reels-style vertical Gift Swipe modal mounted on `/vi-xu?modal=swipe`.
 * Stops active sessions upon close and syncs wallet overview when coins were claimed.
 *
 * @param props - Visibility flag and close callback.
 * @returns Connected `GiftSwipeModal` when open, or `null` when closed.
 */
export const GiftSwipeModal = (props: { isOpen: boolean; onClose: () => void }) => {
  const dispatch = useAppDispatch();
  const searchParams: { get: (name: string) => string | null } | null = useSearchParams();
  const hasClaimedInSessionRef = useRef(false);

  const deepLinkProductId = parseProductIdParam(searchParams?.get('productId') ?? null);

  useEffect(() => {
    if (props.isOpen) {
      return;
    }

    dispatch(resetSwipeSession());
    dispatch(clearSwipeModalSession());
    dispatch(clearSwipeFeedback());
    if (hasClaimedInSessionRef.current) {
      hasClaimedInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }
  }, [props.isOpen, dispatch]);

  if (!props.isOpen) {
    return null;
  }

  const handleClose = () => {
    dispatch(resetSwipeSession());
    dispatch(clearSwipeModalSession());
    dispatch(clearSwipeFeedback());
    if (hasClaimedInSessionRef.current) {
      hasClaimedInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }
    props.onClose();
  };

  return (
    <OpenGiftSwipeModal
      deepLinkProductId={deepLinkProductId}
      onClose={handleClose}
      onClaimSucceeded={() => {
        hasClaimedInSessionRef.current = true;
      }}
    />
  );
};
