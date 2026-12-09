'use client';

/**
 * Thanh nổi giữ tiến trình đếm giờ Lướt Quà Nhận Xu (`GiftSwipeFloatingTracker`):
 * tự động hiển thị ở góc dưới bên phải khi người dùng nhấn vào sản phẩm từ `GiftSwipeModal`
 * để xem chi tiết (`/kho-qua/[id]`), giúp bộ đếm giây tiếp tục chạy liền mạch, cho phép
 * chạm nhận xu trực tiếp hoặc quay lại đúng vị trí đang lướt.
 */

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppIcon, ChevronRightIcon, CloseIcon } from '@/components/icons';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import {
  clearSwipeFeedback,
  clearSwipeModalSession,
  resetSwipeSession,
  startSwipeProductView,
} from '@/features/wallet/slices/earnMediaSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { GiftMatchMascotReward } from './GiftMatchMascotReward';
import {
  resolveGiftPauseHint,
  resolveGiftSwipeErrorHint,
  resolveGiftSwipeHudText,
  resolveSwipeEarnFlags,
  resolveSwipeProgressStatus,
  SWIPE_TICK_MS,
  useSwipeEarnProgress,
  useSwipeMascotClaim,
} from './useSwipeEarnController';

/**
 * Renders the active floating Gift Swipe timer pill while the user browses product detail pages.
 *
 * @returns Floating dark-glass progress HUD with direct claim, return-to-swipe, and dismiss controls.
 */
const ActiveGiftSwipeFloatingTracker = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const swipe = useAppSelector((state) => state.earnMedia.swipe);
  const flags = resolveSwipeEarnFlags(swipe);
  const { sessionId, isActiveRewarded, isCapReached } = flags;
  const sessionProductId =
    flags.activeProduct?.productId ??
    swipe.selectedProductId ??
    swipe.products[0]?.productId ??
    null;

  const progress = useSwipeEarnProgress({
    sessionId,
    isTimerEnabled: flags.isTimerEnabled,
    minDurationSeconds: swipe.minDurationSeconds,
  });
  const mascotClaim = useSwipeMascotClaim();

  useEffect(() => {
    if (
      !flags.canEarn ||
      sessionId !== null ||
      swipe.startStatus !== 'idle' ||
      sessionProductId === null
    ) {
      return;
    }

    void dispatch(startSwipeProductView({ productId: sessionProductId }));
  }, [dispatch, flags.canEarn, sessionId, sessionProductId, swipe.startStatus]);

  const status = resolveSwipeProgressStatus({
    sessionId,
    canEarn: flags.canEarn,
    isActiveRewarded,
    minDurationSeconds: swipe.minDurationSeconds,
    activeSeconds: progress.activeSeconds,
    canComplete: progress.canComplete,
    pauseReason: progress.pauseReason,
  });
  const { isEligibleNow, isCountingNow, isPausedNow, remainingSeconds, ringProgress } = status;

  const errorHint = resolveGiftSwipeErrorHint(swipe);
  const pauseHint = isPausedNow ? resolveGiftPauseHint(progress.pauseReason) : null;
  const hudText = resolveGiftSwipeHudText({
    isCapReached,
    rewardCoin: swipe.rewardCoin,
    remainingSeconds,
    rewardedTodayCount: swipe.rewardedTodayCount,
    dailyRewardCap: swipe.dailyRewardCap,
  });
  const statusText = mascotClaim.tapHint ?? errorHint ?? pauseHint ?? hudText;
  const formattedCoins = formatCoinAmount(Math.max(0, swipe.rewardCoin));

  const triggerMascotClaim = () => {
    void mascotClaim.handlePressMascot({
      sessionId,
      isEligibleNow,
      isActiveRewarded,
      isCapReached,
      remainingSeconds,
      onInteraction: progress.markInteraction,
      onClaimSucceeded: () => {
        void dispatch(fetchWalletOverview());
      },
    });
  };

  const handleReturnToSwipe = () => {
    progress.markInteraction();
    router.push('/vi-xu?modal=swipe');
  };

  const handleDismiss = () => {
    dispatch(resetSwipeSession());
    dispatch(clearSwipeModalSession());
    dispatch(clearSwipeFeedback());
  };

  return (
    <aside
      aria-label="Tiến trình lướt quà nhận xu"
      className="fixed right-3 bottom-36 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-full border border-white/15 bg-gm-ink/95 py-2 pr-3 pl-2 text-white shadow-gm-modal backdrop-blur-md lg:right-6 lg:bottom-6"
    >
      <GiftMatchMascotReward
        layout="inline"
        hideStatusBadge
        ringProgress={ringProgress}
        isAnimatingProgress={isCountingNow}
        isPaused={isPausedNow}
        progressStepMs={SWIPE_TICK_MS}
        coinReward={swipe.rewardCoin}
        watchingAriaLabel="Tiến độ lướt quà nhận xu"
        eligibleToClaim={isEligibleNow}
        isRewarded={isActiveRewarded}
        isClaiming={swipe.completeStatus === 'loading'}
        celebrationKey={mascotClaim.celebration?.key ?? null}
        celebrationCoins={mascotClaim.celebration?.coins ?? null}
        transientHint={statusText}
        onPressMascot={triggerMascotClaim}
      />

      <div className="flex min-w-0 flex-col items-start">
        {isEligibleNow && !isActiveRewarded && mascotClaim.celebration === null ? (
          <button
            type="button"
            disabled={swipe.completeStatus === 'loading'}
            onClick={triggerMascotClaim}
            className="inline-flex animate-gm-mascot-ready cursor-pointer items-center gap-1 rounded-full border border-gm-coin bg-gm-coin/15 px-2.5 py-0.5 text-xs font-semibold text-gm-coin transition-transform active:scale-95 disabled:cursor-wait motion-reduce:animate-none"
          >
            <AppIcon name="sparkle" size={12} />
            <span>{`+${formattedCoins} xu · Chạm nhận`}</span>
          </button>
        ) : (
          <p className="max-w-52 truncate text-xs font-semibold text-white/95">{statusText}</p>
        )}

        <button
          type="button"
          onClick={handleReturnToSwipe}
          className="mt-0.5 inline-flex cursor-pointer items-center gap-0.5 text-[11px] font-semibold text-gm-coin transition-colors hover:text-white"
        >
          <span>Quay lại Lướt quà</span>
          <ChevronRightIcon size={12} />
        </button>
      </div>

      <button
        type="button"
        aria-label="Dừng đếm giờ lướt quà"
        onClick={handleDismiss}
        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
      >
        <CloseIcon size={14} />
      </button>
    </aside>
  );
};

/**
 * Mounts the floating Gift Swipe countdown tracker whenever a swipe session is preserved
 * across navigation to a product detail page and `GiftSwipeModal` is not currently open.
 *
 * @returns Floating countdown widget when preserved, or `null` otherwise.
 */
export const GiftSwipeFloatingTracker = () => {
  const shouldShow = useAppSelector(
    (state) =>
      state.earnMedia.swipe.preservedForDetail &&
      state.earnMedia.swipe.activeModalSessionId !== null &&
      !state.earnMedia.swipe.isModalOpen,
  );

  if (!shouldShow) {
    return null;
  }

  return <ActiveGiftSwipeFloatingTracker />;
};
