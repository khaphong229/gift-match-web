import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminBillingService } from '@/features/admin-billing/services/adminBillingService';
import type { AdminBankItemDto } from '@/features/admin-billing/types/adminM09.types';
import type { AdminWithdrawalItemDto } from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import { ApiError } from '@/libs/AxiosClient';
import { makeStore } from '@/stores/store';
import {
  approveAdminWithdrawal,
  cancelAdminDeleteConfirm,
  clearAdminDeletionFeedback,
  clearAdminVersionConflictNotice,
  confirmAdminDelete,
  createInitialAdminBillingState,
  fetchAdminBanks,
  fetchAdminCoinSettings,
  fetchAdminWithdrawals,
  isAdminVersionConflictError,
  requestAdminDeleteConfirm,
  updateAdminBank,
} from './adminBillingSlice';

const sampleBank: AdminBankItemDto = {
  id: 11,
  bankBin: '01201001',
  bankCode: 'SBV',
  bankName: 'Ngân hàng UAT',
  shortName: 'SBV',
  logoUrl: null,
  provider: 'TINGEE',
  enabled: true,
  supportsWithdrawal: true,
  supportsAutoRenew: false,
  providerSupported: true,
  verifiedAt: null,
  source: 'ADMIN_MANUAL',
  existingMandatePolicy: 'PAUSE_RENEWAL_NOTIFY_USER',
  activeMandateCount: 2,
  displayOrder: 1,
  note: null,
  version: 3,
  deletedAt: null,
  updatedAt: '2026-11-14T10:00:00.000Z',
};

const samplePendingWithdrawal: AdminWithdrawalItemDto = {
  id: 'wd-701',
  withdrawalId: 'wd-701',
  userId: 42,
  quoteId: 'qt-701',
  bankAccountId: 'ba-01',
  reservationId: 'res-701',
  coinAmount: 1000,
  rateVersion: 1,
  coinUnit: 1,
  vndUnit: 100,
  grossVnd: 100_000,
  feeVnd: 3000,
  netVnd: 97_000,
  status: 'PENDING',
  version: 1,
  coinLocked: true,
  lockedCoinDelta: 1000,
  walletBalance: {
    coinBalance: 2500,
    availableCoin: 1500,
    lockedCoin: 1000,
  },
  bankAccountSnapshot: {
    id: 'ba-01',
    bankBin: '01201001',
    bankName: 'Ngân hàng UAT',
    accountName: 'NGUYEN VAN PHUC',
    maskedAccount: '•••• •••• 8899',
  },
  payoutTransaction: null,
  bankTransferReference: null,
  rejectReason: null,
  reviewedByAdminId: null,
  reviewedAt: null,
  completedAt: null,
  pendingExpireAt: '2026-11-15T10:00:00.000Z',
  timeline: [],
  createdAt: '2026-11-14T10:00:00.000Z',
  updatedAt: '2026-11-14T10:00:00.000Z',
};

