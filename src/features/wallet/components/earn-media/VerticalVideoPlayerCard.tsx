'use client';

/**
 * Khung phát một video dọc `9:16` tràn viền theo phong cách TikTok/Reels (`VerticalVideoPlayerCard`):
 * tự động phát khi hiển thị, chặn tua nhanh & khóa tốc độ 1x để bảo toàn tiến độ hợp lệ,
 * tự lặp mượt khi hết video (không tự cộng xu), và giải phóng bộ đệm media ngay khi đóng/chuyển.
 */

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { VideoFeedItemDto } from '@/features/wallet/types/earnMedia.types';
import { Env } from '@/libs/Env';

const MAX_NATURAL_PROGRESS_STEP_SECONDS = 1.5;
const SEEK_TOLERANCE_SECONDS = 0.5;

/**
 * Resolves a reward video or thumbnail URL, prefixing relative `/api/*` paths with the API Gateway origin.
 *
 * @param rawUrl - Raw video or thumbnail URL from the feed DTO.
 * @returns Absolute or valid media URL, or `undefined` when empty.
 */
const resolveRewardMediaUrl = (rawUrl: string | null | undefined): string | undefined => {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return undefined;
  }
  if (trimmed.startsWith('/api/')) {
    const gatewayOrigin = Env.NEXT_PUBLIC_API_GATEWAY_URL.replace(/\/api\/v\d+\/?$/u, '');
    return `${gatewayOrigin}${trimmed}`;
  }
  return trimmed;
};

/**
 * Checks whether a rejected `HTMLMediaElement.play()` error is a benign `AbortError` interruption.
 *
 * @param error - Unknown error thrown by `play()`.
 * @returns `true` when `error.name === 'AbortError'`.
 */
const isAbortError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';

/**
 * Starts playback on an HTML5 `<video>` element, falling back to muted autoplay when the browser
 * blocks unmuted playback (`NotAllowedError`) while ignoring `AbortError` interruptions.
 *
 * @param options - Target `<video>` element, cancellation check, unmute preference, and playing callback.
 */
const startElementPlayback = async (options: {
  element: HTMLVideoElement;
  isCancelled: () => boolean;
  preferUnmuted: boolean;
  onStarted: () => void;
}) => {
  const { element } = options;
  if (options.isCancelled() || !element.isConnected || document.visibilityState !== 'visible') {
    return;
  }

  if (options.preferUnmuted) {
    element.muted = false;
    element.defaultMuted = false;
  }

  try {
    await element.play();
    if (!options.isCancelled() && !element.paused) {
      options.onStarted();
    }
  } catch (error: unknown) {
    if (options.isCancelled() || isAbortError(error)) {
      return;
    }
    element.muted = true;
    element.defaultMuted = true;
    try {
      await element.play();
      if (!options.isCancelled() && !element.paused) {
        options.onStarted();
      }
    } catch {
      // Browser blocked even muted autoplay; tapping the video retries via user gesture.
    }
  }
};

/**
 * Renders a subtle translucent center play indicator when the user taps to pause playback.
 *
 * @returns Non-interactive center play icon overlay.
 */
const PausedCenterIndicator = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
  >
    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/45 text-white/90 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-xs">
      <svg width={28} height={28} viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5.2v13.6L19 12 8 5.2Z" />
      </svg>
    </span>
  </div>
);

/**
 * Mounts and manages the active HTML5 `<video>` element with autoplay, anti-seek guards, and cleanup.
 *
 * @param props - Active video DTO, user pause state, play trigger, earn/reward flags, and callbacks.
 * @returns Full-bleed `<video>` element with optional paused indicator.
 */
