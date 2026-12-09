/**
 * Kiểu dữ liệu, hợp đồng DTO (`SVC-5`) và hàm thuần đếm giây xem thực cho 2 nhiệm vụ
 * Lướt Quà Nhận Xu (`?modal=swipe`) và Xem Video Ngắn 9:16 Nhận Xu (`?modal=video`).
 */

import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';

const SWIPE_IDLE_THRESHOLD_MS = 5000;
const VIDEO_MAX_STEP_MS = 1250;

/**
 * Product item normalized from `GET /products` for the swipe-to-earn grid.
 *
 * @public
 */
export type SwipeCatalogProduct = {
  productId: number;
  title: string;
  price: number;
  originalPrice?: number;
  imageUrl?: string;
  discountPercent?: number;
  matchScore?: number;
  meaningQuote?: string;
  merchantName?: string;
  category?: string;
};

/**
 * Query parameters accepted by `GET /products`.
 *
 * @public
 */
export type SwipeProductsQueryParams = {
  page?: number;
  limit?: number;
};

/**
 * Normalized page of products returned by `earnMediaService.getSwipeProducts`.
 *
 * @public
 */
export type SwipeProductsPageResult = {
  items: SwipeCatalogProduct[];
  page: number;
  hasMore: boolean;
};

/**
 * Whitelisted request body for `POST /wallet/product-views/start`.
 *
 * @public
 */
export type StartProductViewRequestDto = {
  productId: number;
};

/**
 * Response payload of `POST /wallet/product-views/start`.
 *
 * @public
 */
export type StartProductViewResponseDto = {
  sessionId: string;
  userId: number;
  productId: number;
  viewDate: string;
  startedAt: string;
  expiresAt: string;
  minDurationSeconds: number;
  rewardCoin: number;
  dailyRewardCap: number;
  rewardedTodayCount: number;
  remainingDailyRewards: number;
  alreadyRewardedForProductToday: boolean;
  isProvisionalPolicy: boolean;
};

/**
 * Client input for `POST /wallet/product-views/:sessionId/complete` (never carries reward or timing fields).
 *
 * @public
 */
export type CompleteProductViewRequestDto = {
  sessionId: string;
  idempotencyKey?: string;
};

/**
 * Response payload of `POST /wallet/product-views/:sessionId/complete`.
 *
 * @public
 */
export type CompleteProductViewResponseDto = {
  sessionId: string;
  userId: number;
  productId: number;
  viewDate: string;
  startedAt: string;
  completedAt: string;
  elapsedSeconds: number;
  rewardCoin: number;
  ledgerId: number;
  balanceAfter: number;
  rewardedTodayCount: number;
  remainingDailyRewards: number;
  idempotentReplay: boolean;
};

/**
 * Query parameters accepted by `GET /videos/feed`.
 *
 * @public
 */
export type VideoFeedQueryParams = {
  cursor?: string;
  limit?: number;
};

/**
 * Single vertical video item returned inside `GET /videos/feed`.
 *
 * @public
 */
export type VideoFeedItemDto = {
  videoId: string;
  title: string;
  description: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  durationSeconds: number;
  /** Typically 9:16 for vertical shorts. */
  aspectRatio: string;
  displayOrder: number;
  version: number;
  coinReward: number;
  minWatchSeconds: number;
  /** Whether the authenticated viewer already earned coins on this video today (`watchDate`). */
  alreadyRewarded?: boolean;
  publishedAt: string | null;
};

/**
 * Active video reward settings returned inside `GET /videos/feed`.
 *
 * @public
 */
export type VideoFeedSettingsDto = {
  version: number;
  enabled: boolean;
  coinPerView: number;
  minWatchSeconds: number;
  maxCoinPerDay: number;
  maxViewsPerDay?: number | null;
  repeatRewardAllowed: boolean;
};

/**
 * Cursor-paginated response payload of `GET /videos/feed`.
 *
 * @public
 */
