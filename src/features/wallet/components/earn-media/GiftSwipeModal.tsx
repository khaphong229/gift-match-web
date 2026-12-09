'use client';

/**
 * Modal Lướt Quà Nhận Xu theo phong cách TikTok/Reels (`GiftSwipeModal`) mở trực tiếp trên
 * `/vi-xu?modal=swipe` (khung dọc 9:16 căn giữa trên desktop, toàn màn hình trên mobile):
 * - Mỗi màn hình tập trung duy nhất 1 món quà tràn viền (`GiftSwipeCard`), vuốt dọc để chuyển quà.
 * - Nhấn vào bất kỳ món quà nào để mở trang chi tiết sản phẩm (`/kho-qua/[id]`) và giữ nguyên
 *   tiến trình đếm giờ nhận xu.
 * - Góc trên trái: linh vật GiftMatch (`GiftMatchMascotReward`) kèm vòng tiến độ tương tác tròn.
 * - Góc trên phải: nút `X` thoát modal và dừng phiên xem hiện tại ngay lập tức.
 * - Không tự cộng xu: người dùng nhấn trực tiếp vào linh vật sau khi đủ thời gian tương tác hợp lệ.
 */

import { useRouter, useSearchParams } from 'next/navigation';
import type * as React from 'react';
import { useEffect, useReducer, useRef, useState } from 'react';
import { GigiMascot } from '@/components/icons';
import { Button, Modal } from '@/components/ui';
import {
  applyShuffledSwipeProducts,
  clearSwipeFeedback,
  clearSwipeModalSession,
  fetchSwipeProducts,
  preserveSwipeForProductDetail,
  resetSwipeSession,
  selectSwipeProduct,
  setSwipeModalOpen,
  startSwipeProductView,
} from '@/features/wallet/slices/earnMediaSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type { SwipeCatalogProduct, SwipeEarnState } from '@/features/wallet/types/earnMedia.types';
import {
  dedupeSwipeProducts,
  fisherYatesShuffle,
} from '@/features/wallet/utils/fisherYatesShuffle';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { GiftMatchMascotReward } from './GiftMatchMascotReward';
import { GiftSwipeCard } from './GiftSwipeCard';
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
 * Renders the paused notice shown when the product-view reward policy is disabled by admin.
 *
 * @returns Centered paused state inside the dark 9:16 modal frame.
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

/**
 * Renders loading or empty states centered inside the dark 9:16 modal frame.
 *
 * @param props - Swipe sub-state, preparation flag, and reload handler.
 * @returns Centered loading or empty state view.
 */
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
  onOpenDetail: (productId: number) => void;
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
            onOpenDetail={props.onOpenDetail}
          />
        );
      })}
    </div>
  </div>
);

/**
 * Resolves the initial modal session identifier, reusing the active session when returning
 * from a product detail page so the shuffled deck and timer stay intact.
 *
 * @param swipe - Current swipe Redux sub-state.
 * @returns Session ID and resume flag.
 */
const resolveInitialSwipeSession = (swipe: SwipeEarnState) => {
  if (
    swipe.preservedForDetail &&
    swipe.activeModalSessionId !== null &&
    swipe.products.length > 0
  ) {
    return {
      modalSessionId: swipe.activeModalSessionId,
      isResuming: true,
    };
  }
  return {
    modalSessionId: createSwipeModalSessionId(),
    isResuming: false,
  };
};

/**
 * Synchronizes the swipe product deck, optional deep-link target, server view session,
 * and infinite pagination while `OpenGiftSwipeModal` is mounted.
 *
 * @param options - Active modal session metadata, deck state, and active product flags.
 */
