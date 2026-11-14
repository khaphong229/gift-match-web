'use client';

/**
 * Khung phát video dọc `aspect-[9/16]` trong `ShortVideoCoinModal`: chặn tua tiến, khóa tốc độ
 * phát 1x, tự dừng khi ẩn tab và hiển thị vòng tiến độ xem thực `watchedSeconds / minWatchSeconds`.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button } from '@/components/ui';
import { formatCoinAmount, formatCountdownMmSs } from '@/features/billing/utils/billingHttp';
import type { VideoFeedItemDto } from '@/features/wallet/types/earnMedia.types';
import { calculateSvgCircleDashOffset } from '@/features/wallet/types/earnMedia.types';

const MAX_NATURAL_PROGRESS_STEP_SECONDS = 1.5;
const SEEK_TOLERANCE_SECONDS = 0.5;
const STATUS_RING_RADIUS = 16;
const STATUS_RING_CIRCUMFERENCE = 2 * Math.PI * STATUS_RING_RADIUS;

/**
 * Renders a compact player control glyph (play, pause, volume, muted).
 *
 * @param props - Glyph name.
 * @returns Inline SVG icon.
 */
const PlaybackGlyph = (props: { name: 'play' | 'pause' | 'volume' | 'muted' }) => (
  <svg
    width={18}
    height={18}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {props.name === 'play' && <path d="M7 4.5v15l12-7.5Z" fill="currentColor" />}
    {props.name === 'pause' && <path d="M8 5v14M16 5v14" />}
    {props.name !== 'play' && props.name !== 'pause' && <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4Z" />}
    {props.name === 'volume' && <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
    {props.name === 'muted' && <path d="m16 9.5 5 5M21 9.5l-5 5" />}
  </svg>
);

/**
 * Renders the floating reward status box with the real watch progress ring.
 *
 * @param props - Watched/minimum seconds, reward amount, and reward state flags.
 * @returns Status box overlay.
 */
const WatchStatusBox = (props: {
  watchedSeconds: number;
  minWatchSeconds: number;
  coinReward: number;
  isRewarded: boolean;
  eligibleToClaim: boolean;
}) => {
  const t = useTranslations('Wallet');
  const remaining = Math.max(0, props.minWatchSeconds - props.watchedSeconds);
  const dashOffset = calculateSvgCircleDashOffset(
    STATUS_RING_CIRCUMFERENCE,
    props.isRewarded ? props.minWatchSeconds : props.watchedSeconds,
    props.minWatchSeconds,
  );

  let detail = t('video_status_remaining', { seconds: remaining });
  if (props.isRewarded) {
    detail = t('video_status_rewarded');
  } else if (props.eligibleToClaim) {
    detail = t('video_status_eligible');
  }

  return (
    <output className="flex items-center gap-3 rounded-[20px] border border-[#DAD6CE] bg-white px-3.5 py-3 shadow-[0_4px_14px_rgba(28,31,38,0.12)]">
      <svg width={40} height={40} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
        <circle
          cx={20}
          cy={20}
          r={STATUS_RING_RADIUS}
          fill="none"
          stroke="#EFECE6"
          strokeWidth={4}
        />
        <circle
          cx={20}
          cy={20}
          r={STATUS_RING_RADIUS}
          fill="none"
          stroke="#0E7C6B"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={STATUS_RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 20 20)"
          className="transition-[stroke-dashoffset] duration-700 ease-linear"
        />
      </svg>
      <div className="min-w-0">
        <p className="text-sm font-bold text-[#1C1F26]">
          {t('video_status_watch_to_earn', { coins: formatCoinAmount(props.coinReward) })}
        </p>
        <p className="text-xs font-semibold text-[#5B6170]">{detail}</p>
      </div>
    </output>
  );
};

/**
 * Renders the claim action beneath the player; enabled only when the server reports `eligibleToClaim`.
 *
 * @param props - Reward state flags, remaining seconds, and claim handler.
 * @returns Claim button.
 */
const ClaimActionButton = (props: {
  coinReward: number;
  remainingSeconds: number;
  isRewarded: boolean;
  eligibleToClaim: boolean;
  isClaiming: boolean;
  onClaim: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (props.isRewarded) {
    return (
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        disabled
        leftIcon={<AppIcon name="check" size={18} />}
      >
        {t('video_claimed_action')}
      </Button>
    );
  }

  return (
    <Button
      variant="accent"
      size="lg"
      fullWidth
      disabled={!props.eligibleToClaim}
      isLoading={props.isClaiming}
      loadingText={t('video_claim_loading')}
      leftIcon={<AppIcon name={props.eligibleToClaim ? 'coin' : 'lock'} size={18} />}
      onClick={props.onClaim}
    >
      {props.eligibleToClaim
        ? t('video_claim_action', { coins: formatCoinAmount(props.coinReward) })
        : t('video_claim_locked', { seconds: props.remainingSeconds })}
    </Button>
  );
};

/**
 * Renders the vertical 9:16 player card with anti-seek guards and custom controls.
 *
 * @param props - Video item, progress values, reward flags, and playback callbacks.
 * @returns Player card with status overlay and claim action.
 */
export const VerticalVideoPlayerCard = (props: {
  video: VideoFeedItemDto;
  watchedSeconds: number;
  minWatchSeconds: number;
  canEarn: boolean;
  isRewarded: boolean;
  eligibleToClaim: boolean;
  isClaiming: boolean;
  isStartingSession: boolean;
  onPlayRequested: () => void;
  onPlaybackChange: (isPlaying: boolean) => void;
  onReachedEnd: () => void;
  onClaim: () => void;
}) => {
  const t = useTranslations('Wallet');
  const videoRef = useRef<HTMLVideoElement>(null);
  const maxReachedTimeRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaDuration, setMediaDuration] = useState(props.video.durationSeconds);

  useEffect(() => {
    const element = videoRef.current;
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        element?.pause();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      element?.pause();
    };
  }, []);

  const updatePlaying = (next: boolean) => {
    setIsPlaying(next);
    props.onPlaybackChange(next);
  };

  const handleTogglePlay = () => {
    const element = videoRef.current;
    if (!element) {
      return;
    }
    if (element.paused) {
      void element.play();
      return;
    }
    element.pause();
  };

  const safeDuration = mediaDuration > 0 ? mediaDuration : props.video.durationSeconds;
  const progressPercent = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;
  const remainingSeconds = Math.max(0, props.minWatchSeconds - props.watchedSeconds);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[380px] overflow-hidden rounded-[32px] border border-[#DAD6CE] bg-[#1C1F26] shadow-[0_12px_32px_rgba(28,31,38,0.18)]">
        <video
          ref={videoRef}
          src={props.video.videoUrl}
          poster={props.video.thumbnailUrl ?? undefined}
          muted={isMuted}
          playsInline
          preload="metadata"
          disablePictureInPicture
          className="h-full w-full object-cover"
          onPlay={props.onPlayRequested}
          onPlaying={() => {
            updatePlaying(true);
          }}
          onWaiting={() => {
            updatePlaying(false);
          }}
          onPause={(event) => {
            // Sự kiện pause xảy ra ngay trước ended: gửi nhịp heartbeat cuối khi phát hết video
            if (event.currentTarget.ended) {
              props.onReachedEnd();
            }
            updatePlaying(false);
          }}
          onLoadedMetadata={(event) => {
            if (Number.isFinite(event.currentTarget.duration)) {
              setMediaDuration(event.currentTarget.duration);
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
            setCurrentTime(element.currentTime);
          }}
          onSeeking={(event) => {
            const element = event.currentTarget;
            if (element.currentTime > maxReachedTimeRef.current + SEEK_TOLERANCE_SECONDS) {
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

        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 bg-linear-to-b from-[#1C1F26]/80 to-transparent p-4 text-white">
          <Badge variant="neutral" className="self-start">
            {t('video_sponsored_badge')}
          </Badge>
          <p className="line-clamp-2 text-lg leading-tight font-bold">{props.video.title}</p>
        </div>

        {props.canEarn && (
          <div className="absolute inset-x-3 top-24">
            <WatchStatusBox
              watchedSeconds={props.watchedSeconds}
              minWatchSeconds={props.minWatchSeconds}
              coinReward={props.video.coinReward}
              isRewarded={props.isRewarded}
              eligibleToClaim={props.eligibleToClaim}
            />
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-[#17121F]/85 px-4 py-3.5 text-white">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? t('video_pause_aria') : t('video_play_aria')}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
          >
            <PlaybackGlyph name={isPlaying ? 'pause' : 'play'} />
          </button>

          <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#3A3F4C]">
            <div className="h-full bg-[#CFE8D8]" style={{ width: `${progressPercent}%` }} />
          </div>

          <span className="shrink-0 text-xs font-bold tabular-nums">
            {`${formatCountdownMmSs(currentTime)} / ${formatCountdownMmSs(safeDuration)}`}
          </span>

          <button
            type="button"
            onClick={() => {
              setIsMuted((current) => !current);
            }}
            aria-label={isMuted ? t('video_unmute_aria') : t('video_mute_aria')}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
          >
            <PlaybackGlyph name={isMuted ? 'muted' : 'volume'} />
          </button>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[380px] flex-col gap-2">
        <Badge variant="neutral" icon={<AppIcon name="lock" size={12} />} className="self-center">
          {t('video_no_seek_badge')}
        </Badge>

        {props.isStartingSession && (
          <p className="text-center text-xs font-semibold text-[#5B6170]">
            {t('video_starting_session')}
          </p>
        )}

        {props.canEarn && (
          <ClaimActionButton
            coinReward={props.video.coinReward}
            remainingSeconds={remainingSeconds}
            isRewarded={props.isRewarded}
            eligibleToClaim={props.eligibleToClaim}
            isClaiming={props.isClaiming}
            onClaim={props.onClaim}
          />
        )}
      </div>
    </div>
  );
};
