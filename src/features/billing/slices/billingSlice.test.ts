/**
 * Unit tests cho billingSlice và các hàm đối soát bảo mật trong billingHttp (SVC-5 payOS).
 */

import { describe, expect, it } from 'vitest';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import type {
  BillingState,
  CancelSubscriptionResponseDto,
  CheckoutOrderDetailResponseDto,
  CheckoutSubscriptionResponseDto,
  PaymentStatusResponseDto,
  PreviewCheckoutVoucherResponseDto,
  SubscriptionMeResponseDto,
  SubscriptionTrialResponseDto,
  UserSubscription,
} from '@/features/billing/types';
import {
  calculateRemainingSeconds,
  calculateSubscriptionVatPricing,
  formatCountdownMmSs,
  isTerminalFailureStatus,
  resolveVerifiedPaymentSummary,
} from '@/features/billing/utils/billingHttp';
import {
  billingReducer,
  cancelUserSubscription,
  clearBillingError,
  clearCheckoutVoucher,
  createSubscriptionCheckout,
  fetchMySubscription,
  fetchSubscriptionPlans,
  previewCheckoutVoucher,
  reconcileCheckoutOrder,
  reconcilePaymentStatus,
  resetActiveCheckout,
  resetTrialState,
  selectBillingPlan,
  selectSubscriptionPlanCode,
  startSubscriptionTrial,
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
  voucherPreview: null,
  voucherPreviewStatus: 'idle',
  voucherPreviewErrorMessage: null,
  voucherPreviewErrorCode: null,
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
  renewalMode: 'MANUAL_QR_EMAIL_REMINDER',
  renewalReminderDaysBefore: 3,
  renewalReminderSentAt: null,
  daysUntilExpiry: null,
  preferredProvider: null,
  paymentMethod: null,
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
    provider: 'PAYOS',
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

const mockCheckoutOrder: CheckoutSubscriptionResponseDto = {
  orderId: 'ord_100',
  orderCode: 'GM-PRE-88213',
  payosOrderCode: 88_213_001,
  userId: 10,
  planCode: 'PLUS_MONTHLY',
  amount: 79_000,
  currency: 'VND',
  provider: 'PAYOS',
  paymentMethod: 'BANK_TRANSFER',
  status: 'PENDING',
  qrCodeUrl: 'https://img.vietqr.io/image/970436-0123456789-compact2.png',
  checkoutUrl: 'https://pay.payos.vn/web/88213',
  createdAt: '2026-11-13T10:00:00.000Z',
  expiresAt: '2026-11-13T10:15:00.000Z',
  idempotencyKey: 'chk-100',
  requestFingerprint: 'fp-100',
  idempotentReplay: false,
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

    it('clears billing error states via clearBillingError action', () => {
      const failedState: BillingState = {
        ...baseState,
        status: 'failed',
        reconcileStatus: 'failed',
        errorMessage: 'Lỗi kết nối máy chủ',
        errorCode: 'GATEWAY_TIMEOUT',
      };
      const clearedBilling = billingReducer(failedState, clearBillingError());

      expect(clearedBilling.status).toBe('idle');
      expect(clearedBilling.reconcileStatus).toBe('idle');
      expect(clearedBilling.errorCode).toBeNull();
    });

    it('resets trial and active checkout sessions cleanly', () => {
      const dirtyState: BillingState = {
        ...baseState,
        trialStatus: 'failed',
        trialErrorCode: 'TRIAL_NOT_ELIGIBLE',
        trialResult: mockTrialActivated,
        activeCheckout: mockCheckoutOrder,
        checkoutOrderDetail: mockVerifiedOrderDetail,
        reconcileStatus: 'loading',
      };
      const afterTrialReset = billingReducer(dirtyState, resetTrialState());
      const afterCheckoutReset = billingReducer(afterTrialReset, resetActiveCheckout());

      expect(afterCheckoutReset.trialResult).toBeNull();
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

  describe('extraReducers payOS checkout and reconciliation', () => {
    it('stores and clears previewCheckoutVoucher results', () => {
      const mockPreview: PreviewCheckoutVoucherResponseDto = {
        valid: true,
        planCode: 'PRO_MONTHLY',
        planName: 'GiftMatch Pro',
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

      const fulfilled = billingReducer(baseState, {
        type: previewCheckoutVoucher.fulfilled.type,
        payload: mockPreview,
      });
      expect(fulfilled.voucherPreviewStatus).toBe('succeeded');
      expect(fulfilled.voucherPreview?.finalAmount).toBe(44_100);

      const cleared = billingReducer(fulfilled, clearCheckoutVoucher());
      expect(cleared.voucherPreview).toBeNull();
      expect(cleared.voucherPreviewStatus).toBe('idle');
    });

    it('captures voucher error details on previewCheckoutVoucher.rejected', () => {
      const rejected = billingReducer(baseState, {
        type: previewCheckoutVoucher.rejected.type,
        payload: {
          status: 400,
          errorCode: 'VOUCHER_NOT_OWNED',
          message: 'Bạn chưa sở hữu mã giảm giá này',
        },
      });
      expect(rejected.voucherPreviewStatus).toBe('failed');
      expect(rejected.voucherPreviewErrorCode).toBe('VOUCHER_NOT_OWNED');
    });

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

    it('stores paymentStatusDetail and handles subscription cancellation', () => {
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
        provider: 'PAYOS',
        providerTxId: 'payos_01',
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
      const cancelResponse: CancelSubscriptionResponseDto = {
        subscriptionId: 501,
        status: 'CANCELLED',
        cancelledAt: '2026-11-13T11:00:00.000Z',
        expiresAt: '2026-12-13T00:00:00.000Z',
        message: 'Đã hủy gia hạn gói',
      };

      const withPayment = billingReducer(baseState, {
        type: reconcilePaymentStatus.fulfilled.type,
        payload: mockPaymentDetail,
      });
      const withCancel = billingReducer(
        { ...withPayment, subscription: mockLegacySubscription, mySubscription: mockMeFree },
        {
          type: cancelUserSubscription.fulfilled.type,
          payload: cancelResponse,
        },
      );

      expect(withCancel.paymentStatusDetail?.isVerifiedPaid).toBeTruthy();
      expect(withCancel.subscription?.status).toBe('canceled');
      expect(withCancel.mySubscription?.cancelledAt).toBe('2026-11-13T11:00:00.000Z');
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

    it('calculates default 10 percent VAT on subscription checkout pricing with and without discount', () => {
      const base = calculateSubscriptionVatPricing({ originalAmount: 49_000 });
      const discounted = calculateSubscriptionVatPricing({
        originalAmount: 49_000,
        discountAmount: 5000,
      });
      const free = calculateSubscriptionVatPricing({
        originalAmount: 49_000,
        discountAmount: 49_000,
      });

      expect(base).toStrictEqual({
        originalAmount: 49_000,
        discountAmount: 0,
        subtotalAmount: 49_000,
        vatRate: 0.1,
        vatPercent: 10,
        vatAmount: 4900,
        finalAmount: 53_900,
        originalTotalWithVat: 53_900,
      });
      expect(discounted).toStrictEqual({
        originalAmount: 49_000,
        discountAmount: 5000,
        subtotalAmount: 44_000,
        vatRate: 0.1,
        vatPercent: 10,
        vatAmount: 4400,
        finalAmount: 48_400,
        originalTotalWithVat: 53_900,
      });
      expect(free.vatAmount).toBe(0);
      expect(free.finalAmount).toBe(0);
    });
  });
});
