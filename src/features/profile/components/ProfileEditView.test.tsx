import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { ToastViewport } from '@/components/ui';
import { authApi } from '@/features/auth/services/authApi';
import { authReducer } from '@/features/auth/slices/authSlice';
import type { ApiUserEntity, AuthState } from '@/features/auth/types';
import { ApiError } from '@/libs/AxiosClient';
import { ProfileEditView } from './ProfileEditView';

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
  email: 'vincent@gmail.com',
  firstName: 'Vincent',
  lastName: 'Nguyễn',
  fullName: 'Nguyễn Văn Vincent',
};

const buildStore = () => {
  const preloadedAuth: AuthState = {
    user: {
      ...API_USER,
      name: 'Nguyễn Văn Vincent',
      initials: 'VN',
      coinBalance: 1250,
      tier: 'PRO',
      notificationsCount: 0,
    },
    isAuthenticated: true,
    notifications: [],
    status: 'idle',
    errorMessage: null,
    pendingEmail: null,
  };
  return configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: preloadedAuth },
  });
};

const firstNameInput = () => page.getByRole('textbox', { name: 'Tên', exact: false }).first();

const renderView = async (store = buildStore()) => {
  await render(
    <Provider store={store}>
      <ProfileEditView />
      <ToastViewport />
    </Provider>,
  );
  return store;
};

describe(ProfileEditView, () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockClear();
  });

  it('fills the form with the current profile and locks the email', async () => {
    await renderView();

    await expect.element(firstNameInput()).toHaveValue('Vincent');
    await expect.element(page.getByLabelText('Họ', { exact: true })).toHaveValue('Nguyễn');
    await expect.element(page.getByLabelText('Họ tên đầy đủ')).toHaveValue('Nguyễn Văn Vincent');
    await expect.element(page.getByLabelText('Email')).toBeDisabled();
  });

  it('sends only changed fields and updates the stored user', async () => {
    const updateSpy = vi
      .spyOn(authApi, 'updateMe')
      .mockResolvedValueOnce({ ...API_USER, fullName: 'Vincent Nguyễn' });
    const store = await renderView();

    await page.getByLabelText('Họ tên đầy đủ').fill('Vincent Nguyễn');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect.poll(() => mockPush.mock.calls.at(0)?.[0]).toBe('/tai-khoan');

    expect(updateSpy).toHaveBeenCalledWith({ fullName: 'Vincent Nguyễn' });
    expect(store.getState().auth.user?.name).toBe('Vincent Nguyễn');
    expect(store.getState().auth.user?.coinBalance).toBe(1250);
  });

  it('blocks saving when the first name is empty', async () => {
    const updateSpy = vi.spyOn(authApi, 'updateMe');
    await renderView();

    await firstNameInput().fill('   ');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect.element(page.getByText('Vui lòng nhập tên')).toBeVisible();

    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('sends gender and a normalized phone in one request', async () => {
    const updateSpy = vi.spyOn(authApi, 'updateMe').mockResolvedValueOnce(API_USER);
    await renderView();

    await page.getByRole('button', { name: 'Giới tính' }).click();
    await page.getByRole('button', { name: 'Nữ', exact: true }).click();
    await page.getByLabelText('Số điện thoại').fill('0912 345 678');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect.poll(() => updateSpy.mock.calls.length).toBe(1);

    expect(updateSpy).toHaveBeenCalledWith({ gender: 'female', phone: '0912345678' });
  });

  it('flags an invalid phone number without calling the API', async () => {
    const updateSpy = vi.spyOn(authApi, 'updateMe');
    await renderView();

    await page.getByLabelText('Số điện thoại').fill('12345');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect.element(page.getByText('Số điện thoại không hợp lệ')).toBeVisible();

    expect(updateSpy).not.toHaveBeenCalled();
  });

  it('shows the server error and stays on the page when saving fails', async () => {
    vi.spyOn(authApi, 'updateMe').mockRejectedValueOnce(
      new ApiError('Không thể cập nhật hồ sơ', { status: 422 }),
    );
    await renderView();

    await firstNameInput().fill('Vin');
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();

    await expect.element(page.getByText('Không thể cập nhật hồ sơ')).toBeVisible();

    expect(mockPush).not.toHaveBeenCalled();
  });
});
