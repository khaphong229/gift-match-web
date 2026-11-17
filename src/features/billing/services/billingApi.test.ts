/**
 * Unit tests cho dịch vụ billingApi (SVC-5 Subscription & Billing).
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import type {
  BillingTransaction,
  CheckoutSession,
  CreateCheckoutPayload,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionTrialResponseDto,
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
  preferredProvider: 'VIETQR',
  paymentMethod: {
    provider: 'VIETQR',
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

    it('generates automatic Idempotency-Key header when omitted from startTrial payload', async () => {
      const postSpy = vi
        .spyOn(axiosClient, 'post')
        .mockResolvedValueOnce({ data: mockTrialResponse });

      await billingApi.startTrial({ planCode: 'PRO_MONTHLY', autoRenewAfterTrial: false });

      expect(postSpy).toHaveBeenCalledOnce();
      const [callArgs] = postSpy.mock.calls;
      expect(callArgs?.[0]).toBe('/subscriptions/trial');
      expect(callArgs?.[2]).toMatchObject({
        headers: {
          'Idempotency-Key': expect.any(String),
        },
      });
    });
  });

  describe('checkout and management endpoints', () => {
    it('posts checkout payload to /billing/checkout', async () => {
      const mockSession: { data: CheckoutSession } = {
        data: {
          transaction: {
            id: 'tx_1',
            transactionCode: 'GM-PRE-88213',
            planId: 'monthly',
            method: 'vietqr',
            amountVnd: 79_000,
            status: 'pending',
            createdAt: '2026-11-13T10:00:00.000Z',
          },
        },
      };
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockSession });

      const payload: CreateCheckoutPayload = {
        planId: 'monthly',
        method: 'vietqr',
        couponCode: 'WELCOME',
        autoRenew: true,
      };

      const result = await billingApi.createCheckout(payload);

      expect(postSpy).toHaveBeenCalledWith('/billing/checkout', payload);
      expect(result).toStrictEqual(mockSession);
    });

    it('posts transfer confirmation to transaction endpoint', async () => {
      const mockTx: { data: BillingTransaction } = {
        data: {
          id: 'tx_1',
          transactionCode: 'GM-PRE-88213',
          planId: 'monthly',
          method: 'vietqr',
          amountVnd: 79_000,
          status: 'reconciling',
          createdAt: '2026-11-13T10:00:00.000Z',
        },
      };
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockTx });

      const result = await billingApi.confirmTransfer('tx_1');

      expect(postSpy).toHaveBeenCalledWith('/billing/transactions/tx_1/confirm-transfer');
      expect(result).toStrictEqual(mockTx);
    });

    it('patches auto-renew setting on /billing/subscription/auto-renew', async () => {
      const mockSub: { data: UserSubscription } = {
        data: {
          planId: 'monthly',
          status: 'active',
          expiresAt: '2026-12-13T00:00:00.000Z',
          autoRenew: false,
          paymentMethod: 'vietqr',
        },
      };
      const patchSpy = vi.spyOn(axiosClient, 'patch').mockResolvedValueOnce({ data: mockSub });

      const result = await billingApi.updateAutoRenew(false);

      expect(patchSpy).toHaveBeenCalledWith('/billing/subscription/auto-renew', {
        autoRenew: false,
      });
      expect(result).toStrictEqual(mockSub);
    });

    it('posts cancel subscription request to /billing/subscription/cancel', async () => {
      const mockSub: { data: UserSubscription } = {
        data: {
          planId: 'monthly',
          status: 'canceled',
          expiresAt: '2026-12-13T00:00:00.000Z',
          autoRenew: false,
          paymentMethod: 'vietqr',
        },
      };
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockSub });

      const result = await billingApi.cancelSubscription();

      expect(postSpy).toHaveBeenCalledWith('/billing/subscription/cancel');
      expect(result).toStrictEqual(mockSub);
    });
  });
});
