import { describe, expect, it } from 'vitest';
import { getDaysUntilEvent, isEventDateInPast } from './eventDates';
import { getLunarDate } from './lunarCalendar';

describe('past event dates', () => {
  const today = new Date(2026, 10, 17);

  it('checks one-time solar dates against today', () => {
    expect(isEventDateInPast({ day: 16, month: 11 }, 'SOLAR', today)).toBeTruthy();
    expect(isEventDateInPast({ day: 18, month: 11 }, 'SOLAR', today)).toBeFalsy();
    expect(isEventDateInPast({ day: 18, month: 11, year: 2025 }, 'SOLAR', today)).toBeTruthy();
  });

  it('checks lunar dates against today in the lunar calendar', () => {
    const todayLunar = getLunarDate(today.getDate(), today.getMonth() + 1, today.getFullYear());

    expect(
      isEventDateInPast(
        { day: todayLunar.lunarDay - 1, month: todayLunar.lunarMonth },
        'LUNAR',
        today,
      ),
    ).toBeTruthy();
    expect(
      isEventDateInPast(
        { day: todayLunar.lunarDay + 1, month: todayLunar.lunarMonth },
        'LUNAR',
        today,
      ),
    ).toBeFalsy();
  });
});

describe('days until event', () => {
  const today = new Date(2026, 10, 29);

  it('returns zero for an event today', () => {
    expect(
      getDaysUntilEvent({
        eventDate: { day: 29, month: 11 },
        calendarType: 'SOLAR',
        repeatYearly: true,
        today,
      }),
    ).toBe(0);
  });

  it('counts days to an upcoming solar event', () => {
    expect(
      getDaysUntilEvent({
        eventDate: { day: 3, month: 12 },
        calendarType: 'SOLAR',
        repeatYearly: true,
        today,
      }),
    ).toBe(4);
  });

  it('rolls a passed yearly event to next year', () => {
    expect(
      getDaysUntilEvent({
        eventDate: { day: 28, month: 11 },
        calendarType: 'SOLAR',
        repeatYearly: true,
        today,
      }),
    ).toBe(364);
  });

  it('returns null for a passed one-time event', () => {
    expect(
      getDaysUntilEvent({
        eventDate: { day: 28, month: 11, year: 2026 },
        calendarType: 'SOLAR',
        repeatYearly: false,
        today,
      }),
    ).toBeNull();
  });
});