const ActiveVerticalVideoSurface = (props: {
  video: VideoFeedItemDto;
  isPausedByUser: boolean;
  playTrigger: number;
  canEarn: boolean;
  isRewarded: boolean;
  onPlayRequested: () => void;
  onPlaybackChange: (isPlaying: boolean) => void;
  onReachedEnd: () => void;
}) => {
  const t = useTranslations('Wallet');
  const videoRef = useRef<HTMLVideoElement>(null);
  const maxReachedTimeRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const resolvedVideoUrl = resolveRewardMediaUrl(props.video.videoUrl);
  const resolvedPosterUrl = resolveRewardMediaUrl(props.video.thumbnailUrl);

  const onPlaybackChangeRef = useRef(props.onPlaybackChange);

  useEffect(() => {
    onPlaybackChangeRef.current = props.onPlaybackChange;
  }, [props.onPlaybackChange]);

  useEffect(() => {
    const element = videoRef.current;
    let cancelled = false;
    let hasVisibilityListener = false;

    const markPlaying = () => {
      setIsPlaying(true);
      onPlaybackChangeRef.current(true);
    };

    const handleVisibilityChange = () => {
      if (!element) {
        return;
      }
      if (document.visibilityState !== 'visible') {
        element.pause();
        return;
      }
      if (element.paused) {
        void startElementPlayback({
          element,
          isCancelled: () => cancelled,
          preferUnmuted: false,
          onStarted: markPlaying,
        });
      }
    };

    if (element && resolvedVideoUrl) {
      if (element.getAttribute('src') !== resolvedVideoUrl) {
        element.setAttribute('src', resolvedVideoUrl);
      }

      if (props.isPausedByUser) {
        element.pause();
      } else {
        void startElementPlayback({
          element,
          isCancelled: () => cancelled,
          preferUnmuted: true,
          onStarted: markPlaying,
        });
        document.addEventListener('visibilitychange', handleVisibilityChange);
        hasVisibilityListener = true;
      }
    }

    return () => {
      cancelled = true;
      if (hasVisibilityListener) {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      element?.pause();
    };
  }, [props.isPausedByUser, props.playTrigger, resolvedVideoUrl]);

  const updatePlaying = (next: boolean) => {
    setIsPlaying(next);
    props.onPlaybackChange(next);
  };

  const replayFromStart = (element: HTMLVideoElement) => {
    element.currentTime = 0;
    void startElementPlayback({
      element,
      isCancelled: () => !element.isConnected,
      preferUnmuted: false,
      onStarted: () => {
        updatePlaying(true);
      },
    });
  };

  return (
    <div className="relative h-full w-full bg-black">
      <video
        ref={videoRef}
        src={resolvedVideoUrl}
        poster={resolvedPosterUrl}
        autoPlay
        playsInline
        preload="auto"
        disablePictureInPicture
        className="pointer-events-none h-full w-full object-cover select-none"
        onPlay={props.onPlayRequested}
        onPlaying={() => {
          updatePlaying(true);
        }}
        onCanPlay={(event) => {
          const element = event.currentTarget;
          if (
            !props.isPausedByUser &&
            document.visibilityState === 'visible' &&
            element.paused &&
            !element.ended
          ) {
            void startElementPlayback({
              element,
              isCancelled: () => !element.isConnected,
              preferUnmuted: !element.muted,
              onStarted: () => {
                updatePlaying(true);
              },
            });
          }
        }}
        onWaiting={() => {
          updatePlaying(false);
        }}
        onPause={(event) => {
          const element = event.currentTarget;
          if (element.ended) {
            props.onReachedEnd();
            if (!props.isPausedByUser) {
              replayFromStart(element);
              return;
            }
          }
          updatePlaying(false);
        }}
        onEnded={(event) => {
          const element = event.currentTarget;
          if (!props.isPausedByUser && element.paused) {
            replayFromStart(element);
          }
        }}
        onTimeUpdate={(event) => {
          const element = event.currentTarget;
          if (
            !element.seeking &&
            element.currentTime - maxReachedTimeRef.current <= MAX_NATURAL_PROGRESS_STEP_SECONDS
          ) {
            maxReachedTimeRef.current = Math.max(maxReachedTimeRef.current, element.currentTime);
          }
        }}
        onSeeking={(event) => {
          if (!props.canEarn || props.isRewarded) {
            return;
          }
          const element = event.currentTarget;
          if (
            element.currentTime > 0.25 &&
            element.currentTime > maxReachedTimeRef.current + SEEK_TOLERANCE_SECONDS
          ) {
            element.currentTime = maxReachedTimeRef.current;
          }
        }}
        onRateChange={(event) => {
          if (event.currentTarget.playbackRate !== 1) {
            event.currentTarget.playbackRate = 1;
          }
        }}
      >
        <track kind="captions" />
        {t('video_unsupported')}
      </video>

      {props.isPausedByUser && !isPlaying && <PausedCenterIndicator />}
    </div>
  );
};

/**
 * Renders a full-bleed 9:16 slide inside the TikTok-style vertical feed track.
 * Only the active slide mounts an HTML5 `<video>` element; adjacent slides render lightweight posters.
 *
 * @param props - Slide video item, active flag, user pause state, earn flags, and playback callbacks.
 * @returns Full-height slide item.
 */
export const VerticalVideoPlayerCard = (props: {
  video: VideoFeedItemDto;
  isActive: boolean;
  isPausedByUser: boolean;
  playTrigger?: number;
  canEarn: boolean;
  isRewarded: boolean;
  onPlayRequested: () => void;
  onPlaybackChange: (isPlaying: boolean) => void;
  onReachedEnd: () => void;
}) => {
  const posterUrl = resolveRewardMediaUrl(props.video.thumbnailUrl);

  if (!props.isActive) {
    return (
      <div className="relative h-full w-full shrink-0 overflow-hidden bg-[#23272D]">
        {posterUrl && (
          <Image
            src={posterUrl}
            alt={props.video.title}
            fill
            sizes="(max-width: 640px) 100vw, 480px"
            className="pointer-events-none object-cover opacity-90 select-none"
            unoptimized
          />
        )}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full shrink-0 overflow-hidden bg-black">
      <ActiveVerticalVideoSurface
        key={props.video.videoId}
        video={props.video}
        isPausedByUser={props.isPausedByUser}
        playTrigger={props.playTrigger ?? 0}
        canEarn={props.canEarn}
        isRewarded={props.isRewarded}
        onPlayRequested={props.onPlayRequested}
        onPlaybackChange={props.onPlaybackChange}
        onReachedEnd={props.onReachedEnd}
      />
    </div>
  );
};
