import { describe, expect, it } from 'vitest';
import type { ReminderEvent } from '../types';
import { getCalendarMonthEvents } from './upcomingEvents';

const createEvent = (overrides: Partial<ReminderEvent> = {}): ReminderEvent => ({
  id: 1,
  userId: 1,
  recipientId: 1,
  recipientNameSnapshot: 'Mẹ',
  title: 'Sinh nhật Mẹ',
  eventType: 'BIRTHDAY',
  calendarType: 'SOLAR',
  eventDay: 26,
  eventMonth: 11,
  repeatYearly: true,
  nextOccurrenceSolar: '2026-11-26',
  remindDaysBefore: [7, 3, 1],
  remindTime: '08:00',
  notifyChannels: ['WEB_PUSH'],
  isActive: true,
  ...overrides,
});

describe('events in the selected calendar month', () => {
  const today = new Date(2026, 10, 17);

  it('includes all recurring events in the selected month, including past dates', () => {
    const result = getCalendarMonthEvents(
      [
        createEvent({ eventDay: 10 }),
        createEvent({ id: 2, eventDay: 26 }),
        createEvent({ id: 3, eventMonth: 12 }),
      ],
      11,
      2026,
      today,
    );

    expect(result.map(({ event, daysLeft }) => [event.id, daysLeft])).toStrictEqual([
      [1, -7],
      [2, 9],
    ]);
  });

  it('shows a non-recurring event only in its event year', () => {
    const event = createEvent({
      repeatYearly: false,
      eventYear: 2025,
      nextOccurrenceSolar: '2025-11-26',
    });

    expect(getCalendarMonthEvents([event], 11, 2025, today)).toHaveLength(1);
    expect(getCalendarMonthEvents([event], 11, 2026, today)).toHaveLength(0);
  });

  it('uses the occurrence year when a non-recurring event has no eventYear', () => {
    const event = createEvent({
      repeatYearly: false,
      eventYear: null,
      nextOccurrenceSolar: '2026-11-26',
    });

    expect(getCalendarMonthEvents([event], 11, 2026, today)).toHaveLength(1);
    expect(getCalendarMonthEvents([event], 11, 2025, today)).toHaveLength(0);
  });
});
