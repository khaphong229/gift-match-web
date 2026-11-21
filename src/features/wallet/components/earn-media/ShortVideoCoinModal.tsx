'use client';

/**
 * Modal Xem Video Nhận Xu theo phong cách TikTok/Reels (`ShortVideoCoinModal`) mở trực tiếp trên
 * `/vi-xu?modal=video` (9:16 căn giữa trên desktop, toàn màn hình trên mobile):
 * - Video tự động phát tràn viền, vuốt dọc / lăn chuột / phím mũi tên để chuyển video mượt mà.
 * - Góc trên trái: linh vật GiftMatch (`MascotCoinRewardButton`) kèm vòng tiến độ tròn 0%–100%.
 * - Góc trên phải: nút `X` đóng modal và giải phóng tài nguyên video ngay lập tức.
 * - Không tự động cộng xu khi hết video: người dùng nhấn trực tiếp vào linh vật khi đủ 100%.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { CloseIcon, GigiMascot } from '@/components/icons';
import { Button } from '@/components/ui';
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
  EarnMediaErrorCode,
  VideoEarnState,
  VideoFeedItemDto,
} from '@/features/wallet/types/earnMedia.types';
import {
  buildVideoHeartbeatPayload,
  computeMascotRingProgress,
  computeVideoWatchStep,
  resolveTikTokSwipeIndex,
} from '@/features/wallet/types/earnMedia.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { GiftMatchMascotReward } from './GiftMatchMascotReward';
import { VerticalVideoPlayerCard } from './VerticalVideoPlayerCard';

const WATCH_TICK_MS = 100;
const HEARTBEAT_INTERVAL_MS = 4000;
const HEARTBEAT_MAX_DELTA_SECONDS = 6;
const WHEEL_COOLDOWN_MS = 450;
const WHEEL_MIN_DELTA_PX = 24;
const TAP_MAX_MOVE_PX = 8;
const CELEBRATION_DURATION_MS = 1600;
const HINT_DURATION_MS = 2400;

type WatchTracker = {
  sessionId: string;
  accumulatedMs: number;
  lastTickMs: number;
  lastSentSecond: number;
  lastHeartbeatMs: number;
};

type DragGestureState = {
  pointerId: number;
  startX: number;
  startY: number;
  lastY: number;
  lastTimeMs: number;
  velocityYPxPerMs: number;
};

type ClaimCelebrationState = {
  key: string;
  videoId: string;
  coins: number;
};

/**
 * Advances the real-time watch tracker and builds a monotonic server heartbeat when due.
 *
 * @param tracker - Current tracker snapshot.
 * @param options - Current timestamp, policy duration, visibility flag, and force-flush flag.
 * @returns Updated tracker, accumulated milliseconds, integer watched second, and optional payload.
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

  return {
    nextTracker,
    watchedMs: step.nextAccumulatedMs,
    watchedSecond: step.watchedSecond,
    payload,
  };
};

/**
 * Tracks continuous watched milliseconds (100ms resolution) while the active video plays in a
 * visible tab, pausing immediately when playback pauses, and dispatching monotonic heartbeats.
 *
 * @param options - Modal open flag, active session ID, playing flag, and minimum watch seconds.
 * @returns Locally watched milliseconds, integer watched seconds, and end-of-video flush callback.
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
  const [progress, setProgress] = useState<{
    sessionId: string | null;
    watchedMs: number;
    watchedSecond: number;
  }>({
    sessionId: null,
    watchedMs: 0,
    watchedSecond: 0,
  });

  useEffect(() => {
    const { sessionId } = options;
    let intervalId: number | null = null;

    if (options.isOpen && sessionId && options.isPlaying) {
      const startMs = Date.now();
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
        setProgress({
          sessionId,
          watchedMs: result.watchedMs,
          watchedSecond: result.watchedSecond,
        });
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
    setProgress({
      sessionId,
      watchedMs: result.watchedMs,
      watchedSecond: result.watchedSecond,
    });
    if (result.payload) {
      void dispatch(sendVideoSessionHeartbeat({ sessionId, payload: result.payload }));
    }
  };

  const isCurrent = progress.sessionId !== null && progress.sessionId === options.sessionId;

  return {
    watchedMs: isCurrent ? progress.watchedMs : 0,
    watchedSecond: isCurrent ? progress.watchedSecond : 0,
    handlePlaybackEnd,
  };
};

/**
 * Checks whether today's free rewarded views have been used up.
 *
 * @param isFeatureEnabled - Whether video coin rewards are enabled.
 * @param rewardStatus - Daily video reward status snapshot (`remaining` = free views left today).
 * @returns `true` when daily free reward turns are exhausted.
 */
