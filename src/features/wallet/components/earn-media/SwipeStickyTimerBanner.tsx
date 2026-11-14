'use client';

/**
 * Thanh sticky nền `#14213D` trong `SwipeProductCoinModal` hiển thị vòng tròn tiến độ SVG
 * đếm ngược giây tương tác thực, thông điệp trạng thái và bộ đếm lượt thưởng hôm nay.
 */

import { useTranslations } from 'next-intl';
import { AppIcon, FeatureIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import { calculateSvgCircleDashOffset } from '@/features/wallet/types/earnMedia.types';

const RING_RADIUS = 27;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Visual status of the swipe timer banner.
 */
export type SwipeBannerStatus =
  | 'loading'
  | 'pick'
  | 'counting'
  | 'paused-idle'
  | 'paused-hidden'
  | 'completing'
  | 'rewarded'
  | 'already-rewarded'
  | 'cap-reached';

/**
 * Renders the ring center content (remaining seconds or a status icon).
 *
 * @param props - Banner status and remaining seconds.
 * @returns Centered ring label.
 */
const RingCenterLabel = (props: { status: SwipeBannerStatus; remainingSeconds: number }) => {
  if (props.status === 'rewarded' || props.status === 'already-rewarded') {
    return <AppIcon name="check" size={24} strokeWidth={2.6} className="text-[#F2B544]" />;
  }

  if (props.status === 'cap-reached') {
    return <AppIcon name="lock" size={22} className="text-[#C9D1E8]" />;
  }

  if (props.status === 'loading' || props.status === 'pick' || props.status === 'completing') {
    return <AppIcon name="clock" size={22} className="text-[#C9D1E8]" />;
  }

  return <span className="text-lg font-bold">{`${props.remainingSeconds}s`}</span>;
};

/**
 * Renders the sticky navy timer banner matching `Swipe-Coin-ncj3.html`.
 *
 * @param props - Timer status, active/target seconds, reward amount, daily quota, and next-product handler.
 * @returns Sticky banner element.
 */
export const SwipeStickyTimerBanner = (props: {
  status: SwipeBannerStatus;
  activeSeconds: number;
  minDurationSeconds: number;
  rewardCoin: number;
  rewardedTodayCount: number;
  dailyRewardCap: number;
  onNextProduct: () => void;
}) => {
  const t = useTranslations('Wallet');
  const remainingSeconds = Math.max(0, props.minDurationSeconds - props.activeSeconds);
  const isDone = props.status === 'rewarded' || props.status === 'already-rewarded';
  const ringValue = isDone ? props.minDurationSeconds : props.activeSeconds;
  const dashOffset = calculateSvgCircleDashOffset(
    RING_CIRCUMFERENCE,
    ringValue,
    props.minDurationSeconds,
  );
  const coinsLabel = formatCoinAmount(props.rewardCoin);

  const titleByStatus: Record<SwipeBannerStatus, string> = {
    loading: t('swipe_banner_loading'),
    pick: t('swipe_banner_pick_product'),
    counting: t('swipe_banner_counting', { seconds: remainingSeconds, coins: coinsLabel }),
    'paused-idle': t('swipe_banner_paused_idle'),
    'paused-hidden': t('swipe_banner_paused_hidden'),
    completing: t('swipe_banner_completing'),
    rewarded: t('swipe_banner_rewarded', { coins: coinsLabel }),
    'already-rewarded': t('swipe_banner_already_rewarded'),
    'cap-reached': t('swipe_banner_cap_reached'),
  };

  const showNextAction = isDone && props.status !== 'cap-reached';
  const hint = isDone ? t('swipe_banner_next_hint') : t('swipe_banner_hint');

  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center gap-4 rounded-[22px] bg-[#14213D] px-5 py-4 text-white shadow-[0_12px_30px_rgba(20,33,61,0.25)] sm:flex-nowrap">
      <div className="relative h-16 w-16 shrink-0">
        <svg width={64} height={64} viewBox="0 0 64 64" aria-hidden="true">
          <circle
            cx={32}
            cy={32}
            r={RING_RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.15)"
            strokeWidth={6}
          />
          <circle
            cx={32}
            cy={32}
            r={RING_RADIUS}
            fill="none"
            stroke="#F2B544"
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 32 32)"
            className="transition-[stroke-dashoffset] duration-700 ease-linear"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center">
          <RingCenterLabel status={props.status} remainingSeconds={remainingSeconds} />
        </span>
      </div>

      <div className="min-w-0 flex-1" aria-live="polite">
        <p className="text-base font-bold sm:text-lg">{titleByStatus[props.status]}</p>
        <p className="mt-0.5 text-xs text-[#C9D1E8] sm:text-[13px]">{hint}</p>
      </div>

      <div className="flex items-center gap-3">
        {showNextAction && (
          <Button
            variant="accent"
            size="sm"
            rightIcon={<AppIcon name="arrow-right" size={14} />}
            onClick={props.onNextProduct}
          >
            {t('swipe_next_product_action')}
          </Button>
        )}

        <div className="flex flex-col items-end gap-1">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <FeatureIcon name="coin" size={22} />
            {`+${coinsLabel}`}
          </span>
          {props.dailyRewardCap > 0 && (
            <span className="text-xs text-[#C9D1E8]">
              {t('swipe_banner_quota', {
                count: props.rewardedTodayCount,
                cap: props.dailyRewardCap,
              })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
