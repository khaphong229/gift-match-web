import { describe, expect, it } from 'vitest';
import type { NotificationItem } from '../types';
import {
  closeSettingsModal,
  initialNotificationSettings,
  markAllAsReadThunk,
  markAsReadThunk,
  notificationReducer,
  openSettingsModal,
  setCategoryFilter,
} from './notificationSlice';

describe('notificationSlice', () => {
  const sampleNotification: NotificationItem = {
    id: 1,
    userId: 1,
    title: 'Còn 3 ngày: sinh nhật chị Lan',
    body: 'GiGi đã chọn sẵn 5 món hợp gu chị ấy.',
    category: 'REMINDER',
    iconType: 'GIGI_REMINDER',
    actionUrl: '/trang-chu?recipientId=1',
    actionLabel: 'Xem gợi ý',
    isMandatory: false,
    isRead: false,
    createdAt: '2026-10-15T08:00:00Z',
  };

  it('updates selected category filter', () => {
    const state = notificationReducer(
      undefined,
      setCategoryFilter('REMINDER'),
    );
    expect(state.selectedCategory).toBe('REMINDER');
  });

  it('toggles settings modal open and close', () => {
    let state = notificationReducer(undefined, openSettingsModal());
    expect(state.isSettingsModalOpen).toBe(true);

    state = notificationReducer(state, closeSettingsModal());
    expect(state.isSettingsModalOpen).toBe(false);
  });

  it('marks a notification as read and decrements unreadCount', () => {
    const initialState = {
      items: [sampleNotification],
      total: 1,
      unreadCount: 1,
      categoryCounts: { ALL: 1, REMINDER: 1, COIN: 0, SYSTEM: 0 },
      selectedCategory: 'ALL' as const,
      settings: initialNotificationSettings,
      status: 'succeeded' as const,
      settingsStatus: 'succeeded' as const,
      errorMessage: null,
      isSettingsModalOpen: false,
    };

    const nextState = notificationReducer(
      initialState,
      markAsReadThunk.fulfilled(
        { ...sampleNotification, isRead: true, readAt: '2026-10-15T09:00:00Z' },
        'requestId',
        1,
      ),
    );

    expect(nextState.items[0]?.isRead).toBe(true);
    expect(nextState.unreadCount).toBe(0);
  });

  it('marks all notifications as read and resets unreadCount to 0', () => {
    const initialState = {
      items: [
        sampleNotification,
        { ...sampleNotification, id: 2, title: 'Thông báo 2' },
      ],
      total: 2,
      unreadCount: 2,
      categoryCounts: { ALL: 2, REMINDER: 2, COIN: 0, SYSTEM: 0 },
      selectedCategory: 'ALL' as const,
      settings: initialNotificationSettings,
      status: 'succeeded' as const,
      settingsStatus: 'succeeded' as const,
      errorMessage: null,
      isSettingsModalOpen: false,
    };

    const nextState = notificationReducer(
      initialState,
      markAllAsReadThunk.fulfilled({ success: true }, 'requestId', undefined),
    );

    expect(nextState.items.every((n) => n.isRead)).toBe(true);
    expect(nextState.unreadCount).toBe(0);
  });
});
