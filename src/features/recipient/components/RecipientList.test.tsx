import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { authReducer } from '@/features/auth/slices/authSlice';
import type { AuthState } from '@/features/auth/types';
import { billingApi } from '@/features/billing/services/billingApi';
import { billingReducer } from '@/features/billing/slices/billingSlice';
import type { SubscriptionMeResponseDto } from '@/features/billing/types';
import { calendarApi } from '@/features/calendar/services/calendarApi';
import { calendarReducer } from '@/features/calendar/slices/calendarSlice';
import { recipientApi } from '../services/recipientApi';
import { recipientReducer } from '../slices/recipientSlice';
import type { Recipient } from '../types';
import { RecipientList } from './RecipientList';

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

const createFreeSubscription = (maxRecipients: number): SubscriptionMeResponseDto => ({
  userId: 7,
  subscriptionId: null,
  planCode: 'FREE',
  planName: 'Miễn phí',
  tier: 'FREE',
  status: 'FREE',
  isDefaultFree: true,
  hasActiveEntitlement: true,
  isPaidEntitlement: false,
  syncStatus: 'NOT_APPLICABLE',
  period: {
    startedAt: null,
    expiresAt: null,
    billingCycleDays: 0,
  },
  startedAt: null,
  expiresAt: null,
  nextBillingAt: null,
  cancelledAt: null,
  preferredProvider: null,
  paymentMethod: null,
  entitlement: {
    tier: 'FREE',
    planCode: 'FREE',
    planName: 'Miễn phí',
    maxRecipients,
    dailyFreeSpins: 1,
    bonusCoins: 0,
    features: {
      maxRecipients,
      dailyFreeSpins: 1,
      bonusCoins: 0,
    },
    isActive: true,
    isPaid: false,
    source: 'DEFAULT_FREE',
  },
  pendingPayment: null,
});

const RECIPIENTS: Recipient[] = [
  {
    id: '1',
    name: 'Mẹ Hoa',
    relationship: 'family',
    relationshipCode: 'mother',
    interestSlugs: ['tra', 'gom-su', 'sach', 'cay-canh'],
    avoidSlugs: ['ruou', 'do-ngot', 'nuoc-hoa'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '2',
    name: 'Thầy Nam',
    relationship: 'teacher',
    interestSlugs: ['ca-phe'],
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: '3',
    name: 'Minh Anh',
    relationship: 'other',
    relationshipCode: 'lover',
    createdAt: '2026-01-03T00:00:00.000Z',
    updatedAt: '2026-01-03T00:00:00.000Z',
  },
];

const renderList = async () =>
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
      <RecipientList />
    </Provider>,
  );

