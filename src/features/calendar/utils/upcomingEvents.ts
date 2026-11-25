import type { ReminderEvent } from '../types';

export type CalendarMonthEvent = {
  event: ReminderEvent;
  daysLeft: number;
};

const getYearFromOccurrence = (event: ReminderEvent) => {
  const year = /^(\d{4})-\d{2}-\d{2}/u.exec(event.nextOccurrenceSolar)?.[1];
  return year ? Number(year) : undefined;
};

export const getCalendarDayOffset = (
  day: number,
  month: number,
  year: number,
  fromDate = new Date(),
) => {
  const startOfToday = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const eventDate = Date.UTC(year, month - 1, day);
  return Math.round((eventDate - startOfToday) / 86_400_000);
};

export const getCalendarMonthEvents = (
  events: ReminderEvent[],
  month: number,
  year: number,
  fromDate = new Date(),
): CalendarMonthEvent[] =>
  events.flatMap((event) => {
    if (event.eventMonth !== month) {
      return [];
    }

    const eventYear =
      event.eventYear ?? (event.repeatYearly ? year : (getYearFromOccurrence(event) ?? year));
    if (!event.repeatYearly && eventYear !== year) {
      return [];
    }

    const occurrenceYear = event.repeatYearly ? year : eventYear;
    if (occurrenceYear === undefined) {
      return [];
    }

    const occurrenceDate = Date.UTC(occurrenceYear, month - 1, event.eventDay);
    const parsedDate = new Date(occurrenceDate);
    if (
      parsedDate.getUTCFullYear() !== occurrenceYear ||
      parsedDate.getUTCMonth() !== month - 1 ||
      parsedDate.getUTCDate() !== event.eventDay
    ) {
      return [];
    }

    return [
      { event, daysLeft: getCalendarDayOffset(event.eventDay, month, occurrenceYear, fromDate) },
    ];
  });
