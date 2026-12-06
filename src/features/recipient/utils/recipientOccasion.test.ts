import { describe, expect, it } from 'vitest';
import type { ReminderEvent } from '@/features/calendar/types';
import type { Recipient } from '../types';
import { formatOccasion, getNextRecipientOccasion, isOccasionUrgent } from './recipientOccasion';

const today = new Date(2026, 11, 4);

const recipient: Recipient = {
  id: '7',
  name: 'Chị Lan',
  relationship: 'colleague',
  birthday: '1990-12-25',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const buildEvent = (overrides: Partial<ReminderEvent>): ReminderEvent => ({
  id: 1,
  userId: 1,
  recipientId: 7,
  recipientNameSnapshot: 'Chị Lan',
  title: 'Sinh nhật Chị Lan',
  eventType: 'BIRTHDAY',
  calendarType: 'SOLAR',
  eventDay: 7,
  eventMonth: 12,
  repeatYearly: true,
  nextOccurrenceSolar: '2026-12-07',
  remindDaysBefore: [7, 3, 1],
  remindTime: '08:00:00',
  notifyChannels: ['EMAIL'],
  isActive: true,
  ...overrides,
});

describe(getNextRecipientOccasion, () => {
  it('picks the nearest active event of the recipient', () => {
    const occasion = getNextRecipientOccasion({
      recipient,
      events: [
        buildEvent({ id: 1, eventType: 'ANNIVERSARY', eventDay: 25, eventMonth: 12 }),
        buildEvent({ id: 2 }),
        buildEvent({ id: 3, eventDay: 5, isActive: false }),
        buildEvent({ id: 4, recipientId: 8, eventDay: 5 }),
      ],
      today,
    });

    expect(occasion).toStrictEqual({ label: 'Sinh nhật 07/12', date: '07/12', daysLeft: 3 });
  });

  it('marks lunar events in the label', () => {
    const occasion = getNextRecipientOccasion({
      recipient,
      events: [buildEvent({ calendarType: 'LUNAR', eventDay: 15, eventMonth: 11 })],
      today,
    });

    expect(occasion?.label).toBe('Sinh nhật 15/11 Âm lịch');
  });

  it('falls back to the profile birthday when the recipient has no event', () => {
    expect(getNextRecipientOccasion({ recipient, events: [], today })).toStrictEqual({
      label: 'Sinh nhật 25/12',
      date: '25/12',
      daysLeft: 21,
    });
  });

  it('returns null when the recipient has no event or birthday', () => {
    expect(
      getNextRecipientOccasion({
        recipient: { ...recipient, birthday: undefined },
        events: [],
        today,
      }),
    ).toBeNull();
  });
});

describe(formatOccasion, () => {
  it('appends the remaining days and flags occasions within a week', () => {
    const occasion = { label: 'Sinh nhật 07/12', date: '07/12', daysLeft: 3 };

    expect(formatOccasion(occasion)).toBe('Sinh nhật 07/12 · còn 3 ngày');
    expect(formatOccasion({ ...occasion, daysLeft: 0 })).toBe('Sinh nhật 07/12 · hôm nay');
    expect(isOccasionUrgent(occasion)).toBeTruthy();
    expect(isOccasionUrgent({ ...occasion, daysLeft: 21 })).toBeFalsy();
  });
});