describe(RecipientList, () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPush.mockClear();
    vi.spyOn(calendarApi, 'getUpcomingEvents').mockResolvedValue([]);
  });

  it('fetches subscription on mount and renders quota banner with recipient card pills', async () => {
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue(RECIPIENTS.slice(0, 2));
    const subSpy = vi
      .spyOn(billingApi, 'getMySubscription')
      .mockResolvedValue(createFreeSubscription(5));

    const screen = await renderList();

    await expect
      .element(screen.getByText('Gói Miễn phí · đã dùng 2/5 hồ sơ người nhận'))
      .toBeVisible();
    await expect
      .element(
        screen.getByText(
          'Tài khoản thường giới hạn tối đa 5 hồ sơ. Nâng cấp Premium để lưu không giới hạn người nhận.',
        ),
      )
      .toBeVisible();
    expect(subSpy).toHaveBeenCalledOnce();

    await expect.element(screen.getByRole('heading', { name: 'Mẹ Hoa' })).toBeVisible();
    await expect.element(screen.getByText('Trà')).toBeVisible();
    await expect.element(screen.getByText('Gốm sứ')).toBeVisible();
    await expect.element(screen.getByText('Sách')).toBeVisible();
    await expect.element(screen.getByText('+1')).toBeVisible();
    await expect.element(screen.getByText('Tránh: Rượu')).toBeVisible();
    await expect.element(screen.getByText('Tránh: Đồ ngọt')).toBeVisible();
    await expect.element(screen.getByText('Tránh: Nước hoa')).not.toBeInTheDocument();

    const suggestLinks = screen.getByRole('link', { name: 'Gợi ý quà →' });
    await expect.element(suggestLinks.first()).toHaveAttribute('href', '/goi-y-qua?recipientId=1');
  });

  it('filters recipients by relationship chip including teachers under other', async () => {
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue(RECIPIENTS);
    vi.spyOn(billingApi, 'getMySubscription').mockResolvedValue(createFreeSubscription(5));

    const screen = await renderList();
    await expect.element(screen.getByRole('heading', { name: 'Mẹ Hoa' })).toBeVisible();

    await screen.getByRole('button', { name: 'Khác', exact: true }).click();
    await expect.element(screen.getByRole('heading', { name: 'Thầy Nam' })).toBeVisible();
    await expect.element(screen.getByRole('heading', { name: 'Mẹ Hoa' })).not.toBeInTheDocument();
    await expect.element(screen.getByRole('heading', { name: 'Minh Anh' })).not.toBeInTheDocument();

    await screen.getByRole('button', { name: 'Người yêu', exact: true }).click();
    await expect.element(screen.getByRole('heading', { name: 'Minh Anh' })).toBeVisible();
    await expect.element(screen.getByRole('heading', { name: 'Thầy Nam' })).not.toBeInTheDocument();
  });

  it('displays the locked limit slot card only on the all filter when free quota is full', async () => {
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue(RECIPIENTS);
    vi.spyOn(billingApi, 'getMySubscription').mockResolvedValue(createFreeSubscription(3));

    const screen = await renderList();

    await expect.element(screen.getByText('Đã đạt giới hạn 3/3 hồ sơ')).toBeVisible();
    await expect
      .element(screen.getByText('Nâng cấp Premium để tạo thêm hồ sơ người nhận không giới hạn.'))
      .toBeVisible();
    await expect
      .element(screen.getByRole('link', { name: 'Nâng cấp Premium' }))
      .toHaveAttribute('href', '/goi-cao-cap');

    await screen.getByRole('button', { name: 'Gia đình', exact: true }).click();
    await expect.element(screen.getByText('Đã đạt giới hạn 3/3 hồ sơ')).not.toBeInTheDocument();
  });

  it('disables the add recipient button when free quota is full', async () => {
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue(RECIPIENTS);
    vi.spyOn(billingApi, 'getMySubscription').mockResolvedValue(createFreeSubscription(3));

    const screen = await renderList();

    await expect.element(screen.getByRole('button', { name: 'Thêm người nhận' })).toBeDisabled();
  });

  it('keeps the add recipient link enabled while free quota has room', async () => {
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue(RECIPIENTS.slice(0, 2));
    vi.spyOn(billingApi, 'getMySubscription').mockResolvedValue(createFreeSubscription(3));

    const screen = await renderList();

    await expect
      .element(screen.getByRole('link', { name: 'Thêm người nhận' }))
      .toHaveAttribute('href', '/nguoi-nhan/them');
  });

  it('renders an urgent countdown badge when an occasion is today', async () => {
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    vi.spyOn(recipientApi, 'getAll').mockResolvedValue(RECIPIENTS.slice(0, 1));
    vi.spyOn(billingApi, 'getMySubscription').mockResolvedValue(createFreeSubscription(5));
    vi.spyOn(calendarApi, 'getUpcomingEvents').mockResolvedValue([
      {
        id: 11,
        userId: 7,
        recipientId: 1,
        recipientNameSnapshot: 'Mẹ Hoa',
        title: 'Sinh nhật Mẹ',
        eventType: 'BIRTHDAY',
        calendarType: 'SOLAR',
        eventDay: today.getDate(),
        eventMonth: today.getMonth() + 1,
        repeatYearly: true,
        nextOccurrenceSolar: todayIso,
        remindDaysBefore: [7, 3, 1],
        remindTime: '09:00',
        notifyChannels: ['IN_APP'],
        isActive: true,
      },
    ]);

    const screen = await renderList();

    await expect.element(screen.getByText('Hôm nay')).toBeVisible();
  });
});