export type VideoFeedResponseDto = {
  enabled: boolean;
  settings: VideoFeedSettingsDto;
  items: VideoFeedItemDto[];
  nextCursor: string | null;
  hasMore: boolean;
};

/**
 * Daily video reward quota returned by `GET /wallet/video-rewards/status`.
 *
 * @public
 */
export type VideoRewardStatusResponseDto = {
  userId: number;
  watchDate: string;
  timeZone: 'Asia/Ho_Chi_Minh';
  enabled: boolean;
  settingsVersion: number;
  coinPerView: number;
  minWatchSeconds: number;
  /** Free rewarded views allowed per day (`maxViewsPerDay`), not coins. */
  dailyLimit: number;
  earnedToday: number;
  /** Remaining free rewarded views today. */
  remaining: number;
  rewardedSessionsToday: number;
  maxViewsPerDay?: number | null;
  remainingFreeViewsToday?: number | null;
  repeatRewardAllowed: boolean;
  /** `true` when no free rewarded views are left today (or the feature is disabled). */
  dailyCapReached: boolean;
  balance: number;
};

/**
 * Reward snapshot frozen by the server when a video view session starts.
 *
 * @public
 */
export type VideoRewardSnapshotDto = {
  coinReward?: number;
  minWatchSeconds?: number;
  settingsVersion?: number;
  videoVersion?: number;
};

/**
 * Response payload of `POST /videos/:videoId/view-sessions`.
 *
 * @public
 */
export type StartVideoViewSessionResponseDto = {
  sessionId: string;
  userId: number;
  videoId: string;
  watchDate: string;
  /** STARTED while the session is active. */
  status: string;
  startedAt: string;
  expiresAt: string;
  watchedSeconds: number;
  rewardSnapshot: VideoRewardSnapshotDto | null;
};

/**
 * Request body of `POST /videos/view-sessions/:sessionId/heartbeat`.
 *
 * @public
 */
export type VideoHeartbeatRequestDto = {
  watchedSecond: number;
  playing: boolean;
  visible: boolean;
};

/**
 * Response payload of `POST /videos/view-sessions/:sessionId/heartbeat`.
 *
 * @public
 */
export type VideoHeartbeatResponseDto = {
  sessionId: string;
  userId: number;
  videoId: string;
  status: string;
  watchedSeconds: number;
  minWatchSeconds: number;
  serverElapsedSeconds: number;
  playing: boolean;
  visible: boolean;
  progressAccepted: boolean;
  eligibleToClaim: boolean;
  lastHeartbeatAt: string;
};

/**
 * Response payload of `POST /videos/view-sessions/:sessionId/claim`.
 *
 * @public
 */
export type ClaimVideoRewardResponseDto = {
  sessionId: string;
  userId: number;
  videoId: string;
  watchDate: string;
  /** COMPLETED after a successful claim. */
  status: string;
  isRewarded: boolean;
  coinsEarned: number;
  earnedToday: number;
  /** Free rewarded views allowed per day (`maxViewsPerDay`). */
  dailyLimit: number;
  /** Remaining free rewarded views today. */
  remaining: number;
  balance: number;
  coinBalance: number;
  ledgerId: number | null;
  settingsVersion: number;
  videoVersion: number;
  completedAt: string;
};

/**
 * Domain error codes returned by `SVC-5` swipe and video reward endpoints.
 *
 * @public
 */
export type EarnMediaErrorCode =
  | 'PRODUCT_VIEW_REWARD_POLICY_NOT_ENABLED'
  | 'VIEW_DURATION_TOO_SHORT'
  | 'VIEW_SESSION_EXPIRED'
  | 'VIEW_ALREADY_REWARDED'
  | 'DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED'
  | 'DAILY_VIDEO_REWARD_QUOTA_EXCEEDED'
  | 'VIDEO_SESSION_ALREADY_REWARDED'
  | 'VIDEO_REPEAT_REWARD_NOT_ALLOWED'
  | 'VIDEO_WATCH_DURATION_TOO_SHORT'
  | 'SYNTHETIC_WATCH_PROGRESS_LEAP'
  | 'VIDEO_HEARTBEAT_NON_MONOTONIC';

type EarnMediaAsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/**
 * Persistent client-side interaction timer snapshot for the active swipe-to-earn session.
 * Stored in Redux so navigating to a product detail page and returning keeps exact progress.
 *
 * @public
 */
export type SwipeEarnTimerState = {
  sessionId: string | null;
  startedAtMs: number | null;
  activeSeconds: number;
  lastInteractionAtMs: number | null;
  pauseReason: SwipePauseReason;
  canComplete: boolean;
};

/**
 * Redux sub-state for the swipe-to-earn product view task.
 *
 * @public
 */
export type SwipeEarnState = {
  products: SwipeCatalogProduct[];
  productsPage: number;
  productsHasMore: boolean;
  productsStatus: EarnMediaAsyncStatus;
  productsError: string | null;

  selectedProductId: number | null;
  activeModalSessionId: number | null;
  isModalOpen: boolean;
  preservedForDetail: boolean;
  session: StartProductViewResponseDto | null;
  timer: SwipeEarnTimerState;
  startStatus: EarnMediaAsyncStatus;
  startError: string | null;
  startErrorCode: EarnMediaErrorCode | null;

  completeStatus: EarnMediaAsyncStatus;
  completeError: string | null;
  completeErrorCode: EarnMediaErrorCode | null;
  lastCompleted: CompleteProductViewResponseDto | null;

  rewardCoin: number;
  minDurationSeconds: number;
  dailyRewardCap: number;
  rewardedTodayCount: number;
  remainingDailyRewards: number;
  rewardedProductIds: number[];
};

/**
 * Redux sub-state for the short vertical video watch-to-earn task.
 *
 * @public
 */
export type VideoEarnState = {
  feedEnabled: boolean;
  settings: VideoFeedSettingsDto | null;
  items: VideoFeedItemDto[];
  nextCursor: string | null;
  hasMore: boolean;
  feedStatus: EarnMediaAsyncStatus;
  feedError: string | null;

  rewardStatus: VideoRewardStatusResponseDto | null;
  rewardStatusFetch: EarnMediaAsyncStatus;

  activeVideoId: string | null;
  session: StartVideoViewSessionResponseDto | null;
  sessionStatus: EarnMediaAsyncStatus;
  sessionError: string | null;
  sessionErrorCode: EarnMediaErrorCode | null;

  heartbeatError: string | null;
  heartbeatErrorCode: EarnMediaErrorCode | null;
  serverWatchedSeconds: number;
  minWatchSeconds: number;
  eligibleToClaim: boolean;

  claimStatus: EarnMediaAsyncStatus;
  claimError: string | null;
  claimErrorCode: EarnMediaErrorCode | null;
  lastClaim: ClaimVideoRewardResponseDto | null;
  rewardedVideoIds: string[];
};

/**
 * Redux state shape for the earn-media feature (`state.earnMedia`).
 *
 * @public
 */
export type EarnMediaState = {
  swipe: SwipeEarnState;
  video: VideoEarnState;
};

const KNOWN_EARN_MEDIA_ERROR_CODES: readonly EarnMediaErrorCode[] = [
  'PRODUCT_VIEW_REWARD_POLICY_NOT_ENABLED',
  'VIEW_DURATION_TOO_SHORT',
  'VIEW_SESSION_EXPIRED',
  'VIEW_ALREADY_REWARDED',
  'DAILY_PRODUCT_VIEW_QUOTA_EXCEEDED',
  'DAILY_VIDEO_REWARD_QUOTA_EXCEEDED',
  'VIDEO_SESSION_ALREADY_REWARDED',
  'VIDEO_REPEAT_REWARD_NOT_ALLOWED',
  'VIDEO_WATCH_DURATION_TOO_SHORT',
  'SYNTHETIC_WATCH_PROGRESS_LEAP',
  'VIDEO_HEARTBEAT_NON_MONOTONIC',
];

