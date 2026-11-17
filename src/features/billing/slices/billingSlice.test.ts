/**
 * Unit tests cho billingSlice (SVC-5 Subscription & Trial state management).
 */

import { describe, expect, it } from 'vitest';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import type {
  BillingState,
  BillingTransaction,
  CheckoutSession,
  SubscriptionMeResponseDto,
  SubscriptionTrialResponseDto,
  UserSubscription,
} from '@/features/billing/types';
import {
  billingReducer,
  cancelUserSubscription,
  clearBillingError,
  confirmBankTransfer,
  createBillingCheckout,
  fetchMySubscription,
  fetchSubscriptionPlans,
  resetActiveCheckout,
  resetTrialState,
  selectBillingPlan,
  selectSubscriptionPlanCode,
  startSubscriptionTrial,
  toggleSubscriptionAutoRenew,
} from './billingSlice';

const baseState: BillingState = {
  plans: [],
  mySubscription: null,
  trialResult: null,
  selectedPlanCode: null,
  status: 'idle',
  errorMessage: null,
  errorCode: null,
  trialStatus: 'idle',
  trialErrorMessage: null,
  trialErrorCode: null,
  subscription: null,
  activeCheckout: null,
  transactions: [],
  selectedPlanId: 'monthly',
};

const mockMeFree: SubscriptionMeResponseDto = {
  userId: 10,
  subscriptionId: null,
  planCode: 'FREE',
  planName: 'GiftMatch Miễn phí',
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
  autoRenew: false,
  preferredProvider: null,
  paymentMethod: null,
  mandate: null,
  entitlement: {
    tier: 'FREE',
    planCode: 'FREE',
    planName: 'GiftMatch Miễn phí',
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
  pendingPayment: {
    orderCode: 'ORD-9001',
    planCode: 'PRO_MONTHLY',
    tier: 'PRO',
    amount: 149_000,
    provider: 'VIETQR',
    status: 'PENDING',
    createdAt: '2026-11-13T09:00:00.000Z',
    expiresAt: '2026-11-13T09:15:00.000Z',
  },
};

const mockTrialActivated: SubscriptionTrialResponseDto = {
  userId: 10,
  subscriptionId: 501,
  planCode: 'PLUS_MONTHLY',
  tier: 'PLUS',
  status: 'ACTIVE',
  isTrial: true,
  trialDays: 7,
  startedAt: '2026-11-13T10:00:00.000Z',
  expiresAt: '2026-11-20T10:00:00.000Z',
  autoRenew: true,
  trialAutoRenewConsent: true,
  nextBillingAt: '2026-11-20T10:00:00.000Z',
  paymentMethod: 'DIRECT_DEBIT',
  mandate: {
    mandateIdMasked: 'MND-***88',
    provider: 'MOMO',
    status: 'ACTIVE',
    authorizedAt: '2026-11-13T09:55:00.000Z',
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
  tierSyncStatus: 'SYNCED',
  idempotentReplay: false,
};

const mockTransaction: BillingTransaction = {
  id: 'tx_100',
  transactionCode: 'GM-PRE-88213',
  planId: 'monthly',
  method: 'vietqr',
  amountVnd: 79_000,
  transferContent: 'GM VN1250 PRE1M',
  status: 'pending',
  createdAt: '2026-11-13T10:00:00.000Z',
};

const mockLegacySubscription: UserSubscription = {
  planId: 'monthly',
  status: 'active',
  expiresAt: '2026-12-13T00:00:00.000Z',
  autoRenew: true,
  paymentMethod: 'vietqr',
};

describe('billingSlice', () => {
  describe('reducers', () => {
    it('stores selectedPlanCode when selectSubscriptionPlanCode is dispatched', () => {
      const state = billingReducer(baseState, selectSubscriptionPlanCode('PRO_MONTHLY'));
      expect(state.selectedPlanCode).toBe('PRO_MONTHLY');
    });

    it('updates selectedPlanId when selectBillingPlan is dispatched', () => {
      const state = billingReducer(baseState, selectBillingPlan('yearly'));
      expect(state.selectedPlanId).toBe('yearly');
    });

    it('clears error message, errorCode, and failed status on clearBillingError', () => {
      const failedState: BillingState = {
        ...baseState,
        status: 'failed',
        errorMessage: 'Lỗi kết nối máy chủ',
        errorCode: 'GATEWAY_TIMEOUT',
      };
      const state = billingReducer(failedState, clearBillingError());
      expect(state.status).toBe('idle');
      expect(state.errorMessage).toBeNull();
      expect(state.errorCode).toBeNull();
    });

    it('resets trial state fields when resetTrialState is dispatched', () => {
      const dirtyTrialState: BillingState = {
        ...baseState,
        trialStatus: 'failed',
        trialErrorMessage: 'Không đủ điều kiện',
        trialErrorCode: 'TRIAL_NOT_ELIGIBLE',
        trialResult: mockTrialActivated,
      };
      const state = billingReducer(dirtyTrialState, resetTrialState());
      expect(state.trialStatus).toBe('idle');
      expect(state.trialErrorMessage).toBeNull();
      expect(state.trialErrorCode).toBeNull();
      expect(state.trialResult).toBeNull();
    });

    it('resets activeCheckout when resetActiveCheckout is dispatched', () => {
      const stateWithCheckout: BillingState = {
        ...baseState,
        activeCheckout: { transaction: mockTransaction },
      };
      const state = billingReducer(stateWithCheckout, resetActiveCheckout());
      expect(state.activeCheckout).toBeNull();
    });
  });

  describe('extraReducers fetchSubscriptionPlans and fetchMySubscription', () => {
    it('populates plans list on fetchSubscriptionPlans.fulfilled', () => {
      const action = {
        type: fetchSubscriptionPlans.fulfilled.type,
        payload: DEFAULT_SUBSCRIPTION_PLANS,
      };
      const state = billingReducer({ ...baseState, status: 'loading' }, action);
      expect(state.status).toBe('idle');
      expect(state.plans).toStrictEqual(DEFAULT_SUBSCRIPTION_PLANS);
    });

    it('records error message and errorCode on fetchSubscriptionPlans.rejected', () => {
      const action = {
        type: fetchSubscriptionPlans.rejected.type,
        payload: {
          status: 503,
          errorCode: 'SERVICE_UNAVAILABLE',
          message: 'Dịch vụ gói thành viên tạm gián đoạn',
        },
      };
      const state = billingReducer({ ...baseState, status: 'loading' }, action);
      expect(state.status).toBe('failed');
      expect(state.errorMessage).toBe('Dịch vụ gói thành viên tạm gián đoạn');
      expect(state.errorCode).toBe('SERVICE_UNAVAILABLE');
    });

    it('stores mySubscription including pendingPayment on fetchMySubscription.fulfilled', () => {
      const action = {
        type: fetchMySubscription.fulfilled.type,
        payload: mockMeFree,
      };
      const state = billingReducer({ ...baseState, status: 'loading' }, action);
      expect(state.status).toBe('idle');
      expect(state.mySubscription).toStrictEqual(mockMeFree);
      expect(state.mySubscription?.pendingPayment?.orderCode).toBe('ORD-9001');
      expect(state.subscription?.planId).toBe('free');
    });
  });

  describe('extraReducers startSubscriptionTrial', () => {
    it('stores trialResult on startSubscriptionTrial.fulfilled', () => {
      const action = {
        type: startSubscriptionTrial.fulfilled.type,
        payload: mockTrialActivated,
      };
      const state = billingReducer(
        { ...baseState, mySubscription: mockMeFree, trialStatus: 'loading' },
        action,
      );
      expect(state.trialStatus).toBe('succeeded');
      expect(state.trialResult).toStrictEqual(mockTrialActivated);
    });

    it('upgrades entitlement and keeps pendingPayment on trial fulfilled', () => {
      const action = {
        type: startSubscriptionTrial.fulfilled.type,
        payload: mockTrialActivated,
      };
      const state = billingReducer(
        { ...baseState, mySubscription: mockMeFree, trialStatus: 'loading' },
        action,
      );
      expect(state.mySubscription?.tier).toBe('PLUS');
      expect(state.mySubscription?.planCode).toBe('PLUS_MONTHLY');
      expect(state.mySubscription?.hasActiveEntitlement).toBeTruthy();
      expect(state.mySubscription?.entitlement.bonusCoins).toBe(300);
      expect(state.mySubscription?.pendingPayment?.orderCode).toBe('ORD-9001');
    });

    it('captures specific backend errorCode on startSubscriptionTrial.rejected', () => {
      const action = {
        type: startSubscriptionTrial.rejected.type,
        payload: {
          status: 403,
          errorCode: 'TRIAL_NOT_ELIGIBLE',
          message: 'Tài khoản đã sử dụng lượt dùng thử trước đó',
        },
      };
      const state = billingReducer({ ...baseState, trialStatus: 'loading' }, action);
      expect(state.trialStatus).toBe('failed');
      expect(state.trialErrorCode).toBe('TRIAL_NOT_ELIGIBLE');
      expect(state.errorCode).toBe('TRIAL_NOT_ELIGIBLE');
      expect(state.trialErrorMessage).toBe('Tài khoản đã sử dụng lượt dùng thử trước đó');
    });
  });

  describe('extraReducers checkout and subscription management', () => {
    it('stores activeCheckout and prepends transaction on createBillingCheckout.fulfilled', () => {
      const session: CheckoutSession = { transaction: mockTransaction };
      const action = {
        type: createBillingCheckout.fulfilled.type,
        payload: session,
      };
      const state = billingReducer(baseState, action);
      expect(state.activeCheckout).toStrictEqual(session);
      expect(state.transactions[0]).toStrictEqual(mockTransaction);
    });

    it('updates transaction status on confirmBankTransfer.fulfilled', () => {
      const updatedTx: BillingTransaction = {
        ...mockTransaction,
        status: 'reconciling',
      };
      const action = {
        type: confirmBankTransfer.fulfilled.type,
        payload: updatedTx,
      };
      const prevState: BillingState = {
        ...baseState,
        activeCheckout: { transaction: mockTransaction },
        transactions: [mockTransaction],
      };
      const state = billingReducer(prevState, action);
      expect(state.activeCheckout?.transaction.status).toBe('reconciling');
      expect(state.transactions[0]?.status).toBe('reconciling');
    });

    it('updates legacy subscription on toggleSubscriptionAutoRenew.fulfilled', () => {
      const updatedSub: UserSubscription = {
        ...mockLegacySubscription,
        autoRenew: false,
      };
      const action = {
        type: toggleSubscriptionAutoRenew.fulfilled.type,
        payload: updatedSub,
      };
      const state = billingReducer({ ...baseState, subscription: mockLegacySubscription }, action);
      expect(state.subscription?.autoRenew).toBeFalsy();
    });

    it('marks legacy subscription canceled on cancelUserSubscription.fulfilled', () => {
      const canceledSub: UserSubscription = {
        ...mockLegacySubscription,
        status: 'canceled',
        autoRenew: false,
      };
      const action = {
        type: cancelUserSubscription.fulfilled.type,
        payload: canceledSub,
      };
      const state = billingReducer({ ...baseState, subscription: mockLegacySubscription }, action);
      expect(state.subscription?.status).toBe('canceled');
    });
  });
});
