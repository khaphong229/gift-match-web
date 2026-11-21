import type { CalendarType } from '../types';
import { getLunarDate } from './lunarCalendar';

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
