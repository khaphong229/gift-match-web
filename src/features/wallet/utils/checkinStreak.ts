import type {
  CheckinRewardPolicyDto,
  CheckinRewardScheduleItemDto,
} from '@/features/wallet/types/wallet.types';

export const CHECKIN_STREAK_CYCLE_DAYS = 7;

const DEFAULT_CHECKIN_REWARD_SCHEDULE: readonly CheckinRewardScheduleItemDto[] = [
  { streakDay: 1, coins: 10 },
  { streakDay: 2, coins: 10 },
  { streakDay: 3, coins: 15 },
  { streakDay: 4, coins: 15 },
  { streakDay: 5, coins: 20 },
  { streakDay: 6, coins: 20 },
  { streakDay: 7, coins: 50 },
];

export type CheckinCycleSlotView = {
  streakDay: number;
  coins: number;
  isCompleted: boolean;
};

type WeeklyCheckinProgressView = {
  cycleDays: number;
  completedDaysInCycle: number;
  slots: readonly CheckinCycleSlotView[];
  milestoneCoins: number;
  baseCoins: number;
};

/**
 * Normalizes daily check-in streak progress into a consistent 7-day cycle shared across
 * `/trang-chu` and `/vi-xu`, clamping server policies and rolling windows cleanly.
 *
 * @param options - Current active streak and optional server reward policy.
 * @returns Normalized 7-day cycle progress, slot completion flags, and reward amounts.
 */
export const resolveWeeklyCheckinProgress = (options: {
  currentStreak: number;
  policy: CheckinRewardPolicyDto | null;
}): WeeklyCheckinProgressView => {
  const safeStreak = Math.max(0, Math.trunc(options.currentStreak));
  const policySchedule = options.policy?.schedule ?? [];

  let slots: CheckinCycleSlotView[];
  let completedDaysInCycle = 0;

  if (policySchedule.length > 0) {
    slots = policySchedule.slice(0, CHECKIN_STREAK_CYCLE_DAYS).map((slot) => {
      const isCompleted = slot.streakDay <= safeStreak;
      if (isCompleted) {
        completedDaysInCycle += 1;
      }
      return {
        streakDay: slot.streakDay,
        coins: slot.coins,
        isCompleted,
      };
    });
  } else {
    completedDaysInCycle =
      safeStreak === 0 ? 0 : ((safeStreak - 1) % CHECKIN_STREAK_CYCLE_DAYS) + 1;
    slots = DEFAULT_CHECKIN_REWARD_SCHEDULE.map((slot) => ({
      streakDay: slot.streakDay,
      coins: slot.coins,
      isCompleted: slot.streakDay <= completedDaysInCycle,
    }));
  }

  const lastSlotCoins = slots.at(-1)?.coins ?? 50;
  const milestoneCoins = options.policy?.milestoneCoins ?? lastSlotCoins;
  const baseCoins = options.policy?.baseCoins ?? slots[0]?.coins ?? 10;

  return {
    cycleDays: CHECKIN_STREAK_CYCLE_DAYS,
    completedDaysInCycle,
    slots,
    milestoneCoins,
    baseCoins,
  };
};