const isDailyVideoCapReached = (
  isFeatureEnabled: boolean,
  rewardStatus: VideoEarnState['rewardStatus'],
): boolean => {
  if (!isFeatureEnabled || !rewardStatus) {
    return false;
  }
  const freeViewsLeft = rewardStatus.remainingFreeViewsToday ?? rewardStatus.remaining;
  if (freeViewsLeft <= 0) {
    return true;
  }
  return rewardStatus.dailyCapReached;
};

/**
 * Derives feature, quota, and reward eligibility flags for the active video.
 *
 * @param video - Current video sub-state.
 * @returns Active video item, matching session, and derived earn/rewarded flags.
 */
const resolveVideoEarnFlags = (video: VideoEarnState) => {
  const { rewardStatus, settings, session: rawSession, activeVideoId } = video;
  const activeVideo = video.items.find((item) => item.videoId === activeVideoId) ?? null;
  const session = rawSession && rawSession.videoId === activeVideoId ? rawSession : null;
  const isFeatureEnabled = video.feedEnabled && rewardStatus?.enabled !== false;
  const isCapReached = isDailyVideoCapReached(isFeatureEnabled, rewardStatus);
  const repeatAllowed = settings?.repeatRewardAllowed ?? rewardStatus?.repeatRewardAllowed ?? false;
  const isActiveRewarded =
    activeVideo !== null &&
    video.rewardedVideoIds.includes(activeVideo.videoId) &&
    session === null;
  const canRewardThisVideo = !isActiveRewarded || repeatAllowed;

  return {
    activeVideo,
    session,
    isFeatureEnabled,
    isCapReached,
    repeatAllowed,
    isActiveRewarded,
    canEarn: isFeatureEnabled && !isCapReached && canRewardThisVideo,
  };
};

/**
 * Resolves a short localized error message for known `SVC-5` video reward error codes.
 *
 * @param t - `Wallet` translation function.
 * @param video - Current video sub-state.
 * @returns Short localized message, or `null` when no error is active.
 */
