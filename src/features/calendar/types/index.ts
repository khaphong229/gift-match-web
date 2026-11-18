/**
 * Types & Data Models cho tính năng Lịch nhắc quà & Sự kiện (M06).
 */

export type CalendarType = 'SOLAR' | 'LUNAR';

export type EventType = 'BIRTHDAY' | 'ANNIVERSARY' | 'WORK_ANNIVERSARY' | 'HOLIDAY' | 'OTHER';

export type ReminderEvent = {
  id: number;
  userId: number;
  recipientId: number;
  recipientNameSnapshot: string;
  recipientRelationship?: string | null;
  title: string;
  eventType: string;
  calendarType: CalendarType;
  eventDay: number;
  eventMonth: number;
  eventYear?: number | null;
  isLeapLunarMonth?: boolean;
  repeatYearly: boolean;
  nextOccurrenceSolar: string;
  remindDaysBefore: number[];
  remindTime: string;
  notifyChannels: string[];
  isActive: boolean;
  notes?: string | null;
  daysLeft?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateEventPayload = {
  userId: number;
  recipientId: number;
  recipientNameSnapshot?: string;
  recipientRelationship?: string;
  title: string;
  eventType: string;
  calendarType: CalendarType;
  eventDay: number;
  eventMonth: number;
  eventYear?: number;
  isLeapLunarMonth?: boolean;
  repeatYearly?: boolean;
  remindDaysBefore?: number[];
  remindTime?: string;
  notifyChannels?: string[];
  notes?: string;
};

export type UpdateEventPayload = Partial<CreateEventPayload> & {
  isActive?: boolean;
};

export type CalendarDateSelection = {
  day: number;
  month: number;
  year: number;
};

export type CalendarState = {
  events: ReminderEvent[];
  upcomingEvents: ReminderEvent[];
  selectedMonth: number; // 1 - 12
  selectedYear: number;
  calendarMode: CalendarType;
  status: 'idle' | 'loading' | 'failed';
  isModalOpen: boolean;
  editingEvent: ReminderEvent | null;
  createDate: CalendarDateSelection | null;
  refreshKey: number;
  errorMessage: string | null;
};
