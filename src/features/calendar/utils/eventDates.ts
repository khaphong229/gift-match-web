import type { CalendarType } from '../types';
import { convertLunarToSolar, getLunarDate } from './lunarCalendar';

export const isEventDateInPast = (
  eventDate: { day: number; month: number; year?: number },
  calendarType: CalendarType,
  today = new Date(),
) => {
  let currentDay = today.getDate();
  let currentMonth = today.getMonth() + 1;
  let currentYear = today.getFullYear();

  if (calendarType === 'LUNAR') {
    const currentLunarDate = getLunarDate(currentDay, currentMonth, currentYear);
    currentDay = currentLunarDate.lunarDay;
    currentMonth = currentLunarDate.lunarMonth;
    currentYear = currentLunarDate.lunarYear;
  }

  const eventYear = eventDate.year ?? currentYear;

  return (
    eventYear < currentYear ||
    (eventYear === currentYear &&
      (eventDate.month < currentMonth ||
        (eventDate.month === currentMonth && eventDate.day < currentDay)))
  );
};

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Converts an event date of a given year to its solar date (UTC midnight), or null if invalid.
 * @param eventDate - Day and month of the event.
 * @param calendarType - Solar or lunar calendar.
 * @param year - Year in the event's calendar.
 * @returns Solar date timestamp in UTC, or null.
 */
const toSolarUtc = (
  eventDate: { day: number; month: number },
  calendarType: CalendarType,
  year: number,
) => {
  if (calendarType === 'SOLAR') {
    return Date.UTC(year, eventDate.month - 1, eventDate.day);
  }
  try {
    const solar = convertLunarToSolar(eventDate.day, eventDate.month, year);
    return Date.UTC(solar.year, solar.month - 1, solar.day);
  } catch {
    return null;
  }
};

/**
 * Counts whole days from today to the next occurrence of the event.
 * @param options - Event date, calendar type, yearly repeat flag and today's date.
 * @param options.eventDate - Day, month and optional year of the event.
 * @param options.calendarType - Solar or lunar calendar.
 * @param options.repeatYearly - Whether the event repeats every year.
 * @param options.today - Reference date (defaults to now).
 * @returns Days left (0 = today), or null when the one-time date has passed.
 */
export const getDaysUntilEvent = (options: {
  eventDate: { day: number; month: number; year?: number };
  calendarType: CalendarType;
  repeatYearly: boolean;
  today?: Date;
}) => {
  const today = options.today ?? new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const baseYear =
    options.calendarType === 'LUNAR'
      ? getLunarDate(today.getDate(), today.getMonth() + 1, today.getFullYear()).lunarYear
      : today.getFullYear();

  if (!options.repeatYearly && options.eventDate.year !== undefined) {
    const target = toSolarUtc(options.eventDate, options.calendarType, options.eventDate.year);
    if (target === null || target < todayUtc) {
      return null;
    }
    return Math.round((target - todayUtc) / DAY_MS);
  }

  for (const year of [baseYear - 1, baseYear, baseYear + 1]) {
    const target = toSolarUtc(options.eventDate, options.calendarType, year);
    if (target !== null && target >= todayUtc) {
      return Math.round((target - todayUtc) / DAY_MS);
    }
  }
  return null;
};
