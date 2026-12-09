'use client';

/**
 * Nút linh vật GiftMatch nổi ở góc trên bên trái modal 9:16 (`GiftMatchMascotReward`):
 * dùng chung cho Xem Video Nhận Xu và Lướt Quà Nhận Xu — hiển thị vòng tiến độ tròn 0%–100%,
 * phát sáng & nhún nhảy khi đủ điều kiện nhận thưởng, và tung hiệu ứng xu bay khi nhận thành công.
 */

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
 * @param props - Unique claim key, credited coin amount, and badge placement.
 * @returns Non-interactive celebration overlay anchored to the mascot.
 */
const FlyingCoinCelebration = (props: {
  claimKey: string;
  coinsEarned: number;
  placement?: 'right' | 'top';
}) => (
  <div
    key={props.claimKey}
    aria-hidden="true"
    className="pointer-events-none absolute top-0 left-0 z-40"
  >
    <div className="relative top-12 left-4">
      {COIN_PARTICLE_CLASSES.map((particleClass) => (
        <span
          key={particleClass}
          className={`absolute top-0 left-0 animate-gm-coin-fly opacity-0 motion-reduce:animate-none ${particleClass}`}
        >
          <GigiCoinIcon size={22} className="drop-shadow-sm" />
        </span>
      ))}
    </div>

    <span
      className={`absolute inline-flex animate-gm-plus-rise items-center gap-1 rounded-full border border-gm-coin bg-gm-ink/90 px-3 py-1 text-xs font-semibold whitespace-nowrap text-gm-coin shadow-gm-modal motion-reduce:animate-none ${
        props.placement === 'top' ? '-top-10 left-0' : 'top-3 left-16'
      }`}
    >
      <GigiCoinIcon size={15} />
      <span>{`+${formatCoinAmount(props.coinsEarned)} xu`}</span>
    </span>
  </div>
);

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
 * Resolves the SVG stroke color for the circular mascot progress ring using design tokens.
 *
 * @param options - Rewarded, eligible, and paused flags.
 * @returns CSS token color string.
 */
const resolveRingStroke = (options: {
  isRewarded: boolean;
  eligibleToClaim: boolean;
  isPaused: boolean;
}): string => {
  if (options.isRewarded) {
    return 'var(--color-gm-primary)';
  }
  if (options.isPaused && !options.eligibleToClaim) {
    return 'color-mix(in srgb, var(--color-gm-coin) 48%, transparent)';
  }
  return 'var(--color-gm-coin)';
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
    return 'transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none';
  }
  return 'transition-[stroke-dashoffset] duration-150 ease-linear motion-reduce:transition-none';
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
  layout?: 'overlay' | 'inline';
  hideStatusBadge?: boolean;
  onPressMascot: () => void;
}) => {
  const isPaused = Boolean(props.isPaused);
  const isInline = props.layout === 'inline';
  const showStatusBadge = !props.hideStatusBadge;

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
    ? 'shadow-gm-modal ring-2 ring-gm-coin/75'
    : 'shadow-gm-card-hover';

  const formattedCoins = formatCoinAmount(Math.max(0, props.coinReward));
  const ariaLabel = props.eligibleToClaim
    ? `Nhấn vào linh vật để nhận +${formattedCoins} xu`
    : (props.watchingAriaLabel ?? 'Tiến độ xem video nhận xu');

  return (
    <div
      className={
        isInline
          ? 'relative flex shrink-0 items-center gap-2'
          : 'absolute top-3.5 left-3.5 z-30 flex items-center gap-2'
      }
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
    >
      <div className="relative">
        {props.eligibleToClaim && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1.5 animate-gm-mascot-glow rounded-full bg-gm-coin/40 blur-xs motion-reduce:animate-none"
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
              props.eligibleToClaim ? 'animate-gm-mascot-ready motion-reduce:animate-none' : ''
            } ${props.isClaiming ? 'animate-pulse motion-reduce:animate-none' : ''}`}
          >
            <GigiMascot variant={mascotVariant} size={36} />
          </span>

          {props.isRewarded && (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-gm-ink bg-gm-success text-white"
            >
              <AppIcon name="check" size={11} strokeWidth={3} />
            </span>
          )}
        </button>

        {props.celebrationKey !== null && props.celebrationCoins !== null && (
          <FlyingCoinCelebration
            claimKey={props.celebrationKey}
            coinsEarned={props.celebrationCoins}
            placement={isInline ? 'top' : 'right'}
          />
        )}
      </div>

      {showStatusBadge &&
        props.eligibleToClaim &&
        !props.isRewarded &&
        props.celebrationKey === null && (
          <button
            type="button"
            disabled={props.isClaiming}
            onClick={(event) => {
              event.stopPropagation();
              props.onPressMascot();
            }}
            className="inline-flex animate-gm-mascot-ready cursor-pointer items-center gap-1 rounded-full border border-gm-coin bg-gm-ink/85 px-3 py-1 text-xs font-semibold text-gm-coin shadow-gm-card-hover backdrop-blur-md active:scale-95 motion-reduce:animate-none"
          >
            <AppIcon name="sparkle" size={13} />
            <span>{`+${formattedCoins} xu · Chạm nhận`}</span>
          </button>
        )}

      {showStatusBadge &&
        !props.eligibleToClaim &&
        props.celebrationKey === null &&
        props.transientHint !== null && (
          <span className="pointer-events-none max-w-65 truncate rounded-full border border-white/15 bg-black/65 px-3 py-1 text-xs font-semibold text-white/95 backdrop-blur-md">
            {props.transientHint}
          </span>
        )}
    </div>
  );
};
