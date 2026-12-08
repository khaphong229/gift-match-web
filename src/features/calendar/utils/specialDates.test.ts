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
    expect(midAutumn.title).toContain('Tết Trung thu');
  });

  it('includes eleven focused Vietnamese gift occasions with a single Christmas date on Dec 24', () => {
    const dates = getSpecialDates(2026);

    expect(dates).toHaveLength(11);
    expect(dates.find((date) => date.id === 'new-years-day-2026')).toMatchObject({
      day: 1,
      month: 1,
      title: 'Tết Dương lịch',
    });
    expect(dates.find((date) => date.id === 'christmas-2026')).toMatchObject({
      day: 24,
      month: 12,
      title: 'Giáng sinh',
    });
    expect(dates.filter((date) => date.month === 12)).toHaveLength(1);
  });

  it('resolves Vietnamese lunar gift holidays to the requested lunar dates', () => {
    const dates = getSpecialDates(2026);
    const lunarHolidays: [string, number, number][] = [
      ['lunar-new-year-2026', 1, 1],
      ['vu-lan-2026', 15, 7],
      ['mid-autumn-2026', 15, 8],
    ];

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