/**
 * Matches a normalized API error against known swipe and video reward business error codes.
 *
 * @param errorInfo - Normalized API error from `extractBillingError`.
 * @returns Matched `EarnMediaErrorCode`, or `null` when unrecognized.
 */
export const resolveEarnMediaErrorCode = (
  errorInfo: BillingApiErrorInfo | null | undefined,
): EarnMediaErrorCode | null => {
  if (!errorInfo) {
    return null;
  }

  const upperCode = errorInfo.errorCode.toUpperCase();
  const upperMessage = errorInfo.message.toUpperCase();

  for (const knownCode of KNOWN_EARN_MEDIA_ERROR_CODES) {
    if (upperCode === knownCode || upperMessage.includes(knownCode)) {
      return knownCode;
    }
  }

  return null;
};

/**
 * Reason why the swipe interaction timer is currently paused.
 *
 * @public
 */
export type SwipePauseReason = 'hidden' | 'idle' | null;

/**
 * Computes the next 1-second tick of the swipe interaction timer. The timer only advances
 * while the tab is visible and the user interacted within the idle threshold; completion is
 * only allowed once both active seconds and wall-clock seconds reach `minDurationSeconds`.
 *
 * @param options - Current active seconds, policy duration, visibility, and interaction timestamps.
 * @returns Next active seconds, remaining seconds, progress ratio, pause reason, and completion flag.
 */
export const computeSwipeTickDecision = (options: {
  activeSeconds: number;
  minDurationSeconds: number;
  isDocumentVisible: boolean;
  nowMs: number;
  lastInteractionAtMs: number;
  sessionStartedAtMs: number;
  idleThresholdMs?: number;
}) => {
  const minSeconds = Math.max(1, Math.trunc(options.minDurationSeconds));
  const idleThresholdMs = options.idleThresholdMs ?? SWIPE_IDLE_THRESHOLD_MS;
  const isIdle = options.nowMs - options.lastInteractionAtMs > idleThresholdMs;

  let pauseReason: SwipePauseReason = null;
  if (!options.isDocumentVisible) {
    pauseReason = 'hidden';
  } else if (isIdle) {
    pauseReason = 'idle';
  }

  const isCounting = pauseReason === null;
  const safeActive = Math.max(0, Math.trunc(options.activeSeconds));
  const nextActiveSeconds = isCounting ? Math.min(safeActive + 1, minSeconds) : safeActive;
  const wallClockSeconds = Math.floor((options.nowMs - options.sessionStartedAtMs) / 1000);

  return {
    isCounting,
    pauseReason,
    nextActiveSeconds,
    remainingSeconds: Math.max(0, minSeconds - nextActiveSeconds),
    progressRatio: nextActiveSeconds / minSeconds,
    canCompleteOnServer: nextActiveSeconds >= minSeconds && wallClockSeconds >= minSeconds,
  };
};

/**
 * Accumulates real watched milliseconds for the active video. Progress only advances while the
 * modal is open, the video is actually playing, and the tab is visible; each step is capped to
 * prevent timer drift or throttled-tab leaps.
 *
 * @param options - Accumulated milliseconds, elapsed delta, and playback/visibility flags.
 * @returns Next accumulated milliseconds, integer watched second, and whether the step counted.
 */
export const computeVideoWatchStep = (options: {
  accumulatedMs: number;
  deltaMs: number;
  isModalOpen: boolean;
  isPlaying: boolean;
  isDocumentVisible: boolean;
  maxStepMs?: number;
}) => {
  const maxStepMs = options.maxStepMs ?? VIDEO_MAX_STEP_MS;
  const safeAccumulated = Math.max(0, options.accumulatedMs);
  const counted = options.isModalOpen && options.isPlaying && options.isDocumentVisible;
  const safeDelta = Number.isFinite(options.deltaMs) ? Math.max(0, options.deltaMs) : 0;
  const nextAccumulatedMs = counted
    ? safeAccumulated + Math.min(safeDelta, maxStepMs)
    : safeAccumulated;

  return {
    counted,
    nextAccumulatedMs,
    watchedSecond: Math.floor(nextAccumulatedMs / 1000),
  };
};

