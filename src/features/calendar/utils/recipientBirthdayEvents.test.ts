import { describe, expect, it } from 'vitest';
import type { Recipient } from '@/features/recipient/types';
import type { ReminderEvent } from '../types';
import {
  getRecipientBirthdayEvents,
  parseBirthdayString,
} from './recipientBirthdayEvents';

describe('recipient birthday events synchronization', () => {
  it('parses valid ISO birthday strings', () => {
    expect(parseBirthdayString('1998-10-20')).toStrictEqual({
      day: 20,
      month: 10,
      birthYear: 1998,
    });
    expect(parseBirthdayString('2000-01-05T00:00:00Z')).toStrictEqual({
      day: 5,
      month: 1,
      birthYear: 2000,
    });
  });

  it('parses valid DD/MM/YYYY birthday strings', () => {
    expect(parseBirthdayString('15/08/1995')).toStrictEqual({
      day: 15,
      month: 8,
      birthYear: 1995,
    });
  });

  it('returns null for empty or invalid dates', () => {
    expect(parseBirthdayString('')).toBeNull();
    expect(parseBirthdayString(null)).toBeNull();
    expect(parseBirthdayString('invalid')).toBeNull();
  });

  it('generates virtual birthday events from recipient profile list', () => {
    const recipients: Recipient[] = [
      {
        id: '1',
        name: 'Chị Lan',
        relationship: 'family',
        gender: 'female',
        birthday: '1995-10-03',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
      {
        id: '2',
        name: 'Minh',
        relationship: 'friend',
        birthday: undefined, // Không có sinh nhật
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ];

    const virtualEvents = getRecipientBirthdayEvents(recipients, 2026, []);
    expect(virtualEvents).toHaveLength(1);
    expect(virtualEvents[0]?.title).toBe('Sinh nhật Chị Lan');
    expect(virtualEvents[0]?.eventDay).toBe(3);
    expect(virtualEvents[0]?.eventMonth).toBe(10);
    expect(virtualEvents[0]?.nextOccurrenceSolar).toBe('2026-10-03');
    expect(virtualEvents[0]?.isFromProfile).toBe(true);
  });

  it('deduplicates when user already has manual birthday event for recipient', () => {
    const recipients: Recipient[] = [
      {
        id: '1',
        name: 'Mẹ',
        relationship: 'family',
        birthday: '1970-10-20',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ];

    const manualEvents: ReminderEvent[] = [
      {
        id: 10,
        userId: 1,
        recipientId: 1,
        recipientNameSnapshot: 'Mẹ',
        title: 'Sinh nhật Mẹ',
        eventType: 'BIRTHDAY',
        calendarType: 'SOLAR',
        eventDay: 20,
        eventMonth: 10,
        repeatYearly: true,
        nextOccurrenceSolar: '2026-10-20',
        remindDaysBefore: [7, 3, 1],
        remindTime: '08:00:00',
        notifyChannels: ['WEB_PUSH'],
        isActive: true,
      },
    ];

    const virtualEvents = getRecipientBirthdayEvents(recipients, 2026, manualEvents);
    expect(virtualEvents).toHaveLength(0);
  });
});
