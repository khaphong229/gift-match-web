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
    // Với sự kiện Âm lịch: kiểm tra theo ngày Dương lịch diễn ra tiếp theo (nextOccurrenceSolar)
    if (event.calendarType === 'LUNAR' && event.nextOccurrenceSolar) {
      const parts = event.nextOccurrenceSolar.split('-').map(Number);
      const occYear = parts[0];
      const occMonth = parts[1];
      const occDay = parts[2];
      if (
        occYear !== undefined &&
        occMonth !== undefined &&
        occDay !== undefined &&
        occMonth === month &&
        occYear === year
      ) {
        return [
          {
            event,
            daysLeft: getCalendarDayOffset(occDay, occMonth, occYear, fromDate),
          },
        ];
      }
      return [];
    }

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
