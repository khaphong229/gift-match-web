import { describe, expect, it } from 'vitest';
import type { CheckinRewardPolicyDto } from '@/features/wallet/types/wallet.types';
import { CHECKIN_STREAK_CYCLE_DAYS, resolveWeeklyCheckinProgress } from './checkinStreak';

describe(resolveWeeklyCheckinProgress, () => {
  it('clamps legacy 10-day policy responses to a 7-day streak cycle', () => {
    const legacyPolicy: CheckinRewardPolicyDto = {
      version: 'tiered-10d-v2',
      baseCoins: 10,
      milestoneStreakDays: 10,
      milestoneCoins: 20,
      schedule: [
        { streakDay: 1, coins: 10 },
        { streakDay: 2, coins: 10 },
        { streakDay: 3, coins: 10 },
        { streakDay: 4, coins: 10 },
        { streakDay: 5, coins: 10 },
        { streakDay: 6, coins: 10 },
        { streakDay: 7, coins: 10 },
      ],
    };

    const result = resolveWeeklyCheckinProgress({
      currentStreak: 2,
      policy: legacyPolicy,
    });

    expect(result.cycleDays).toBe(CHECKIN_STREAK_CYCLE_DAYS);
    expect(result.completedDaysInCycle).toBe(2);
    expect(result.milestoneCoins).toBe(20);
    expect(result.slots).toHaveLength(7);
    expect(result.slots.filter((slot) => slot.isCompleted)).toHaveLength(2);
  });

  it('computes completed days within a rolled week-2 schedule window', () => {
    const weekTwoPolicy: CheckinRewardPolicyDto = {
      version: 'tiered-7d-v2',
      baseCoins: 10,
      milestoneStreakDays: 7,
      milestoneCoins: 20,
      schedule: [
        { streakDay: 8, coins: 20 },
        { streakDay: 9, coins: 20 },
        { streakDay: 10, coins: 20 },
        { streakDay: 11, coins: 20 },
        { streakDay: 12, coins: 20 },
        { streakDay: 13, coins: 20 },
        { streakDay: 14, coins: 20 },
      ],
    };

    const result = resolveWeeklyCheckinProgress({
      currentStreak: 8,
      policy: weekTwoPolicy,
    });

    expect(result.cycleDays).toBe(7);
    expect(result.completedDaysInCycle).toBe(1);
    expect(result.slots[0]?.isCompleted).toBeTruthy();
    expect(result.slots[1]?.isCompleted).toBeFalsy();
  });

  it('falls back to the default 7-day schedule when server policy is missing', () => {
    const zeroResult = resolveWeeklyCheckinProgress({ currentStreak: 0, policy: null });
    const fullWeekResult = resolveWeeklyCheckinProgress({ currentStreak: 7, policy: null });
    const weekTwoResult = resolveWeeklyCheckinProgress({ currentStreak: 9, policy: null });

    expect(zeroResult.completedDaysInCycle).toBe(0);
    expect(fullWeekResult.completedDaysInCycle).toBe(7);
    expect(weekTwoResult.completedDaysInCycle).toBe(2);
    expect(weekTwoResult.slots).toHaveLength(7);
    expect(weekTwoResult.milestoneCoins).toBe(50);
  });
});