const resolveShortVideoErrorHint = (
  t: ReturnType<typeof useTranslations<'Wallet'>>,
  video: VideoEarnState,
): string | null => {
  const errorCode = video.claimErrorCode ?? video.heartbeatErrorCode ?? video.sessionErrorCode;
  const fallbackMessage = video.claimError ?? video.heartbeatError ?? video.sessionError;
  if (!errorCode && !fallbackMessage) {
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
  const mapped = errorCode ? messageByCode[errorCode] : undefined;

  return mapped ?? fallbackMessage ?? t('video_err_title');
};

/**
 * Resolves the transient status pill text shown when tapping the mascot before claim eligibility.
 *
 * @param t - `Wallet` translation function.
 * @param options - Reward/quota flags and remaining watch seconds.
 * @returns Localized status hint text.
 */
const resolveMascotTapHint = (
  t: ReturnType<typeof useTranslations<'Wallet'>>,
  options: {
    isVideoRewarded: boolean;
    isFeatureEnabled: boolean;
    isCapReached: boolean;
    remainingSeconds: number;
  },
): string => {
  if (options.isVideoRewarded) {
    return t('video_status_rewarded');
  }
  if (!options.isFeatureEnabled) {
    return t('video_disabled_title');
  }
  if (options.isCapReached) {
    return t('video_cap_reached_short');
  }
  return t('video_status_remaining', { seconds: options.remainingSeconds });
};

/**
 * Locks document body scroll and wires `Escape`, `ArrowUp`, and `ArrowDown` keys while open.
 *
 * @param options - Close callback and vertical step callbacks.
 */
const useVideoModalKeysAndLock = (options: {
  onClose: () => void;
  onStepPrev: () => void;
  onStepNext: () => void;
}) => {
  const callbacksRef = useRef(options);

  useEffect(() => {
    callbacksRef.current = options;
  });

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        callbacksRef.current.onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        callbacksRef.current.onStepNext();
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        callbacksRef.current.onStepPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
};

/**
 * Renders loading or empty/disabled states centered inside the dark 9:16 modal frame.
 *
 * @param props - Video sub-state and reload handler.
 * @returns Centered state view inside the 9:16 container.
 */
const ShortVideoEmptyOrLoadingState = (props: { video: VideoEarnState; onReload: () => void }) => {
  const t = useTranslations('Wallet');

  if (props.video.feedStatus === 'loading') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-3 border-white/20 border-t-[#F2B544]" />
        <p className="text-sm font-semibold text-white/80">{t('video_loading_feed')}</p>
      </div>
    );
  }

  if (!props.video.feedEnabled) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
        <GigiMascot variant="thinking" size={96} />
        <p className="text-base font-extrabold text-white">{t('video_disabled_title')}</p>
        <p className="text-xs leading-relaxed font-medium text-white/70">
          {t('video_disabled_desc')}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center">
      <GigiMascot variant="empty" size={96} />
      <div>
        <p className="text-base font-extrabold text-white">{t('video_empty_title')}</p>
        <p className="mt-1 text-xs leading-relaxed font-medium text-white/70">
          {props.video.feedError ?? t('video_empty_desc')}
        </p>
      </div>
      <Button variant="accent" size="sm" onClick={props.onReload}>
        {t('video_reload_action')}
      </Button>
    </div>
  );
};

/**
 * Renders the vertical TikTok-style slide track with pointer drag and wheel gestures.
 *
 * @param props - Video feed items, active slide state, gesture handlers, and playback callbacks.
 * @returns Full-bleed swipeable vertical video track.
 */
