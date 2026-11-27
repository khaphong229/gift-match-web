'use client';

/**
 * Nút linh vật GiftMatch nổi ở góc trên bên trái modal 9:16 (`GiftMatchMascotReward`):
 * dùng chung cho Xem Video Nhận Xu và Lướt Quà Nhận Xu — hiển thị vòng tiến độ tròn 0%–100%,
 * phát sáng & nhún nhảy khi đủ điều kiện nhận thưởng, và tung hiệu ứng xu bay khi nhận thành công.
 */

import { useTranslations } from 'next-intl';
import type { GigiVariant } from '@/components/icons';
import { AppIcon, GigiCoinIcon, GigiMascot } from '@/components/icons';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import { calculateSvgCircleDashOffset } from '@/features/wallet/types/earnMedia.types';

const MASCOT_RING_SIZE = 56;
const MASCOT_RING_CENTER = MASCOT_RING_SIZE / 2;
const MASCOT_RING_RADIUS = 24.5;
const MASCOT_RING_CIRCUMFERENCE = 2 * Math.PI * MASCOT_RING_RADIUS;

const COIN_PARTICLE_CLASSES = [
  'gm-coin-particle-1',
  'gm-coin-particle-2',
  'gm-coin-particle-3',
  'gm-coin-particle-4',
  'gm-coin-particle-5',
] as const;

/**
 * Renders the burst of flying Gift Coins and `+xu` badge upon a successful reward claim.
 *
 * @param props - Unique claim key and credited coin amount.
 * @returns Non-interactive celebration overlay anchored to the mascot.
 */
const FlyingCoinCelebration = (props: { claimKey: string; coinsEarned: number }) => {
  const t = useTranslations('Wallet');

  return (
    <div
      key={props.claimKey}
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-40"
    >
      <div className="relative top-12 left-4">
        {COIN_PARTICLE_CLASSES.map((particleClass) => (
          <span
            key={particleClass}
            className={`absolute top-0 left-0 animate-gm-coin-fly opacity-0 ${particleClass}`}
          >
            <GigiCoinIcon size={22} className="drop-shadow-[0_4px_10px_rgba(242,181,68,0.75)]" />
          </span>
        ))}
      </div>

      <span className="absolute top-3 left-16 inline-flex animate-gm-plus-rise items-center gap-1 rounded-full border border-[#F2B544] bg-[#1C1F26]/90 px-3 py-1 text-xs font-extrabold whitespace-nowrap text-[#F2B544] shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
        <GigiCoinIcon size={15} />
        <span>
          {t('video_mascot_claimed_plus', { coins: formatCoinAmount(props.coinsEarned) })}
        </span>
      </span>
    </div>
  );
};

/**
 * Resolves the `GigiMascot` expression for the current watch/interaction and reward state.
 *
 * @param options - Eligibility, rewarded, and paused flags.
 * @returns Matching `GigiVariant`.
 */
const resolveMascotVariant = (options: {
  eligibleToClaim: boolean;
  isRewarded: boolean;
  isPaused: boolean;
}): GigiVariant => {
  if (options.isRewarded) {
    return 'happy';
  }
  if (options.eligibleToClaim) {
    return 'coin';
  }
  if (options.isPaused) {
    return 'thinking';
  }
  return 'default';
};

/**
 * Resolves the SVG stroke color for the circular mascot progress ring.
 *
 * @param options - Rewarded, eligible, and paused flags.
 * @returns CSS color string.
 */
const resolveRingStroke = (options: {
  isRewarded: boolean;
  eligibleToClaim: boolean;
  isPaused: boolean;
}): string => {
  if (options.isRewarded) {
    return '#3BA99C';
  }
  if (options.isPaused && !options.eligibleToClaim) {
    return 'rgba(242,181,68,0.48)';
  }
  return '#F2B544';
};

/**
 * Resolves the CSS transition class for the SVG `stroke-dashoffset` animation.
 *
 * @param isAnimating - Whether progress is actively advancing.
 * @param stepMs - Tick interval in milliseconds (`1000` for 1s ticks, `150` default).
 * @returns Tailwind transition utility classes.
 */
const resolveRingTransitionClass = (isAnimating: boolean, stepMs?: number): string => {
  if (!isAnimating) {
    return 'transition-none';
  }
  if (stepMs && stepMs >= 800) {
    return 'transition-[stroke-dashoffset] duration-1000 ease-linear';
  }
  return 'transition-[stroke-dashoffset] duration-150 ease-linear';
};

/**
 * Renders the top-left GiftMatch mascot reward button with circular progress ring and claim effects.
 *
 * @param props - Progress ratio, animation/claim flags, coin reward, celebration state, and tap handler.
 * @returns Floating mascot reward control for 9:16 video and gift-swipe modals.
 */
