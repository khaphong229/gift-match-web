'use client';

/**
 * Popup Lướt Quà Nhận Xu (`SwipeProductCoinModal`) mở toàn màn hình trên `/vi-xu?modal=swipe`.
 * Đồng hồ chỉ đếm khi tab hiển thị và người dùng đang tương tác (≤ 5 giây không thao tác);
 * khi đủ `minDurationSeconds`, client chỉ gửi `sessionId` + `Idempotency-Key` để server tự đo thời lượng.
 */

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { GigiMascot } from '@/components/icons';
import { Button, CoinBadge, EmptyState, InlineAlert, Modal, ProductCard } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import {
  clearSwipeFeedback,
  completeSwipeProductView,
  fetchSwipeProducts,
  resetSwipeSession,
  selectSwipeProduct,
  startSwipeProductView,
} from '@/features/wallet/slices/earnMediaSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  CompleteProductViewResponseDto,
  EarnMediaErrorCode,
  SwipeCatalogProduct,
  SwipeEarnState,
  SwipePauseReason,
} from '@/features/wallet/types/earnMedia.types';
import { computeSwipeTickDecision } from '@/features/wallet/types/earnMedia.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import type { SwipeBannerStatus } from './SwipeStickyTimerBanner';
import { SwipeStickyTimerBanner } from './SwipeStickyTimerBanner';

const TICK_INTERVAL_MS = 1000;
const INTERACTION_EVENTS = [
  'scroll',
  'wheel',
  'pointermove',
  'pointerdown',
  'touchmove',
  'keydown',
] as const;

type PriceFilter = 'all' | 'under-200k' | '200k-500k' | 'over-500k';

/**
 * Builds the stable idempotency key for completing a product view session.
 *
 * @param sessionId - Server session identifier.
 * @returns Idempotency key reused across retries of the same session.
 */
const buildCompleteIdempotencyKey = (sessionId: string) => `product-view-${sessionId}`;

/**
 * Checks whether a product matches the active price filter.
 *
 * @param product - Product to test.
 * @param filter - Active price filter.
 * @returns `true` when the product price falls inside the filter range.
 */
const matchesPriceFilter = (product: SwipeCatalogProduct, filter: PriceFilter): boolean => {
  if (filter === 'under-200k') {
    return product.price < 200_000;
  }
  if (filter === '200k-500k') {
    return product.price >= 200_000 && product.price <= 500_000;
  }
  if (filter === 'over-500k') {
    return product.price > 500_000;
  }
  return true;
};

/**
 * Parses the optional `productId` deep-link query parameter.
 *
 * @param raw - Raw query value.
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
 * Drives the 1-second interaction timer for the active swipe session and auto-completes the
 * session once both active and wall-clock seconds reach `minDurationSeconds`.
 *
 * @param options - Modal visibility, active session ID, timer gate, and policy duration.
 * @returns Active seconds and pause reason for the current session.
 */
