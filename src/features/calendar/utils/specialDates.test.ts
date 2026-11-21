import { describe, expect, it } from 'vitest';
import type { Recipient } from '@/features/recipient/types';
import { getLunarDate } from './lunarCalendar';
import { getSpecialDates, getUpcomingSpecialDates } from './specialDates';

const makeRecipient = (
  id: string,
  name: string,
  gender: Recipient['gender'],
  relationship: Recipient['relationship'],
): Recipient => ({
  id,
  name,
  gender,
  relationship,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('special calendar dates', () => {
  it('matches annual days with recipient gender and teacher relationship', () => {
    const recipients = [
      makeRecipient('1', 'Lan', 'female', 'family'),
      makeRecipient('2', 'Nam', 'male', 'friend'),
      makeRecipient('3', 'Cô Mai', undefined, 'teacher'),
    ];

    const dates = getSpecialDates(2026, recipients);

    expect(dates.find((date) => date.id === 'womens-day-2026')?.recipientNames).toStrictEqual([
      'Lan',
    ]);
    expect(dates.find((date) => date.id === 'mens-day-2026')?.recipientNames).toStrictEqual([
      'Nam',
    ]);
    expect(dates.find((date) => date.id === 'teachers-day-2026')?.recipientNames).toStrictEqual([
      'Cô Mai',
    ]);
  });

  it('resolves Mid-Autumn Day to the 15th day of lunar month 8', () => {
    const midAutumn = getSpecialDates(2026).find((date) => date.id === 'mid-autumn-2026');

    expect(midAutumn).toBeDefined();
    if (!midAutumn) {
      throw new Error('Missing Mid-Autumn date');
    }
    expect(getLunarDate(midAutumn.day, midAutumn.month, midAutumn.year)).toMatchObject({
      lunarDay: 15,
      lunarMonth: 8,
    });
    expect(midAutumn?.title).toContain('Tết Trung thu');
  });

  it('includes New Year and Christmas on their correct solar dates', () => {
    const dates = getSpecialDates(2026);

    expect(dates.find((date) => date.id === 'new-years-day-2026')).toMatchObject({
      day: 1,
      month: 1,
      title: 'Tết Dương lịch',
    });
    expect(dates.find((date) => date.id === 'christmas-day-2026')).toMatchObject({
      day: 25,
      month: 12,
      title: 'Lễ Giáng sinh',
    });
    expect(new Set(dates.map((date) => date.month))).toStrictEqual(
      new Set(Array.from({ length: 12 }, (_, index) => index + 1)),
    );
  });

  it('resolves Vietnamese lunar holidays to the requested lunar dates', () => {
    const dates = getSpecialDates(2026);
    const lunarHolidays = [
      ['lunar-new-year-2026', 1, 1],
      ['hung-kings-day-2026', 10, 3],
      ['vesak-2026', 15, 4],
      ['vu-lan-2026', 15, 7],
      ['mid-autumn-2026', 15, 8],
    ] as const;

    for (const [id, lunarDay, lunarMonth] of lunarHolidays) {
      const date = dates.find((item) => item.id === id);
      expect(date).toBeDefined();
      if (!date) {
        throw new Error(`Missing lunar holiday ${id}`);
      }
      expect(getLunarDate(date.day, date.month, date.year)).toMatchObject({
        lunarDay,
        lunarMonth,
      });
    }
  });

  it('supports a custom upcoming-date window', () => {
    const reminders = getUpcomingSpecialDates([], new Date(2026, 10, 17), 60);

    expect(reminders.map((date) => date.id)).toContain('mens-day-2026');
    expect(reminders.map((date) => date.id)).toContain('teachers-day-2026');
    expect(reminders.find((date) => date.id === 'mens-day-2026')?.daysLeft).toBe(2);
  });

  it('shows only annual special dates occurring within seven days by default', () => {
    const reminders = getUpcomingSpecialDates([], new Date(2026, 10, 17));

    expect(reminders.map((date) => date.id)).toStrictEqual(['mens-day-2026', 'teachers-day-2026']);
    expect(reminders.every((date) => (date.daysLeft ?? 0) <= 7)).toBeTruthy();
  });

  it('includes dates exactly seven days away and excludes dates eight days away', () => {
    const reminders = getUpcomingSpecialDates([], new Date(2026, 10, 12));

    expect(reminders.find((date) => date.id === 'mens-day-2026')?.daysLeft).toBe(7);
    expect(reminders.some((date) => date.id === 'teachers-day-2026')).toBeFalsy();
  });
});