export const GiftMatchMascotReward = (props: {
  ringProgress: number;
  isAnimatingProgress: boolean;
  isPaused?: boolean;
  progressStepMs?: number;
  coinReward: number;
  watchingAriaLabel?: string;
  eligibleToClaim: boolean;
  isRewarded: boolean;
  isClaiming: boolean;
  celebrationKey: string | null;
  celebrationCoins: number | null;
  transientHint: string | null;
  onPressMascot: () => void;
}) => {
  const t = useTranslations('Wallet');
  const isPaused = Boolean(props.isPaused);

  const dashOffset = calculateSvgCircleDashOffset(MASCOT_RING_CIRCUMFERENCE, props.ringProgress, 1);
  const mascotVariant = resolveMascotVariant({
    eligibleToClaim: props.eligibleToClaim,
    isRewarded: props.isRewarded,
    isPaused,
  });
  const ringStroke = resolveRingStroke({
    isRewarded: props.isRewarded,
    eligibleToClaim: props.eligibleToClaim,
    isPaused,
  });
  const ringTransitionClass = resolveRingTransitionClass(
    props.isAnimatingProgress,
    props.progressStepMs,
  );

  const buttonGlowClass = props.eligibleToClaim
    ? 'shadow-[0_0_24px_rgba(242,181,68,0.85)] ring-2 ring-[#F2B544]/75'
    : 'shadow-[0_6px_18px_rgba(0,0,0,0.45)]';

  const formattedCoins = formatCoinAmount(Math.max(0, props.coinReward));
  const ariaLabel = props.eligibleToClaim
    ? t('video_mascot_aria_claim', { coins: formattedCoins })
    : (props.watchingAriaLabel ?? t('video_mascot_aria_watching'));

  return (
    <div
      className="absolute top-3.5 left-3.5 z-30 flex items-center gap-2"
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
    >
      <div className="relative">
        {props.eligibleToClaim && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1.5 animate-gm-mascot-glow rounded-full bg-[#F2B544]/40 blur-xs"
          />
        )}

        <button
          type="button"
          disabled={props.isClaiming}
          aria-label={ariaLabel}
          onClick={(event) => {
            event.stopPropagation();
            props.onPressMascot();
          }}
          className={`relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-black/55 backdrop-blur-md transition-transform active:scale-95 disabled:cursor-wait ${buttonGlowClass}`}
        >
          <svg
            width={MASCOT_RING_SIZE}
            height={MASCOT_RING_SIZE}
            viewBox={`0 0 ${MASCOT_RING_SIZE} ${MASCOT_RING_SIZE}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <circle
              cx={MASCOT_RING_CENTER}
              cy={MASCOT_RING_CENTER}
              r={MASCOT_RING_RADIUS}
              fill="none"
              stroke="rgba(255,255,255,0.24)"
              strokeWidth={3.5}
            />
            <circle
              cx={MASCOT_RING_CENTER}
              cy={MASCOT_RING_CENTER}
              r={MASCOT_RING_RADIUS}
              fill="none"
              stroke={ringStroke}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeDasharray={MASCOT_RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${MASCOT_RING_CENTER} ${MASCOT_RING_CENTER})`}
              className={ringTransitionClass}
            />
          </svg>

          <span
            className={`inline-flex items-center justify-center ${
              props.eligibleToClaim ? 'animate-gm-mascot-ready' : ''
            } ${props.isClaiming ? 'animate-pulse' : ''}`}
          >
            <GigiMascot variant={mascotVariant} size={36} />
          </span>

          {props.isRewarded && (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#12141A] bg-[#15803D] text-white"
            >
              <AppIcon name="check" size={11} strokeWidth={3} />
            </span>
          )}
        </button>

        {props.celebrationKey !== null && props.celebrationCoins !== null && (
          <FlyingCoinCelebration
            claimKey={props.celebrationKey}
            coinsEarned={props.celebrationCoins}
          />
        )}
      </div>

      {props.eligibleToClaim && !props.isRewarded && props.celebrationKey === null && (
        <button
          type="button"
          disabled={props.isClaiming}
          onClick={(event) => {
            event.stopPropagation();
            props.onPressMascot();
          }}
          className="inline-flex animate-gm-mascot-ready cursor-pointer items-center gap-1 rounded-full border border-[#F2B544] bg-[#1C1F26]/85 px-3 py-1 text-xs font-extrabold text-[#F2B544] shadow-[0_6px_18px_rgba(0,0,0,0.4)] backdrop-blur-md active:scale-95"
        >
          <AppIcon name="sparkle" size={13} />
          <span>{t('video_mascot_ready_pill', { coins: formattedCoins })}</span>
        </button>
      )}

      {!props.eligibleToClaim && props.celebrationKey === null && props.transientHint !== null && (
        <span className="pointer-events-none max-w-[260px] truncate rounded-full border border-white/15 bg-black/65 px-3 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-md">
          {props.transientHint}
        </span>
      )}
    </div>
  );
};
