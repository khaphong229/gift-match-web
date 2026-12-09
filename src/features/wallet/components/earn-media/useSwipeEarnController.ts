'use client';

/**
 * Shared timer, claim, and HUD helpers for the swipe-to-earn product flow (`GiftSwipeModal` and
 * `GiftSwipeFloatingTracker`), backed by Redux `state.earnMedia.swipe.timer` so countdown progress
 * survives navigation to product detail pages.
 */

import { useEffect, useRef, useState } from 'react';
import {
  advanceSwipeTimerTick,
  clearSwipeFeedback,
  completeSwipeProductView,
  resetSwipeSession,
  resumeSwipeTimerFromIdle,
  setSwipeTimerVisibility,
  syncSwipeTimerSession,
} from '@/features/wallet/slices/earnMediaSlice';
import type {
  EarnMediaErrorCode,
  SwipeEarnState,
  SwipePauseReason,
} from '@/features/wallet/types/earnMedia.types';
import {
  computeMascotRingProgress,
  resolveEarnMediaErrorCode,
} from '@/features/wallet/types/earnMedia.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

export const SWIPE_TICK_MS = 1000;
const GIFT_IDLE_THRESHOLD_MS = 6000;
const CELEBRATION_DURATION_MS = 1600;
const HINT_DURATION_MS = 2400;

const INTERACTION_EVENTS = [
  'pointermove',
  'pointerdown',
  'touchstart',
  'touchmove',
  'wheel',
  'scroll',
  'keydown',
] as const;

