/**
 * Redux Slice quản lý 2 nhiệm vụ kiếm Gift Coin tương tác: Lướt Quà Nhận Xu (`swipe`)
 * và Xem Video Ngắn 9:16 Nhận Xu (`video`). Đồng bộ số dư sang `walletSlice` và
 * `authSlice` (Header) ngay khi server xác nhận cộng xu.
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { updateCoinBalance } from '@/features/auth/slices/authSlice';
import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';
import { extractBillingError } from '@/features/billing/utils/billingHttp';
import { earnMediaService } from '@/features/wallet/services/earnMediaService';
import { syncWalletCoinBalance } from '@/features/wallet/slices/walletSlice';
import type {
  ClaimVideoRewardResponseDto,
  CompleteProductViewRequestDto,
  CompleteProductViewResponseDto,
  EarnMediaState,
  StartProductViewResponseDto,
  StartVideoViewSessionResponseDto,
  SwipeCatalogProduct,
  SwipeEarnState,
  SwipeEarnTimerState,
  SwipeProductsPageResult,
  VideoEarnState,
  VideoFeedResponseDto,
  VideoHeartbeatRequestDto,
  VideoHeartbeatResponseDto,
  VideoRewardStatusResponseDto,
} from '@/features/wallet/types/earnMedia.types';
import {
  computeSwipeTickDecision,
  resolveEarnMediaErrorCode,
} from '@/features/wallet/types/earnMedia.types';
import {
  dedupeSwipeProducts,
  fisherYatesShuffle,
} from '@/features/wallet/utils/fisherYatesShuffle';

const DEFAULT_MIN_VIEW_SECONDS = 30;
const DEFAULT_SWIPE_SECONDS_STEP = 10;
const DEFAULT_SWIPE_REWARD_COIN = 10;
const DEFAULT_SWIPE_COIN_STEP = 10;
const DEFAULT_SWIPE_DAILY_CAP = 5;

/**
 * Computes the progressive swipe duration and coin reward for a given `rewardedTodayCount`.
 *
 * @param rewardedTodayCount - Number of swipe turns already rewarded today.
 * @param dailyRewardCap - Maximum swipe turns per day.
 * @returns Progressive `minDurationSeconds` and `rewardCoin` for the next turn.
 */
const resolveProgressiveSwipeTier = (rewardedTodayCount: number, dailyRewardCap: number) => {
  const turnIndex = Math.min(Math.max(0, rewardedTodayCount), Math.max(0, dailyRewardCap - 1));
  return {
    minDurationSeconds: DEFAULT_MIN_VIEW_SECONDS + turnIndex * DEFAULT_SWIPE_SECONDS_STEP,
    rewardCoin: DEFAULT_SWIPE_REWARD_COIN + turnIndex * DEFAULT_SWIPE_COIN_STEP,
  };
};

/**
 * Creates a clean client-side swipe interaction timer snapshot.
 *
 * @returns Default `SwipeEarnTimerState`.
 */
const createInitialSwipeTimerState = (): SwipeEarnTimerState => ({
  sessionId: null,
  startedAtMs: null,
  activeSeconds: 0,
  lastInteractionAtMs: null,
  pauseReason: null,
  canComplete: false,
});

/**
 * Creates a clean swipe sub-state.
 *
 * @returns Default `SwipeEarnState`.
 */
const createInitialSwipeState = (): SwipeEarnState => ({
  products: [],
  productsPage: 0,
  productsHasMore: false,
  productsStatus: 'idle',
  productsError: null,

  selectedProductId: null,
  activeModalSessionId: null,
  isModalOpen: false,
  preservedForDetail: false,
  session: null,
  timer: createInitialSwipeTimerState(),
  startStatus: 'idle',
  startError: null,
  startErrorCode: null,

  completeStatus: 'idle',
  completeError: null,
  completeErrorCode: null,
  lastCompleted: null,

  rewardCoin: DEFAULT_SWIPE_REWARD_COIN,
  minDurationSeconds: DEFAULT_MIN_VIEW_SECONDS,
  dailyRewardCap: DEFAULT_SWIPE_DAILY_CAP,
  rewardedTodayCount: 0,
  remainingDailyRewards: DEFAULT_SWIPE_DAILY_CAP,
  rewardedProductIds: [],
});