const TikTokVideoFeedTrack = (props: {
  items: VideoFeedItemDto[];
  activeIndex: number;
  dragOffsetY: number;
  isDragging: boolean;
  pausedVideoId: string | null;
  playTrigger: number;
  canEarn: boolean;
  isRewarded: boolean;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
  onPointerEnd: (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => void;
  onWheel: (event: React.WheelEvent<HTMLDivElement>) => void;
  onPlayRequested: () => void;
  onPlaybackChange: (isPlaying: boolean) => void;
  onReachedEnd: () => void;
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
          : 'transition-transform duration-380 ease-[cubic-bezier(0.22,1,0.36,1)]'
      }`}
    >
      {props.items.map((item, index) => {
        const isSlideActive = index === props.activeIndex;
        const isNearby = Math.abs(index - props.activeIndex) <= 1;

        if (!isNearby) {
          return <div key={item.videoId} className="h-full w-full shrink-0 bg-black" />;
        }

        return (
          <VerticalVideoPlayerCard
            key={item.videoId}
            video={item}
            isActive={isSlideActive}
            isPausedByUser={isSlideActive && props.pausedVideoId === item.videoId}
            playTrigger={isSlideActive ? props.playTrigger : 0}
            canEarn={props.canEarn}
            isRewarded={props.isRewarded}
            onPlayRequested={() => {
              if (isSlideActive) {
                props.onPlayRequested();
              }
            }}
            onPlaybackChange={(playing) => {
              if (isSlideActive) {
                props.onPlaybackChange(playing);
              }
            }}
            onReachedEnd={() => {
              if (isSlideActive) {
                props.onReachedEnd();
              }
            }}
          />
        );
      })}
    </div>
  </div>
);

/**
 * Renders the open TikTok/Reels 9:16 modal overlay with vertical swipe gestures and mascot rewards.
 *
 * @param props - Close callback invoked when pressing `X`, clicking the backdrop, or pressing `Escape`.
 * @returns Full-bleed 9:16 vertical video feed modal.
 */
const OpenTikTokVideoModal = (props: { onClose: () => void; onClaimSucceeded: () => void }) => {
  const t = useTranslations('Wallet');
  const tCommon = useTranslations('CommonUI');
  const dispatch = useAppDispatch();

  const video = useAppSelector((state) => state.earnMedia.video);
  const flags = resolveVideoEarnFlags(video);
  const { activeVideo, session } = flags;

  const [isPlaying, setIsPlaying] = useState(false);
  const [pausedVideoId, setPausedVideoId] = useState<string | null>(null);
  const [playTrigger, setPlayTrigger] = useState(0);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [tapHint, setTapHint] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<ClaimCelebrationState | null>(null);

  const dragRef = useRef<DragGestureState | null>(null);
  const wheelLockUntilRef = useRef(0);
  const hintTimerRef = useRef<number | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);

  const activeIndex = Math.max(
    0,
    video.items.findIndex((item) => item.videoId === video.activeVideoId),
  );

  const heartbeat = useVideoWatchHeartbeat({
    isOpen: true,
    sessionId: session?.sessionId ?? null,
    isPlaying,
    minWatchSeconds: video.minWatchSeconds,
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
    if (
      !isPlaying ||
      !activeVideo ||
      !flags.canEarn ||
      session !== null ||
      video.sessionStatus !== 'idle'
    ) {
      return;
    }

    void dispatch(startVideoSession({ videoId: activeVideo.videoId }));
  }, [isPlaying, activeVideo, flags.canEarn, session, video.sessionStatus, dispatch]);

  useEffect(() => {
    if (
      video.items.length > 0 &&
      activeIndex >= video.items.length - 2 &&
      video.hasMore &&
      video.nextCursor &&
      video.feedStatus !== 'loading'
    ) {
      void dispatch(fetchVideoFeed({ cursor: video.nextCursor }));
    }
  }, [
    activeIndex,
    video.items.length,
    video.hasMore,
    video.nextCursor,
    video.feedStatus,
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

  const goToVideoIndex = (nextIndex: number) => {
    const clamped = Math.min(video.items.length - 1, Math.max(0, nextIndex));
    const target = video.items[clamped];
    if (!target || target.videoId === video.activeVideoId) {
      return;
    }

    setIsPlaying(false);
    setPausedVideoId(null);
    setTapHint(null);
    dispatch(selectActiveVideo(target.videoId));
  };

  useVideoModalKeysAndLock({
    onClose: props.onClose,
    onStepPrev: () => {
      goToVideoIndex(activeIndex - 1);
    },
    onStepNext: () => {
      goToVideoIndex(activeIndex + 1);
    },
  });

  const handlePlayRequested = () => {
    if (!activeVideo || !flags.canEarn || session || video.sessionStatus !== 'idle') {
      return;
    }
    void dispatch(startVideoSession({ videoId: activeVideo.videoId }));
  };

  const isVideoRewarded = flags.isActiveRewarded && !flags.repeatAllowed;
  const isEligibleNow = video.eligibleToClaim && session !== null;
  const effectiveWatchedMs = Math.max(heartbeat.watchedMs, video.serverWatchedSeconds * 1000);
  const effectiveWatchedSeconds = Math.max(heartbeat.watchedSecond, video.serverWatchedSeconds);
  const remainingSeconds = Math.max(1, video.minWatchSeconds - effectiveWatchedSeconds);

  const ringProgress = computeMascotRingProgress({
    watchedMs: effectiveWatchedMs,
    targetWatchMs: Math.max(1, video.minWatchSeconds) * 1000,
    canEarn: flags.canEarn || isVideoRewarded,
    eligibleToClaim: isEligibleNow,
    isRewarded: isVideoRewarded,
  });

  const handlePressMascot = async () => {
    if (!activeVideo) {
      return;
    }

    dispatch(clearVideoFeedback());

    if (isEligibleNow && session) {
      const action = await dispatch(claimVideoSessionReward({ sessionId: session.sessionId }));
      if (
        action.meta.requestStatus === 'fulfilled' &&
        claimVideoSessionReward.fulfilled.match(action)
      ) {
        props.onClaimSucceeded();
        if (celebrationTimerRef.current !== null) {
          window.clearTimeout(celebrationTimerRef.current);
        }
        setCelebration({
          key: action.payload.sessionId,
          videoId: action.payload.videoId,
          coins: action.payload.coinsEarned,
        });
        celebrationTimerRef.current = window.setTimeout(() => {
          celebrationTimerRef.current = null;
          setCelebration(null);
        }, CELEBRATION_DURATION_MS);
      }
      return;
    }

    showTransientHint(
      resolveMascotTapHint(t, {
        isVideoRewarded,
        isFeatureEnabled: flags.isFeatureEnabled,
        isCapReached: flags.isCapReached,
        remainingSeconds,
      }),
    );
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (video.items.length === 0 || (event.pointerType === 'mouse' && event.button !== 0)) {
      return;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastY: event.clientY,
      lastTimeMs: Date.now(),
      velocityYPxPerMs: 0,
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const gesture = dragRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    const nowMs = Date.now();
    const dt = Math.max(1, nowMs - gesture.lastTimeMs);
    const dyStep = event.clientY - gesture.lastY;
    const rawDeltaY = event.clientY - gesture.startY;

    const isAtEdge =
      (activeIndex === 0 && rawDeltaY > 0) ||
      (activeIndex === video.items.length - 1 && rawDeltaY < 0);

    dragRef.current = {
      ...gesture,
      lastY: event.clientY,
      lastTimeMs: nowMs,
      velocityYPxPerMs: dyStep / dt,
    };
    setDragOffsetY(isAtEdge ? rawDeltaY * 0.26 : rawDeltaY);
  };

  const finishPointerGesture = (event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const gesture = dragRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    dragRef.current = null;
    setIsDragging(false);
    setDragOffsetY(0);

    if (cancelled) {
      return;
    }

    const rawDeltaX = event.clientX - gesture.startX;
    const rawDeltaY = event.clientY - gesture.startY;

    if (Math.abs(rawDeltaX) <= TAP_MAX_MOVE_PX && Math.abs(rawDeltaY) <= TAP_MAX_MOVE_PX) {
      if (activeVideo) {
        if (!isPlaying && pausedVideoId !== activeVideo.videoId) {
          setPlayTrigger((count) => count + 1);
        } else {
          setPausedVideoId((current) =>
            current === activeVideo.videoId ? null : activeVideo.videoId,
          );
        }
      }
      return;
    }

    const targetIndex = resolveTikTokSwipeIndex({
      activeIndex,
      totalItems: video.items.length,
      deltaY: rawDeltaY,
      velocityYPxPerMs: gesture.velocityYPxPerMs,
    });
    goToVideoIndex(targetIndex);
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (video.items.length <= 1 || Math.abs(event.deltaY) < WHEEL_MIN_DELTA_PX) {
      return;
    }

    const nowMs = Date.now();
    if (nowMs < wheelLockUntilRef.current) {
      return;
    }

    wheelLockUntilRef.current = nowMs + WHEEL_COOLDOWN_MS;
    if (event.deltaY > 0) {
      goToVideoIndex(activeIndex + 1);
      return;
    }
    goToVideoIndex(activeIndex - 1);
  };

  const errorHint = resolveShortVideoErrorHint(t, video);
  const activeCelebration =
    celebration && activeVideo && celebration.videoId === activeVideo.videoId ? celebration : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <button
        type="button"
        tabIndex={-1}
        aria-label={tCommon('close')}
        onClick={props.onClose}
        className="fixed inset-0 cursor-pointer bg-black/85 backdrop-blur-sm"
      />

      <dialog
        open
        aria-modal="true"
        aria-label={t('video_modal_title')}
        className="relative z-10 m-0 h-dvh w-screen overflow-hidden border-0 bg-black p-0 text-white select-none sm:aspect-9/16 sm:h-[min(92dvh,860px)] sm:w-auto sm:rounded-[28px] sm:border sm:border-white/15 sm:shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
      >
        <button
          type="button"
          onPointerDown={(event) => {
            event.stopPropagation();
          }}
          onClick={props.onClose}
          aria-label={tCommon('close')}
          className="absolute top-3.5 right-3.5 z-30 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/75 active:scale-95"
        >
          <CloseIcon size={18} />
        </button>

        {activeVideo && (
          <GiftMatchMascotReward
            ringProgress={ringProgress}
            isAnimatingProgress={isPlaying}
            coinReward={activeVideo.coinReward}
            eligibleToClaim={isEligibleNow}
            isRewarded={isVideoRewarded}
            isClaiming={video.claimStatus === 'loading'}
            celebrationKey={activeCelebration?.key ?? null}
            celebrationCoins={activeCelebration?.coins ?? null}
            transientHint={tapHint ?? errorHint}
            onPressMascot={() => {
              void handlePressMascot();
            }}
          />
        )}

        {video.items.length === 0 ? (
          <ShortVideoEmptyOrLoadingState
            video={video}
            onReload={() => {
              void dispatch(fetchVideoFeed());
            }}
          />
        ) : (
          <TikTokVideoFeedTrack
            items={video.items}
            activeIndex={activeIndex}
            dragOffsetY={dragOffsetY}
            isDragging={isDragging}
            pausedVideoId={pausedVideoId}
            playTrigger={playTrigger}
            canEarn={flags.canEarn || isVideoRewarded}
            isRewarded={isVideoRewarded}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerEnd={finishPointerGesture}
            onWheel={handleWheel}
            onPlayRequested={handlePlayRequested}
            onPlaybackChange={setIsPlaying}
            onReachedEnd={heartbeat.handlePlaybackEnd}
          />
        )}
      </dialog>
    </div>
  );
};

/**
 * Coordinates the TikTok/Reels vertical short-video modal mounted on `/vi-xu?modal=video`.
 * Immediately unmounts media and stops sessions upon close.
 *
 * @param props - Visibility flag and close callback.
 * @returns Connected `ShortVideoCoinModal` when open, or `null` when closed.
 */
export const ShortVideoCoinModal = (props: { isOpen: boolean; onClose: () => void }) => {
  const dispatch = useAppDispatch();
  const hasClaimedInSessionRef = useRef(false);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(clearVideoFeedback());
    void dispatch(fetchVideoFeed());
    void dispatch(fetchVideoRewardStatus());
  }, [props.isOpen, dispatch]);

  useEffect(() => {
    if (props.isOpen) {
      return;
    }

    dispatch(stopActiveVideoSession());
    dispatch(clearVideoFeedback());
    if (hasClaimedInSessionRef.current) {
      hasClaimedInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }
  }, [props.isOpen, dispatch]);

  if (!props.isOpen) {
    return null;
  }

  const handleClose = () => {
    dispatch(stopActiveVideoSession());
    dispatch(clearVideoFeedback());
    if (hasClaimedInSessionRef.current) {
      hasClaimedInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }
    props.onClose();
  };

  return (
    <OpenTikTokVideoModal
      onClose={handleClose}
      onClaimSucceeded={() => {
        hasClaimedInSessionRef.current = true;
      }}
    />
  );
};