const useSwipeInteractionTimer = (options: {
  isOpen: boolean;
  sessionId: string | null;
  isTimerEnabled: boolean;
  minDurationSeconds: number;
}) => {
  const dispatch = useAppDispatch();
  const lastInteractionRef = useRef(0);
  const trackerRef = useRef({
    sessionId: '',
    startedAtMs: 0,
    activeSeconds: 0,
    completeRequested: false,
  });
  const [tick, setTick] = useState<{
    sessionId: string | null;
    activeSeconds: number;
    pauseReason: SwipePauseReason;
  }>({ sessionId: null, activeSeconds: 0, pauseReason: null });

  useEffect(() => {
    const markInteraction = () => {
      lastInteractionRef.current = Date.now();
    };

    // Cuộn diễn ra bên trong vùng nội dung Modal nên phải bắt ở pha capture
    if (options.isOpen) {
      for (const eventName of INTERACTION_EVENTS) {
        window.addEventListener(eventName, markInteraction, { capture: true, passive: true });
      }
    }

    return () => {
      for (const eventName of INTERACTION_EVENTS) {
        window.removeEventListener(eventName, markInteraction, { capture: true });
      }
    };
  }, [options.isOpen]);

  useEffect(() => {
    const { sessionId } = options;
    let intervalId: number | null = null;

    if (options.isOpen && sessionId && options.isTimerEnabled) {
      if (trackerRef.current.sessionId !== sessionId) {
        const nowMs = Date.now();
        trackerRef.current = {
          sessionId,
          startedAtMs: nowMs,
          activeSeconds: 0,
          completeRequested: false,
        };
        lastInteractionRef.current = nowMs;
      }

      intervalId = window.setInterval(() => {
        const tracker = trackerRef.current;
        const decision = computeSwipeTickDecision({
          activeSeconds: tracker.activeSeconds,
          minDurationSeconds: options.minDurationSeconds,
          isDocumentVisible: document.visibilityState === 'visible',
          nowMs: Date.now(),
          lastInteractionAtMs: lastInteractionRef.current,
          sessionStartedAtMs: tracker.startedAtMs,
        });

        tracker.activeSeconds = decision.nextActiveSeconds;
        setTick({
          sessionId,
          activeSeconds: decision.nextActiveSeconds,
          pauseReason: decision.pauseReason,
        });

        if (decision.canCompleteOnServer && !tracker.completeRequested) {
          tracker.completeRequested = true;
          void dispatch(
            completeSwipeProductView({
              sessionId,
              idempotencyKey: buildCompleteIdempotencyKey(sessionId),
            }),
          );
        }
      }, TICK_INTERVAL_MS);
    }

    return () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [
    options.isOpen,
    options.sessionId,
    options.isTimerEnabled,
    options.minDurationSeconds,
    dispatch,
  ]);

  const isCurrent = tick.sessionId !== null && tick.sessionId === options.sessionId;

  return {
    activeSeconds: isCurrent ? tick.activeSeconds : 0,
    pauseReason: isCurrent ? tick.pauseReason : null,
  };
};

/**
 * Resolves the banner status from session, reward, and timer flags.
 *
 * @param options - Derived swipe flags for the selected product.
 * @returns Banner status to render.
 */
const resolveBannerStatus = (options: {
  isJustRewarded: boolean;
  isCapReached: boolean;
  isSelectedRewarded: boolean;
  isCompleting: boolean;
  isStarting: boolean;
  hasSession: boolean;
  pauseReason: SwipePauseReason;
}): SwipeBannerStatus => {
  if (options.isJustRewarded) {
    return 'rewarded';
  }
  if (options.isCapReached) {
    return 'cap-reached';
  }
  if (options.isSelectedRewarded) {
    return 'already-rewarded';
  }
  if (options.isCompleting) {
    return 'completing';
  }
  if (options.isStarting) {
    return 'loading';
  }
  if (!options.hasSession) {
    return 'pick';
  }
  if (options.pauseReason === 'hidden') {
    return 'paused-hidden';
  }
  if (options.pauseReason === 'idle') {
    return 'paused-idle';
  }
  return 'counting';
};

/**
 * Builds the filter chip class list for active or inactive state.
 *
 * @param isActive - Whether the chip is selected.
 * @returns Tailwind class string.
 */
const chipClass = (isActive: boolean) =>
  `inline-flex h-9.5 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap transition-colors ${
    isActive
      ? 'border-transparent bg-[#0E7C6B] text-white'
      : 'border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
  }`;

/**
 * Derives selection, reward, and timer gate flags for the selected swipe product.
 *
 * @param swipe - Current swipe sub-state.
 * @returns Selected product flags and the active session ID.
 */
const resolveSwipeSelectionFlags = (swipe: SwipeEarnState) => {
  const { selectedProductId, session, completeStatus, lastCompleted } = swipe;
  const isSelectedRewarded =
    selectedProductId !== null && swipe.rewardedProductIds.includes(selectedProductId);
  const isCapReached = swipe.dailyRewardCap > 0 && swipe.remainingDailyRewards <= 0;
  const sessionId = session && session.productId === selectedProductId ? session.sessionId : null;
  const isJustRewarded =
    completeStatus === 'succeeded' && lastCompleted?.productId === selectedProductId;
  const isTimerEnabled =
    !isSelectedRewarded &&
    !isCapReached &&
    completeStatus !== 'loading' &&
    completeStatus !== 'succeeded';

  return {
    selectedProductId,
    isSelectedRewarded,
    isCapReached,
    sessionId,
    isJustRewarded,
    isTimerEnabled,
  };
};

/**
 * Renders localized error banners mapped from swipe `SVC-5` error codes.
 *
 * @param props - Error code/message plus retry, restart, and dismiss handlers.
 * @returns `InlineAlert`, or `null` when no error is active.
 */
const SwipeErrorBanner = (props: {
  errorCode: EarnMediaErrorCode | null;
  errorMessage: string | null;
  onRetryComplete: () => void;
  onRestart: () => void;
  onDismiss: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (!props.errorCode && !props.errorMessage) {
    return null;
  }

  if (props.errorCode === 'VIEW_DURATION_TOO_SHORT') {
    return (
      <InlineAlert
        variant="warning"
        title={t('swipe_err_title')}
        message={t('swipe_err_too_short')}
        actionLabel={t('swipe_retry_complete_action')}
        onActionClick={props.onRetryComplete}
        onClose={props.onDismiss}
      />
    );
  }

  if (props.errorCode === 'VIEW_SESSION_EXPIRED') {
    return (
      <InlineAlert
        variant="warning"
        title={t('swipe_err_title')}
        message={t('swipe_err_expired')}
        actionLabel={t('swipe_restart_action')}
        onActionClick={props.onRestart}
        onClose={props.onDismiss}
      />
    );
  }

  if (props.errorCode === 'VIEW_ALREADY_REWARDED') {
    return (
      <InlineAlert
        variant="info"
        title={t('swipe_err_title')}
        message={t('swipe_err_already_rewarded')}
        onClose={props.onDismiss}
      />
    );
  }

  if (props.errorCode === 'DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED') {
    return (
      <InlineAlert
        variant="warning"
        title={t('swipe_err_title')}
        message={t('swipe_err_quota_exceeded')}
        onClose={props.onDismiss}
      />
    );
  }

  return (
    <InlineAlert
      variant="error"
      title={t('swipe_err_title')}
      message={props.errorMessage ?? t('swipe_err_title')}
      actionLabel={t('swipe_retry_complete_action')}
      onActionClick={props.onRetryComplete}
      onClose={props.onDismiss}
    />
  );
};

/**
 * Renders the celebration card shown after the server credits a product view reward.
 *
 * @param props - Completed reward payload.
 * @returns Reward summary card with `GigiMascot`.
 */
const SwipeRewardCard = (props: { result: CompleteProductViewResponseDto }) => {
  const t = useTranslations('Wallet');

  return (
    <div className="flex items-center gap-4 rounded-[22px] border border-[#DAD6CE] bg-[#E8F4EC] p-4">
      <GigiMascot variant="coin" size={64} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <span className="text-[11px] font-extrabold tracking-widest text-[#0E7C6B] uppercase">
          {t('swipe_success_eyebrow')}
        </span>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <CoinBadge amount={props.result.rewardCoin} size="sm" showPlus />
        </div>
        <p className="mt-1 text-xs font-semibold text-[#5B6170]">
          {t('swipe_success_desc', {
            balance: formatCoinAmount(props.result.balanceAfter),
            remaining: props.result.remainingDailyRewards,
          })}
        </p>
      </div>
    </div>
  );
};

/**
 * Renders the price and category filter chips above the product grid.
 *
 * @param props - Active filters, available categories, and change handlers.
 * @returns Chip row.
 */
const SwipeFilterChips = (props: {
  priceFilter: PriceFilter;
  categories: readonly string[];
  categoryFilter: string | null;
  onChangePrice: (filter: PriceFilter) => void;
  onChangeCategory: (category: string | null) => void;
}) => {
  const t = useTranslations('Wallet');
  const priceOptions: { id: PriceFilter; label: string }[] = [
    { id: 'all', label: t('swipe_filter_all') },
    { id: 'under-200k', label: t('swipe_filter_under_200k') },
    { id: '200k-500k', label: t('swipe_filter_200k_500k') },
    { id: 'over-500k', label: t('swipe_filter_over_500k') },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {priceOptions.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={props.priceFilter === option.id}
          onClick={() => {
            props.onChangePrice(option.id);
          }}
          className={chipClass(props.priceFilter === option.id)}
        >
          {option.label}
        </button>
      ))}

      {props.categories.map((category) => (
        <button
          key={category}
          type="button"
          aria-pressed={props.categoryFilter === category}
          onClick={() => {
            props.onChangeCategory(props.categoryFilter === category ? null : category);
          }}
          className={chipClass(props.categoryFilter === category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
};

/**
 * Renders the product grid reusing `ProductCard`; clicking a card focuses the timer on it
 * instead of navigating away from the modal.
 *
 * @param props - Visible products, selection/reward state, wishlist state, and handlers.
 * @returns Responsive product grid.
 */
const SwipeProductGrid = (props: {
  products: readonly SwipeCatalogProduct[];
  selectedProductId: number | null;
  rewardedProductIds: readonly number[];
  wishlistedIds: readonly string[];
  onSelect: (productId: number) => void;
  onToggleWishlist: (id: string) => void;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {props.products.map((product, index) => {
        const isSelected = product.productId === props.selectedProductId;
        const isRewarded = props.rewardedProductIds.includes(product.productId);
        let badgeLabel: string | undefined;
        if (isRewarded) {
          badgeLabel = t('swipe_badge_rewarded');
        } else if (isSelected) {
          badgeLabel = t('swipe_badge_tracking');
        }

        return (
          <div
            key={product.productId}
            onClickCapture={(event) => {
              // Chặn điều hướng của liên kết trong ProductCard để giữ người dùng trong Modal
              if (event.target instanceof Element && event.target.closest('a')) {
                event.preventDefault();
                props.onSelect(product.productId);
              }
            }}
            className={`rounded-[26px] transition-shadow ${
              isSelected ? 'ring-2 ring-[#F2B544] ring-offset-2 ring-offset-white' : ''
            }`}
          >
            <ProductCard
              id={String(product.productId)}
              title={product.title}
              price={product.price}
              originalPrice={product.originalPrice}
              imageUrl={product.imageUrl}
              discountPercent={product.discountPercent}
              matchScore={product.matchScore}
              meaningQuote={product.meaningQuote}
              merchantName={product.merchantName}
              badgeLabel={badgeLabel}
              isWishlisted={props.wishlistedIds.includes(String(product.productId))}
              onToggleWishlist={props.onToggleWishlist}
              href={`/vi-xu?modal=swipe&productId=${product.productId}`}
              bgIndex={index}
              className="h-full"
            />
          </div>
        );
      })}
    </div>
  );
};

/**
 * Coordinates the fullscreen swipe-to-earn modal mounted on `/vi-xu?modal=swipe`.
 *
 * @param props - Visibility flag, current available coin balance, and close handler.
 * @returns Connected `SwipeProductCoinModal`.
 */
export const SwipeProductCoinModal = (props: {
  isOpen: boolean;
  availableCoin: number;
  onClose: () => void;
}) => {
  const t = useTranslations('Wallet');
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const hasRewardedInSessionRef = useRef(false);

  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [wishlistedIds, setWishlistedIds] = useState<string[]>([]);

  const swipe = useAppSelector((state) => state.earnMedia.swipe);
  const deepLinkProductId = parseProductIdParam(searchParams.get('productId'));
  const {
    selectedProductId,
    isSelectedRewarded,
    isCapReached,
    sessionId,
    isJustRewarded,
    isTimerEnabled,
  } = resolveSwipeSelectionFlags(swipe);

  const timer = useSwipeInteractionTimer({
    isOpen: props.isOpen,
    sessionId,
    isTimerEnabled,
    minDurationSeconds: swipe.minDurationSeconds,
  });

  useEffect(() => {
    if (props.isOpen && swipe.productsStatus === 'idle') {
      void dispatch(fetchSwipeProducts({ page: 1 }));
    }
  }, [props.isOpen, swipe.productsStatus, dispatch]);

  useEffect(() => {
    if (props.isOpen && deepLinkProductId !== null) {
      dispatch(selectSwipeProduct(deepLinkProductId));
    }
  }, [props.isOpen, deepLinkProductId, dispatch]);

  useEffect(() => {
    if (!props.isOpen || selectedProductId === null || sessionId !== null) {
      return;
    }
    if (isSelectedRewarded || isCapReached) {
      return;
    }

    void dispatch(startSwipeProductView({ productId: selectedProductId }));
  }, [props.isOpen, selectedProductId, sessionId, isSelectedRewarded, isCapReached, dispatch]);

  useEffect(() => {
    if (props.isOpen) {
      return;
    }

    dispatch(resetSwipeSession());
    if (hasRewardedInSessionRef.current) {
      hasRewardedInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }
  }, [props.isOpen, dispatch]);

  useEffect(() => {
    if (isJustRewarded) {
      hasRewardedInSessionRef.current = true;
    }
  }, [isJustRewarded]);

  const categories = [
    ...new Set(swipe.products.flatMap((product) => (product.category ? [product.category] : []))),
  ].slice(0, 5);

  const visibleProducts = swipe.products.filter(
    (product) =>
      matchesPriceFilter(product, priceFilter) &&
      (categoryFilter === null || product.category === categoryFilter),
  );

  const handleSelectProduct = (productId: number) => {
    dispatch(selectSwipeProduct(productId));
  };

  const handleNextProduct = () => {
    const pool = visibleProducts.length > 0 ? visibleProducts : swipe.products;
    const currentIndex = pool.findIndex((product) => product.productId === selectedProductId);
    const ordered = [...pool.slice(currentIndex + 1), ...pool.slice(0, Math.max(0, currentIndex))];
    const next = ordered.find((product) => !swipe.rewardedProductIds.includes(product.productId));
    if (next) {
      handleSelectProduct(next.productId);
    }
  };

  const handleRetryComplete = () => {
    if (sessionId) {
      void dispatch(
        completeSwipeProductView({
          sessionId,
          idempotencyKey: buildCompleteIdempotencyKey(sessionId),
        }),
      );
    }
  };

  const handleRestartSession = () => {
    dispatch(resetSwipeSession());
    if (selectedProductId !== null) {
      void dispatch(startSwipeProductView({ productId: selectedProductId }));
    }
  };

  const bannerStatus = resolveBannerStatus({
    isJustRewarded,
    isCapReached,
    isSelectedRewarded,
    isCompleting: swipe.completeStatus === 'loading',
    isStarting: swipe.startStatus === 'loading',
    hasSession: sessionId !== null,
    pauseReason: timer.pauseReason,
  });

  const isInitialLoading = swipe.productsStatus === 'loading' && swipe.products.length === 0;
  const isEmpty =
    (swipe.productsStatus === 'succeeded' || swipe.productsStatus === 'failed') &&
    swipe.products.length === 0;

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      onBack={props.onClose}
      backLabel={t('earn_back_to_wallet')}
      size="fullscreen"
      title={t('swipe_modal_title')}
      subtitle={t('swipe_modal_subtitle', { seconds: swipe.minDurationSeconds })}
      headerExtra={<CoinBadge amount={props.availableCoin} size="sm" />}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-10">
        <SwipeStickyTimerBanner
          status={bannerStatus}
          activeSeconds={timer.activeSeconds}
          minDurationSeconds={swipe.minDurationSeconds}
          rewardCoin={swipe.rewardCoin}
          rewardedTodayCount={swipe.rewardedTodayCount}
          dailyRewardCap={swipe.dailyRewardCap}
          onNextProduct={handleNextProduct}
        />

        <SwipeErrorBanner
          errorCode={swipe.completeErrorCode ?? swipe.startErrorCode}
          errorMessage={swipe.completeError ?? swipe.startError}
          onRetryComplete={handleRetryComplete}
          onRestart={handleRestartSession}
          onDismiss={() => {
            dispatch(clearSwipeFeedback());
          }}
        />

        {isJustRewarded && swipe.lastCompleted && <SwipeRewardCard result={swipe.lastCompleted} />}

        {isInitialLoading && (
          <p className="py-10 text-center text-sm font-semibold text-[#5B6170]">
            {t('swipe_loading_products')}
          </p>
        )}

        {isEmpty && (
          <EmptyState
            title={t('swipe_empty_title')}
            description={swipe.productsError ?? t('swipe_empty_desc')}
            mascotVariant="empty"
            mascotSize={120}
            actionLabel={t('swipe_reload_action')}
            onActionClick={() => {
              void dispatch(fetchSwipeProducts({ page: 1 }));
            }}
          />
        )}

        {swipe.products.length > 0 && (
          <>
            <SwipeFilterChips
              priceFilter={priceFilter}
              categories={categories}
              categoryFilter={categoryFilter}
              onChangePrice={setPriceFilter}
              onChangeCategory={setCategoryFilter}
            />

            <SwipeProductGrid
              products={visibleProducts}
              selectedProductId={selectedProductId}
              rewardedProductIds={swipe.rewardedProductIds}
              wishlistedIds={wishlistedIds}
              onSelect={handleSelectProduct}
              onToggleWishlist={(id) => {
                setWishlistedIds((current) =>
                  current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
                );
              }}
            />

            {swipe.productsHasMore && (
              <div className="flex justify-center">
                <Button
                  variant="secondary"
                  size="md"
                  isLoading={swipe.productsStatus === 'loading'}
                  onClick={() => {
                    void dispatch(fetchSwipeProducts({ page: swipe.productsPage + 1 }));
                  }}
                >
                  {t('swipe_load_more')}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};