const useSwipeModalDeckLifecycle = (options: {
  modalSessionId: number;
  isResuming: boolean;
  isOrderReady: boolean;
  deepLinkProductId: number | null;
  activeIndex: number;
  activeProductId: number | null;
  canEarn: boolean;
  sessionId: string | null;
  swipe: SwipeEarnState;
}) => {
  const dispatch = useAppDispatch();
  const initialRefValue = options.isResuming ? options.modalSessionId : null;
  const initializedSessionRef = useRef<number | null>(initialRefValue);
  const requestedFetchSessionRef = useRef<number | null>(initialRefValue);
  const appliedDeepLinkSessionRef = useRef<number | null>(initialRefValue);

  useEffect(() => {
    dispatch(setSwipeModalOpen(true));
    return () => {
      dispatch(setSwipeModalOpen(false));
    };
  }, [dispatch]);

  useEffect(() => {
    if (options.isOrderReady || initializedSessionRef.current === options.modalSessionId) {
      return;
    }

    if (options.swipe.products.length > 0) {
      initializedSessionRef.current = options.modalSessionId;
      dispatch(clearSwipeFeedback());
      dispatch(
        applyShuffledSwipeProducts({
          products: fisherYatesShuffle(dedupeSwipeProducts(options.swipe.products)),
          modalSessionId: options.modalSessionId,
        }),
      );
      return;
    }

    if (
      options.swipe.productsStatus !== 'loading' &&
      requestedFetchSessionRef.current !== options.modalSessionId
    ) {
      requestedFetchSessionRef.current = options.modalSessionId;
      dispatch(clearSwipeFeedback());
      void dispatch(
        fetchSwipeProducts({ page: 1, shuffle: true, modalSessionId: options.modalSessionId }),
      );
    }
  }, [
    dispatch,
    options.isOrderReady,
    options.modalSessionId,
    options.swipe.products,
    options.swipe.productsStatus,
  ]);

  useEffect(() => {
    if (
      !options.isOrderReady ||
      options.deepLinkProductId === null ||
      appliedDeepLinkSessionRef.current === options.modalSessionId
    ) {
      return;
    }

    appliedDeepLinkSessionRef.current = options.modalSessionId;
    if (options.swipe.products.some((item) => item.productId === options.deepLinkProductId)) {
      dispatch(selectSwipeProduct(options.deepLinkProductId));
    }
  }, [
    dispatch,
    options.deepLinkProductId,
    options.isOrderReady,
    options.modalSessionId,
    options.swipe.products,
  ]);

  useEffect(() => {
    if (
      !options.isOrderReady ||
      options.activeProductId === null ||
      !options.canEarn ||
      options.sessionId !== null ||
      options.swipe.startStatus !== 'idle'
    ) {
      return;
    }

    void dispatch(startSwipeProductView({ productId: options.activeProductId }));
  }, [
    dispatch,
    options.activeProductId,
    options.canEarn,
    options.isOrderReady,
    options.sessionId,
    options.swipe.startStatus,
  ]);

  useEffect(() => {
    if (
      options.isOrderReady &&
      options.swipe.products.length > 0 &&
      options.activeIndex >= options.swipe.products.length - 2 &&
      options.swipe.productsHasMore &&
      options.swipe.productsStatus !== 'loading'
    ) {
      void dispatch(
        fetchSwipeProducts({
          page: options.swipe.productsPage + 1,
          shuffle: true,
          modalSessionId: options.modalSessionId,
        }),
      );
    }
  }, [
    dispatch,
    options.activeIndex,
    options.isOrderReady,
    options.modalSessionId,
    options.swipe.products.length,
    options.swipe.productsHasMore,
    options.swipe.productsPage,
    options.swipe.productsStatus,
  ]);
};

/**
 * Computes the single highest-priority status pill text shown next to the swipe mascot.
 *
 * @param options - Tap hint, swipe state, pause state, and active turn countdown numbers.
 * @returns Localized status text for the mascot HUD.
 */
