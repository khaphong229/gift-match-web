import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { ToastViewport } from '@/components/ui';
import { authApi } from '@/features/auth/services/authApi';
import { authReducer } from '@/features/auth/slices/authSlice';
import type { ApiUserEntity, AuthState } from '@/features/auth/types';
import { filesApi } from '@/features/files/services/filesApi';
import { NotificationCenterClient } from '@/features/notification/components/NotificationCenterClient';
import { notificationApi } from '@/features/notification/services/notificationApi';
import {
  initialNotificationSettings,
  notificationReducer,
} from '@/features/notification/slices/notificationSlice';
import type { NotificationItem, NotificationListResponse } from '@/features/notification/types';
import { recipientApi } from '@/features/recipient/services/recipientApi';
import { recipientReducer } from '@/features/recipient/slices/recipientSlice';
import { withdrawalReducer } from '@/features/wallet/slices/withdrawalSlice';
import { ProfileView } from './ProfileView';

const { mockPush } = vi.hoisted(() => ({
  mockPush: vi.fn<(url: string) => void>(),
}));

vi.mock(import('next/navigation'), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useRouter: () => ({
      bfcacheId: '',
      push: mockPush,
      replace: vi.fn<() => void>(),
      back: vi.fn<() => void>(),
      forward: vi.fn<() => void>(),
      refresh: vi.fn<() => void>(),
      prefetch: vi.fn<() => void>(),
    }),
  };
});

const API_USER: ApiUserEntity = {
  id: 7,
  email: 'linh@giftmatch.vn',
  firstName: 'Linh',
  lastName: 'Trần',
  fullName: 'Trần Mỹ Linh',
  phone: '0912345678',
};

const REMINDER_NOTIFICATION: NotificationItem = {
  id: 101,
  userId: 7,
  title: 'Sinh nhật mẹ còn 3 ngày',
  body: 'GiGi gợi ý 4 món quà chăm sóc sức khỏe hợp gu.',
  category: 'REMINDER',
  iconType: 'GIGI_REMINDER',
  actionUrl: '/lich',
  actionLabel: 'Xem lịch',
  isMandatory: false,
  isRead: false,
  createdAt: new Date(Date.now() - 10 * 60_000).toISOString(),
};

const COIN_NOTIFICATION: NotificationItem = {
  id: 102,
  userId: 7,
  title: 'Cộng +50 Gift Coin',
  body: 'Bạn vừa hoàn thành điểm danh hằng ngày.',
  category: 'COIN',
  iconType: 'GIGI_COIN',
  actionUrl: '/vi-xu',
  actionLabel: 'Mở ví xu',
  isMandatory: false,
  isRead: true,
  createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
};

const SAMPLE_NOTIFICATIONS: NotificationItem[] = [REMINDER_NOTIFICATION, COIN_NOTIFICATION];

const buildStore = (tier: 'FREE' | 'PLUS' | 'PRO' = 'PLUS') => {
  const preloadedAuth: AuthState = {
    user: {
      ...API_USER,
      name: 'Trần Mỹ Linh',
      initials: 'LT',
      coinBalance: 2450,
      tier,
      notificationsCount: 1,
    },
    isAuthenticated: true,
    notifications: [],
    status: 'idle',
    errorMessage: null,
    pendingEmail: null,
  };

  return configureStore({
    reducer: {
      auth: authReducer,
      recipient: recipientReducer,
      notification: notificationReducer,
      withdrawal: withdrawalReducer,
    },
    preloadedState: {
      auth: preloadedAuth,
    },
  });
};