describe('adminBilling Redux slice', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initial state and version conflict detector', () => {
    it('creates clean initial state and detects 409 or VERSION_CONFLICT error codes', () => {
      const initial = createInitialAdminBillingState();
      expect(initial.deleteConfirmModal.target).toBeNull();
      expect(
        isAdminVersionConflictError({ status: 409, errorCode: 'CONFLICT', message: 'Conflict' }),
      ).toBeTruthy();
      expect(
        isAdminVersionConflictError({
          status: 400,
          errorCode: 'BANK_VERSION_CONFLICT',
          message: 'Outdated',
        }),
      ).toBeTruthy();
      expect(
        isAdminVersionConflictError({ status: 400, errorCode: 'INVALID_INPUT', message: 'Bad' }),
      ).toBeFalsy();
    });
  });

  describe('mandatory delete confirmation workflow', () => {
    it('opens modal without calling DELETE API and executes deletion only upon confirmAdminDelete', async () => {
      vi.spyOn(adminBillingService, 'getBanks').mockResolvedValueOnce([sampleBank]);
      const deleteSpy = vi.spyOn(adminBillingService, 'deleteBank').mockResolvedValueOnce({
        id: 11,
        deletionMode: 'SOFT_DELETED',
        message: 'Đã lưu trữ mềm do có mandate liên kết',
      });

      const store = makeStore();
      await store.dispatch(fetchAdminBanks());

      store.dispatch(
        requestAdminDeleteConfirm({
          kind: 'BANK',
          id: 11,
          bankCode: 'SBV',
          bankName: 'Ngân hàng UAT',
          bankBin: '01201001',
          activeMandateCount: 2,
        }),
      );
      expect({
        deleteCalled: deleteSpy.mock.calls.length,
        targetKind: store.getState().adminBilling.deleteConfirmModal.target?.kind,
      }).toStrictEqual({
        deleteCalled: 0,
        targetKind: 'BANK',
      });

      store.dispatch(cancelAdminDeleteConfirm());
      expect(store.getState().adminBilling.deleteConfirmModal.target).toBeNull();

      store.dispatch(
        requestAdminDeleteConfirm({
          kind: 'BANK',
          id: 11,
          bankCode: 'SBV',
          bankName: 'Ngân hàng UAT',
          bankBin: '01201001',
          activeMandateCount: 2,
        }),
      );
      await store.dispatch(confirmAdminDelete({ reason: 'Ngừng đối soát' }));

      expect(deleteSpy).toHaveBeenCalledWith({ id: 11, reason: 'Ngừng đối soát' });
      expect(store.getState().adminBilling.lastDeletionFeedback?.deletionMode).toBe('SOFT_DELETED');

      store.dispatch(clearAdminDeletionFeedback());
      expect(store.getState().adminBilling.lastDeletionFeedback).toBeNull();
    });
  });

  describe('tingee payout 503 safety and 409 optimistic-locking reload', () => {
    it('keeps withdrawal order PENDING and records TINGEE_PAYOUT_NOT_CONFIGURED on 503 failure', async () => {
      vi.spyOn(adminBillingService, 'getWithdrawals').mockResolvedValueOnce({
        items: [samplePendingWithdrawal],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      });
      vi.spyOn(adminBillingService, 'approveWithdrawal').mockRejectedValueOnce(
        new ApiError('Tingee payout gateway missing credentials', {
          status: 503,
          code: 'TINGEE_PAYOUT_NOT_CONFIGURED',
          details: {
            errorCode: 'TINGEE_PAYOUT_NOT_CONFIGURED',
            message: 'Tingee payout gateway missing credentials',
          },
        }),
      );

      const store = makeStore();
      await store.dispatch(fetchAdminWithdrawals());
      await store.dispatch(
        approveAdminWithdrawal({
          id: 'wd-701',
          expectedStatus: 'PENDING',
          expectedVersion: 1,
        }),
      );

      const wdState = store.getState().adminBilling.withdrawals;
      expect(wdState.items[0]?.status).toBe('PENDING');
      expect(wdState.reviewErrorCode).toBe('TINGEE_PAYOUT_NOT_CONFIGURED');
    });

    it('records versionConflictNotice and reloads fresh bank data when PATCH returns 409', async () => {
      const reloadSpy = vi
        .spyOn(adminBillingService, 'getBanks')
        .mockResolvedValueOnce([{ ...sampleBank, version: 4 }]);
      vi.spyOn(adminBillingService, 'updateBank').mockRejectedValueOnce(
        new ApiError('Bank version outdated', {
          status: 409,
          code: 'BANK_VERSION_CONFLICT',
          details: {
            errorCode: 'BANK_VERSION_CONFLICT',
            message: 'Bank version outdated',
          },
        }),
      );
      vi.spyOn(adminBillingService, 'getCoinSettings').mockResolvedValueOnce({
        latestVersion: 2,
        activeSettings: null,
        scheduledSettings: [],
        history: [],
      });

      const store = makeStore();
      await store.dispatch(
        updateAdminBank({
          id: 11,
          expectedVersion: 3,
          bankCode: 'SBV',
          bankName: 'Ngân hàng UAT',
          enabled: true,
          supportsWithdrawal: true,
          supportsAutoRenew: false,
          providerSupported: true,
          source: 'ADMIN_MANUAL',
          existingMandatePolicy: 'PAUSE_RENEWAL_NOTIFY_USER',
          displayOrder: 1,
        }),
      );
      await store.dispatch(fetchAdminCoinSettings());

      await vi.waitFor(() => {
        expect(store.getState().adminBilling.banks.items[0]?.version).toBe(4);
      });
      expect(reloadSpy).toHaveBeenCalledOnce();
      expect(store.getState().adminBilling.versionConflictNotice?.errorCode).toBe(
        'BANK_VERSION_CONFLICT',
      );

      store.dispatch(clearAdminVersionConflictNotice());
      expect(store.getState().adminBilling.versionConflictNotice).toBeNull();
    });
  });
});
