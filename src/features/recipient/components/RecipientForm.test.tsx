import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';
import { authReducer } from '@/features/auth/slices/authSlice';
import type { AuthState } from '@/features/auth/types';
import { billingApi } from '@/features/billing/services/billingApi';
import { billingReducer } from '@/features/billing/slices/billingSlice';
import { calendarReducer } from '@/features/calendar/slices/calendarSlice';
import { recipientApi } from '../services/recipientApi';
import { recipientReducer } from '../slices/recipientSlice';
import { RecipientForm } from './RecipientForm';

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

const AUTH_STATE: AuthState = {
  user: {
    id: 7,
    email: 'vincent@gmail.com',
    name: 'Vincent',
    initials: 'VN',
    coinBalance: 0,
    tier: 'FREE',
    notificationsCount: 0,
  },
  isAuthenticated: true,
  notifications: [],
  status: 'idle',
  errorMessage: null,
  pendingEmail: null,
};

const renderForm = async () =>
  await render(
    <Provider
      store={configureStore({
        reducer: {
          auth: authReducer,
          recipient: recipientReducer,
          calendar: calendarReducer,
          billing: billingReducer,
        },
        preloadedState: { auth: AUTH_STATE },
      })}
    >
      <RecipientForm />
    </Provider>,
  );

describe(RecipientForm, () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockClear();
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue([]);
    vi.spyOn(billingApi, 'getMySubscription').mockRejectedValue(new Error('No subscription mock'));
  });

  it('shows required field errors when saving an empty form', async () => {
    const createSpy = vi.spyOn(recipientApi, 'create');
    const screen = await renderForm();

    await screen.getByRole('button', { name: 'Lưu người nhận' }).click();

    await expect.element(screen.getByText('Tên phải có ít nhất 2 ký tự')).toBeVisible();
    await expect.element(screen.getByText('Chọn quan hệ với người nhận')).toBeVisible();
    await expect.element(screen.getByText('Chọn giới tính')).toBeVisible();
    await expect.element(screen.getByText('Chọn nhóm tuổi')).toBeVisible();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('creates the recipient from the selected chips and returns to the list', async () => {
    const createSpy = vi.spyOn(recipientApi, 'create').mockResolvedValue({
      id: '9',
      name: 'Chị Lan',
      relationship: 'colleague',
      relationshipCode: 'boss',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    const screen = await renderForm();

    const chip = (label: string) => screen.getByRole('button', { name: label, exact: true });
    await screen.getByLabelText('Tên gọi').fill('Chị Lan');
    await chip('Sếp').click();
    await chip('Nữ').click();
    await chip('26–40').click();
    await chip('Trà').click();
    await chip('Rượu').click();
    await screen.getByRole('button', { name: 'Lưu người nhận' }).click();

    await vi.waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/nguoi-nhan');
    });
    expect(createSpy).toHaveBeenCalledWith({
      name: 'Chị Lan',
      relationship: 'colleague',
      relationshipCode: 'boss',
      gender: 'female',
      ageGroup: '26_40',
      interestSlugs: ['tra'],
      avoidSlugs: ['ruou'],
    });
  });

  it('shows custom relationships already saved for other recipients', async () => {
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue([
      {
        id: '11',
        name: 'Cô Mai',
        relationship: 'other',
        customRelationship: 'Hàng xóm',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    const screen = await renderForm();
    const customRelationship = screen.getByRole('button', { name: 'Hàng xóm', exact: true });

    await expect.element(customRelationship).toBeVisible();
    await customRelationship.click();
    await expect.element(customRelationship).toHaveAttribute('aria-pressed', 'true');
  });

  it('adds typed interests as tag slugs and reuses matching preset chips', async () => {
    const createSpy = vi.spyOn(recipientApi, 'create').mockResolvedValue({
      id: '10',
      name: 'Minh',
      relationship: 'other',
      relationshipCode: 'lover',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    const screen = await renderForm();
    const chip = (label: string) => screen.getByRole('button', { name: label, exact: true });
    const interests = screen.getByRole('group', { name: 'Sở thích (tối đa 10)' });

    await screen.getByLabelText('Tên gọi').fill('Minh');
    await chip('Người yêu').click();
    await chip('Nam').click();
    await chip('18–25').click();
    await interests.getByRole('button', { name: '+ Thêm' }).click();
    await screen.getByLabelText('Nhập sở thích khác').fill('Bóng đá');
    await userEvent.keyboard('{Enter}');
    await screen.getByLabelText('Nhập sở thích khác').fill('gốm sứ');
    await userEvent.keyboard('{Enter}');

    await expect.element(chip('Bóng đá')).toHaveAttribute('aria-pressed', 'true');
    await expect.element(chip('Gốm sứ')).toHaveAttribute('aria-pressed', 'true');

    await screen.getByRole('button', { name: 'Lưu người nhận' }).click();
    await vi.waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({ interestSlugs: ['bong-da', 'gom-su'] }),
      );
    });
  });
});
