/**
 * Browser UI test cho màn hình Lịch nhắc dịp đặc biệt (/lich — Figma 11:2411).
 */

import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { authReducer } from '@/features/auth/slices/authSlice';
import { notificationReducer } from '@/features/notification/slices/notificationSlice';
import { recipientApi } from '@/features/recipient/services/recipientApi';
import { recipientReducer } from '@/features/recipient/slices/recipientSlice';
import { calendarApi } from '../services/calendarApi';
import { calendarReducer } from '../slices/calendarSlice';
import type { CalendarState, ReminderEvent } from '../types';
import { CalendarPageClient } from './CalendarPageClient';

const initialCalendarState: CalendarState = {
  events: [],
  upcomingEvents: [],
  selectedMonth: 12,
  selectedYear: 2026,
  calendarMode: 'SOLAR',
  status: 'idle',
  isModalOpen: false,
  editingEvent: null,
  createDate: null,
  refreshKey: 0,
  errorMessage: null,
};

const buildCalendarStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      calendar: calendarReducer,
      recipient: recipientReducer,
      notification: notificationReducer,
    },
    preloadedState: {
      calendar: initialCalendarState,
    },
  });

describe(CalendarPageClient, () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders unclipped five-row December calendar and interactive monthly events CTA', async () => {
    const chiLanEvent: ReminderEvent = {
      id: 42,
      userId: 5,
      recipientId: 12,
      recipientNameSnapshot: 'Chị Lan',
      recipientRelationship: 'Chị gái',
      title: 'Sinh nhật Chị Lan',
      eventType: 'BIRTHDAY',
      calendarType: 'SOLAR',
      eventDay: 13,
      eventMonth: 12,
      repeatYearly: true,
      nextOccurrenceSolar: '2026-12-13',
      remindDaysBefore: [7, 3, 1],
      remindTime: '08:00',
      notifyChannels: ['WEB_PUSH'],
      isActive: true,
    };

    vi.spyOn(calendarApi, 'getEvents').mockResolvedValue([chiLanEvent]);
    vi.spyOn(calendarApi, 'getUpcomingEvents').mockResolvedValue([chiLanEvent]);
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue([
      {
        id: '12',
        name: 'Chị Lan',
        relationship: 'family',
        budgetMax: 500_000,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);

    await render(
      <Provider store={buildCalendarStore()}>
        <CalendarPageClient />
      </Provider>,
    );

    await expect
      .element(page.getByRole('heading', { level: 1, name: 'Lịch nhắc dịp đặc biệt' }))
      .toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Thêm dịp mới' })).toBeVisible();
    await expect
      .element(page.getByRole('heading', { level: 2, name: 'Tháng 12, 2026' }))
      .toBeVisible();
    await expect.element(page.getByText('T2', { exact: true })).toBeVisible();
    await expect
      .element(page.getByRole('heading', { level: 2, name: 'Sự kiện tháng 12' }))
      .toBeVisible();

    // Không có thanh cuộn dọc lồng bên trong thẻ lịch & chỉ render đúng 5 hàng (35 ô) cho Tháng 12/2026
    const monthCard = document.querySelector('[data-slot="calendar-month-card"]');
    expect(monthCard ? window.getComputedStyle(monthCard).overflowY : '').toBe('visible');
    expect(document.querySelectorAll('[data-slot="calendar-day-cell"]')).toHaveLength(35);

    // Hiển thị sự kiện thật kèm ngân sách từ hồ sơ người nhận và 1 dịp Giáng sinh duy nhất 24/12
    await expect.element(page.getByText('13/12 • Sinh nhật Chị Lan')).toBeVisible();
    await expect.element(page.getByText(/Ngân sách ~500K/u)).toBeVisible();
    await expect.element(page.getByText('24/12 • Giáng sinh')).toBeVisible();
    expect(document.body.textContent).not.toContain('Lễ Giáng sinh');

    // Nút CTA dưới cột phải mặc định trỏ tới sự kiện gần nhất và đổi động khi chọn dịp khác
    await expect.element(page.getByRole('link', { name: 'Gợi ý quà cho Chị Lan →' })).toBeVisible();

    await page.getByRole('button', { name: /24\/12 • Giáng sinh/u }).click();
    await expect
      .element(page.getByRole('link', { name: 'Gợi ý quà dịp Giáng sinh →' }))
      .toBeVisible();
  });

  it('switches month and year via select dropdowns and updates monthly events', async () => {
    vi.spyOn(calendarApi, 'getEvents').mockResolvedValue([]);
    vi.spyOn(calendarApi, 'getUpcomingEvents').mockResolvedValue([]);
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue([]);

    await render(
      <Provider store={buildCalendarStore()}>
        <CalendarPageClient />
      </Provider>,
    );

    await page.getByRole('button', { name: 'Chọn tháng' }).click();
    await page.getByRole('button', { name: 'Tháng 2', exact: true }).click();

    await page.getByRole('button', { name: 'Chọn năm' }).click();
    await page.getByRole('button', { name: 'Năm 2027', exact: true }).click();

    await expect
      .element(page.getByRole('heading', { level: 2, name: 'Sự kiện tháng 2' }))
      .toBeVisible();
    await expect.element(page.getByText('(2027)')).toBeVisible();
    await expect.element(page.getByText(/Tết Nguyên Đán/u).first()).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Hôm nay' })).toBeVisible();
  });
});
