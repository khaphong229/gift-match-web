import { describe, expect, it } from 'vitest';
import type { CalendarState, ReminderEvent } from '../types';
import {
  calendarReducer,
  clearError,
  closeModal,
  createEventThunk,
  deleteEventThunk,
  fetchEvents,
  fetchUpcomingEvents,
  openCreateModal,
  openEditModal,
  setCalendarMode,
  setSelectedMonth,
  updateEventThunk,
} from './calendarSlice';

describe('calendarSlice (M06)', () => {
  const initialMockState: CalendarState = {
    events: [],
    upcomingEvents: [],
    selectedMonth: 10,
    selectedYear: 2026,
    calendarMode: 'SOLAR',
    status: 'idle',
    isModalOpen: false,
    editingEvent: null,
    createDate: null,
    refreshKey: 0,
    errorMessage: null,
  };

  it('should return initial state when passed an empty action', () => {
    const state = calendarReducer(undefined, { type: 'unknown' });
    expect(state.selectedMonth).toBe(new Date().getMonth() + 1);
    expect(state.calendarMode).toBe('SOLAR');
  });

  it('should change calendar mode to LUNAR', () => {
    const state = calendarReducer(initialMockState, setCalendarMode('LUNAR'));
    expect(state.calendarMode).toBe('LUNAR');
  });

  it('should change selected month', () => {
    const state = calendarReducer(initialMockState, setSelectedMonth(11));
    expect(state.selectedMonth).toBe(11);
  });

  it('should open create modal and clear editing event', () => {
    const state = calendarReducer(initialMockState, openCreateModal());
    expect(state.isModalOpen).toBeTruthy();
    expect(state.editingEvent).toBeNull();
    expect(state.createDate).toBeNull();
  });

  it('should retain the selected calendar date for event creation', () => {
    const state = calendarReducer(
      initialMockState,
      openCreateModal({ day: 28, month: 11, year: 2026 }),
    );

    expect(state.createDate).toStrictEqual({ day: 28, month: 11, year: 2026 });
  });

  it('should request a calendar refresh after successful event mutations', () => {
    const event: ReminderEvent = {
      id: 99,
      userId: 1,
      recipientId: 1,
      recipientNameSnapshot: 'Chị Lan',
      title: 'Sinh nhật chị Lan',
      eventType: 'BIRTHDAY',
      calendarType: 'SOLAR',
      eventDay: 28,
      eventMonth: 11,
      eventYear: 2026,
      repeatYearly: false,
      nextOccurrenceSolar: '2026-11-28',
      remindDaysBefore: [],
      remindTime: '08:00',
      notifyChannels: [],
      isActive: true,
    };
    const createPayload = {
      userId: event.userId,
      recipientId: event.recipientId,
      title: event.title,
      eventType: event.eventType,
      calendarType: event.calendarType,
      eventDay: event.eventDay,
      eventMonth: event.eventMonth,
      eventYear: 2026,
    };
    const createdState = calendarReducer(
      initialMockState,
      createEventThunk.fulfilled(event, 'create-request', createPayload),
    );
    const updatedState = calendarReducer(
      createdState,
      updateEventThunk.fulfilled(event, 'update-request', { id: event.id, payload: {} }),
    );
    const deletedState = calendarReducer(
      updatedState,
      deleteEventThunk.fulfilled(event.id, 'delete-request', event.id),
    );

    expect(createdState.refreshKey).toBe(1);
    expect(updatedState.refreshKey).toBe(2);
    expect(deletedState.refreshKey).toBe(3);
  });

  it('should open edit modal with the selected event', () => {
    const mockEvent: ReminderEvent = {
      id: 99,
      userId: 1,
      recipientId: 1,
      recipientNameSnapshot: 'Chị Lan',
      title: 'Sinh nhật chị Lan',
      eventType: 'BIRTHDAY',
      calendarType: 'SOLAR',
      eventDay: 3,
      eventMonth: 10,
      repeatYearly: true,
      nextOccurrenceSolar: '2026-10-03',
      remindDaysBefore: [7, 3, 1],
      remindTime: '08:00',
      notifyChannels: ['WEB_PUSH'],
      isActive: true,
    };

    const state = calendarReducer(initialMockState, openEditModal(mockEvent));
    expect(state.isModalOpen).toBeTruthy();
    expect(state.editingEvent?.id).toBe(99);
  });

  it('should close modal', () => {
    const openState: CalendarState = {
      ...initialMockState,
      isModalOpen: true,
    };
    const state = calendarReducer(openState, closeModal());
    expect(state.isModalOpen).toBeFalsy();
  });

  it('should surface event loading errors', () => {
    const state = calendarReducer(
      initialMockState,
      fetchEvents.rejected(null, 'request-id', undefined, 'Không thể tải lịch'),
    );
    expect(state.status).toBe('failed');
    expect(state.errorMessage).toBe('Không thể tải lịch');
  });

  it('should clear displayed errors when retrying', () => {
    const state = calendarReducer(
      { ...initialMockState, errorMessage: 'Không thể tải lịch' },
      clearError(),
    );
    expect(state.errorMessage).toBeNull();
  });

  it('should surface upcoming event loading errors', () => {
    const state = calendarReducer(
      initialMockState,
      fetchUpcomingEvents.rejected(null, 'request-id', undefined, 'Không thể tải sự kiện sắp tới'),
    );
    expect(state.errorMessage).toBe('Không thể tải sự kiện sắp tới');
  });

  it('should surface event update and delete errors', () => {
    const updateState = calendarReducer(
      initialMockState,
      updateEventThunk.rejected(
        null,
        'request-id',
        { id: 1, payload: {} },
        'Không thể cập nhật sự kiện',
      ),
    );
    const deleteState = calendarReducer(
      initialMockState,
      deleteEventThunk.rejected(null, 'request-id', 1, 'Không thể xoá sự kiện'),
    );

    expect(updateState.errorMessage).toBe('Không thể cập nhật sự kiện');
    expect(deleteState.errorMessage).toBe('Không thể xoá sự kiện');
  });
});
