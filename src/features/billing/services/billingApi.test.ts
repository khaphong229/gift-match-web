/**
 * Unit tests cho dịch vụ billingApi.
 */

import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_BILLING_PLANS } from '@/features/billing/constants/billingPlans';
import { axiosClient } from '@/libs/AxiosClient';
import { billingApi } from './billingApi';

describe('billingApi service', () => {
  it('fetches billing overview from /billing/overview', async () => {
    const mockPayload = {
      data: {
        plans: DEFAULT_BILLING_PLANS,
        subscription: null,
        transactions: [],
      },
    };
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockPayload });

    const result = await billingApi.getOverview();

    expect(getSpy).toHaveBeenCalledWith('/billing/overview');
    expect(result).toStrictEqual(mockPayload);
  });

  it('posts checkout payload to /billing/checkout', async () => {
    const mockSession = {
      data: {
        transaction: {
          id: 'tx_1',
          transactionCode: 'GM-PRE-88213',
          planId: 'monthly' as const,
          method: 'vietqr' as const,
          amountVnd: 79_000,
          status: 'pending' as const,
          createdAt: '2026-11-13T10:00:00.000Z',
        },
      },
    };
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockSession });

    const payload = {
      planId: 'monthly' as const,
      method: 'vietqr' as const,
      couponCode: 'WELCOME',
      autoRenew: true,
    };

    const result = await billingApi.createCheckout(payload);

    expect(postSpy).toHaveBeenCalledWith('/billing/checkout', payload);
    expect(result).toStrictEqual(mockSession);
  });

  it('posts transfer confirmation to transaction endpoint', async () => {
    const mockTx = {
      data: {
        id: 'tx_1',
        transactionCode: 'GM-PRE-88213',
        planId: 'monthly' as const,
        method: 'vietqr' as const,
        amountVnd: 79_000,
        status: 'reconciling' as const,
        createdAt: '2026-11-13T10:00:00.000Z',
      },
    };
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockTx });

    const result = await billingApi.confirmTransfer('tx_1');

    expect(postSpy).toHaveBeenCalledWith('/billing/transactions/tx_1/confirm-transfer');
    expect(result).toStrictEqual(mockTx);
  });

  it('patches auto-renew setting on /billing/subscription/auto-renew', async () => {
    const mockSub = {
      data: {
        planId: 'monthly' as const,
        status: 'active' as const,
        expiresAt: '2026-12-13T00:00:00.000Z',
        autoRenew: false,
        paymentMethod: 'vietqr' as const,
      },
    };
    const patchSpy = vi.spyOn(axiosClient, 'patch').mockResolvedValueOnce({ data: mockSub });

    const result = await billingApi.updateAutoRenew(false);

    expect(patchSpy).toHaveBeenCalledWith('/billing/subscription/auto-renew', { autoRenew: false });
    expect(result).toStrictEqual(mockSub);
  });

  it('posts cancel subscription request to /billing/subscription/cancel', async () => {
    const mockSub = {
      data: {
        planId: 'monthly' as const,
        status: 'canceled' as const,
        expiresAt: '2026-12-13T00:00:00.000Z',
        autoRenew: false,
        paymentMethod: 'vietqr' as const,
      },
    };
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockSub });

    const result = await billingApi.cancelSubscription();

    expect(postSpy).toHaveBeenCalledWith('/billing/subscription/cancel');
    expect(result).toStrictEqual(mockSub);
  });
});
