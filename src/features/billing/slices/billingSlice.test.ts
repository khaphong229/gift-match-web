/**
 * Unit tests cho billingSlice.
 */

import { describe, expect, it } from 'vitest';
import { DEFAULT_BILLING_PLANS } from '@/features/billing/constants/billingPlans';
import type {
  BillingState,
  BillingTransaction,
  CheckoutSession,
  UserSubscription,
} from '@/features/billing/types';
import {
  billingReducer,
  cancelUserSubscription,
  clearBillingError,
  confirmBankTransfer,
  createBillingCheckout,
  fetchBillingOverview,
  resetActiveCheckout,
  selectBillingPlan,
  toggleSubscriptionAutoRenew,
} from './billingSlice';

const baseState: BillingState = {
  plans: DEFAULT_BILLING_PLANS,
  subscription: null,
  activeCheckout: null,
  transactions: [],
  selectedPlanId: 'monthly',
  status: 'idle',
  errorMessage: null,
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

const mockSubscription: UserSubscription = {
  planId: 'monthly',
  status: 'active',
  expiresAt: '2026-12-13T00:00:00.000Z',
  autoRenew: true,
  paymentMethod: 'vietqr',
};

describe('billingSlice', () => {
  describe('reducers', () => {
    it('updates selectedPlanId when selectBillingPlan is dispatched', () => {
      const state = billingReducer(baseState, selectBillingPlan('yearly'));
      expect(state.selectedPlanId).toBe('yearly');
    });

    it('clears error message and resets failed status on clearBillingError', () => {
      const failedState: BillingState = {
        ...baseState,
        status: 'failed',
        errorMessage: 'Lỗi mạng',
      };
      const state = billingReducer(failedState, clearBillingError());
      expect(state.status).toBe('idle');
      expect(state.errorMessage).toBeNull();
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

  describe('extraReducers fetchBillingOverview', () => {
    it('populates subscription and transactions on fetchBillingOverview.fulfilled', () => {
      const action = {
        type: fetchBillingOverview.fulfilled.type,
        payload: {
          plans: DEFAULT_BILLING_PLANS,
          subscription: mockSubscription,
          transactions: [mockTransaction],
        },
      };
      const state = billingReducer({ ...baseState, status: 'loading' }, action);
      expect(state.status).toBe('idle');
      expect(state.subscription).toStrictEqual(mockSubscription);
      expect(state.transactions).toStrictEqual([mockTransaction]);
    });

    it('records error message on fetchBillingOverview.rejected', () => {
      const action = {
        type: fetchBillingOverview.rejected.type,
        payload: 'Mất kết nối API Gateway',
      };
      const state = billingReducer({ ...baseState, status: 'loading' }, action);
      expect(state.status).toBe('failed');
      expect(state.errorMessage).toBe('Mất kết nối API Gateway');
    });
  });

  describe('extraReducers checkout and transfer', () => {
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
  });

  describe('extraReducers subscription management', () => {
    it('updates subscription on toggleSubscriptionAutoRenew.fulfilled', () => {
      const updatedSub: UserSubscription = {
        ...mockSubscription,
        autoRenew: false,
      };
      const action = {
        type: toggleSubscriptionAutoRenew.fulfilled.type,
        payload: updatedSub,
      };
      const state = billingReducer({ ...baseState, subscription: mockSubscription }, action);
      expect(state.subscription?.autoRenew).toBeFalsy();
    });

    it('marks subscription canceled on cancelUserSubscription.fulfilled', () => {
      const canceledSub: UserSubscription = {
        ...mockSubscription,
        status: 'canceled',
        autoRenew: false,
      };
      const action = {
        type: cancelUserSubscription.fulfilled.type,
        payload: canceledSub,
      };
      const state = billingReducer({ ...baseState, subscription: mockSubscription }, action);
      expect(state.subscription?.status).toBe('canceled');
    });
  });
});