/**
 * Creates a clean video sub-state.
 *
 * @returns Default `VideoEarnState`.
 */
const createInitialVideoState = (): VideoEarnState => ({
  feedEnabled: true,
  settings: null,
  items: [],
  nextCursor: null,
  hasMore: false,
  feedStatus: 'idle',
  feedError: null,

  rewardStatus: null,
  rewardStatusFetch: 'idle',

  activeVideoId: null,
  session: null,
  sessionStatus: 'idle',
  sessionError: null,
  sessionErrorCode: null,

  heartbeatError: null,
  heartbeatErrorCode: null,
  serverWatchedSeconds: 0,
  minWatchSeconds: DEFAULT_MIN_VIEW_SECONDS,
  eligibleToClaim: false,

  claimStatus: 'idle',
  claimError: null,
  claimErrorCode: null,
  lastClaim: null,
  rewardedVideoIds: [],
});

/**
 * Creates a clean initial state for the earn-media slice.
 *
 * @returns Default `EarnMediaState`.
 */
const createInitialEarnMediaState = (): EarnMediaState => ({
  swipe: createInitialSwipeState(),
  video: createInitialVideoState(),
});

const initialState: EarnMediaState = createInitialEarnMediaState();

/**
 * Appends a value to a list only when absent.
 *
 * @param list - Existing list.
 * @param value - Value to add.
 * @returns List containing `value` exactly once.
 */
const addUnique = <T>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? [...list] : [...list, value];

/**
 * Syncs `rewardedVideoIds` against per-day `alreadyRewarded` flags returned by `GET /videos/feed`.
 *
 * @param currentIds - Previously tracked rewarded video IDs.
 * @param incomingItems - Newly fetched feed items.
 * @returns Updated rewarded video IDs for the current calendar day.
 */
const syncDailyRewardedVideoIds = (
  currentIds: readonly string[],
  incomingItems: readonly { videoId: string; alreadyRewarded?: boolean }[],
): string[] => {
  const rewardedSet = new Set(currentIds);
  for (const item of incomingItems) {
    if (item.alreadyRewarded === true) {
      rewardedSet.add(item.videoId);
    } else if (item.alreadyRewarded === false) {
      rewardedSet.delete(item.videoId);
    }
  }
  return [...rewardedSet];
};

/**
 * Resolves the minimum watch seconds for the active video from snapshot, item, or global settings.
 *
 * @param video - Current video sub-state.
 * @param snapshotSeconds - Optional server reward snapshot value.
 * @returns Positive minimum watch seconds.
 */
const resolveVideoMinWatchSeconds = (video: VideoEarnState, snapshotSeconds?: number): number => {
  if (snapshotSeconds && snapshotSeconds > 0) {
    return snapshotSeconds;
  }

  const activeItem = video.items.find((item) => item.videoId === video.activeVideoId);
  if (activeItem && activeItem.minWatchSeconds > 0) {
    return activeItem.minWatchSeconds;
  }

  return video.settings?.minWatchSeconds ?? DEFAULT_MIN_VIEW_SECONDS;
};

/**
 * Fetches a page of swipeable products (`GET /products`), optionally Fisher-Yates shuffling the
 * deduplicated page for a modal swipe session.
 */
export const fetchSwipeProducts = createAsyncThunk<
  SwipeProductsPageResult,
  { page?: number; shuffle?: boolean; modalSessionId?: number } | undefined,
  { rejectValue: BillingApiErrorInfo }
>('earnMedia/fetchSwipeProducts', async (arg, thunkApi) => {
  try {
    const result = await earnMediaService.getSwipeProducts({ page: arg?.page ?? 1 });
    const uniqueItems = dedupeSwipeProducts(result.items);
    return {
      ...result,
      items: arg?.shuffle ? fisherYatesShuffle(uniqueItems) : uniqueItems,
    };
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể tải danh sách quà'));
  }
});

/**
 * Starts a server-timed product view session (`POST /wallet/product-views/start`).
 */
export const startSwipeProductView = createAsyncThunk<
  StartProductViewResponseDto,
  { productId: number },
  { rejectValue: BillingApiErrorInfo }
