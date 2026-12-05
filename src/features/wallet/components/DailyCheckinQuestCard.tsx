'use client';

import { AppIcon, CheckIcon } from '@/components/icons';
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
 * Renders the compact 7-day circular streak badges (N1–N7) inside the check-in bar.
 *
 * @param props - Schedule tiers, current streak count, and calendar modal trigger.
 * @returns Row of interactive circular streak day indicators.
 */
const CheckinDayCircles = (props: {
  schedule: readonly CheckinRewardScheduleItemDto[];
  currentStreak: number;
  onOpenCalendar: () => void;
}) => (
  <div className="flex flex-wrap items-center gap-2">
    {props.schedule.map((tier) => {
      const isCompleted = tier.streakDay <= props.currentStreak;
      const circleClass = isCompleted
        ? 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink hover:border-gm-primary-hover'
        : 'border-gm-outline bg-gm-surface-muted text-gm-ink-muted hover:border-gm-ink-muted/40';
      const label = `Ngày ${tier.streakDay}: +${formatCoinAmount(tier.coins)} xu — Xem lịch tháng`;

      return (
        <button
          key={tier.streakDay}
          type="button"
          onClick={props.onOpenCalendar}
          title={label}
          aria-label={label}
          className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-[1.5px] text-xs font-semibold transition-colors sm:h-9.5 sm:w-9.5 ${circleClass}`}
        >
          {`N${tier.streakDay}`}
        </button>
      );
    })}
  </div>
);

/**
 * Renders the compact horizontal Daily Streak Check-in card on `/vi-xu`
 * with streak summary, N1–N7 day circles, instant check-in CTA, and calendar modal trigger.
 *
 * @param props - Streak counters, server reward policy, loading states, and action callbacks.
 * @returns Daily streak check-in card element.
 */
export const DailyCheckinQuestCard = (props: {
  currentStreak: number;
  nextStreakDay: number;
  todayCheckedIn: boolean;
  streakBroken: boolean;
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
    <Card
      radius="lg"
      padding="md"
      className={`flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6 ${
        props.className ?? ''
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-gm-tile bg-gm-primary-soft text-gm-primary-ink">
          <AppIcon name="fire" size={20} />
        </div>

        <div className="min-w-0">
          <h3 className="text-base leading-snug font-semibold text-gm-ink">
            {`Điểm danh hằng ngày • Chuỗi ${props.currentStreak} ngày`}
          </h3>
          <p className="mt-0.5 text-sm text-gm-ink-muted">
            Nhận thêm xu để đổi voucher &amp; quay thưởng
          </p>
        </div>
      </div>

      <CheckinDayCircles
        schedule={schedule}
        currentStreak={props.currentStreak}
        onOpenCalendar={props.onOpenCalendar}
      />

      {props.todayCheckedIn ? (
        <Button
          variant="accent"
          size="md"
          leftIcon={<CheckIcon size={15} className="text-gm-primary-ink" />}
          onClick={props.onOpenCalendar}
          className="shrink-0 self-start lg:self-auto"
        >
          Đã điểm danh
        </Button>
      ) : (
        <Button
          variant="primary"
          size="md"
          isLoading={props.isSubmitting}
          loadingText="Đang điểm danh..."
          onClick={props.onCheckin}
          className="shrink-0 self-start lg:self-auto"
        >
          {`Điểm danh +${formatCoinAmount(displayTodayReward)} xu`}
        </Button>
      )}
    </Card>
  );
};
