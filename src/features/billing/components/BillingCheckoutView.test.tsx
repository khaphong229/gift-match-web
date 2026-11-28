import { configureStore } from '@reduxjs/toolkit';
import { NextIntlClientProvider } from 'next-intl';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { billingApi } from '@/features/billing/services/billingApi';
import { billingReducer } from '@/features/billing/slices/billingSlice';
import type {
  CheckoutOrderDetailResponseDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
} from '@/features/billing/types';
import messages from '@/locales/vi.json';
import { BillingCheckoutView } from './BillingCheckoutView';

const buildMockRouter = (): AppRouterInstance => ({
  push: vi.fn<(href: string) => void>(),
  replace: vi.fn<(href: string) => void>(),
  back: vi.fn<() => void>(),
  forward: vi.fn<() => void>(),
  refresh: vi.fn<() => void>(),
  prefetch: vi.fn<(href: string) => void>(),
  bfcacheId: 'test-bfcache-id',
});

const mockYearlyPlan: SubscriptionPlanDto = {
  id: 3,
  code: 'PRO_YEARLY',
  tier: 'PRO',
  name: 'Gói GiftMatch VIP Pro (Năm)',
  description: 'Mở khóa 100 hồ sơ người nhận & tặng 1000 Coin',
  price: 999_000,
  vatRate: 0.1,
  currency: 'VND',
  billingCycleDays: 365,
  features: {
    maxRecipients: 100,
    dailyFreeSpins: 5,
    bonusCoins: 1000,
    adFree: true,
    aiDeepInsights: true,
    prioritySupport: true,
  },
};

const mockMeFree: SubscriptionMeResponseDto = {
  userId: 10,
  subscriptionId: null,
  planCode: 'FREE',
  planName: 'Gói Miễn Phí',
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
  preferredProvider: 'PAYOS',
  paymentMethod: null,
  entitlement: {
    tier: 'FREE',
    planCode: 'FREE',
    planName: 'Gói Miễn Phí',
    maxRecipients: 5,
    dailyFreeSpins: 1,
    bonusCoins: 0,
    features: {
      maxRecipients: 5,
      dailyFreeSpins: 1,
      bonusCoins: 0,
    },
    isActive: true,
    isPaid: false,
    source: 'DEFAULT_FREE',
  },
  pendingPayment: null,
};

const mockPendingOrder: CheckoutOrderDetailResponseDto = {
  orderId: 'ord_yearly_1',
  orderCode: 'GM-VIP-2026',
  payosOrderCode: 202_600_001,
  userId: 10,
  subscriptionId: null,
  planId: 3,
  planCode: 'PRO_YEARLY',
  planName: 'Gói GiftMatch VIP Pro (Năm)',
  tier: 'PRO',
  paymentMethod: 'BANK_TRANSFER',
  provider: 'PAYOS',
  transactionType: 'INITIAL',
  originalAmount: 999_000,
  discountAmount: 99_900,
  subtotalAmount: 899_100,
  vatRate: 0.1,
  vatAmount: 89_910,
  amount: 989_010,
  amountPaid: 0,
  currency: 'VND',
  status: 'PENDING',
  isVerifiedPaid: false,
  subscriptionActivated: false,
  appliedVoucher: {
    userVoucherId: 'uv-1',
    voucherId: 'vou-1',
    voucherCodeId: 'vc-1',
    code: 'VIP10',
    maskedCode: '****10',
    title: 'Giảm 10% gói năm',
    discountType: 'PERCENT',
    discountValue: 10,
    maxDiscountVnd: null,
    minOrderVnd: null,
    originalAmount: 999_000,
    discountAmount: 99_900,
    subtotalAmount: 899_100,
    vatRate: 0.1,
    vatAmount: 89_910,
    finalAmount: 989_010,
    validUntil: '2026-12-31T23:59:59.000Z',
  },
  qrCodeUrl: null,
  qrAccount: '0123456789',
  accountName: 'GIFTMATCH PAY',
  bankName: 'VCB',
  transferContent: 'GM-VIP-2026',
  checkoutUrl: 'https://pay.payos.vn/web/ord_yearly_1',
  returnUrl: null,
  cancelUrl: null,
  idempotencyKey: 'chk-yearly-1',
  requestFingerprint: 'fp-yearly-1',
  planSnapshot: {
    planId: 3,
    planCode: 'PRO_YEARLY',
    planName: 'Gói GiftMatch VIP Pro (Năm)',
    tier: 'PRO',
    price: 999_000,
    currency: 'VND',
    billingCycleDays: 365,
    version: 1,
    features: mockYearlyPlan.features,
  },
  paymentLink: null,
  reconciliation: null,
  createdAt: '2026-11-28T03:00:00.000Z',
  expiresAt: '2026-11-28T18:00:00.000Z',
  paidAt: null,
};

const buildStore = () =>
  configureStore({
    reducer: {
      billing: billingReducer,
    },
  });

describe(BillingCheckoutView, () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('displays QR transfer panel alongside itemized original price, discount, tax, and final price', async () => {
    vi.spyOn(billingApi, 'getPlans').mockResolvedValue([mockYearlyPlan]);
    vi.spyOn(billingApi, 'getMySubscription').mockResolvedValue(mockMeFree);
    vi.spyOn(billingApi, 'getCheckoutOrder').mockResolvedValue(mockPendingOrder);

    const store = buildStore();
    await render(
      <AppRouterContext value={buildMockRouter()}>
        <Provider store={store}>
          <NextIntlClientProvider locale="vi" messages={messages}>
            <BillingCheckoutView
              initialPlanCode="PRO_YEARLY"
              initialLegacyPlan="yearly"
              initialOrderId="ord_yearly_1"
            />
          </NextIntlClientProvider>
        </Provider>
      </AppRouterContext>,
    );

    // Left column: QR graphic & bank transfer details
    await expect.element(page.getByLabelText(messages.Billing.qr_code_aria)).toBeVisible();
    await expect.element(page.getByText('0123456789')).toBeVisible();
    await expect.element(page.getByText('GM-VIP-2026', { exact: true })).toBeVisible();

    // Right column: itemized price breakdown (original price, discount, VAT 10%, final price)
    await expect
      .element(page.getByText(messages.Billing.order_price_label, { exact: true }))
      .toBeVisible();
    await expect
      .element(page.getByText(messages.Billing.order_discount_label, { exact: true }))
      .toBeVisible();
    await expect.element(page.getByText('Thuế VAT (10%)', { exact: true })).toBeVisible();
    await expect
      .element(page.getByText(messages.Billing.order_total_label, { exact: true }))
      .toBeVisible();
    await expect.element(page.getByText('VIP10', { exact: true })).toBeVisible();
    await expect.element(page.getByText('999.000đ', { exact: true }).first()).toBeVisible();
    await expect.element(page.getByText('-99.900đ', { exact: true })).toBeVisible();
    await expect.element(page.getByText('89.910đ', { exact: true })).toBeVisible();
    await expect.element(page.getByText('989.010đ', { exact: true }).first()).toBeVisible();

    // Clicking "Nhập / đổi mã giảm giá" opens the voucher modal from the checkout screen
    await page.getByRole('button', { name: messages.Billing.voucher_modal_change_btn }).click();
    await expect
      .element(page.getByRole('heading', { name: messages.Billing.voucher_modal_title }))
      .toBeVisible();
  });
});