export type ClaimCelebrationState = {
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
 * Checks whether the browser tab is both visible and focused.
 *
 * @returns `true` when document is visible and window is focused.
 */
const isPageVisibleAndFocused = (): boolean =>
  document.visibilityState === 'visible' &&
  (typeof document.hasFocus !== 'function' || document.hasFocus());

/**
 * Derives active product, matching server session, and reward/quota eligibility flags.
 *
 * @param swipe - Current swipe Redux sub-state.
 * @returns Active gift item, session ID, and derived reward eligibility flags.
 */
export const resolveSwipeEarnFlags = (swipe: SwipeEarnState) => {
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
 * Computes derived eligibility, counting/paused flags, and ring progress for the active gift.
 *
 * @param options - Active session ID, earn/reward flags, policy duration, and timer state.
 * @returns Derived progress flags, remaining seconds, and `[0, 1]` ring progress.
 */
export const resolveSwipeProgressStatus = (options: {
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
 * Resolves a short localized error hint for known `SVC-5` product-view error codes.
 *
 * @param swipe - Current swipe Redux sub-state.
 * @returns Short localized message, or `null` when no error is active.
 */
export const resolveGiftSwipeErrorHint = (swipe: SwipeEarnState): string | null => {
  const errorCode = swipe.completeErrorCode ?? swipe.startErrorCode;
  const fallbackMessage = swipe.completeError ?? swipe.startError;
  if (!errorCode && !fallbackMessage) {
    return null;
  }

  const messageByCode: Partial<Record<EarnMediaErrorCode, string>> = {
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
export const resolveGiftPauseHint = (pauseReason: SwipePauseReason): string | null => {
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
export const resolveGiftSwipeHudText = (options: {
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
 * Tracks active 1-second interaction progress for the current gift session in Redux without
 * auto-claiming. Preserves elapsed seconds across route navigation while pausing on idle or blur.
 *
 * @param options - Active session ID, timer gate flag, and policy minimum duration in seconds.
 * @returns Active seconds, pause reason, server-completion readiness flag, and interaction marker.
 */
export const useSwipeEarnProgress = (options: {
  sessionId: string | null;
  isTimerEnabled: boolean;
  minDurationSeconds: number;
}) => {
  const dispatch = useAppDispatch();
  const timer = useAppSelector((state) => state.earnMedia.swipe.timer);
  const lastInteractionRef = useRef(0);
  const pauseReasonRef = useRef<SwipePauseReason>(timer.pauseReason);
  const isTrackingActive = options.sessionId !== null && options.isTimerEnabled;

  useEffect(() => {
    pauseReasonRef.current = timer.pauseReason;
  }, [timer.pauseReason]);

  const markInteraction = () => {
    const nowMs = Date.now();
    lastInteractionRef.current = nowMs;
    dispatch(resumeSwipeTimerFromIdle(nowMs));
  };

  useEffect(() => {
    const onInteract = () => {
      const nowMs = Date.now();
      lastInteractionRef.current = nowMs;
      if (pauseReasonRef.current === 'idle') {
        dispatch(resumeSwipeTimerFromIdle(nowMs));
      }
    };

    const onVisibilityOrFocus = () => {
      const nowMs = Date.now();
      const visible = isPageVisibleAndFocused();
      if (visible) {
        lastInteractionRef.current = nowMs;
      }
      dispatch(setSwipeTimerVisibility({ visible, nowMs }));
    };

    if (isTrackingActive) {
      for (const eventName of INTERACTION_EVENTS) {
        window.addEventListener(eventName, onInteract, { capture: true, passive: true });
      }
      window.addEventListener('blur', onVisibilityOrFocus);
      window.addEventListener('focus', onVisibilityOrFocus);
      document.addEventListener('visibilitychange', onVisibilityOrFocus);
    }

    return () => {
      if (!isTrackingActive) {
        return;
      }
      for (const eventName of INTERACTION_EVENTS) {
        window.removeEventListener(eventName, onInteract, { capture: true });
      }
      window.removeEventListener('blur', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
    };
  }, [dispatch, isTrackingActive]);

  useEffect(() => {
    const { sessionId } = options;
    let intervalId: number | null = null;

    if (sessionId && options.isTimerEnabled) {
      const nowMs = Date.now();
      lastInteractionRef.current = nowMs;
      dispatch(syncSwipeTimerSession({ sessionId, nowMs }));

      intervalId = window.setInterval(() => {
        dispatch(
          advanceSwipeTimerTick({
            sessionId,
            minDurationSeconds: options.minDurationSeconds,
            isDocumentVisible: isPageVisibleAndFocused(),
            nowMs: Date.now(),
            lastInteractionAtMs: lastInteractionRef.current,
            idleThresholdMs: GIFT_IDLE_THRESHOLD_MS,
          }),
        );
      }, SWIPE_TICK_MS);
    }

    return () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [dispatch, options.sessionId, options.isTimerEnabled, options.minDurationSeconds]);

  const isCurrent = timer.sessionId !== null && timer.sessionId === options.sessionId;

  return {
    activeSeconds: isCurrent ? timer.activeSeconds : 0,
    pauseReason: isCurrent ? timer.pauseReason : null,
    canComplete: isCurrent ? timer.canComplete : false,
    markInteraction,
  };
};

/**
 * Coordinates mascot reward claiming, transient tap hints, and flying-coin celebrations for
 * both `GiftSwipeModal` and `GiftSwipeFloatingTracker`.
 *
 * @returns Transient hint, celebration snapshot, clear helper, and mascot press handler.
 */
export const useSwipeMascotClaim = () => {
  const dispatch = useAppDispatch();
  const [tapHint, setTapHint] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<ClaimCelebrationState | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);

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

  const clearTapHint = () => {
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setTapHint(null);
  };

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

  const handlePressMascot = async (options: {
    sessionId: string | null;
    isEligibleNow: boolean;
    isActiveRewarded: boolean;
    isCapReached: boolean;
    remainingSeconds: number;
    onInteraction: () => void;
    onClaimSucceeded?: () => void;
  }) => {
    options.onInteraction();
    dispatch(clearSwipeFeedback());

    if (options.isEligibleNow && options.sessionId) {
      const action = await dispatch(
        completeSwipeProductView({
          sessionId: options.sessionId,
          idempotencyKey: buildCompleteIdempotencyKey(options.sessionId),
        }),
      );
      if (
        action.meta.requestStatus === 'fulfilled' &&
        completeSwipeProductView.fulfilled.match(action)
      ) {
        options.onClaimSucceeded?.();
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
        isRewarded: options.isActiveRewarded,
        isCapReached: options.isCapReached,
        remainingSeconds: options.remainingSeconds,
      }),
    );
  };

  return {
    tapHint,
    celebration,
    clearTapHint,
    handlePressMascot,
  };
};
