import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { ToastViewport } from '@/components/ui';
import { adminUsersApi } from '@/features/admin-users/services/adminUsersApi';
import type { UserItem } from '@/features/admin-users/types';
import { authReducer } from '@/features/auth/slices/authSlice';
import type { AuthState, AuthUser } from '@/features/auth/types';
import { filesApi } from '@/features/files/services/filesApi';
import { ApiError } from '@/libs/AxiosClient';
import { AdminUsersView } from './AdminUsersView';

const buildAuthStore = (roleId: 1 | 2, userId = 1) => {
  const user: AuthUser = {
    id: userId,
    email: roleId === 1 ? 'admin@giftmatch.vn' : 'user@giftmatch.vn',
    name: roleId === 1 ? 'Admin Master' : 'Regular User',
    initials: roleId === 1 ? 'AM' : 'RU',
    coinBalance: 0,
    tier: 'FREE',
    notificationsCount: 0,
    role: { id: roleId, name: roleId === 1 ? 'Admin' : 'User' },
  };

  const preloadedAuth: AuthState = {
    user,
    isAuthenticated: true,
    notifications: [],
    status: 'idle',
    errorMessage: null,
    pendingEmail: null,
  };

  return configureStore({
    reducer: {
      auth: authReducer,
    },
    preloadedState: {
      auth: preloadedAuth,
    },
  });
};

const SECOND_USER_FIXTURE: UserItem = {
  id: 2,
  email: 'thuminh@gmail.com',
  provider: 'google',
  firstName: 'Minh',
  lastName: 'Thu',
  fullName: 'Thu Minh',
  avatarUrl: 'https://lh3.googleusercontent.com/thu-minh',
  photo: null,
  role: { id: 2, name: 'User' },
  status: { id: 2, name: 'Inactive' },
  phone: null,
  birthDate: null,
  gender: 'female',
  isOnboarded: false,
  subscriptionTier: 'PLUS',
  maxRecipientsQuota: 10,
  createdAt: '2026-11-10T08:00:00.000Z',
  updatedAt: '2026-11-10T08:00:00.000Z',
};

const USERS_FIXTURE: UserItem[] = [
  {
    id: 1,
    email: 'admin@giftmatch.vn',
    provider: 'email',
    firstName: 'Master',
    lastName: 'Admin',
    fullName: 'Admin Master',
    photo: null,
    role: { id: 1, name: 'Admin' },
    status: { id: 1, name: 'Active' },
    phone: '0900000001',
    birthDate: '1990-01-01',
    gender: 'male',
    isOnboarded: true,
    subscriptionTier: 'PRO',
    maxRecipientsQuota: 50,
    createdAt: '2026-11-01T08:00:00.000Z',
    updatedAt: '2026-11-01T08:00:00.000Z',
  },
  SECOND_USER_FIXTURE,
];