const resolveModalMascotHint = (options: {
  tapHint: string | null;
  swipe: SwipeEarnState;
  isPausedNow: boolean;
  pauseReason: 'hidden' | 'idle' | null;
  isCapReached: boolean;
  remainingSeconds: number;
}): string => {
  const errorHint = resolveGiftSwipeErrorHint(options.swipe);
  const pauseHint = options.isPausedNow ? resolveGiftPauseHint(options.pauseReason) : null;
  const hudText = resolveGiftSwipeHudText({
    isCapReached: options.isCapReached,
    rewardCoin: options.swipe.rewardCoin,
    remainingSeconds: options.remainingSeconds,
    rewardedTodayCount: options.swipe.rewardedTodayCount,
    dailyRewardCap: options.swipe.dailyRewardCap,
  });

  return options.tapHint ?? errorHint ?? pauseHint ?? hudText;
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
  const router = useRouter();
  const swipe = useAppSelector((state) => state.earnMedia.swipe);

  const [sessionBootstrap] = useReducer(
    (value: { modalSessionId: number; isResuming: boolean }) => value,
    swipe,
    resolveInitialSwipeSession,
  );
  const { modalSessionId } = sessionBootstrap;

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

  const progress = useSwipeEarnProgress({
    sessionId: isOrderReady ? sessionId : null,
    isTimerEnabled: isOrderReady && flags.isTimerEnabled,
    minDurationSeconds: swipe.minDurationSeconds,
  });
  const mascotClaim = useSwipeMascotClaim();

  useSwipeModalDeckLifecycle({
    modalSessionId,
    isResuming: sessionBootstrap.isResuming,
    isOrderReady,
    deepLinkProductId: props.deepLinkProductId,
    activeIndex,
    activeProductId: activeProduct?.productId ?? null,
    canEarn: flags.canEarn,
    sessionId,
    swipe,
  });

  const goToGiftIndex = (nextIndex: number) => {
    if (!isOrderReady) {
      return;
    }
    const clamped = Math.min(swipe.products.length - 1, Math.max(0, nextIndex));
    const target = swipe.products[clamped];
    if (!target || target.productId === activeProduct?.productId) {
      return;
    }

    mascotClaim.clearTapHint();
    dispatch(selectSwipeProduct(target.productId));
  };

  const handleOpenProductDetail = (productId: number) => {
    if (!isOrderReady) {
      return;
    }

    progress.markInteraction();
    dispatch(selectSwipeProduct(productId));
    dispatch(preserveSwipeForProductDetail());
    router.push(`/kho-qua/${productId}`);
  };

  const gestures = useVerticalFeedGestures({
    activeIndex,
    totalItems: swipe.products.length,
    onSelectIndex: goToGiftIndex,
    onTap: () => {
      if (isOrderReady && activeProduct) {
        handleOpenProductDetail(activeProduct.productId);
        return;
      }
      progress.markInteraction();
    },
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

  const handleToggleWishlist = (productId: number) => {
    progress.markInteraction();
    setWishlistedIds((current) =>
      current.includes(productId)
        ? current.filter((item) => item !== productId)
        : [...current, productId],
    );
  };

  const mascotTransientHint = resolveModalMascotHint({
    tapHint: mascotClaim.tapHint,
    swipe,
    isPausedNow,
    pauseReason: progress.pauseReason,
    isCapReached,
    remainingSeconds,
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
                celebrationKey={mascotClaim.celebration?.key ?? null}
                celebrationCoins={mascotClaim.celebration?.coins ?? null}
                transientHint={mascotTransientHint}
                onPressMascot={() => {
                  if (!isOrderReady || !activeProduct) {
                    return;
                  }
                  void mascotClaim.handlePressMascot({
                    sessionId,
                    isEligibleNow,
                    isActiveRewarded,
                    isCapReached,
                    remainingSeconds,
                    onInteraction: progress.markInteraction,
                    onClaimSucceeded: props.onClaimSucceeded,
                  });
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
                onOpenDetail={handleOpenProductDetail}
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
 * Preserves active sessions when navigating into a product detail page and stops active sessions
 * upon explicit modal close, syncing wallet overview when coins were claimed.
 *
 * @param props - Visibility flag and close callback.
 * @returns Connected `GiftSwipeModal` when open, or `null` when closed.
 */
export const GiftSwipeModal = (props: { isOpen: boolean; onClose: () => void }) => {
  const dispatch = useAppDispatch();
  const searchParams: { get: (name: string) => string | null } | null = useSearchParams();
  const preservedForDetail = useAppSelector((state) => state.earnMedia.swipe.preservedForDetail);
  const hasClaimedInSessionRef = useRef(false);
  const wasOpenRef = useRef(props.isOpen);

  const deepLinkProductId = parseProductIdParam(searchParams?.get('productId') ?? null);

  useEffect(() => {
    if (props.isOpen) {
      wasOpenRef.current = true;
      return;
    }

    if (!wasOpenRef.current || preservedForDetail) {
      return;
    }

    wasOpenRef.current = false;
    dispatch(resetSwipeSession());
    dispatch(clearSwipeModalSession());
    dispatch(clearSwipeFeedback());
    if (hasClaimedInSessionRef.current) {
      hasClaimedInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }
  }, [props.isOpen, preservedForDetail, dispatch]);

  if (!props.isOpen) {
    return null;
  }

  const handleClose = () => {
    wasOpenRef.current = false;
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
