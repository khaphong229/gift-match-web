/**
 * Unit tests cho dịch vụ billingApi (SVC-5 Subscription, Tingee Checkout & Direct Debit).
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import type {
  AuthorizeDirectDebitMandateResponseDto,
  CheckoutOrderDetailResponseDto,
  CheckoutSubscriptionResponseDto,
  DirectDebitMandateStatusResponseDto,
  DirectDebitSupportedBanksResponseDto,
  PaymentStatusResponseDto,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionTrialResponseDto,
  UnlinkDirectDebitMandateResponseDto,
  UserSubscription,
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
  nextBillingAt: '2026-12-01T00:00:00.000Z',
  cancelledAt: null,
  autoRenew: true,
  preferredProvider: 'TINGEE',
  paymentMethod: {
    provider: 'TINGEE',
    type: 'BANK_TRANSFER',
    bankCode: 'VCB',
    maskedAccount: '****5678',
    accountHolder: 'NGUYEN VAN A',
  },
  mandate: null,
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
  autoRenew: false,
  trialAutoRenewConsent: false,
  nextBillingAt: null,
  paymentMethod: 'NONE',
  mandate: null,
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

const mockBanksResponse: DirectDebitSupportedBanksResponseDto = {
  banks: [
    {
      bankBin: '01202001',
      bankCode: 'TESTBANK',
      bankName: 'Ngân hàng Kiểm thử UAT',
      shortName: 'TestBank',
      logoUrl: null,
      provider: 'TINGEE',
      providerSupported: true,
      verifiedAt: '2026-11-01T00:00:00.000Z',
      source: 'TEST_ONLY',
      enabled: true,
      displayOrder: 1,
      version: 1,
      isTestFixture: true,
      audit: {
        verifiedBy: 'system',
        updatedBy: null,
        updatedAt: '2026-11-01T00:00:00.000Z',
      },
    },
  ],
  total: 1,
  provider: 'TINGEE',
  environment: 'uat',
  whitelistReady: true,
  providerBlocker: null,
};

const mockCheckoutResponse: CheckoutSubscriptionResponseDto = {
  orderId: 'ord_991',
  orderCode: 'GM-ORD-991',
  userId: 42,
  planCode: 'PLUS_MONTHLY',
  amount: 79_000,
  currency: 'VND',
  provider: 'TINGEE',
  paymentMethod: 'BANK_TRANSFER',
  status: 'PENDING',
  qrCodeUrl: 'https://uat.tingee.vn/qr/991.png',
  checkoutUrl: 'https://uat.tingee.vn/pay/991',
  createdAt: '2026-11-13T10:00:00.000Z',
  expiresAt: '2026-11-13T10:15:00.000Z',
  idempotencyKey: 'chk-key-01',
  requestFingerprint: 'fp-01',
  idempotentReplay: false,
  autoRenew: false,
  autoRenewConsent: false,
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
    provider: 'TINGEE',
    providerOrderRef: 'TG-991',
    checkoutUrl: 'https://uat.tingee.vn/pay/991',
    qrCodeUrl: 'https://uat.tingee.vn/qr/991.png',
    expiresAt: '2026-11-13T10:15:00.000Z',
    mode: 'UAT_FIXTURE',
  },
  directDebitAttempt: null,
  mandate: null,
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
        autoRenewAfterTrial: true,
        trialAutoRenewConsent: true,
        mandateId: 'MANDATE-ACTIVE-01',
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

  describe('Tingee Direct Debit endpoints', () => {
    it('fetches supported Direct Debit banks preserving leading zero in bankBin', async () => {
      const getSpy = vi
        .spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({ data: mockBanksResponse });

      const result = await billingApi.getDirectDebitBanks();

      expect(getSpy).toHaveBeenCalledWith('/subscriptions/direct-debit/banks');
      expect(result.banks[0]?.bankBin).toBe('01202001');
    });

    it('posts Direct Debit mandate authorization with Idempotency-Key header', async () => {
      const mockAuthResponse: AuthorizeDirectDebitMandateResponseDto = {
        mandateId: 'mnd_01',
        provider: 'TINGEE',
        providerRequestId: 'req_01',
        status: 'PENDING',
        bankBin: '01202001',
        bankCode: 'TESTBANK',
        bankName: 'Ngân hàng Kiểm thử UAT',
        maskedPhone: '091***5678',
        maskedAccount: null,
        authorizationUrl: 'https://uat.tingee.vn/mandate/req_01',
        requiresAccountConfirmationPerCharge: false,
        chargeConfirmationState: 'AWAITING_ACCOUNT_CONFIRMATION',
        requiresReconciliation: true,
        createdAt: '2026-11-13T10:00:00.000Z',
        expiresAt: '2026-11-13T10:15:00.000Z',
        replayed: false,
      };
      const postSpy = vi
        .spyOn(axiosClient, 'post')
        .mockResolvedValueOnce({ data: mockAuthResponse });

      const payload = {
        bankBin: '01202001',
        phone: '0912345678',
        returnUrl: 'http://localhost:3000/thanh-toan?planCode=PLUS_MONTHLY',
        idempotencyKey: 'dd-key-01',
      };

      const result = await billingApi.authorizeDirectDebitMandate(payload);

      expect(postSpy).toHaveBeenCalledWith('/subscriptions/direct-debit/authorize', payload, {
        headers: {
          'Idempotency-Key': 'dd-key-01',
        },
      });
      expect(result).toStrictEqual(mockAuthResponse);
    });

    it('queries Direct Debit mandate status with refreshFromProvider params', async () => {
      const mockStatus: DirectDebitMandateStatusResponseDto = {
        hasMandate: true,
        mandateId: 'mnd_01',
        provider: 'TINGEE',
        providerRequestId: 'req_01',
        status: 'ACTIVE',
        activationSource: 'PROVIDER_STATUS_API',
        bankBin: '01202001',
        bankCode: 'TESTBANK',
        bankName: 'Ngân hàng Kiểm thử UAT',
        maskedPhone: '091***5678',
        maskedAccount: '****9999',
        authorizationUrl: null,
        requiresAccountConfirmationPerCharge: false,
        chargeConfirmationState: 'PROVIDER_MANAGED',
        requiresReconciliation: false,
        lastReconciliationError: null,
        activatedAt: '2026-11-13T10:02:00.000Z',
        revokedAt: null,
        expiresAt: null,
        updatedAt: '2026-11-13T10:02:00.000Z',
      };
      const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockStatus });

      const result = await billingApi.getDirectDebitMandateStatus({
        mandateId: 'mnd_01',
        refreshFromProvider: 'true',
      });

      expect(getSpy).toHaveBeenCalledWith('/subscriptions/direct-debit/status', {
        params: {
          mandateId: 'mnd_01',
          refreshFromProvider: 'true',
        },
      });
      expect(result.status).toBe('ACTIVE');
    });

    it('posts Direct Debit unlink request to /subscriptions/direct-debit/unlink', async () => {
      const mockUnlink: UnlinkDirectDebitMandateResponseDto = {
        mandateId: 'mnd_01',
        status: 'REVOKED',
        requiresReconciliation: false,
        revokedAt: '2026-11-13T10:05:00.000Z',
        autoRenewDisabled: true,
        paidSubscriptionPreserved: true,
        subscriptionExpiresAt: '2026-12-13T10:00:00.000Z',
        message: 'Mandate unlinked',
      };
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockUnlink });

      const result = await billingApi.unlinkDirectDebitMandate({ mandateId: 'mnd_01' });

      expect(postSpy).toHaveBeenCalledWith('/subscriptions/direct-debit/unlink', {
        mandateId: 'mnd_01',
      });
      expect(result).toStrictEqual(mockUnlink);
    });
  });

  describe('Tingee checkout and reconciliation endpoints', () => {
    it('normalizes BANK_TRANSFER checkout to provider TINGEE and autoRenewConsent false', async () => {
      const postSpy = vi
        .spyOn(axiosClient, 'post')
        .mockResolvedValueOnce({ data: mockCheckoutResponse });

      const result = await billingApi.checkoutSubscription({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        autoRenewConsent: true,
        idempotencyKey: 'chk-key-01',
      });

      expect(postSpy).toHaveBeenCalledWith(
        '/subscriptions/checkout',
        {
          planCode: 'PLUS_MONTHLY',
          provider: 'TINGEE',
          paymentMethod: 'BANK_TRANSFER',
          autoRenewConsent: false,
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
        provider: 'TINGEE',
        providerTxId: 'tg_tx_555',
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

    it('patches auto-renew setting and posts subscription cancel request', async () => {
      const mockSub: { data: UserSubscription } = {
        data: {
          planId: 'monthly',
          status: 'canceled',
          expiresAt: '2026-12-13T00:00:00.000Z',
          autoRenew: false,
          paymentMethod: 'vietqr',
        },
      };
      const patchSpy = vi.spyOn(axiosClient, 'patch').mockResolvedValueOnce({ data: mockSub });
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockSub });

      await billingApi.updateAutoRenew(false);
      const cancelResult = await billingApi.cancelSubscription();

      expect(patchSpy).toHaveBeenCalledWith('/billing/subscription/auto-renew', {
        autoRenew: false,
      });
      expect(postSpy).toHaveBeenCalledWith('/billing/subscription/cancel');
      expect(cancelResult).toStrictEqual(mockSub);
    });
  });
});
