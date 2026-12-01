import { describe, expect, it } from 'vitest';
import { EventValidation } from './EventValidation';

describe('EventValidation Schema (M06)', () => {
  it('should validate a valid event payload successfully', () => {
    const validData = {
      recipientId: 1,
      recipientNameSnapshot: 'Chị Lan',
      title: 'Sinh nhật chị Lan',
      eventType: 'BIRTHDAY',
      calendarType: 'SOLAR' as const,
      eventDay: 3,
      eventMonth: 10,
      eventYear: 1985,
      isLeapLunarMonth: false,
      repeatYearly: true,
      remindDaysBefore: [7, 3, 1],
      remindTime: '08:00',
      notifyChannels: ['WEB_PUSH', 'EMAIL'],
      notes: 'Chị thích trà thảo mộc',
    };

    const result = EventValidation.safeParse(validData);
    expect(result.success).toBeTruthy();
  });

  it('should reject when title is empty', () => {
    const invalidData = {
      recipientId: 1,
      recipientNameSnapshot: 'Chị Lan',
      title: '',
      eventType: 'BIRTHDAY',
      calendarType: 'SOLAR' as const,
      eventDay: 3,
      eventMonth: 10,
      remindDaysBefore: [7, 3, 1],
      remindTime: '08:00',
      notifyChannels: ['WEB_PUSH'],
    };

    const result = EventValidation.safeParse(invalidData);
    expect(result.success).toBeFalsy();
  });

  it('should reject invalid time format', () => {
    const invalidData = {
      recipientId: 1,
      recipientNameSnapshot: 'Chị Lan',
      title: 'Sinh nhật',
      eventType: 'BIRTHDAY',
      calendarType: 'SOLAR' as const,
      eventDay: 3,
      eventMonth: 10,
      remindDaysBefore: [7, 3, 1],
      remindTime: '8h sáng',
      notifyChannels: ['WEB_PUSH'],
    };

    const result = EventValidation.safeParse(invalidData);
    expect(result.success).toBeFalsy();
  });
});
