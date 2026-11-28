'use client';

import { useTranslations } from 'next-intl';
import { AppIcon, CheckIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button } from '@/components/ui';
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
 * Renders the 7-step (or server-configured) streak reward strip inside the check-in quest card.
 *
 * @param props - Schedule tiers, current streak progress, milestone day, and today check-in flag.
 * @returns Horizontal milestone reward strip.
 */
const CheckinRewardScheduleStrip = (props: {
  schedule: readonly CheckinRewardScheduleItemDto[];
  currentStreak: number;
  nextStreakDay: number;
  milestoneStreakDays: number;
  todayCheckedIn: boolean;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7 lg:gap-3.5">
      {props.schedule.map((tier) => {
        const isCompleted = tier.streakDay <= props.currentStreak;
        const isNextTarget = !props.todayCheckedIn && tier.streakDay === props.nextStreakDay;
        const isMilestone = tier.streakDay === props.milestoneStreakDays;

        let cardClass = 'border-[#E2DED6] bg-[#F7F5F0] text-[#5B6170]';
        if (isCompleted) {
          cardClass = 'border-[#0E7C6B] bg-[#E2F1EE] text-[#0A5F52]';
        } else if (isNextTarget) {
          cardClass = 'border-[#F2B544] bg-[#FBF0D9] text-[#1C1F26] ring-2 ring-[#F2B544]/40';
        } else if (isMilestone) {
          cardClass = 'border-[#F2B544]/70 bg-[#FCEECC]/65 text-[#7A5300]';
        }

        return (
          <div
            key={tier.streakDay}
            className={`flex flex-col items-center justify-between gap-1.5 rounded-2xl border px-3 py-3.5 text-center transition-colors sm:py-4 ${cardClass}`}
          >
            <span className="text-xs font-bold sm:text-[13px]">
              {t('schedule_day_label', { day: tier.streakDay })}
            </span>

            <div className="my-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-xs">
              {isCompleted ? (
                <CheckIcon size={18} className="text-[#0E7C6B]" />
              ) : (
                <FeatureIcon name={isMilestone ? 'gift' : 'coin'} size={22} />
              )}
            </div>

            <span className="text-sm font-extrabold sm:text-base">
              +{formatCoinAmount(tier.coins)}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Renders the primary Daily Streak Check-in quest card on `/vi-xu` with instant check-in
 * and quick trigger for the monthly check-in calendar modal.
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
  const t = useTranslations('Wallet');

  const schedule =
    props.rewardPolicy && props.rewardPolicy.schedule.length > 0
      ? props.rewardPolicy.schedule
      : DEFAULT_REWARD_SCHEDULE;
  const baseCoins = props.rewardPolicy?.baseCoins ?? schedule[0]?.coins ?? 10;
  const milestoneStreakDays = props.rewardPolicy?.milestoneStreakDays ?? 7;
  const milestoneCoins = props.rewardPolicy?.milestoneCoins ?? 50;
  const displayTodayReward = props.todayRewardCoins > 0 ? props.todayRewardCoins : baseCoins;

  return (
    <div
      className={`flex flex-col justify-between gap-6 rounded-[28px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_28px_rgba(28,31,38,0.06)] sm:p-7 lg:p-8 ${
        props.className ?? ''
      }`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex items-start gap-4 sm:gap-5">
          <div className="flex h-15 w-15 shrink-0 items-center justify-center rounded-2xl bg-[#E2F1EE]">
            <FeatureIcon name="streak" size={40} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-xl font-extrabold text-[#1C1F26] sm:text-2xl">
                {t('checkin_card_title')}
              </h3>
              <Badge
                variant="primary"
                icon={<AppIcon name="fire" size={14} className="text-[#D9573D]" />}
              >
                {t('streak_badge_days', { days: props.currentStreak })}
              </Badge>
              {props.streakBroken && <Badge variant="warning">{t('streak_broken_badge')}</Badge>}
            </div>

            <p className="mt-1.5 text-sm leading-relaxed font-medium text-[#5B6170] sm:text-base">
              {t('checkin_card_subtitle', {
                coins: formatCoinAmount(baseCoins),
                days: milestoneStreakDays,
                bonus: formatCoinAmount(milestoneCoins),
              })}
            </p>
          </div>
        </div>
      </div>

      <CheckinRewardScheduleStrip
        schedule={schedule}
        currentStreak={props.currentStreak}
        nextStreakDay={props.nextStreakDay > 0 ? props.nextStreakDay : props.currentStreak + 1}
        milestoneStreakDays={milestoneStreakDays}
        todayCheckedIn={props.todayCheckedIn}
      />

      <div className="flex flex-col gap-3 border-t border-[#E2DED6] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Button
          variant={props.todayCheckedIn ? 'secondary' : 'primary'}
          size="md"
          isLoading={props.isSubmitting}
          loadingText={t('checkin_btn_loading')}
          disabled={props.todayCheckedIn}
          leftIcon={
            props.todayCheckedIn ? (
              <CheckIcon size={18} className="text-[#0E7C6B]" />
            ) : (
              <FeatureIcon name="coin" size={20} />
            )
          }
          onClick={props.onCheckin}
          className="h-12 px-6 text-[15px] sm:min-w-64"
        >
          {props.todayCheckedIn
            ? t('checkin_btn_done')
            : t('checkin_btn_now', { coins: formatCoinAmount(displayTodayReward) })}
        </Button>

        <Button
          variant="outline"
          size="md"
          className="h-12 px-6 text-[15px]"
          leftIcon={<AppIcon name="calendar" size={18} />}
          onClick={props.onOpenCalendar}
        >
          {t('checkin_btn_calendar')}
        </Button>
      </div>
    </div>
  );
};
