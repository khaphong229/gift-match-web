import { configureStore } from '@reduxjs/toolkit';
import { NextIntlClientProvider } from 'next-intl';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { authReducer } from '@/features/auth/slices/authSlice';
import { billingApi } from '@/features/billing/services/billingApi';
import { billingReducer } from '@/features/billing/slices/billingSlice';
import type {
  CheckoutSubscriptionResponseDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
} from '@/features/billing/types';
import messages from '@/locales/vi.json';
import { BillingPlansView } from './BillingPlansView';

const mockPlans: SubscriptionPlanDto[] = [
  {
    id: 1,
    code: 'FREE',
    tier: 'FREE',
    name: 'Gói Miễn Phí',
    description: 'Tối đa 3 hồ sơ người nhận quà',
    price: 0,
    currency: 'VND',
    billingCycleDays: 0,
    features: {
      maxRecipients: 3,
      dailyFreeSpins: 1,
      bonusCoins: 0,
      adFree: false,
    },
  },
  {
    id: 2,
    code: 'PRO_MONTHLY',
    tier: 'PRO',
    name: 'Gói GiftMatch Pro (Tháng)',
    description: 'Mở khóa toàn bộ quyền lợi GiftMatch Pro theo chu kỳ 30 ngày',
    price: 49_000,
    currency: 'VND',
    billingCycleDays: 30,
    features: {
      maxRecipients: 50,
      dailyFreeSpins: 3,
      bonusCoins: 200,
      adFree: true,
    },
  },
  {
    id: 3,
    code: 'PRO_YEARLY',
    tier: 'PRO',
    name: 'Gói GiftMatch VIP Pro (Năm)',
    description: 'Mở khóa 100 hồ sơ người nhận & tặng 1000 Coin',
    price: 999_000,
    currency: 'VND',
    billingCycleDays: 365,
    features: {
      maxRecipients: 100,
      dailyFreeSpins: 5,
      bonusCoins: 1000,
      adFree: true,
    },
  },
];

const mockMeMonthly: SubscriptionMeResponseDto = {
  userId: 10,
  subscriptionId: 20,
  planCode: 'PRO_MONTHLY',
  planName: 'Gói GiftMatch Pro (Tháng)',
  tier: 'PRO',
  status: 'ACTIVE',
  isDefaultFree: false,
  hasActiveEntitlement: true,
  isPaidEntitlement: true,
  syncStatus: 'SYNCED',
  period: {
    startedAt: '2026-11-01T00:00:00.000Z',
    expiresAt: '2026-12-01T00:00:00.000Z',
    billingCycleDays: 30,
  },
  startedAt: '2026-11-01T00:00:00.000Z',
  expiresAt: '2026-12-01T00:00:00.000Z',
  nextBillingAt: null,
  cancelledAt: null,
  preferredProvider: 'PAYOS',
  paymentMethod: null,
  entitlement: {
    tier: 'PRO',
    planCode: 'PRO_MONTHLY',
    planName: 'Gói GiftMatch Pro (Tháng)',
    maxRecipients: 50,
    dailyFreeSpins: 3,
    bonusCoins: 200,
    features: {
      maxRecipients: 50,
      dailyFreeSpins: 3,
      bonusCoins: 200,
    },
    isActive: true,
    isPaid: true,
    source: 'SUBSCRIPTION_DB',
  },
  pendingPayment: null,
};

const mockCheckoutOrder: CheckoutSubscriptionResponseDto = {
  orderId: 'ord_vip_yearly',
  orderCode: 'GM-VIP-999',
  userId: 10,
  planCode: 'PRO_YEARLY',
  originalAmount: 999_000,
  discountAmount: 0,
  subtotalAmount: 999_000,
  vatRate: 0.1,
  vatAmount: 99_900,
  amount: 1_098_900,
  currency: 'VND',
  provider: 'PAYOS',
  paymentMethod: 'BANK_TRANSFER',
  status: 'PENDING',
  qrCodeUrl: 'https://img.vietqr.io/image/970436-0123456789-compact2.png',
  checkoutUrl: 'https://pay.payos.vn/web/ord_vip_yearly',
  createdAt: '2026-11-28T03:00:00.000Z',
  expiresAt: '2026-11-28T18:00:00.000Z',
  idempotencyKey: 'chk-1',
  requestFingerprint: 'fp-1',
  idempotentReplay: false,
  returnUrl: null,
  cancelUrl: null,
  planSnapshot: {
    planId: 3,
    planCode: 'PRO_YEARLY',
    planName: 'Gói GiftMatch VIP Pro (Năm)',
    tier: 'PRO',
    price: 999_000,
    currency: 'VND',
    billingCycleDays: 365,
    version: 1,
    features: {
      maxRecipients: 100,
      dailyFreeSpins: 5,
      bonusCoins: 1000,
    },
  },
  paymentLink: null,
};

const buildStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      billing: billingReducer,
    },
  });

describe(BillingPlansView, () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the voucher modal when clicking upgrade and navigates to QR checkout on skip', async () => {
    const pushSpy = vi.fn<(href: string) => void>();
    const mockRouter: AppRouterInstance = {
      push: pushSpy,
      replace: vi.fn<(href: string) => void>(),
      back: vi.fn<() => void>(),
      forward: vi.fn<() => void>(),
      refresh: vi.fn<() => void>(),
      prefetch: vi.fn<(href: string) => void>(),
      bfcacheId: 'test-bfcache-id',
    };

    vi.spyOn(billingApi, 'getPlans').mockResolvedValue(mockPlans);
    vi.spyOn(billingApi, 'getMySubscription').mockResolvedValue(mockMeMonthly);
    const checkoutSpy = vi
      .spyOn(billingApi, 'checkoutSubscription')
      .mockResolvedValue(mockCheckoutOrder);

    const store = buildStore();
    await render(
      <AppRouterContext value={mockRouter}>
        <Provider store={store}>
          <NextIntlClientProvider locale="vi" messages={messages}>
            <BillingPlansView />
          </NextIntlClientProvider>
        </Provider>
      </AppRouterContext>,
    );

    const upgradeButton = page.getByRole('button', { name: messages.Billing.cta_upgrade_plan });
    await expect.element(upgradeButton).toBeVisible();
    await upgradeButton.click();

    // Voucher modal opens without immediately redirecting
    await expect
      .element(page.getByRole('heading', { name: messages.Billing.voucher_modal_title }))
      .toBeVisible();
    expect(pushSpy).not.toHaveBeenCalled();

    // Skipping creates the payOS checkout order and routes to /thanh-toan?orderId=...
    await page.getByRole('button', { name: messages.Billing.voucher_modal_skip_btn }).click();

    await vi.waitFor(() => {
      expect(checkoutSpy).toHaveBeenCalledOnce();
      expect(pushSpy).toHaveBeenCalledWith(
        '/thanh-toan?orderId=ord_vip_yearly&planCode=PRO_YEARLY',
      );
    });
  });

  it('opens subscription management and payment history inside a modal without navigating away', async () => {
    const pushSpy = vi.fn<(href: string) => void>();
    const mockRouter: AppRouterInstance = {
      push: pushSpy,
      replace: vi.fn<(href: string) => void>(),
      back: vi.fn<() => void>(),
      forward: vi.fn<() => void>(),
      refresh: vi.fn<() => void>(),
      prefetch: vi.fn<(href: string) => void>(),
      bfcacheId: 'test-bfcache-id',
    };

    vi.spyOn(billingApi, 'getPlans').mockResolvedValue(mockPlans);
    vi.spyOn(billingApi, 'getMySubscription').mockResolvedValue(mockMeMonthly);

    const store = buildStore();
    await render(
      <AppRouterContext value={mockRouter}>
        <Provider store={store}>
          <NextIntlClientProvider locale="vi" messages={messages}>
            <BillingPlansView />
          </NextIntlClientProvider>
        </Provider>
      </AppRouterContext>,
    );

    const manageButton = page.getByRole('button', {
      name: messages.Billing.manage_subscription_link,
    });
    await expect.element(manageButton).toBeVisible();
    await manageButton.click();

    await expect
      .element(page.getByRole('dialog', { name: messages.Billing.sub_title }))
      .toBeVisible();
    await expect
      .element(page.getByRole('heading', { name: messages.Billing.sub_history_title }))
      .toBeVisible();
    expect(pushSpy).not.toHaveBeenCalled();

    await page.getByRole('button', { name: messages.CommonUI.close }).first().click();
    await expect
      .element(page.getByRole('dialog', { name: messages.Billing.sub_title }))
      .not.toBeInTheDocument();
  });
});
