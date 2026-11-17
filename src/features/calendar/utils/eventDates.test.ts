import { describe, expect, it } from 'vitest';
import { isEventDateInPast } from './eventDates';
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