>('earnMedia/startSwipeProductView', async (arg, thunkApi) => {
  try {
    return await earnMediaService.startProductView({ productId: arg.productId });
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể bắt đầu phiên xem quà'));
  }
});

/**
 * Completes a product view session and syncs the credited balance to wallet and header.
 */
export const completeSwipeProductView = createAsyncThunk<
  CompleteProductViewResponseDto,
  CompleteProductViewRequestDto,
  { rejectValue: BillingApiErrorInfo }
>('earnMedia/completeSwipeProductView', async (arg, thunkApi) => {
  try {
    const result = await earnMediaService.completeProductView(arg);
    thunkApi.dispatch(syncWalletCoinBalance(result.balanceAfter));
    thunkApi.dispatch(updateCoinBalance(result.balanceAfter));
    return result;
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể cộng xu lướt quà'));
  }
});

/**
 * Fetches the vertical video feed (`GET /videos/feed`); passing `cursor` appends the next page.
 */
export const fetchVideoFeed = createAsyncThunk<
  VideoFeedResponseDto,
  { cursor?: string } | undefined,
  { rejectValue: BillingApiErrorInfo }
>('earnMedia/fetchVideoFeed', async (arg, thunkApi) => {
  try {
    return await earnMediaService.getVideoFeed(arg?.cursor ? { cursor: arg.cursor } : undefined);
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể tải danh sách video'));
  }
});

/**
 * Fetches today's video reward quota (`GET /wallet/video-rewards/status`).
 */
export const fetchVideoRewardStatus = createAsyncThunk<
  VideoRewardStatusResponseDto,
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('earnMedia/fetchVideoRewardStatus', async (_arg, thunkApi) => {
  try {
    return await earnMediaService.getVideoRewardStatus();
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể tải hạn mức xem video'));
  }
});

/**
 * Starts a view session for the active video (`POST /videos/:videoId/view-sessions`).
 */
export const startVideoSession = createAsyncThunk<
  StartVideoViewSessionResponseDto,
  { videoId: string },
  { rejectValue: BillingApiErrorInfo }
>('earnMedia/startVideoSession', async (arg, thunkApi) => {
  try {
    return await earnMediaService.startVideoViewSession(arg.videoId);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể bắt đầu phiên xem video'),
    );
  }
});

/**
 * Sends a monotonic playback heartbeat (`POST /videos/view-sessions/:sessionId/heartbeat`).
 */
export const sendVideoSessionHeartbeat = createAsyncThunk<
  VideoHeartbeatResponseDto,
  { sessionId: string; payload: VideoHeartbeatRequestDto },
  { rejectValue: BillingApiErrorInfo }
>('earnMedia/sendVideoSessionHeartbeat', async (arg, thunkApi) => {
  try {
    return await earnMediaService.sendVideoHeartbeat(arg.sessionId, arg.payload);
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể ghi nhận tiến độ xem'));
  }
});

/**
 * Claims the reward of an eligible video session and syncs the credited balance.
 */
export const claimVideoSessionReward = createAsyncThunk<
  ClaimVideoRewardResponseDto,
  { sessionId: string },
  { rejectValue: BillingApiErrorInfo }
>('earnMedia/claimVideoSessionReward', async (arg, thunkApi) => {
  try {
    const result = await earnMediaService.claimVideoReward(arg.sessionId);
    thunkApi.dispatch(syncWalletCoinBalance(result.coinBalance));
    thunkApi.dispatch(updateCoinBalance(result.coinBalance));
    return result;
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể nhận xu xem video'));
  }
});

