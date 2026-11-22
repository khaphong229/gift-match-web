/**
 * Unit tests cho billingSlice và các hàm đối soát bảo mật trong billingHttp (SVC-5 Tingee).
 */

import { describe, expect, it } from 'vitest';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import type {
  AuthorizeDirectDebitMandateResponseDto,
  BillingState,
  CheckoutOrderDetailResponseDto,
  CheckoutSubscriptionResponseDto,
  DirectDebitSupportedBanksResponseDto,
  PaymentStatusResponseDto,
  SubscriptionMeResponseDto,
  SubscriptionTrialResponseDto,
  UnlinkDirectDebitMandateResponseDto,
  UserSubscription,
} from '@/features/billing/types';
import {
  calculateRemainingSeconds,
  formatCountdownMmSs,
  isTerminalFailureStatus,
  resolveVerifiedPaymentSummary,
} from '@/features/billing/utils/billingHttp';
import {
  authorizeDirectDebitMandate,
  billingReducer,
  cancelUserSubscription,
  clearBillingError,
  clearDirectDebitError,
  createSubscriptionCheckout,
  fetchDirectDebitBanks,
  fetchDirectDebitMandateStatus,
  fetchMySubscription,
  fetchSubscriptionPlans,
  reconcileCheckoutOrder,
  reconcilePaymentStatus,
  resetActiveCheckout,
  resetDirectDebitAuthResult,
  resetTrialState,
  selectBillingPlan,
  selectSubscriptionPlanCode,
  startSubscriptionTrial,
  toggleSubscriptionAutoRenew,
  unlinkDirectDebitMandate,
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
  checkoutOrderDetail: null,
  paymentStatusDetail: null,
  reconcileStatus: 'idle',
  directDebitBanks: null,
  directDebitMandate: null,
  directDebitAuthResult: null,
  directDebitStatus: 'idle',
  directDebitErrorMessage: null,
  directDebitErrorCode: null,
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
    provider: 'TINGEE',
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
    provider: 'TINGEE',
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

const mockCheckoutOrder: CheckoutSubscriptionResponseDto = {
  orderId: 'ord_100',
  orderCode: 'GM-PRE-88213',
  userId: 10,
  planCode: 'PLUS_MONTHLY',
  amount: 79_000,
  currency: 'VND',
  provider: 'TINGEE',
  paymentMethod: 'BANK_TRANSFER',
  status: 'PENDING',
  qrCodeUrl: 'https://uat.tingee.vn/qr/100.png',
  checkoutUrl: null,
  createdAt: '2026-11-13T10:00:00.000Z',
  expiresAt: '2026-11-13T10:15:00.000Z',
  idempotencyKey: 'chk-100',
  requestFingerprint: 'fp-100',
  idempotentReplay: false,
  autoRenew: false,
  autoRenewConsent: false,
  returnUrl: null,
  cancelUrl: null,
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
  paymentLink: null,
  directDebitAttempt: null,
  mandate: null,
};

const mockVerifiedOrderDetail: CheckoutOrderDetailResponseDto = {
  ...mockCheckoutOrder,
  subscriptionId: 501,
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
  paidAt: '2026-11-13T10:02:00.000Z',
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
    it('stores selectedPlanCode and selectedPlanId when plan actions dispatch', () => {
      const nextCode = billingReducer(baseState, selectSubscriptionPlanCode('PRO_MONTHLY'));
      const nextCycle = billingReducer(nextCode, selectBillingPlan('yearly'));

      expect(nextCycle.selectedPlanCode).toBe('PRO_MONTHLY');
      expect(nextCycle.selectedPlanId).toBe('yearly');
    });

    it('clears billing and direct debit error states via clear actions', () => {
      const failedState: BillingState = {
        ...baseState,
        status: 'failed',
        reconcileStatus: 'failed',
        errorMessage: 'Lỗi kết nối máy chủ',
        errorCode: 'GATEWAY_TIMEOUT',
        directDebitStatus: 'failed',
        directDebitErrorMessage: 'Sai số điện thoại',
        directDebitErrorCode: 'INVALID_PHONE_NUMBER',
      };
      const clearedBilling = billingReducer(failedState, clearBillingError());
      const clearedAll = billingReducer(clearedBilling, clearDirectDebitError());

      expect(clearedAll.status).toBe('idle');
      expect(clearedAll.reconcileStatus).toBe('idle');
      expect(clearedAll.errorCode).toBeNull();
      expect(clearedAll.directDebitStatus).toBe('idle');
      expect(clearedAll.directDebitErrorCode).toBeNull();
    });

    it('resets trial, direct debit auth, and active checkout sessions cleanly', () => {
      const dirtyState: BillingState = {
        ...baseState,
        trialStatus: 'failed',
        trialErrorCode: 'TRIAL_NOT_ELIGIBLE',
        trialResult: mockTrialActivated,
        activeCheckout: mockCheckoutOrder,
        checkoutOrderDetail: mockVerifiedOrderDetail,
        reconcileStatus: 'loading',
        directDebitStatus: 'succeeded',
      };
      const afterTrialReset = billingReducer(dirtyState, resetTrialState());
      const afterDdReset = billingReducer(afterTrialReset, resetDirectDebitAuthResult());
      const afterCheckoutReset = billingReducer(afterDdReset, resetActiveCheckout());

      expect(afterCheckoutReset.trialResult).toBeNull();
      expect(afterCheckoutReset.directDebitStatus).toBe('idle');
      expect(afterCheckoutReset.activeCheckout).toBeNull();
      expect(afterCheckoutReset.checkoutOrderDetail).toBeNull();
      expect(afterCheckoutReset.reconcileStatus).toBe('idle');
    });
  });

  describe('extraReducers plans, me, and trial', () => {
    it('populates plans and mySubscription on fulfilled actions', () => {
      const withPlans = billingReducer(
        { ...baseState, status: 'loading' },
        { type: fetchSubscriptionPlans.fulfilled.type, payload: DEFAULT_SUBSCRIPTION_PLANS },
      );
      const withMe = billingReducer(withPlans, {
        type: fetchMySubscription.fulfilled.type,
        payload: mockMeFree,
      });

      expect(withMe.plans).toStrictEqual(DEFAULT_SUBSCRIPTION_PLANS);
      expect(withMe.mySubscription?.pendingPayment?.orderCode).toBe('ORD-9001');
      expect(withMe.subscription?.planId).toBe('free');
    });

    it('upgrades entitlement on startSubscriptionTrial.fulfilled', () => {
      const state = billingReducer(
        { ...baseState, mySubscription: mockMeFree, trialStatus: 'loading' },
        { type: startSubscriptionTrial.fulfilled.type, payload: mockTrialActivated },
      );

      expect(state.trialStatus).toBe('succeeded');
      expect(state.mySubscription?.tier).toBe('PLUS');
      expect(state.mySubscription?.hasActiveEntitlement).toBeTruthy();
    });
  });

  describe('extraReducers Tingee Direct Debit thunks', () => {
    it('stores supported banks and syncs mandate on authorizeDirectDebitMandate.fulfilled', () => {
      const mockBanks: DirectDebitSupportedBanksResponseDto = {
        banks: [],
        total: 0,
        provider: 'TINGEE',
        environment: 'uat',
        whitelistReady: true,
        providerBlocker: null,
      };
      const mockAuth: AuthorizeDirectDebitMandateResponseDto = {
        mandateId: 'mnd_99',
        provider: 'TINGEE',
        providerRequestId: 'req_99',
        status: 'ACTIVE',
        bankBin: '01202001',
        bankCode: 'TESTBANK',
        bankName: 'Test Bank',
        maskedPhone: '091***5678',
        maskedAccount: '****1234',
        authorizationUrl: null,
        requiresAccountConfirmationPerCharge: false,
        chargeConfirmationState: 'PROVIDER_MANAGED',
        requiresReconciliation: false,
        createdAt: '2026-11-13T10:00:00.000Z',
        expiresAt: '2026-11-13T10:15:00.000Z',
        replayed: false,
      };

      const withBanks = billingReducer(baseState, {
        type: fetchDirectDebitBanks.fulfilled.type,
        payload: mockBanks,
      });
      const withMandate = billingReducer(withBanks, {
        type: authorizeDirectDebitMandate.fulfilled.type,
        payload: mockAuth,
      });

      expect(withMandate.directDebitBanks?.provider).toBe('TINGEE');
      expect(withMandate.directDebitMandate?.bankBin).toBe('01202001');
      expect(withMandate.directDebitMandate?.status).toBe('ACTIVE');
    });

    it('updates mandate status and unlinks mandate while disabling autoRenew', () => {
      const withActiveMandate = billingReducer(baseState, {
        type: fetchDirectDebitMandateStatus.fulfilled.type,
        payload: {
          hasMandate: true,
          mandateId: 'mnd_99',
          provider: 'TINGEE',
          providerRequestId: 'req_99',
          status: 'ACTIVE',
          activationSource: 'SIGNED_REGISTER_WEBHOOK',
          bankBin: '01202001',
          bankCode: 'TESTBANK',
          bankName: 'Test Bank',
          maskedPhone: '091***5678',
          maskedAccount: '****1234',
          authorizationUrl: null,
          requiresAccountConfirmationPerCharge: false,
          chargeConfirmationState: 'PROVIDER_MANAGED',
          requiresReconciliation: false,
          lastReconciliationError: null,
          activatedAt: '2026-11-13T10:00:00.000Z',
          revokedAt: null,
          expiresAt: null,
          updatedAt: '2026-11-13T10:00:00.000Z',
        },
      });

      const unlinkPayload: UnlinkDirectDebitMandateResponseDto = {
        mandateId: 'mnd_99',
        status: 'REVOKED',
        requiresReconciliation: false,
        revokedAt: '2026-11-13T11:00:00.000Z',
        autoRenewDisabled: true,
        paidSubscriptionPreserved: true,
        subscriptionExpiresAt: '2026-12-13T10:00:00.000Z',
        message: 'Revoked',
      };

      const afterUnlink = billingReducer(
        {
          ...withActiveMandate,
          mySubscription: { ...mockMeFree, autoRenew: true },
        },
        { type: unlinkDirectDebitMandate.fulfilled.type, payload: unlinkPayload },
      );

      expect(afterUnlink.directDebitMandate?.hasMandate).toBeFalsy();
      expect(afterUnlink.directDebitMandate?.status).toBe('REVOKED');
      expect(afterUnlink.mySubscription?.autoRenew).toBeFalsy();
    });
  });

  describe('extraReducers Tingee checkout and reconciliation', () => {
    it('stores activeCheckout and reconciles verified paid order into history', () => {
      const afterCreate = billingReducer(baseState, {
        type: createSubscriptionCheckout.fulfilled.type,
        payload: mockCheckoutOrder,
      });
      expect(afterCreate.activeCheckout?.orderCode).toBe('GM-PRE-88213');
      expect(afterCreate.transactions[0]?.status).toBe('pending');

      const afterReconcile = billingReducer(afterCreate, {
        type: reconcileCheckoutOrder.fulfilled.type,
        payload: mockVerifiedOrderDetail,
      });
      expect(afterReconcile.checkoutOrderDetail?.isVerifiedPaid).toBeTruthy();
      expect(afterReconcile.transactions[0]?.status).toBe('completed');
    });

    it('captures PLAN_ALREADY_ACTIVE errorCode on createSubscriptionCheckout.rejected', () => {
      const state = billingReducer(baseState, {
        type: createSubscriptionCheckout.rejected.type,
        payload: {
          status: 409,
          errorCode: 'PLAN_ALREADY_ACTIVE',
          message: 'Gói này đang hoạt động',
        },
      });

      expect(state.status).toBe('failed');
      expect(state.errorCode).toBe('PLAN_ALREADY_ACTIVE');
    });

    it('stores paymentStatusDetail and legacy subscription updates', () => {
      const mockPaymentDetail: PaymentStatusResponseDto = {
        paymentId: 'pay_01',
        orderCode: 'GM-PRE-88213',
        userId: 10,
        subscriptionId: 501,
        planCode: 'PLUS_MONTHLY',
        planName: 'GiftMatch Plus',
        tier: 'PLUS',
        transactionType: 'INITIAL',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'TINGEE',
        providerTxId: 'tg_01',
        amount: 79_000,
        amountPaid: 79_000,
        currency: 'VND',
        status: 'PAID',
        isVerifiedPaid: true,
        entitlementGranted: true,
        returnUrlGrantsEntitlement: false,
        tierSyncStatus: 'SYNCED',
        reconciliation: null,
        planSnapshot: mockCheckoutOrder.planSnapshot,
        createdAt: '2026-11-13T10:00:00.000Z',
        paidAt: '2026-11-13T10:02:00.000Z',
        expiresAt: null,
      };

      const withPayment = billingReducer(baseState, {
        type: reconcilePaymentStatus.fulfilled.type,
        payload: mockPaymentDetail,
      });
      const withAutoRenew = billingReducer(
        { ...withPayment, subscription: mockLegacySubscription },
        {
          type: toggleSubscriptionAutoRenew.fulfilled.type,
          payload: { ...mockLegacySubscription, autoRenew: false },
        },
      );
      const withCancel = billingReducer(withAutoRenew, {
        type: cancelUserSubscription.fulfilled.type,
        payload: { ...mockLegacySubscription, status: 'canceled', autoRenew: false },
      });

      expect(withCancel.paymentStatusDetail?.isVerifiedPaid).toBeTruthy();
      expect(withCancel.subscription?.status).toBe('canceled');
    });
  });

  describe('billingHttp reconciliation and security helpers', () => {
    it('blocks payment success summary when isVerifiedPaid is false', () => {
      const unverifiedOrder: CheckoutOrderDetailResponseDto = {
        ...mockVerifiedOrderDetail,
        status: 'PAID',
        isVerifiedPaid: false,
      };

      const summary = resolveVerifiedPaymentSummary({
        orderDetail: unverifiedOrder,
        paymentStatus: null,
      });

      expect(summary).toBeNull();
    });

    it('returns verified payment summary when backend confirms isVerifiedPaid true', () => {
      const summary = resolveVerifiedPaymentSummary({
        orderDetail: mockVerifiedOrderDetail,
        paymentStatus: null,
        subscriptionExpiresAt: '2026-12-13T10:02:00.000Z',
      });

      expect(summary?.orderCode).toBe('GM-PRE-88213');
      expect(summary?.tier).toBe('PLUS');
      expect(summary?.isPendingSync).toBeFalsy();
    });

    it('computes countdown seconds and identifies terminal failure statuses', () => {
      const nowMs = new Date('2026-11-13T10:00:00.000Z').getTime();
      const remaining = calculateRemainingSeconds('2026-11-13T10:02:05.000Z', nowMs);

      expect(remaining).toBe(125);
      expect(formatCountdownMmSs(remaining ?? 0)).toBe('02:05');
      expect(isTerminalFailureStatus('EXPIRED')).toBeTruthy();
      expect(isTerminalFailureStatus('PENDING')).toBeFalsy();
    });
  });
});
