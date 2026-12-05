'use client';

import { CheckIcon, FeatureIcon } from '@/components/icons';
import { Button } from '@/components/ui';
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
        ? 'border-[#F19486] bg-[#FDE8E1] text-[#D95D4C] hover:border-[#EF6B5B]'
        : 'border-[#ECE6DA] bg-[#F7F4EE] text-[#7D828A] hover:border-[#DCD4C5]';
      const label = `Ngày ${tier.streakDay}: +${formatCoinAmount(tier.coins)} xu — Xem lịch tháng`;

      return (
        <button
          key={tier.streakDay}
          type="button"
          onClick={props.onOpenCalendar}
          title={label}
          aria-label={label}
          className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-[1.5px] text-xs font-extrabold transition-colors sm:h-[38px] sm:w-[38px] ${circleClass}`}
        >
          {`N${tier.streakDay}`}
        </button>
      );
    })}
  </div>
);

/**
 * Renders the compact horizontal Daily Streak Check-in capsule bar on `/vi-xu`
 * with streak summary, N1–N7 day circles, instant check-in CTA, and calendar modal trigger.
 *
 * @param props - Streak counters, server reward policy, loading states, and action callbacks.
 * @returns Daily streak check-in bar element.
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
    <div
      className={`flex flex-col gap-4 rounded-[28px] border border-[#ECE6DA] bg-white px-5 py-4 shadow-[0_4px_18px_rgba(28,31,38,0.04)] lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:rounded-full lg:px-7 ${
        props.className ?? ''
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <FeatureIcon name="streak" size={28} className="shrink-0" />

        <div className="min-w-0">
          <h3 className="text-[15px] leading-snug font-extrabold text-[#23272D] sm:text-base">
            {`Điểm danh hằng ngày • Chuỗi ${props.currentStreak} ngày`}
          </h3>
          <p className="mt-0.5 text-xs font-medium text-[#7D828A] sm:text-[13px]">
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
          leftIcon={<CheckIcon size={15} className="text-[#D95D4C]" />}
          onClick={props.onOpenCalendar}
          className="h-10 shrink-0 self-start border-transparent px-5 text-[13px] font-bold shadow-none sm:text-sm lg:self-auto"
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
          className="h-10 shrink-0 self-start px-5 text-[13px] font-extrabold sm:text-sm lg:self-auto"
        >
          {`Điểm danh +${formatCoinAmount(displayTodayReward)} xu`}
        </Button>
      )}
    </div>
  );
};