const earnMediaSlice = createSlice({
  name: 'earnMedia',
  initialState,
  reducers: {
    /**
     * Replaces the swipe product deck with a freshly Fisher-Yates shuffled, deduplicated list for
     * the current modal open session and starts from the first shuffled item.
     *
     * @param state - Current earn-media state.
     * @param action - Shuffled products and active modal session identifier.
     */
    applyShuffledSwipeProducts: (
      state,
      action: PayloadAction<{ products: SwipeCatalogProduct[]; modalSessionId: number }>,
    ) => {
      const deduped = dedupeSwipeProducts(action.payload.products);
      state.swipe.products = deduped;
      state.swipe.selectedProductId = deduped[0]?.productId ?? null;
      state.swipe.activeModalSessionId = action.payload.modalSessionId;
    },

    /**
     * Focuses another gift card while keeping the current swipe session and timer intact
     * (timer only resets on claim completion, modal exit, or page reload).
     *
     * @param state - Current earn-media state.
     * @param action - Product ID to focus.
     */
    selectSwipeProduct: (state, action: PayloadAction<number>) => {
      if (state.swipe.selectedProductId === action.payload) {
        return;
      }

      state.swipe.selectedProductId = action.payload;
    },

    /**
     * Clears swipe error banners.
     *
     * @param state - Current earn-media state.
     */
    clearSwipeFeedback: (state) => {
      state.swipe.productsError = null;
      state.swipe.startError = null;
      state.swipe.startErrorCode = null;
      state.swipe.completeError = null;
      state.swipe.completeErrorCode = null;
    },

    /**
     * Marks the active swipe modal session closed so the next open triggers a fresh shuffle.
     *
     * @param state - Current earn-media state.
     */
    clearSwipeModalSession: (state) => {
      state.swipe.selectedProductId = null;
      state.swipe.activeModalSessionId = null;
      state.swipe.isModalOpen = false;
      state.swipe.preservedForDetail = false;
    },

    /**
     * Tracks whether `GiftSwipeModal` is currently mounted on screen.
     *
     * @param state - Current earn-media state.
     * @param action - Modal visibility flag.
     */
    setSwipeModalOpen: (state, action: PayloadAction<boolean>) => {
      state.swipe.isModalOpen = action.payload;
      if (action.payload) {
        state.swipe.preservedForDetail = false;
      }
    },

    /**
     * Preserves the active swipe deck, server session, and countdown timer while the user
     * navigates from `GiftSwipeModal` to a product detail page.
     *
     * @param state - Current earn-media state.
     */
    preserveSwipeForProductDetail: (state) => {
      state.swipe.preservedForDetail = true;
    },

    /**
     * Initializes the persistent interaction timer for a new server session or refreshes the
     * interaction timestamp when resuming an already-running session across route changes.
     *
     * @param state - Current earn-media state.
     * @param action - Active server session ID and current wall-clock timestamp.
     */
    syncSwipeTimerSession: (state, action: PayloadAction<{ sessionId: string; nowMs: number }>) => {
      const { timer } = state.swipe;
      if (timer.sessionId !== action.payload.sessionId) {
        state.swipe.timer = {
          sessionId: action.payload.sessionId,
          startedAtMs: action.payload.nowMs,
          activeSeconds: 0,
          lastInteractionAtMs: action.payload.nowMs,
          pauseReason: null,
          canComplete: false,
        };
        return;
      }

      timer.lastInteractionAtMs = Math.max(timer.lastInteractionAtMs ?? 0, action.payload.nowMs);
      if (timer.pauseReason === 'idle') {
        timer.pauseReason = null;
      }
    },

    /**
     * Records a user interaction timestamp and clears any active idle pause immediately.
     *
     * @param state - Current earn-media state.
     * @param action - Current wall-clock timestamp in milliseconds.
     */
    resumeSwipeTimerFromIdle: (state, action: PayloadAction<number>) => {
      const { timer } = state.swipe;
      timer.lastInteractionAtMs = Math.max(timer.lastInteractionAtMs ?? 0, action.payload);
      if (timer.pauseReason === 'idle') {
        timer.pauseReason = null;
      }
    },

    /**
     * Pauses or resumes the persistent swipe timer in response to tab visibility or window focus.
     *
     * @param state - Current earn-media state.
     * @param action - Visibility flag and current wall-clock timestamp.
     */
    setSwipeTimerVisibility: (
      state,
      action: PayloadAction<{ visible: boolean; nowMs: number }>,
    ) => {
      const { timer } = state.swipe;
      if (!action.payload.visible) {
        if (timer.sessionId !== null && !timer.canComplete) {
          timer.pauseReason = 'hidden';
        }
        return;
      }

      timer.lastInteractionAtMs = Math.max(timer.lastInteractionAtMs ?? 0, action.payload.nowMs);
      if (timer.pauseReason === 'hidden') {
        timer.pauseReason = null;
      }
    },

    /**
     * Advances the persistent swipe interaction timer by one 1-second tick.
     *
     * @param state - Current earn-media state.
     * @param action - Session ID, policy duration, visibility, and interaction timestamps.
     */
    advanceSwipeTimerTick: (
      state,
      action: PayloadAction<{
        sessionId: string;
        minDurationSeconds: number;
        isDocumentVisible: boolean;
        nowMs: number;
        lastInteractionAtMs: number;
        idleThresholdMs?: number;
      }>,
    ) => {
      const { timer } = state.swipe;
      if (timer.sessionId !== action.payload.sessionId) {
        return;
      }

      const startedAtMs = timer.startedAtMs ?? action.payload.nowMs;
      const lastInteractionAtMs = Math.max(
        timer.lastInteractionAtMs ?? startedAtMs,
        action.payload.lastInteractionAtMs,
      );
      const decision = computeSwipeTickDecision({
        activeSeconds: timer.activeSeconds,
        minDurationSeconds: action.payload.minDurationSeconds,
        isDocumentVisible: action.payload.isDocumentVisible,
        nowMs: action.payload.nowMs,
        lastInteractionAtMs,
        sessionStartedAtMs: startedAtMs,
        idleThresholdMs: action.payload.idleThresholdMs,
      });

      timer.startedAtMs = startedAtMs;
      timer.lastInteractionAtMs = lastInteractionAtMs;
      timer.activeSeconds = decision.nextActiveSeconds;
      timer.pauseReason = decision.pauseReason;
      timer.canComplete = decision.canCompleteOnServer;
    },

    /**
     * Discards the current swipe session (modal closed) so a fresh server-timed session starts next time.
     *
     * @param state - Current earn-media state.
     */
    resetSwipeSession: (state) => {
      state.swipe.session = null;
      state.swipe.timer = createInitialSwipeTimerState();
      state.swipe.startStatus = 'idle';
      state.swipe.completeStatus = 'idle';
      state.swipe.lastCompleted = null;
    },

    /**
     * Focuses another video and discards the previous view session.
     *
     * @param state - Current earn-media state.
     * @param action - Video ID to focus.
     */
    selectActiveVideo: (state, action: PayloadAction<string>) => {
      if (state.video.activeVideoId === action.payload) {
        return;
      }

      state.video.activeVideoId = action.payload;
      state.video.session = null;
      state.video.sessionStatus = 'idle';
      state.video.sessionError = null;
      state.video.sessionErrorCode = null;
      state.video.heartbeatError = null;
      state.video.heartbeatErrorCode = null;
      state.video.serverWatchedSeconds = 0;
      state.video.eligibleToClaim = false;
      state.video.claimStatus = 'idle';
      state.video.claimError = null;
      state.video.claimErrorCode = null;
      state.video.lastClaim = null;
      state.video.minWatchSeconds = resolveVideoMinWatchSeconds(state.video);
    },

    /**
     * Stops the active video session (modal closed or video switched).
     *
     * @param state - Current earn-media state.
     */
    stopActiveVideoSession: (state) => {
      state.video.session = null;
      state.video.sessionStatus = 'idle';
      state.video.serverWatchedSeconds = 0;
      state.video.eligibleToClaim = false;
    },

    /**
     * Clears video error banners and the last claim celebration.
     *
     * @param state - Current earn-media state.
     */
    clearVideoFeedback: (state) => {
      state.video.feedError = null;
      state.video.sessionError = null;
      state.video.sessionErrorCode = null;
      state.video.heartbeatError = null;
      state.video.heartbeatErrorCode = null;
      state.video.claimError = null;
      state.video.claimErrorCode = null;
      state.video.lastClaim = null;
    },

    /**
     * Resets the earn-media slice back to its initial state.
     *
     * @returns Fresh `EarnMediaState`.
     */
    resetEarnMediaState: () => createInitialEarnMediaState(),
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSwipeProducts.pending, (state) => {
        state.swipe.productsStatus = 'loading';
        state.swipe.productsError = null;
      })
      .addCase(fetchSwipeProducts.fulfilled, (state, action) => {
        const { swipe } = state;
        const isFirstPage = (action.meta.arg?.page ?? 1) <= 1;
        const base = isFirstPage ? [] : swipe.products;
        const knownIds = new Set(base.map((product) => product.productId));
        const fresh = dedupeSwipeProducts(action.payload.items).filter(
          (product) => !knownIds.has(product.productId),
        );

        swipe.productsStatus = 'succeeded';
        swipe.products = [...base, ...fresh];
        swipe.productsPage = action.payload.page;
        swipe.productsHasMore = action.payload.hasMore;

        if (isFirstPage && action.meta.arg?.shuffle === true) {
          swipe.selectedProductId = swipe.products[0]?.productId ?? null;
          if (action.meta.arg.modalSessionId !== undefined) {
            swipe.activeModalSessionId = action.meta.arg.modalSessionId;
          }
          return;
        }

        if (swipe.selectedProductId === null) {
          const firstOpen =
            swipe.products.find(
              (product) => !swipe.rewardedProductIds.includes(product.productId),
            ) ?? swipe.products[0];
          swipe.selectedProductId = firstOpen?.productId ?? null;
        }
      })
      .addCase(fetchSwipeProducts.rejected, (state, action) => {
        state.swipe.productsStatus = 'failed';
        state.swipe.productsError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải danh sách quà';
      })
      .addCase(startSwipeProductView.pending, (state) => {
        state.swipe.startStatus = 'loading';
        state.swipe.startError = null;
        state.swipe.startErrorCode = null;
        state.swipe.completeStatus = 'idle';
        state.swipe.completeError = null;
        state.swipe.completeErrorCode = null;
      })
      .addCase(startSwipeProductView.fulfilled, (state, action) => {
        const { swipe } = state;
        const result = action.payload;

        swipe.rewardCoin = result.rewardCoin;
        swipe.minDurationSeconds = result.minDurationSeconds;
        swipe.dailyRewardCap = result.dailyRewardCap;
        swipe.rewardedTodayCount = result.rewardedTodayCount;
        swipe.remainingDailyRewards = result.remainingDailyRewards;
        if (result.alreadyRewardedForProductToday) {
          swipe.rewardedProductIds = addUnique(swipe.rewardedProductIds, result.productId);
        }

        // Bỏ qua phản hồi trễ của sản phẩm cũ khi người dùng đã chuyển sang món quà khác
        swipe.startStatus = 'succeeded';
        swipe.session = result;
      })
      .addCase(startSwipeProductView.rejected, (state, action) => {
        const code = resolveEarnMediaErrorCode(action.payload);

        state.swipe.startStatus = 'failed';
        state.swipe.startErrorCode = code;
        state.swipe.startError =
          action.payload?.message ?? action.error.message ?? 'Không thể bắt đầu phiên xem quà';
        if (code === 'DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED') {
          state.swipe.remainingDailyRewards = 0;
        }
      })
      .addCase(completeSwipeProductView.pending, (state) => {
        state.swipe.completeStatus = 'loading';
        state.swipe.completeError = null;
        state.swipe.completeErrorCode = null;
      })
      .addCase(completeSwipeProductView.fulfilled, (state, action) => {
        const { swipe } = state;
        const result = action.payload;

        swipe.completeStatus = 'idle';
        swipe.startStatus = 'idle';
        swipe.session = null;
        swipe.timer = createInitialSwipeTimerState();
        swipe.lastCompleted = result;
        swipe.rewardedTodayCount = result.rewardedTodayCount;
        swipe.remainingDailyRewards = result.remainingDailyRewards;
        swipe.rewardedProductIds = addUnique(swipe.rewardedProductIds, result.productId);

        if (result.remainingDailyRewards > 0) {
          const nextTier = resolveProgressiveSwipeTier(
            result.rewardedTodayCount,
            swipe.dailyRewardCap,
          );
          swipe.minDurationSeconds = nextTier.minDurationSeconds;
          swipe.rewardCoin = nextTier.rewardCoin;
        }
      })
      .addCase(completeSwipeProductView.rejected, (state, action) => {
        const { swipe } = state;
        const code = resolveEarnMediaErrorCode(action.payload);

        swipe.completeStatus = 'failed';
        swipe.completeErrorCode = code;
        swipe.completeError =
          action.payload?.message ?? action.error.message ?? 'Không thể cộng xu lướt quà';

        if (code === 'VIEW_ALREADY_REWARDED' && swipe.session) {
          swipe.rewardedProductIds = addUnique(swipe.rewardedProductIds, swipe.session.productId);
        }
        if (code === 'DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED') {
          swipe.remainingDailyRewards = 0;
        }
      })
      .addCase(fetchVideoFeed.pending, (state) => {
        state.video.feedStatus = 'loading';
        state.video.feedError = null;
      })
      .addCase(fetchVideoFeed.fulfilled, (state, action) => {
        const { video } = state;
        const isAppend = Boolean(action.meta.arg?.cursor);
        const base = isAppend ? video.items : [];
        const knownIds = new Set(base.map((item) => item.videoId));
        const fresh = action.payload.items.filter((item) => !knownIds.has(item.videoId));

        video.feedStatus = 'succeeded';
        video.feedEnabled = action.payload.enabled && action.payload.settings.enabled;
        video.settings = action.payload.settings;
        video.items = [...base, ...fresh].toSorted((a, b) => a.displayOrder - b.displayOrder);
        video.rewardedVideoIds = syncDailyRewardedVideoIds(
          video.rewardedVideoIds,
          action.payload.items,
        );
        video.nextCursor = action.payload.nextCursor;
        video.hasMore = action.payload.hasMore && action.payload.nextCursor !== null;

        const hasActiveVideo =
          video.activeVideoId !== null &&
          video.items.some((item) => item.videoId === video.activeVideoId);
        if (!hasActiveVideo) {
          const firstOpen =
            video.items.find((item) => !video.rewardedVideoIds.includes(item.videoId)) ??
            video.items[0];
          video.activeVideoId = firstOpen?.videoId ?? null;
        }
        video.minWatchSeconds = resolveVideoMinWatchSeconds(video);
      })
      .addCase(fetchVideoFeed.rejected, (state, action) => {
        state.video.feedStatus = 'failed';
        state.video.feedError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải danh sách video';
      })
      .addCase(fetchVideoRewardStatus.pending, (state) => {
        state.video.rewardStatusFetch = 'loading';
      })
      .addCase(fetchVideoRewardStatus.fulfilled, (state, action) => {
        if (
          state.video.rewardStatus &&
          state.video.rewardStatus.watchDate !== action.payload.watchDate
        ) {
          state.video.rewardedVideoIds = [];
        }
        state.video.rewardStatusFetch = 'succeeded';
        state.video.rewardStatus = action.payload;
      })
      .addCase(fetchVideoRewardStatus.rejected, (state) => {
        state.video.rewardStatusFetch = 'failed';
      })
      .addCase(startVideoSession.pending, (state) => {
        state.video.sessionStatus = 'loading';
        state.video.sessionError = null;
        state.video.sessionErrorCode = null;
        state.video.heartbeatError = null;
        state.video.heartbeatErrorCode = null;
        state.video.serverWatchedSeconds = 0;
        state.video.eligibleToClaim = false;
        state.video.claimStatus = 'idle';
        state.video.lastClaim = null;
      })
      .addCase(startVideoSession.fulfilled, (state, action) => {
        const { video } = state;

        // Bỏ qua phiên trễ của video cũ khi người dùng đã chuyển video
        if (action.meta.arg.videoId !== video.activeVideoId) {
          return;
        }

        video.sessionStatus = 'succeeded';
        video.session = action.payload;
        video.serverWatchedSeconds = Math.max(0, action.payload.watchedSeconds);
        video.minWatchSeconds = resolveVideoMinWatchSeconds(
          video,
          action.payload.rewardSnapshot?.minWatchSeconds,
        );
      })
      .addCase(startVideoSession.rejected, (state, action) => {
        const { video } = state;
        const code = resolveEarnMediaErrorCode(action.payload);

        video.sessionStatus = 'failed';
        video.sessionErrorCode = code;
        video.sessionError =
          action.payload?.message ?? action.error.message ?? 'Không thể bắt đầu phiên xem video';
        if (code === 'DAILY_VIDEO_REWARD_QUOTA_EXCEEDED' && video.rewardStatus) {
          video.rewardStatus.dailyCapReached = true;
          video.rewardStatus.remaining = 0;
        }
        if (code === 'VIDEO_REPEAT_REWARD_NOT_ALLOWED') {
          video.rewardedVideoIds = addUnique(video.rewardedVideoIds, action.meta.arg.videoId);
        }
      })
      .addCase(sendVideoSessionHeartbeat.fulfilled, (state, action) => {
        const { video } = state;
        if (video.session?.sessionId !== action.payload.sessionId) {
          return;
        }

        video.heartbeatError = null;
        video.heartbeatErrorCode = null;
        video.serverWatchedSeconds = Math.max(
          video.serverWatchedSeconds,
          action.payload.watchedSeconds,
        );
        if (action.payload.minWatchSeconds > 0) {
          video.minWatchSeconds = action.payload.minWatchSeconds;
        }
        video.eligibleToClaim = action.payload.eligibleToClaim;
      })
      .addCase(sendVideoSessionHeartbeat.rejected, (state, action) => {
        if (state.video.session?.sessionId !== action.meta.arg.sessionId) {
          return;
        }

        state.video.heartbeatErrorCode = resolveEarnMediaErrorCode(action.payload);
        state.video.heartbeatError =
          action.payload?.message ?? action.error.message ?? 'Không thể ghi nhận tiến độ xem';
      })
      .addCase(claimVideoSessionReward.pending, (state) => {
        state.video.claimStatus = 'loading';
        state.video.claimError = null;
        state.video.claimErrorCode = null;
      })
      .addCase(claimVideoSessionReward.fulfilled, (state, action) => {
        const { video } = state;
        const result = action.payload;

        video.claimStatus = 'succeeded';
        video.lastClaim = result;
        video.eligibleToClaim = false;
        video.session = null;
        video.sessionStatus = 'idle';
        video.rewardedVideoIds = addUnique(video.rewardedVideoIds, result.videoId);

        if (video.rewardStatus) {
          video.rewardStatus.earnedToday = result.earnedToday;
          video.rewardStatus.dailyLimit = result.dailyLimit;
          video.rewardStatus.remaining = result.remaining;
          video.rewardStatus.balance = result.coinBalance;
          video.rewardStatus.rewardedSessionsToday += result.isRewarded ? 1 : 0;
          video.rewardStatus.dailyCapReached = result.remaining <= 0;
        }
      })
      .addCase(claimVideoSessionReward.rejected, (state, action) => {
        const { video } = state;
        const code = resolveEarnMediaErrorCode(action.payload);

        video.claimStatus = 'failed';
        video.claimErrorCode = code;
        video.claimError =
          action.payload?.message ?? action.error.message ?? 'Không thể nhận xu xem video';

        if (
          code === 'VIDEO_SESSION_ALREADY_REWARDED' ||
          code === 'VIDEO_REPEAT_REWARD_NOT_ALLOWED'
        ) {
          video.eligibleToClaim = false;
          if (video.session) {
            video.rewardedVideoIds = addUnique(video.rewardedVideoIds, video.session.videoId);
          }
        }
        if (code === 'VIDEO_WATCH_DURATION_TOO_SHORT') {
          video.eligibleToClaim = false;
        }
        if (code === 'DAILY_VIDEO_REWARD_QUOTA_EXCEEDED') {
          video.eligibleToClaim = false;
          if (video.rewardStatus) {
            video.rewardStatus.dailyCapReached = true;
            video.rewardStatus.remaining = 0;
          }
        }
      });
  },
});

export const {
  advanceSwipeTimerTick,
  applyShuffledSwipeProducts,
  selectSwipeProduct,
  clearSwipeFeedback,
  clearSwipeModalSession,
  preserveSwipeForProductDetail,
  resetSwipeSession,
  resumeSwipeTimerFromIdle,
  setSwipeModalOpen,
  setSwipeTimerVisibility,
  syncSwipeTimerSession,
  selectActiveVideo,
  stopActiveVideoSession,
  clearVideoFeedback,
  resetEarnMediaState,
} = earnMediaSlice.actions;

export const earnMediaReducer = earnMediaSlice.reducer;