describe('Admin user CRUD view', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('blocks access when authenticated user does not have role.id === 1', async () => {
    const getSpy = vi.spyOn(adminUsersApi, 'getUsers');

    await render(
      <Provider store={buildAuthStore(2, 2)}>
        <AdminUsersView />
      </Provider>,
    );

    await expect.element(page.getByText('Bạn không có quyền truy cập')).toBeVisible();
    expect(getSpy).not.toHaveBeenCalled();
  });

  it('renders users, filters by role, paginates, and disables self-delete', async () => {
    const getUsersSpy = vi.spyOn(adminUsersApi, 'getUsers').mockResolvedValue({
      data: USERS_FIXTURE,
      hasNextPage: true,
    });

    await render(
      <Provider store={buildAuthStore(1, 1)}>
        <AdminUsersView />
      </Provider>,
    );

    await expect.element(page.getByRole('columnheader', { name: 'STT' })).toBeVisible();
    await expect.element(page.getByText('Admin Master', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Thu Minh', { exact: true })).toBeVisible();

    const deleteButtons = page.getByRole('button', { name: 'Xoá', exact: true });
    await expect.element(deleteButtons.first()).toBeDisabled();
    await expect.element(deleteButtons.nth(1)).toBeEnabled();

    await page.getByRole('button', { name: 'Vai trò' }).click();
    await page.getByRole('button', { name: 'Admin', exact: true }).click();
    expect(getUsersSpy).toHaveBeenLastCalledWith({
      page: 1,
      limit: 10,
      roleId: 1,
      sortOrder: 'DESC',
    });

    await page.getByRole('button', { name: 'Trang sau' }).click();
    expect(getUsersSpy).toHaveBeenLastCalledWith({
      page: 2,
      limit: 10,
      roleId: 1,
      sortOrder: 'DESC',
    });
  });

  it('shows the total user count from the pagination meta', async () => {
    vi.spyOn(adminUsersApi, 'getUsers').mockResolvedValue({
      data: USERS_FIXTURE,
      hasNextPage: true,
      pagination: { currentPage: 1, limit: 10, totalItems: 25, totalPages: 3 },
    });

    await render(
      <Provider store={buildAuthStore(1, 1)}>
        <AdminUsersView />
      </Provider>,
    );

    await expect.element(page.getByText(/trong 25 người dùng/u)).toBeVisible();
  });

  it('validates create form and maps 422 emailAlreadyExists error under email input', async () => {
    vi.spyOn(adminUsersApi, 'getUsers').mockResolvedValue({
      data: USERS_FIXTURE,
      hasNextPage: false,
    });
    vi.spyOn(adminUsersApi, 'createUser').mockRejectedValue(
      new ApiError('Unprocessable Entity', {
        status: 422,
        details: { errors: { email: 'emailAlreadyExists' } },
      }),
    );

    await render(
      <Provider store={buildAuthStore(1, 1)}>
        <AdminUsersView />
      </Provider>,
    );

    await page.getByRole('button', { name: 'Tạo người dùng' }).click();

    await page.getByPlaceholder('user@example.com').fill('existing@example.com');
    await page.getByPlaceholder('Tối thiểu 8 ký tự (chữ + số)').fill('Password123');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Tạo người dùng', exact: true })
      .click();

    await expect.element(page.getByText('Email đã tồn tại').first()).toBeVisible();
  });

  it('views detail and soft-deletes a non-self user', async () => {
    vi.spyOn(adminUsersApi, 'getUsers').mockResolvedValue({
      data: USERS_FIXTURE,
      hasNextPage: false,
    });
    const detailSpy = vi.spyOn(adminUsersApi, 'getUserById').mockResolvedValue(SECOND_USER_FIXTURE);
    const deleteSpy = vi.spyOn(adminUsersApi, 'deleteUser').mockResolvedValue();

    await render(
      <Provider store={buildAuthStore(1, 1)}>
        <ToastViewport />
        <AdminUsersView />
      </Provider>,
    );

    await page.getByRole('button', { name: 'Xem', exact: true }).nth(1).click();
    expect(detailSpy).toHaveBeenCalledWith(2);
    await expect
      .element(page.getByRole('heading', { level: 2, name: 'Chi tiết người dùng #2' }))
      .toBeVisible();
    await page.getByRole('button', { name: 'Đóng', exact: true }).first().click();

    await page.getByRole('button', { name: 'Xoá', exact: true }).nth(1).click();
    await expect
      .element(page.getByRole('heading', { level: 2, name: 'Xác nhận xoá người dùng' }))
      .toBeVisible();
    await page.getByRole('button', { name: 'Xoá người dùng', exact: true }).click();

    expect(deleteSpy).toHaveBeenCalledWith(2);
    await expect.element(page.getByText('Đã xoá người dùng').first()).toBeVisible();
  });

  it('renders avatarUrl in admin table and uploads image via file picker in edit modal', async () => {
    vi.spyOn(adminUsersApi, 'getUsers').mockResolvedValue({
      data: USERS_FIXTURE,
      hasNextPage: false,
    });
    const uploadSpy = vi.spyOn(filesApi, 'uploadImage').mockResolvedValue({
      id: 'uploaded-uuid-9',
      path: 'https://cdn.example.com/api/v1/files/new-avatar.png',
    });
    const updateSpy = vi.spyOn(adminUsersApi, 'updateUser').mockResolvedValue({
      ...SECOND_USER_FIXTURE,
      avatarUrl: 'https://cdn.example.com/api/v1/files/new-avatar.png',
      photo: { id: 'uploaded-uuid-9', path: 'https://cdn.example.com/api/v1/files/new-avatar.png' },
    });

    await render(
      <Provider store={buildAuthStore(1, 1)}>
        <ToastViewport />
        <AdminUsersView />
      </Provider>,
    );

    const tableAvatar = page.getByRole('img', { name: 'Thu Minh' });
    await expect
      .element(tableAvatar)
      .toHaveAttribute('src', 'https://lh3.googleusercontent.com/thu-minh');

    await page.getByRole('button', { name: 'Sửa', exact: true }).nth(1).click();
    await expect.element(page.getByText('Chọn ảnh')).toBeVisible();
    await expect.element(page.getByPlaceholder('uuid-file-anh')).not.toBeInTheDocument();

    const fileInput = document.querySelector('#admin-user-photo');
    expect(fileInput).toBeInstanceOf(HTMLInputElement);
    const sampleFile = new File(['avatar-bytes'], 'avatar.png', { type: 'image/png' });
    await page.getByLabelText('Ảnh đại diện', { exact: true }).upload(sampleFile);

    await expect.poll(() => uploadSpy.mock.calls.length).toBe(1);
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect.poll(() => updateSpy.mock.calls.length).toBe(1);
    expect(updateSpy).toHaveBeenCalledWith(2, {
      avatarUrl: 'https://cdn.example.com/api/v1/files/new-avatar.png',
      photo: { id: 'uploaded-uuid-9' },
    });
  });
});
