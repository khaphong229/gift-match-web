import type { ReminderEvent } from '../types';
import { getLunarDate } from './lunarCalendar';

export type CalendarMonthEvent = {
  event: ReminderEvent;
  daysLeft: number;
  solarDay: number;
  solarMonth: number;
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

const resolveLunarMonthOccurrences = (
  event: ReminderEvent,
  month: number,
  year: number,
  fromDate: Date,
): CalendarMonthEvent[] => {
  if (event.nextOccurrenceSolar) {
    const [occYear, occMonth, occDay] = event.nextOccurrenceSolar.split('-').map(Number);
    const hasParsedDate = occYear !== undefined && occMonth !== undefined && occDay !== undefined;
    if (!event.repeatYearly) {
      if (hasParsedDate && occYear === year && occMonth === month) {
        return [
          {
            event,
            daysLeft: getCalendarDayOffset(occDay, occMonth, occYear, fromDate),
            solarDay: occDay,
            solarMonth: occMonth,
          },
        ];
      }
      return [];
    }
    if (hasParsedDate && occYear === year) {
      if (occMonth === month) {
        return [
          {
            event,
            daysLeft: getCalendarDayOffset(occDay, occMonth, occYear, fromDate),
            solarDay: occDay,
            solarMonth: occMonth,
          },
        ];
      }
      return [];
    }
  }

  if (!event.repeatYearly) {
    return [];
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const matches: CalendarMonthEvent[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const lunar = getLunarDate(day, month, year);
    if (
      lunar.lunarDay === event.eventDay &&
      lunar.lunarMonth === event.eventMonth &&
      !lunar.isLeap
    ) {
      matches.push({
        event,
        daysLeft: getCalendarDayOffset(day, month, year, fromDate),
        solarDay: day,
        solarMonth: month,
      });
    }
  }
  return matches;
};

export const getCalendarMonthEvents = (
  events: ReminderEvent[],
  month: number,
  year: number,
  fromDate = new Date(),
): CalendarMonthEvent[] =>
  events.flatMap((event) => {
    // Với sự kiện Âm lịch: ưu tiên nextOccurrenceSolar trong năm hiện hành, và quy đổi theo năm bất kỳ nếu lặp hằng năm
    if (event.calendarType === 'LUNAR') {
      return resolveLunarMonthOccurrences(event, month, year, fromDate);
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
      {
        event,
        daysLeft: getCalendarDayOffset(event.eventDay, month, occurrenceYear, fromDate),
        solarDay: event.eventDay,
        solarMonth: month,
      },
    ];
  });
