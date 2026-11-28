/**
 * Unit tests cho dịch vụ billingApi (SVC-5 Subscription & payOS QR Checkout).
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import type {
  CancelSubscriptionResponseDto,
  CheckoutOrderDetailResponseDto,
  CheckoutSubscriptionResponseDto,
  PaymentStatusResponseDto,
  PreviewCheckoutVoucherResponseDto,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionTrialResponseDto,
} from '@/features/billing/types';
import { axiosClient } from '@/libs/AxiosClient';
import { billingApi } from './billingApi';

const mockSubscriptionMe: SubscriptionMeResponseDto = {
  userId: 42,
  subscriptionId: 101,
  planCode: 'PLUS_MONTHLY',
  planName: 'GiftMatch Plus',
  tier: 'PLUS',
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
  renewalMode: 'MANUAL_QR_EMAIL_REMINDER',
  renewalReminderDaysBefore: 3,
  renewalReminderSentAt: null,
  daysUntilExpiry: 15,
  preferredProvider: 'PAYOS',
  paymentMethod: {
    provider: 'PAYOS',
    type: 'BANK_TRANSFER',
    bankCode: 'VCB',
    maskedAccount: '****5678',
    accountHolder: 'NGUYEN VAN A',
  },
  entitlement: {
    tier: 'PLUS',
    planCode: 'PLUS_MONTHLY',
    planName: 'GiftMatch Plus',
    maxRecipients: 30,
    dailyFreeSpins: 3,
    bonusCoins: 300,
    features: {
      maxRecipients: 30,
      dailyFreeSpins: 3,
      bonusCoins: 300,
    },
    isActive: true,
    isPaid: true,
    source: 'SUBSCRIPTION_DB',
  },
  pendingPayment: null,
};

const mockTrialResponse: SubscriptionTrialResponseDto = {
  userId: 42,
  subscriptionId: 205,
  planCode: 'PLUS_MONTHLY',
  tier: 'PLUS',
  status: 'ACTIVE',
  isTrial: true,
  trialDays: 7,
  startedAt: '2026-11-13T10:00:00.000Z',
  expiresAt: '2026-11-20T10:00:00.000Z',
  nextBillingAt: null,
  paymentMethod: 'NONE',
  entitlement: {
    tier: 'PLUS',
    planCode: 'PLUS_MONTHLY',
    planName: 'GiftMatch Plus',
    maxRecipients: 30,
    dailyFreeSpins: 3,
    bonusCoins: 300,
    features: {
      maxRecipients: 30,
      dailyFreeSpins: 3,
      bonusCoins: 300,
    },
    isActive: true,
    isPaid: true,
    source: 'SUBSCRIPTION_DB',
  },
  tierSyncStatus: 'SYNCED',
  idempotentReplay: false,
};

const mockCheckoutResponse: CheckoutSubscriptionResponseDto = {
  orderId: 'ord_991',
  orderCode: 'GM-ORD-991',
  payosOrderCode: 991_001,
  userId: 42,
  planCode: 'PLUS_MONTHLY',
  amount: 79_000,
  currency: 'VND',
  provider: 'PAYOS',
  paymentMethod: 'BANK_TRANSFER',
  status: 'PENDING',
  qrCodeUrl: 'https://img.vietqr.io/image/970436-0123456789-compact2.png',
  checkoutUrl: 'https://pay.payos.vn/web/991',
  createdAt: '2026-11-13T10:00:00.000Z',
  expiresAt: '2026-11-13T10:15:00.000Z',
  idempotencyKey: 'chk-key-01',
  requestFingerprint: 'fp-01',
  idempotentReplay: false,
  returnUrl: 'http://localhost:3000/thanh-toan?planCode=PLUS_MONTHLY',
  cancelUrl: 'http://localhost:3000/thanh-toan?planCode=PLUS_MONTHLY',
  planSnapshot: {
    planId: 2,
    planCode: 'PLUS_MONTHLY',
    planName: 'GiftMatch Plus',
    tier: 'PLUS',
    price: 79_000,
    currency: 'VND',
    billingCycleDays: 30,
    version: 1,
    features: {
      maxRecipients: 30,
      dailyFreeSpins: 3,
      bonusCoins: 300,
    },
  },
  paymentLink: {
    provider: 'PAYOS',
    providerOrderRef: '991001',
    checkoutUrl: 'https://pay.payos.vn/web/991',
    qrCodeUrl: 'https://img.vietqr.io/image/970436-0123456789-compact2.png',
    expiresAt: '2026-11-13T10:15:00.000Z',
    mode: 'LIVE',
  },
};

describe('billingApi service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('subscription endpoints', () => {
    it('fetches public subscription plans from /subscriptions/plans', async () => {
      const getSpy = vi
        .spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({ data: DEFAULT_SUBSCRIPTION_PLANS });

      const result = await billingApi.getPlans();

      expect(getSpy).toHaveBeenCalledWith('/subscriptions/plans');
      expect(result).toStrictEqual(DEFAULT_SUBSCRIPTION_PLANS);
    });

    it('fetches current user subscription from /subscriptions/me', async () => {
      const getSpy = vi
        .spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({ data: mockSubscriptionMe });

      const result = await billingApi.getMySubscription();

      expect(getSpy).toHaveBeenCalledWith('/subscriptions/me');
      expect(result).toStrictEqual(mockSubscriptionMe);
    });

    it('posts trial activation with explicit Idempotency-Key header', async () => {
      const postSpy = vi
        .spyOn(axiosClient, 'post')
        .mockResolvedValueOnce({ data: mockTrialResponse });

      const payload: StartSubscriptionTrialRequestDto = {
        planCode: 'PLUS_MONTHLY',
        idempotencyKey: 'trial-fixed-key-123',
      };

      const result = await billingApi.startTrial(payload);

      expect(postSpy).toHaveBeenCalledWith('/subscriptions/trial', payload, {
        headers: {
          'Idempotency-Key': 'trial-fixed-key-123',
        },
      });
      expect(result).toStrictEqual(mockTrialResponse);
    });
  });

  describe('payOS checkout and reconciliation endpoints', () => {
    it('previews checkout voucher discount via POST /subscriptions/checkout/voucher-preview', async () => {
      const mockPreview: PreviewCheckoutVoucherResponseDto = {
        valid: true,
        planCode: 'PRO_MONTHLY',
        planName: 'GiftMatch Pro (Tháng)',
        originalAmount: 49_000,
        discountAmount: 4900,
        finalAmount: 44_100,
        currency: 'VND',
        isFreeAfterDiscount: false,
        voucher: {
          userVoucherId: 'uv-1',
          voucherId: 'vou-1',
          voucherCodeId: 'vc-1',
          code: 'GMV-2026-CHAOMUNG',
          maskedCode: '********MUNG',
          title: 'Chào mừng 2026',
          discountType: 'PERCENT',
          discountValue: 10,
          maxDiscountVnd: null,
          minOrderVnd: null,
          originalAmount: 49_000,
          discountAmount: 4900,
          finalAmount: 44_100,
          validUntil: '2026-12-18T02:00:00.000Z',
        },
      };
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockPreview });

      const result = await billingApi.previewCheckoutVoucher({
        planCode: 'PRO_MONTHLY',
        couponCode: ' gmv-2026-chaomung ',
      });

      expect(postSpy).toHaveBeenCalledWith('/subscriptions/checkout/voucher-preview', {
        planCode: 'PRO_MONTHLY',
        couponCode: 'GMV-2026-CHAOMUNG',
      });
      expect(result.finalAmount).toBe(44_100);
    });

    it('normalizes BANK_TRANSFER checkout to provider PAYOS and forwards isRenewal', async () => {
      const postSpy = vi
        .spyOn(axiosClient, 'post')
        .mockResolvedValueOnce({ data: mockCheckoutResponse });

      const result = await billingApi.checkoutSubscription({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        isRenewal: true,
        idempotencyKey: 'chk-key-01',
      });

      expect(postSpy).toHaveBeenCalledWith(
        '/subscriptions/checkout',
        {
          planCode: 'PLUS_MONTHLY',
          provider: 'PAYOS',
          paymentMethod: 'BANK_TRANSFER',
          isRenewal: true,
          idempotencyKey: 'chk-key-01',
        },
        {
          headers: {
            'Idempotency-Key': 'chk-key-01',
          },
        },
      );
      expect(result).toStrictEqual(mockCheckoutResponse);
    });

    it('reconciles checkout order detail via GET /subscriptions/checkout/:orderId?reconcile=true', async () => {
      const mockOrderDetail: CheckoutOrderDetailResponseDto = {
        ...mockCheckoutResponse,
        subscriptionId: 101,
        planId: 2,
        planName: 'GiftMatch Plus',
        tier: 'PLUS',
        transactionType: 'INITIAL',
        amountPaid: 79_000,
        status: 'PAID',
        isVerifiedPaid: true,
        subscriptionActivated: true,
        reconciliation: {
          checked: true,
          providerStatus: 'PAID',
          verified: true,
        },
        paidAt: '2026-11-13T10:03:00.000Z',
      };
      const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockOrderDetail });

      const result = await billingApi.getCheckoutOrder('ord_991', { reconcile: true });

      expect(getSpy).toHaveBeenCalledWith('/subscriptions/checkout/ord_991', {
        params: { reconcile: true },
      });
      expect(result.isVerifiedPaid).toBeTruthy();
    });

    it('reconciles payment status via GET /payments/:paymentId/status?reconcile=true', async () => {
      const mockPaymentStatus: PaymentStatusResponseDto = {
        paymentId: 'pay_555',
        orderCode: 'GM-ORD-991',
        userId: 42,
        subscriptionId: 101,
        planCode: 'PLUS_MONTHLY',
        planName: 'GiftMatch Plus',
        tier: 'PLUS',
        transactionType: 'INITIAL',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'PAYOS',
        providerTxId: 'payos_tx_555',
        amount: 79_000,
        amountPaid: 79_000,
        currency: 'VND',
        status: 'PAID',
        isVerifiedPaid: true,
        entitlementGranted: true,
        returnUrlGrantsEntitlement: false,
        tierSyncStatus: 'SYNCED',
        reconciliation: {
          checked: true,
          providerStatus: 'PAID',
          verified: true,
        },
        planSnapshot: mockCheckoutResponse.planSnapshot,
        createdAt: '2026-11-13T10:00:00.000Z',
        paidAt: '2026-11-13T10:03:00.000Z',
        expiresAt: '2026-11-13T10:15:00.000Z',
      };
      const getSpy = vi
        .spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({ data: mockPaymentStatus });

      const result = await billingApi.getPaymentStatus('pay_555', { reconcile: true });

      expect(getSpy).toHaveBeenCalledWith('/payments/pay_555/status', {
        params: { reconcile: true },
      });
      expect(result.isVerifiedPaid).toBeTruthy();
    });

    it('posts subscription cancel request to /subscriptions/cancel', async () => {
      const mockCancel: CancelSubscriptionResponseDto = {
        subscriptionId: 101,
        status: 'CANCELLED',
        cancelledAt: '2026-11-13T11:00:00.000Z',
        expiresAt: '2026-12-13T00:00:00.000Z',
        message: 'Đã hủy gia hạn gói',
      };
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockCancel });

      const cancelResult = await billingApi.cancelSubscription('User request');

      expect(postSpy).toHaveBeenCalledWith('/subscriptions/cancel', {
        reason: 'User request',
      });
      expect(cancelResult).toStrictEqual(mockCancel);
    });
  });
});
