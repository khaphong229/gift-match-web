'use client';

/**
 * Popup Xem Video Ngắn 9:16 Nhận Xu (`ShortVideoCoinModal`) mở toàn màn hình trên `/vi-xu?modal=video`.
 * Heartbeat gửi mỗi 4 giây CHỈ KHI video đang phát thực và tab hiển thị, với `watchedSecond`
 * là số giây xem thực tăng đơn điệu; nút Nhận Xu chỉ mở khi server trả `eligibleToClaim === true`.
 */

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { AppIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, InlineAlert, Modal } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import {
  claimVideoSessionReward,
  clearVideoFeedback,
  fetchVideoFeed,
  fetchVideoRewardStatus,
  selectActiveVideo,
  sendVideoSessionHeartbeat,
  startVideoSession,
  stopActiveVideoSession,
} from '@/features/wallet/slices/earnMediaSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  ClaimVideoRewardResponseDto,
  EarnMediaErrorCode,
  VideoEarnState,
  VideoFeedItemDto,
} from '@/features/wallet/types/earnMedia.types';
import {
  buildVideoHeartbeatPayload,
  computeVideoWatchStep,
} from '@/features/wallet/types/earnMedia.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { VerticalVideoPlayerCard } from './VerticalVideoPlayerCard';

const WATCH_TICK_MS = 1000;
const HEARTBEAT_INTERVAL_MS = 4000;
const HEARTBEAT_MAX_DELTA_SECONDS = 6;

const THUMB_BG_CLASSES = ['bg-[#E2F1EE]', 'bg-[#FBF0D9]', 'bg-[#E8F4EC]', 'bg-[#ECEEFB]'];

type WatchTracker = {
  sessionId: string;
  accumulatedMs: number;
  lastTickMs: number;
  lastSentSecond: number;
  lastHeartbeatMs: number;
};

/**
 * Advances the watch tracker by the elapsed real time and builds a heartbeat when one is due
 * (every 4 seconds, when first reaching `minWatchSeconds`, or when forced at playback end).
 *
 * @param tracker - Current tracker snapshot.
 * @param options - Current time, minimum watch seconds, tab visibility, and force flag.
 * @returns Next tracker snapshot, watched second, and heartbeat payload (or `null`).
 */
const advanceWatchTracker = (
  tracker: WatchTracker,
  options: {
    nowMs: number;
    minWatchSeconds: number;
    isDocumentVisible: boolean;
    forceHeartbeat: boolean;
  },
) => {
  const step = computeVideoWatchStep({
    accumulatedMs: tracker.accumulatedMs,
    deltaMs: options.nowMs - tracker.lastTickMs,
    isModalOpen: true,
    isPlaying: true,
    isDocumentVisible: options.isDocumentVisible,
  });
  const justReachedMin =
    step.watchedSecond >= options.minWatchSeconds &&
    tracker.lastSentSecond < options.minWatchSeconds;
  const isDue =
    options.forceHeartbeat ||
    justReachedMin ||
    options.nowMs - tracker.lastHeartbeatMs >= HEARTBEAT_INTERVAL_MS;
  const payload =
    step.counted && isDue
      ? buildVideoHeartbeatPayload({
          watchedSecond: step.watchedSecond,
          lastSentWatchedSecond: tracker.lastSentSecond,
          isPlaying: true,
          isDocumentVisible: options.isDocumentVisible,
          maxDeltaSeconds: HEARTBEAT_MAX_DELTA_SECONDS,
        })
      : null;

  const nextTracker: WatchTracker = {
    ...tracker,
    accumulatedMs: step.nextAccumulatedMs,
    lastTickMs: options.nowMs,
    lastSentSecond: payload ? payload.watchedSecond : tracker.lastSentSecond,
    lastHeartbeatMs: payload ? options.nowMs : tracker.lastHeartbeatMs,
  };

  return { nextTracker, watchedSecond: step.watchedSecond, payload };
};

/**
 * Counts real watched seconds for the active session and sends monotonic heartbeats every
 * 4 seconds while the video plays in a visible tab; flushes immediately when reaching
 * `minWatchSeconds` or when playback reaches the end.
 *
 * @param options - Modal visibility, active session ID, playing flag, and minimum watch seconds.
 * @returns Locally watched second for the session and an end-of-playback flush handler.
 */
