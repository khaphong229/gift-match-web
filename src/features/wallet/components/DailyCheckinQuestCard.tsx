'use client';

import { CheckIcon, FeatureIcon } from '@/components/icons';
import { Button, Card } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type {
  CheckinRewardPolicyDto,
  CheckinRewardScheduleItemDto,
} from '@/features/wallet/types/wallet.types';

const DEFAULT_REWARD_SCHEDULE: readonly CheckinRewardScheduleItemDto[] = [
  { streakDay: 1, coins: 10 },
  { streakDay: 2, coins: 10 },
  { streakDay: 3, coins: 15 },
  { streakDay: 4, coins: 15 },
  { streakDay: 5, coins: 20 },
  { streakDay: 6, coins: 20 },
  { streakDay: 7, coins: 50 },
];

/**
 * Renders the 7 rectangular daily streak tiles inside `DailyCheckinQuestCard` (Figma `11:2703`).
 *
 * @param props - Seven-day schedule tiers, current streak count, and calendar modal callback.
 * @returns 7-column responsive grid of interactive streak day tiles.
 */
const CheckinDayTiles = (props: {
  schedule: readonly CheckinRewardScheduleItemDto[];
  currentStreak: number;
  onOpenCalendar: () => void;
}) => (
  <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
    {props.schedule.slice(0, 7).map((tier) => {
      const isCompleted = tier.streakDay <= props.currentStreak;
      const tileClass = isCompleted
        ? 'rounded-xl bg-gm-primary-soft px-2 py-2.5 text-center transition-opacity hover:opacity-90'
        : 'rounded-xl border border-gm-outline bg-gm-canvas px-2 py-2.5 text-center transition-colors hover:border-gm-primary/45';
      const dayTextClass = isCompleted
        ? 'block text-xs font-semibold text-gm-primary-ink'
        : 'block text-xs font-semibold text-gm-ink-muted';
      const ariaLabel = `Ngày ${tier.streakDay}: +${formatCoinAmount(tier.coins)} xu — Xem lịch điểm danh`;

      return (
        <button
          key={tier.streakDay}
          type="button"
          onClick={props.onOpenCalendar}
          aria-label={ariaLabel}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 ${tileClass}`}
        >
          <span className={dayTextClass}>{`Ngày ${tier.streakDay}`}</span>
          <span className="block text-xs font-bold text-gm-ink tabular-nums">
            {`+${formatCoinAmount(tier.coins)}`}
          </span>
        </button>
      );
    })}
  </div>
);

/**
 * Renders the Daily Streak Check-in card on `/vi-xu` matching Figma `11:2703`
 * with weekly streak header, compact check-in CTA, and 7 rectangular day tiles.
 *
 * @param props - Streak counters, server reward policy, loading states, and action callbacks.
 * @returns Daily streak check-in card element.
 */
export const DailyCheckinQuestCard = (props: {
  currentStreak: number;
  todayCheckedIn: boolean;
  todayRewardCoins: number;
  rewardPolicy: CheckinRewardPolicyDto | null;
  isSubmitting: boolean;
  onCheckin: () => void;
  onOpenCalendar: () => void;
  className?: string;
}) => {
  const schedule =
    props.rewardPolicy && props.rewardPolicy.schedule.length > 0
      ? props.rewardPolicy.schedule
      : DEFAULT_REWARD_SCHEDULE;
  const baseCoins = props.rewardPolicy?.baseCoins ?? schedule[0]?.coins ?? 10;
  const displayTodayReward = props.todayRewardCoins > 0 ? props.todayRewardCoins : baseCoins;

  return (
    <Card radius="lg" padding="md" className={`flex flex-col gap-4 ${props.className ?? ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F2DEC0] bg-[#FFF8E8]">
            <FeatureIcon name="streak" size={24} />
          </span>
          <h2 className="text-lg font-bold text-gm-ink">
            {`Chuỗi điểm danh tuần này (${props.currentStreak}/7 ngày)`}
          </h2>
        </div>

        {props.todayCheckedIn ? (
          <Button
            variant="accent"
            size="sm"
            leftIcon={<CheckIcon size={14} className="text-gm-primary-ink" />}
            onClick={props.onOpenCalendar}
            className="shrink-0"
          >
            Đã điểm danh
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
            loadingText="Đang điểm danh..."
            onClick={props.onCheckin}
            className="shrink-0"
          >
            {`Điểm danh +${formatCoinAmount(displayTodayReward)} xu`}
          </Button>
        )}
      </div>

      <CheckinDayTiles
        schedule={schedule}
        currentStreak={props.currentStreak}
        onOpenCalendar={props.onOpenCalendar}
      />
    </Card>
  );
};