/**
 * Builds a strictly monotonic heartbeat payload. Returns `null` when the video is not playing,
 * the tab is hidden, or no new real second was watched since the last sent heartbeat. Large
 * jumps are clamped to `maxDeltaSeconds` to avoid synthetic progress leaps.
 *
 * @param options - Locally watched second, last sent second, playback/visibility flags, and max delta.
 * @returns Heartbeat request body, or `null` when nothing should be sent.
 */
export const buildVideoHeartbeatPayload = (options: {
  watchedSecond: number;
  lastSentWatchedSecond: number;
  isPlaying: boolean;
  isDocumentVisible: boolean;
  maxDeltaSeconds: number;
}): VideoHeartbeatRequestDto | null => {
  if (!options.isPlaying || !options.isDocumentVisible) {
    return null;
  }

  const watched = Math.max(0, Math.trunc(options.watchedSecond));
  const lastSent = Math.max(0, Math.trunc(options.lastSentWatchedSecond));
  if (watched <= lastSent) {
    return null;
  }

  const maxDelta = Math.max(1, Math.trunc(options.maxDeltaSeconds));

  return {
    watchedSecond: Math.min(watched, lastSent + maxDelta),
    playing: true,
    visible: true,
  };
};

/**
 * Calculates the SVG `stroke-dashoffset` for a circular progress ring.
 *
 * @param circumference - Ring circumference (`2πr`).
 * @param current - Current progress value.
 * @param target - Target value representing a full ring.
 * @returns Dash offset where `0` means fully filled.
 */
export const calculateSvgCircleDashOffset = (
  circumference: number,
  current: number,
  target: number,
): number => {
  if (target <= 0) {
    return circumference;
  }

  const ratio = Math.min(1, Math.max(0, current / target));
  return circumference * (1 - ratio);
};

/**
 * Computes continuous `[0, 1]` progress for the GiftMatch mascot circular progress ring.
 * Holds at `0.97` until server verification flips `eligibleToClaim` to `true`, then snaps to `1`.
 *
 * @param options - Watched milliseconds, required milliseconds, and reward eligibility flags.
 * @returns Normalized progress ratio in `[0, 1]`.
 */
export const computeMascotRingProgress = (options: {
  watchedMs: number;
  targetWatchMs: number;
  canEarn: boolean;
  eligibleToClaim: boolean;
  isRewarded: boolean;
}): number => {
  if (options.isRewarded || options.eligibleToClaim) {
    return 1;
  }
  if (!options.canEarn || options.targetWatchMs <= 0) {
    return 0;
  }

  const safeWatched = Number.isFinite(options.watchedMs) ? Math.max(0, options.watchedMs) : 0;
  return Math.min(0.97, safeWatched / options.targetWatchMs);
};

/**
 * Resolves the next video index after a vertical drag gesture on the TikTok-style feed.
 * Dragging upward (`deltaY < 0`) advances to the next video; dragging downward returns to previous.
 *
 * @param options - Current index, item count, vertical drag delta, velocity, and swipe threshold.
 * @returns Clamped target video index.
 */
export const resolveTikTokSwipeIndex = (options: {
  activeIndex: number;
  totalItems: number;
  deltaY: number;
  velocityYPxPerMs?: number;
  thresholdPx?: number;
}): number => {
  if (options.totalItems <= 0) {
    return 0;
  }

  const maxIndex = options.totalItems - 1;
  const clampedActive = Math.min(maxIndex, Math.max(0, Math.trunc(options.activeIndex)));
  const threshold = options.thresholdPx ?? 56;
  const velocity = options.velocityYPxPerMs ?? 0;

  if (options.deltaY <= -threshold || (options.deltaY < -18 && velocity <= -0.45)) {
    return Math.min(maxIndex, clampedActive + 1);
  }
  if (options.deltaY >= threshold || (options.deltaY > 18 && velocity >= 0.45)) {
    return Math.max(0, clampedActive - 1);
  }

  return clampedActive;
};