const useVideoWatchHeartbeat = (options: {
  isOpen: boolean;
  sessionId: string | null;
  isPlaying: boolean;
  minWatchSeconds: number;
}) => {
  const dispatch = useAppDispatch();
  const trackerRef = useRef<WatchTracker>({
    sessionId: '',
    accumulatedMs: 0,
    lastTickMs: 0,
    lastSentSecond: 0,
    lastHeartbeatMs: 0,
  });
  const [progress, setProgress] = useState<{ sessionId: string | null; watchedSecond: number }>({
    sessionId: null,
    watchedSecond: 0,
  });

  useEffect(() => {
    const { sessionId } = options;
    let intervalId: number | null = null;

    if (options.isOpen && sessionId && options.isPlaying) {
      const startMs = Date.now();
      // Thời gian tạm dừng không được cộng: mốc tick bắt đầu lại từ lúc phát tiếp
      trackerRef.current =
        trackerRef.current.sessionId === sessionId
          ? { ...trackerRef.current, lastTickMs: startMs }
          : {
              sessionId,
              accumulatedMs: 0,
              lastTickMs: startMs,
              lastSentSecond: 0,
              lastHeartbeatMs: startMs,
            };

      intervalId = window.setInterval(() => {
        const result = advanceWatchTracker(trackerRef.current, {
          nowMs: Date.now(),
          minWatchSeconds: options.minWatchSeconds,
          isDocumentVisible: document.visibilityState === 'visible',
          forceHeartbeat: false,
        });
        trackerRef.current = result.nextTracker;
        setProgress({ sessionId, watchedSecond: result.watchedSecond });
        if (result.payload) {
          void dispatch(sendVideoSessionHeartbeat({ sessionId, payload: result.payload }));
        }
      }, WATCH_TICK_MS);
    }

    return () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [options.isOpen, options.sessionId, options.isPlaying, options.minWatchSeconds, dispatch]);

  // Gửi nhịp cuối khi phát hết video (video vẫn đang phát tới khoảnh khắc kết thúc)
  const handlePlaybackEnd = () => {
    const { sessionId } = options;
    if (
      !options.isOpen ||
      !sessionId ||
      !options.isPlaying ||
      trackerRef.current.sessionId !== sessionId
    ) {
      return;
    }

    const result = advanceWatchTracker(trackerRef.current, {
      nowMs: Date.now(),
      minWatchSeconds: options.minWatchSeconds,
      isDocumentVisible: document.visibilityState === 'visible',
      forceHeartbeat: true,
    });
    trackerRef.current = result.nextTracker;
    setProgress({ sessionId, watchedSecond: result.watchedSecond });
    if (result.payload) {
      void dispatch(sendVideoSessionHeartbeat({ sessionId, payload: result.payload }));
    }
  };

  const isCurrent = progress.sessionId !== null && progress.sessionId === options.sessionId;

  return {
    watchedSecond: isCurrent ? progress.watchedSecond : 0,
    handlePlaybackEnd,
  };
};

/**
 * Renders localized error banners mapped from video reward `SVC-5` error codes.
 *
 * @param props - Active error code/message and dismiss handler.
 * @returns `InlineAlert`, or `null` when no error is active.
 */
const VideoErrorBanner = (props: {
  errorCode: EarnMediaErrorCode | null;
  errorMessage: string | null;
  onDismiss: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (!props.errorCode && !props.errorMessage) {
    return null;
  }

  const messageByCode: Partial<Record<EarnMediaErrorCode, string>> = {
    DAILY_VIDEO_REWARD_QUOTA_EXCEEDED: t('video_err_quota'),
    VIDEO_SESSION_ALREADY_REWARDED: t('video_err_already_rewarded'),
    VIDEO_REPEAT_REWARD_NOT_ALLOWED: t('video_err_repeat_not_allowed'),
    VIDEO_WATCH_DURATION_TOO_SHORT: t('video_err_too_short'),
    SYNTHETIC_WATCH_PROGRESS_LEAP: t('video_err_progress_rejected'),
    VIDEO_HEARTBEAT_NON_MONOTONIC: t('video_err_progress_rejected'),
  };
  const mapped = props.errorCode ? messageByCode[props.errorCode] : undefined;

  return (
    <InlineAlert
      variant={mapped ? 'warning' : 'error'}
      title={t('video_err_title')}
      message={mapped ?? props.errorMessage ?? t('video_err_title')}
      onClose={props.onDismiss}
    />
  );
};

/**
 * Renders the success card after a video reward claim.
 *
 * @param props - Claim result and dismiss handler.
 * @returns Success card with `GigiMascot`.
 */
const VideoClaimSuccessCard = (props: {
  result: ClaimVideoRewardResponseDto;
  onDismiss: () => void;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="flex items-center gap-3.5 rounded-[20px] border border-[#DAD6CE] bg-[#E8F4EC] p-4">
      <GigiMascot variant="happy" size={56} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-[#1C1F26]">{t('video_success_title')}</p>
        <p className="mt-0.5 text-xs font-semibold text-[#5B6170]">
          {t('video_success_desc', {
            coins: formatCoinAmount(props.result.coinsEarned),
            remaining: formatCoinAmount(props.result.remaining),
          })}
        </p>
      </div>
      <button
        type="button"
        onClick={props.onDismiss}
        aria-label={t('video_dismiss_aria')}
        className="shrink-0 cursor-pointer rounded-full p-1.5 text-[#5B6170] hover:text-[#1C1F26]"
      >
        <AppIcon name="x" size={14} />
      </button>
    </div>
  );
};

/**
 * Renders today's video playlist with reward badges and cursor-based "load more".
 *
 * @param props - Feed items, active/rewarded IDs, daily quota, pagination flags, and handlers.
 * @returns Playlist card column.
 */
const VideoTodayList = (props: {
  items: readonly VideoFeedItemDto[];
  activeVideoId: string | null;
  rewardedVideoIds: readonly string[];
  earnedToday: number | null;
  dailyLimit: number | null;
  hasMore: boolean;
  isLoadingMore: boolean;
  onSelect: (videoId: string) => void;
  onLoadMore: () => void;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-[#DAD6CE] bg-white p-5 shadow-xs">
      <div className="flex items-center gap-2">
        <h3 className="text-xl font-bold tracking-tight text-[#1C1F26]">
          {t('video_today_heading')}
        </h3>
        <span className="flex-1" />
        {props.earnedToday !== null && props.dailyLimit !== null && (
          <Badge variant="neutral">
            {t('video_quota_pill', {
              earned: formatCoinAmount(props.earnedToday),
              limit: formatCoinAmount(props.dailyLimit),
            })}
          </Badge>
        )}
      </div>

      <ul className="flex flex-col gap-2.5">
        {props.items.map((item, index) => {
          const isActive = item.videoId === props.activeVideoId;
          const isRewarded = props.rewardedVideoIds.includes(item.videoId);

          return (
            <li key={item.videoId}>
              <button
                type="button"
                aria-current={isActive ? 'true' : undefined}
                onClick={() => {
                  props.onSelect(item.videoId);
                }}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-[20px] bg-white p-3 text-left transition-colors hover:bg-[#F7F5F0] ${
                  isActive ? 'border-2 border-[#0E7C6B]' : 'border-2 border-[#E2DED6]'
                }`}
              >
                <span
                  className={`relative flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DAD6CE] ${
                    THUMB_BG_CLASSES[index % THUMB_BG_CLASSES.length] ?? 'bg-[#E2F1EE]'
                  }`}
                >
                  {item.thumbnailUrl ? (
                    <Image
                      src={item.thumbnailUrl}
                      alt={item.title}
                      fill
                      sizes="48px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <AppIcon name="play" size={22} strokeWidth={2.4} />
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-sm font-bold text-[#1C1F26]">
                    {item.title}
                  </span>
                  <span className="block text-xs font-semibold text-[#5B6170]">
                    {isActive
                      ? t('video_item_playing', { seconds: item.durationSeconds })
                      : t('video_item_duration', { seconds: item.durationSeconds })}
                  </span>
                </span>

                {isRewarded ? (
                  <Badge variant="score" icon={<AppIcon name="check" size={12} />}>
                    {t('video_item_claimed')}
                  </Badge>
                ) : (
                  <Badge variant="warning">{`+${formatCoinAmount(item.coinReward)}`}</Badge>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {props.hasMore && (
        <Button
          variant="secondary"
          size="sm"
          fullWidth
          isLoading={props.isLoadingMore}
          onClick={props.onLoadMore}
        >
          {t('video_load_more')}
        </Button>
      )}
    </div>
  );
};

/**
 * Derives feature, quota, and reward flags for the active video.
 *
 * @param video - Current video sub-state.
 * @returns Active video item, matching session, and reward/eligibility flags.
 */
const resolveVideoEarnFlags = (video: VideoEarnState) => {
  const { rewardStatus, settings, session: rawSession, activeVideoId } = video;
  const activeVideo = video.items.find((item) => item.videoId === activeVideoId) ?? null;
  const session = rawSession && rawSession.videoId === activeVideoId ? rawSession : null;
  const isFeatureEnabled = video.feedEnabled && rewardStatus?.enabled !== false;
  const isCapReached = Boolean(rewardStatus?.dailyCapReached);
  const repeatAllowed = settings?.repeatRewardAllowed ?? rewardStatus?.repeatRewardAllowed ?? false;
  const isActiveRewarded =
    activeVideo !== null &&
    video.rewardedVideoIds.includes(activeVideo.videoId) &&
    session === null;

  return {
    activeVideo,
    session,
    isCapReached,
    repeatAllowed,
    isActiveRewarded,
    canEarn: isFeatureEnabled && !isCapReached && (!isActiveRewarded || repeatAllowed),
  };
};

/**
 * Resolves today's earned coins and daily coin limit for display.
 *
 * @param video - Current video sub-state.
 * @returns Earned coins and daily limit, each 
ull when unknown.
 */
const resolveVideoQuotaDisplay = (video: VideoEarnState) => ({
  dailyLimit: video.rewardStatus?.dailyLimit ?? video.settings?.maxCoinPerDay ?? null,
  earnedToday: video.rewardStatus?.earnedToday ?? null,
});

/**
 * Renders the modal body: loading/empty/disabled states or the player with today's playlist.
 *
 * @param props - Video sub-state, derived flags, watched seconds, and interaction handlers.
 * @returns Modal body content.
 */
const ShortVideoModalBody = (props: {
  video: VideoEarnState;
  flags: ReturnType<typeof resolveVideoEarnFlags>;
  watchedSeconds: number;
  onReload: () => void;
  onLoadMore: () => void;
  onSelectVideo: (videoId: string) => void;
  onPlayRequested: () => void;
  onPlaybackChange: (isPlaying: boolean) => void;
  onReachedEnd: () => void;
  onClaim: () => void;
}) => {
  const t = useTranslations('Wallet');
  const { video, flags } = props;
  const quota = resolveVideoQuotaDisplay(video);
  const hasLoaded = video.feedStatus === 'succeeded' || video.feedStatus === 'failed';

  if (video.feedStatus === 'loading' && video.items.length === 0) {
    return (
      <p className="py-16 text-center text-sm font-semibold text-[#5B6170]">
        {t('video_loading_feed')}
      </p>
    );
  }

  if (hasLoaded && !video.feedEnabled) {
    return (
      <EmptyState
        title={t('video_disabled_title')}
        description={t('video_disabled_desc')}
        mascotVariant="thinking"
        mascotSize={120}
      />
    );
  }

  if (hasLoaded && video.items.length === 0) {
    return (
      <EmptyState
        title={t('video_empty_title')}
        description={video.feedError ?? t('video_empty_desc')}
        mascotVariant="empty"
        mascotSize={120}
        actionLabel={t('video_reload_action')}
        onActionClick={props.onReload}
      />
    );
  }

  if (!flags.activeVideo) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <VerticalVideoPlayerCard
        key={flags.activeVideo.videoId}
        video={flags.activeVideo}
        watchedSeconds={props.watchedSeconds}
        minWatchSeconds={video.minWatchSeconds}
        canEarn={flags.canEarn || flags.isActiveRewarded}
        isRewarded={flags.isActiveRewarded && !flags.repeatAllowed}
        eligibleToClaim={video.eligibleToClaim && flags.session !== null}
        isClaiming={video.claimStatus === 'loading'}
        isStartingSession={video.sessionStatus === 'loading'}
        onPlayRequested={props.onPlayRequested}
        onPlaybackChange={props.onPlaybackChange}
        onReachedEnd={props.onReachedEnd}
        onClaim={props.onClaim}
      />

      <div className="flex flex-col gap-4">
        <VideoTodayList
          items={video.items}
          activeVideoId={video.activeVideoId}
          rewardedVideoIds={video.rewardedVideoIds}
          earnedToday={quota.earnedToday}
          dailyLimit={quota.dailyLimit}
          hasMore={video.hasMore}
          isLoadingMore={video.feedStatus === 'loading'}
          onSelect={props.onSelectVideo}
          onLoadMore={props.onLoadMore}
        />

        <InlineAlert
          variant="info"
          message={t('video_rules_notice', { limit: formatCoinAmount(quota.dailyLimit ?? 0) })}
        />
      </div>
    </div>
  );
};

/**
 * Coordinates the fullscreen short video watch-to-earn modal mounted on `/vi-xu?modal=video`.
 *
 * @param props - Visibility flag, current available coin balance, and close handler.
 * @returns Connected `ShortVideoCoinModal`.
 */
export const ShortVideoCoinModal = (props: {
  isOpen: boolean;
  availableCoin: number;
  onClose: () => void;
}) => {
  const t = useTranslations('Wallet');
  const dispatch = useAppDispatch();
  const hasClaimedInSessionRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const video = useAppSelector((state) => state.earnMedia.video);
  const flags = resolveVideoEarnFlags(video);
  const { activeVideo, session } = flags;

  const heartbeat = useVideoWatchHeartbeat({
    isOpen: props.isOpen,
    sessionId: session?.sessionId ?? null,
    isPlaying: props.isOpen && isPlaying,
    minWatchSeconds: video.minWatchSeconds,
  });

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    void dispatch(fetchVideoFeed());
    void dispatch(fetchVideoRewardStatus());
  }, [props.isOpen, dispatch]);

  useEffect(() => {
    if (props.isOpen) {
      return;
    }

    // Đóng Modal: video đã unmount (dừng phát), hủy phiên để heartbeat dừng hẳn
    dispatch(stopActiveVideoSession());
    if (hasClaimedInSessionRef.current) {
      hasClaimedInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }
  }, [props.isOpen, dispatch]);

  const handleSelectVideo = (videoId: string) => {
    setIsPlaying(false);
    dispatch(selectActiveVideo(videoId));
  };

  const handlePlayRequested = () => {
    if (!activeVideo || !flags.canEarn || session || video.sessionStatus === 'loading') {
      return;
    }
    void dispatch(startVideoSession({ videoId: activeVideo.videoId }));
  };

  const handleClaim = async () => {
    if (!session || !video.eligibleToClaim) {
      return;
    }

    const action = await dispatch(claimVideoSessionReward({ sessionId: session.sessionId }));
    if (action.meta.requestStatus === 'fulfilled') {
      hasClaimedInSessionRef.current = true;
    }
  };

  const handleDismissFeedback = () => {
    dispatch(clearVideoFeedback());
  };

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      onBack={props.onClose}
      backLabel={t('earn_back_to_wallet')}
      size="fullscreen"
      title={t('video_modal_title')}
      subtitle={t('video_modal_subtitle')}
      headerExtra={<CoinBadge amount={props.availableCoin} size="sm" />}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-10">
        {flags.isCapReached && (
          <InlineAlert
            variant="warning"
            title={t('video_cap_reached_title')}
            message={t('video_cap_reached_desc')}
          />
        )}

        <VideoErrorBanner
          errorCode={video.claimErrorCode ?? video.heartbeatErrorCode ?? video.sessionErrorCode}
          errorMessage={video.claimError ?? video.heartbeatError ?? video.sessionError}
          onDismiss={handleDismissFeedback}
        />

        {video.lastClaim && (
          <VideoClaimSuccessCard result={video.lastClaim} onDismiss={handleDismissFeedback} />
        )}

        <ShortVideoModalBody
          video={video}
          flags={flags}
          watchedSeconds={Math.max(heartbeat.watchedSecond, video.serverWatchedSeconds)}
          onReload={() => {
            void dispatch(fetchVideoFeed());
          }}
          onLoadMore={() => {
            if (video.nextCursor) {
              void dispatch(fetchVideoFeed({ cursor: video.nextCursor }));
            }
          }}
          onSelectVideo={handleSelectVideo}
          onPlayRequested={handlePlayRequested}
          onPlaybackChange={setIsPlaying}
          onReachedEnd={heartbeat.handlePlaybackEnd}
          onClaim={() => {
            void handleClaim();
          }}
        />
      </div>
    </Modal>
  );
};