describe('ProfileView and NotificationCenterClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockClear();
  });

  it('renders the account sidebar, tier badge, and inline profile form on /tai-khoan', async () => {
    vi.spyOn(authApi, 'getMe').mockResolvedValueOnce(API_USER);
    vi.spyOn(recipientApi, 'getAll').mockResolvedValueOnce([]);
    const settingsSpy = vi
      .spyOn(notificationApi, 'getSettings')
      .mockResolvedValueOnce(initialNotificationSettings);

    const store = buildStore('PLUS');
    await render(
      <Provider store={store}>
        <ProfileView />
        <ToastViewport />
      </Provider>,
    );

    await expect.element(page.getByRole('heading', { name: 'Tài khoản của tôi' })).toBeVisible();
    await expect.element(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).toBeVisible();
    await expect.element(page.getByText('Gói Plus')).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'Quản lý gói thành viên' })).toBeVisible();
    await expect.element(page.getByLabelText('Họ tên đầy đủ')).toHaveValue('Trần Mỹ Linh');
    await expect.element(page.getByLabelText('Email')).toBeDisabled();

    await page.getByRole('button', { name: 'Cài đặt thông báo' }).click();

    await expect.poll(() => store.getState().notification.isSettingsModalOpen).toBeTruthy();

    expect(settingsSpy).toHaveBeenCalledOnce();
  });

  it('saves inline profile edits without leaving /tai-khoan and reports unchanged submits', async () => {
    vi.spyOn(authApi, 'getMe').mockResolvedValueOnce(API_USER);
    vi.spyOn(recipientApi, 'getAll').mockResolvedValueOnce([]);
    const updateSpy = vi
      .spyOn(authApi, 'updateMe')
      .mockResolvedValueOnce({ ...API_USER, fullName: 'Mỹ Linh Trần' });

    const store = buildStore('PRO');
    await render(
      <Provider store={store}>
        <ProfileView />
        <ToastViewport />
      </Provider>,
    );

    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect.element(page.getByText('Chưa có thay đổi mới')).toBeVisible();

    await page.getByLabelText('Họ tên đầy đủ').fill('Mỹ Linh Trần');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect.element(page.getByText('Đã cập nhật hồ sơ')).toBeVisible();

    expect(updateSpy).toHaveBeenCalledWith({ fullName: 'Mỹ Linh Trần' });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('uploads a new avatar via /files/upload and saves avatarUrl via PATCH /auth/me', async () => {
    vi.spyOn(authApi, 'getMe').mockResolvedValueOnce(API_USER);
    vi.spyOn(recipientApi, 'getAll').mockResolvedValueOnce([]);
    const uploadSpy = vi.spyOn(filesApi, 'uploadImage').mockResolvedValueOnce({
      id: 'file-uuid-123',
      path: 'https://cdn.example.com/api/v1/files/linh-avatar.png',
    });
    const updateSpy = vi.spyOn(authApi, 'updateMe').mockResolvedValueOnce({
      ...API_USER,
      avatarUrl: 'https://cdn.example.com/api/v1/files/linh-avatar.png',
    });

    const store = buildStore('PLUS');
    await render(
      <Provider store={store}>
        <ProfileView />
        <ToastViewport />
      </Provider>,
    );

    const changeButton = page.getByRole('button', { name: 'Đổi ảnh đại diện' });
    await expect.element(changeButton).toBeVisible();

    const fileInput = document.querySelector('#profile-avatar-input');
    expect(fileInput).toBeInstanceOf(HTMLInputElement);
    const sampleFile = new File(['png-content'], 'avatar.png', { type: 'image/png' });
    if (fileInput instanceof HTMLInputElement) {
      const dt = new DataTransfer();
      dt.items.add(sampleFile);
      Object.defineProperty(fileInput, 'files', { value: dt.files, configurable: true });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    }

    await expect.poll(() => uploadSpy.mock.calls.length).toBe(1);
    await expect.poll(() => updateSpy.mock.calls.length).toBe(1);
    expect(updateSpy).toHaveBeenCalledWith({
      avatarUrl: 'https://cdn.example.com/api/v1/files/linh-avatar.png',
    });
    expect(store.getState().auth.user?.avatarUrl).toBe(
      'https://cdn.example.com/api/v1/files/linh-avatar.png',
    );
    await expect.element(page.getByText('Đã cập nhật ảnh đại diện')).toBeVisible();
  });

  it('opens the change password modal from the sidebar for email accounts', async () => {
    vi.spyOn(authApi, 'getMe').mockResolvedValueOnce({ ...API_USER, provider: 'email' });
    vi.spyOn(recipientApi, 'getAll').mockResolvedValueOnce([]);

    await render(
      <Provider store={buildStore()}>
        <ProfileView />
      </Provider>,
    );

    await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();

    await expect.element(page.getByLabelText('Mật khẩu hiện tại')).toBeVisible();
  });

  it('hides the change password entry for Google accounts', async () => {
    vi.spyOn(authApi, 'getMe').mockResolvedValueOnce({ ...API_USER, provider: 'google' });
    vi.spyOn(recipientApi, 'getAll').mockResolvedValueOnce([]);

    const store = buildStore();
    await render(
      <Provider store={store}>
        <ProfileView />
      </Provider>,
    );

    await expect.poll(() => store.getState().auth.user?.provider).toBe('google');
    await expect
      .element(page.getByRole('button', { name: 'Đổi mật khẩu' }))
      .not.toBeInTheDocument();
  });

  it('filters notifications, distinguishes unread and read rows, and marks all as read', async () => {
    const initialResponse: NotificationListResponse = {
      items: SAMPLE_NOTIFICATIONS,
      total: 2,
      unreadCount: 1,
      categoryCounts: { ALL: 2, REMINDER: 1, COIN: 1, SYSTEM: 0 },
    };
    const reminderResponse: NotificationListResponse = {
      items: [REMINDER_NOTIFICATION],
      total: 1,
      unreadCount: 1,
      categoryCounts: { ALL: 2, REMINDER: 1, COIN: 1, SYSTEM: 0 },
    };

    const getNotificationsSpy = vi
      .spyOn(notificationApi, 'getNotifications')
      .mockResolvedValue(initialResponse);
    vi.spyOn(notificationApi, 'getSettings').mockResolvedValue(initialNotificationSettings);
    const markAllSpy = vi
      .spyOn(notificationApi, 'markAllAsRead')
      .mockResolvedValueOnce({ success: true, updatedCount: 1, unreadCount: 0 });

    const store = buildStore('FREE');
    await render(
      <Provider store={store}>
        <NotificationCenterClient />
      </Provider>,
    );

    await expect.element(page.getByRole('heading', { name: 'Trung tâm thông báo' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Tất cả (2)' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Nhắc dịp (1)' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Xu & Quà (1)' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Hệ thống' })).toBeVisible();

    const unreadArticle = page.getByRole('article').filter({ hasText: 'Sinh nhật mẹ còn 3 ngày' });
    const readArticle = page.getByRole('article').filter({ hasText: 'Cộng +50 Gift Coin' });

    await expect.element(unreadArticle).toHaveClass('border-gm-primary bg-gm-primary-soft');
    await expect.element(readArticle).toHaveClass('border-gm-outline bg-gm-canvas');

    getNotificationsSpy.mockResolvedValue(reminderResponse);
    await page.getByRole('button', { name: 'Nhắc dịp (1)' }).click();
    await expect.poll(() => store.getState().notification.selectedCategory).toBe('REMINDER');
    await expect
      .poll(() => getNotificationsSpy.mock.calls.some((call) => call[0]?.category === 'REMINDER'))
      .toBeTruthy();

    const markAllButton = page.getByRole('button', { name: 'Đánh dấu đã đọc tất cả' });
    await markAllButton.click();

    await expect.poll(() => markAllSpy.mock.calls.length).toBe(1);
    await expect.element(markAllButton).toBeDisabled();
  });

  it('displays the empty state when a notification category has no entries', async () => {
    vi.spyOn(notificationApi, 'getNotifications').mockResolvedValue({
      items: [],
      total: 0,
      unreadCount: 0,
      categoryCounts: { ALL: 0, REMINDER: 0, COIN: 0, SYSTEM: 0 },
    });
    vi.spyOn(notificationApi, 'getSettings').mockResolvedValue(initialNotificationSettings);

    const store = buildStore('FREE');
    await render(
      <Provider store={store}>
        <NotificationCenterClient />
      </Provider>,
    );

    await expect.element(page.getByText('Không có thông báo nào trong mục này')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Xem lịch nhắc dịp' })).toBeVisible();
  });
});
