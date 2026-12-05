import { afterEach, describe, expect, it, vi } from 'vitest';
import { adminBillingService } from '@/features/admin-billing/services/adminBillingService';
import type { AdminBankItemDto } from '@/features/admin-billing/types/adminM09.types';
import type { AdminWithdrawalItemDto } from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import { ApiError } from '@/libs/AxiosClient';
import { makeStore } from '@/stores/store';
import {
  approveAdminWithdrawal,
  bulkUpsertAdminBanks,
  cancelAdminDeleteConfirm,
  clearAdminBanksBulkFeedback,
  clearAdminDeleteError,
  clearAdminDeletionFeedback,
  clearAdminForbiddenAccess,
  clearAdminLastReviewedWithdrawal,
  clearAdminListErrors,
  clearAdminManualTransferInfo,
  clearAdminVersionConflictNotice,
  clearAdminVoucherImportFeedback,
  confirmAdminDelete,
  confirmAdminManualWithdrawalTransfer,
  createAdminLuckySpinWheel,
  createInitialAdminBillingState,
  deleteAdminLuckySpinWheel,
  fetchAdminBanks,
  fetchAdminCoinSettings,
  fetchAdminLuckySpinAll,
  fetchAdminWithdrawalManualTransferInfo,
  fetchAdminWithdrawals,
  importAdminVoucherCodes,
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
  provider: 'VIETQR',
  enabled: true,
  supportsWithdrawal: true,
  source: 'VIETQR_DIRECTORY',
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
        }),
      );
      await store.dispatch(confirmAdminDelete({ reason: 'Ngừng đối soát' }));

      expect(deleteSpy).toHaveBeenCalledWith({ id: 11, reason: 'Ngừng đối soát' });
      expect(store.getState().adminBilling.lastDeletionFeedback?.deletionMode).toBe('SOFT_DELETED');

      store.dispatch(clearAdminDeletionFeedback());
      expect(store.getState().adminBilling.lastDeletionFeedback).toBeNull();
    });
  });

  describe('payOS payout 503 safety and 409 optimistic-locking reload', () => {
    it('keeps withdrawal order PENDING and records PAYOS_PAYOUT_NOT_CONFIGURED on 503 failure', async () => {
      vi.spyOn(adminBillingService, 'getWithdrawals').mockResolvedValueOnce({
        items: [samplePendingWithdrawal],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      });
      vi.spyOn(adminBillingService, 'approveWithdrawal').mockRejectedValueOnce(
        new ApiError('payOS payout gateway missing credentials', {
          status: 503,
          code: 'PAYOS_PAYOUT_NOT_CONFIGURED',
          details: {
            errorCode: 'PAYOS_PAYOUT_NOT_CONFIGURED',
            message: 'payOS payout gateway missing credentials',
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
      expect(wdState.reviewErrorCode).toBe('PAYOS_PAYOUT_NOT_CONFIGURED');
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
          source: 'MANUAL_ADMIN_ENTRY',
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

  describe('lucky spin multi-wheel thunks', () => {
    const wheelInput = {
      name: 'Vòng quay Tết',
      freeSpinEnabled: true,
      exposeWeightsPublicly: true,
      slots: [
        {
          name: '10 xu',
          rewardType: 'COIN' as const,
          probabilityPct: 100,
          coinAmount: 10,
          extraSpins: 0,
          sortOrder: 1,
          isActive: true,
        },
      ],
    };

    it('stores a localized error when the draft wheel limit is reached', async () => {
      vi.spyOn(adminBillingService, 'createLuckySpinWheel').mockRejectedValueOnce(
        new ApiError('Draft wheel limit reached', {
          status: 409,
          code: 'LUCKY_SPIN_DRAFT_WHEEL_LIMIT_REACHED',
          details: {
            errorCode: 'LUCKY_SPIN_DRAFT_WHEEL_LIMIT_REACHED',
            message: 'Draft wheel limit reached',
          },
        }),
      );

      const store = makeStore();
      const result = await store.dispatch(createAdminLuckySpinWheel(wheelInput));

      expect(createAdminLuckySpinWheel.rejected.match(result)).toBeTruthy();
      expect(store.getState().adminBilling.luckySpin.wheelMutationStatus).toBe('failed');
      expect(store.getState().adminBilling.luckySpin.wheelMutationError).toContain(
        'vòng quay nháp',
      );
    });

    it('removes a deleted draft wheel and reloads the overview', async () => {
      const draftWheel = {
        id: 2,
        configVersion: 2,
        name: 'Nháp',
        status: 'DRAFT' as const,
        dailyFreeSpins: 1,
        freeSpinEnabled: true,
        paidSpinEnabled: true,
        paidSpinCostCoin: 50,
        dailyPaidSpinLimit: 10,
        exposeWeightsPublicly: true,
        effectiveAt: null,
        publishedAt: null,
        changeReason: null,
        totalActiveWeight: 0,
        totalNormalizedPct: 0,
        slots: [],
        createdAt: null,
        updatedAt: null,
      };
      const overviewSpy = vi
        .spyOn(adminBillingService, 'getLuckySpinConfigOverview')
        .mockResolvedValue({
          config: {
            configVersion: 2,
            publishedVersion: null,
            draftVersion: 2,
            name: 'Nháp',
            dailyFreeSpins: 1,
            freeSpinEnabled: true,
            paidSpinEnabled: true,
            paidSpinCostCoin: 50,
            dailyPaidSpinLimit: 10,
            exposeWeightsPublicly: true,
            effectiveAt: null,
            updatedAt: null,
          },
          wheels: {
            publishedWheel: null,
            draftWheels: [draftWheel],
            maxDraftWheels: 4,
            maxTotalProbabilityPct: 100,
          },
        });
      vi.spyOn(adminBillingService, 'getLuckySpinRewards').mockResolvedValue([]);
      vi.spyOn(adminBillingService, 'getLuckySpinStatistics').mockResolvedValue({
        totalSpins: 0,
        freeSpins: 0,
        paidSpins: 0,
        totalCoinsSpent: 0,
        totalCoinsRewarded: 0,
        totalVouchersIssued: 0,
        byRewardType: [],
      });
      const deleteSpy = vi
        .spyOn(adminBillingService, 'deleteLuckySpinWheel')
        .mockResolvedValueOnce({
          deleted: true,
          configVersion: 2,
          deletedSlotsCount: 0,
        });

      const store = makeStore();
      await store.dispatch(fetchAdminLuckySpinAll());
      expect(store.getState().adminBilling.luckySpin.wheels?.draftWheels).toHaveLength(1);

      overviewSpy.mockResolvedValue({
        config: {
          configVersion: 1,
          publishedVersion: null,
          draftVersion: null,
          name: 'Vòng quay GiftMatch',
          dailyFreeSpins: 1,
          freeSpinEnabled: true,
          paidSpinEnabled: true,
          paidSpinCostCoin: 50,
          dailyPaidSpinLimit: 10,
          exposeWeightsPublicly: true,
          effectiveAt: null,
          updatedAt: null,
        },
        wheels: {
          publishedWheel: null,
          draftWheels: [],
          maxDraftWheels: 4,
          maxTotalProbabilityPct: 100,
        },
      });
      await store.dispatch(deleteAdminLuckySpinWheel(2));

      expect(deleteSpy).toHaveBeenCalledWith(2);
      expect(store.getState().adminBilling.luckySpin.wheels?.draftWheels).toHaveLength(0);
      await vi.waitFor(() => {
        expect(overviewSpy).toHaveBeenCalledTimes(2);
      });
    });

    it('clears publishedWheel when the published wheel is deleted', async () => {
      const publishedWheel = {
        id: 1,
        configVersion: 1,
        name: 'Vòng quay v1',
        status: 'PUBLISHED' as const,
        dailyFreeSpins: 1,
        freeSpinEnabled: true,
        paidSpinEnabled: false,
        paidSpinCostCoin: 20,
        dailyPaidSpinLimit: 0,
        exposeWeightsPublicly: false,
        effectiveAt: null,
        publishedAt: null,
        changeReason: null,
        totalActiveWeight: 100,
        totalNormalizedPct: 100,
        slots: [],
        createdAt: null,
        updatedAt: null,
      };
      const overviewSpy = vi
        .spyOn(adminBillingService, 'getLuckySpinConfigOverview')
        .mockResolvedValue({
          config: {
            configVersion: 1,
            publishedVersion: 1,
            draftVersion: null,
            name: 'Vòng quay v1',
            dailyFreeSpins: 1,
            freeSpinEnabled: true,
            paidSpinEnabled: false,
            paidSpinCostCoin: 20,
            dailyPaidSpinLimit: 0,
            exposeWeightsPublicly: false,
            effectiveAt: null,
            updatedAt: null,
          },
          wheels: {
            publishedWheel,
            draftWheels: [],
            maxDraftWheels: 4,
            maxTotalProbabilityPct: 100,
          },
        });
      vi.spyOn(adminBillingService, 'getLuckySpinRewards').mockResolvedValue([]);
      vi.spyOn(adminBillingService, 'getLuckySpinStatistics').mockResolvedValue({
        totalSpins: 0,
        freeSpins: 0,
        paidSpins: 0,
        totalCoinsSpent: 0,
        totalCoinsRewarded: 0,
        totalVouchersIssued: 0,
        byRewardType: [],
      });
      const deleteSpy = vi
        .spyOn(adminBillingService, 'deleteLuckySpinWheel')
        .mockResolvedValueOnce({
          deleted: true,
          configVersion: 1,
          deletedSlotsCount: 4,
        });

      const store = makeStore();
      await store.dispatch(fetchAdminLuckySpinAll());
      expect(store.getState().adminBilling.luckySpin.wheels?.publishedWheel?.configVersion).toBe(1);

      overviewSpy.mockResolvedValue({
        config: {
          configVersion: 1,
          publishedVersion: null,
          draftVersion: null,
          name: 'Vòng quay GiftMatch',
          dailyFreeSpins: 1,
          freeSpinEnabled: true,
          paidSpinEnabled: false,
          paidSpinCostCoin: 20,
          dailyPaidSpinLimit: 0,
          exposeWeightsPublicly: false,
          effectiveAt: null,
          updatedAt: null,
        },
        wheels: {
          publishedWheel: null,
          draftWheels: [],
          maxDraftWheels: 4,
          maxTotalProbabilityPct: 100,
        },
      });
      await store.dispatch(deleteAdminLuckySpinWheel(1));

      expect(deleteSpy).toHaveBeenCalledWith(1);
      expect(store.getState().adminBilling.luckySpin.wheels?.publishedWheel).toBeNull();
      await vi.waitFor(() => {
        expect(overviewSpy).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('toast feedback and list error dismiss reducers', () => {
    it('clears forbidden access, list errors, and delete error', async () => {
      vi.spyOn(adminBillingService, 'getBanks').mockRejectedValueOnce(
        new ApiError('Forbidden', { status: 403, code: 'FORBIDDEN' }),
      );
      vi.spyOn(adminBillingService, 'deleteBank').mockRejectedValueOnce(
        new ApiError('Delete failed', { status: 500, code: 'INTERNAL_ERROR' }),
      );

      const store = makeStore();
      await store.dispatch(fetchAdminBanks());
      store.dispatch(
        requestAdminDeleteConfirm({
          kind: 'BANK',
          id: 11,
          bankCode: 'SBV',
          bankName: 'Ngân hàng UAT',
          bankBin: '01201001',
        }),
      );
      await store.dispatch(confirmAdminDelete({}));

      expect(store.getState().adminBilling.forbiddenAccess).toBeTruthy();
      expect(store.getState().adminBilling.banks.error).toBe('Forbidden');
      expect(store.getState().adminBilling.deleteConfirmModal.error).toBe('Delete failed');

      store.dispatch(clearAdminForbiddenAccess());
      store.dispatch(clearAdminListErrors());
      store.dispatch(clearAdminDeleteError());

      expect({
        forbiddenAccess: store.getState().adminBilling.forbiddenAccess,
        banksError: store.getState().adminBilling.banks.error,
        deleteError: store.getState().adminBilling.deleteConfirmModal.error,
      }).toStrictEqual({
        forbiddenAccess: false,
        banksError: null,
        deleteError: null,
      });
    });

    it('clears bulk banks, voucher import, and withdrawal review feedback', async () => {
      vi.spyOn(adminBillingService, 'bulkUpsertBanks').mockResolvedValueOnce({
        upsertedCount: 3,
        items: [sampleBank],
      });
      vi.spyOn(adminBillingService, 'getBanks').mockResolvedValueOnce([sampleBank]);
      vi.spyOn(adminBillingService, 'importVoucherCodes').mockResolvedValueOnce({
        voucherId: 'v-1',
        importedCount: 5,
        duplicateSkippedCount: 0,
        availablePoolCodes: 5,
        totalPoolCodes: 5,
      });
      vi.spyOn(adminBillingService, 'getVouchers').mockResolvedValueOnce({
        items: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
      });
      vi.spyOn(adminBillingService, 'approveWithdrawal').mockResolvedValueOnce({
        ...samplePendingWithdrawal,
        status: 'PAID',
      });

      const store = makeStore();
      await store.dispatch(bulkUpsertAdminBanks({ banks: [] }));
      await store.dispatch(importAdminVoucherCodes({ voucherId: 'v-1', codes: ['A1'] }));
      await store.dispatch(
        approveAdminWithdrawal({ id: 'wd-701', expectedStatus: 'PENDING', expectedVersion: 1 }),
      );

      expect({
        bulkCount: store.getState().adminBilling.banks.lastBulkUpsertedCount,
        importCount: store.getState().adminBilling.vouchers.lastImportedCount,
        reviewedId: store.getState().adminBilling.withdrawals.lastReviewedOrder?.withdrawalId,
      }).toStrictEqual({
        bulkCount: 3,
        importCount: 5,
        reviewedId: 'wd-701',
      });

      store.dispatch(clearAdminBanksBulkFeedback());
      store.dispatch(clearAdminVoucherImportFeedback());
      store.dispatch(clearAdminLastReviewedWithdrawal());

      expect({
        bulkCount: store.getState().adminBilling.banks.lastBulkUpsertedCount,
        importCount: store.getState().adminBilling.vouchers.lastImportedCount,
        reviewed: store.getState().adminBilling.withdrawals.lastReviewedOrder,
      }).toStrictEqual({
        bulkCount: null,
        importCount: null,
        reviewed: null,
      });
    });

    it('loads manual transfer VietQR info and updates withdrawal order on manual confirmation', async () => {
      vi.spyOn(adminBillingService, 'getWithdrawals').mockResolvedValueOnce({
        items: [samplePendingWithdrawal],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      });
      vi.spyOn(adminBillingService, 'getWithdrawalManualTransferInfo').mockResolvedValueOnce({
        withdrawalId: 'wd-701',
        userId: 42,
        user: { fullName: 'Phúc Mai', email: 'phuc@example.com' },
        userFullName: 'Phúc Mai',
        userEmail: 'phuc@example.com',
        status: 'PENDING',
        statusLabel: 'Chờ duyệt',
        version: 1,
        coinAmount: 1000,
        grossVnd: 100_000,
        feeVnd: 3000,
        netVnd: 97_000,
        bankBIN: '01201001',
        bankCode: 'SBV',
        bankName: 'Ngân hàng UAT',
        accountNumber: '01234568899',
        maskedAccount: '•••• •••• 8899',
        accountName: 'NGUYEN VAN PHUC',
        transferContent: 'GM WD701',
        suggestedBankTransferReference: 'MANUAL-WD701',
        vietQrImageUrl:
          'https://img.vietqr.io/image/01201001-01234568899-compact2.png?amount=97000',
        payoutMethod: 'MANUAL',
        payoutMethodLabel: 'Thủ công',
      });
      vi.spyOn(adminBillingService, 'confirmManualWithdrawalTransfer').mockResolvedValueOnce({
        ...samplePendingWithdrawal,
        status: 'PAID',
        payoutMethod: 'MANUAL',
        payoutMethodLabel: 'Thủ công',
        billImageUrl: 'https://res.cloudinary.com/demo/image/upload/v1765000000/bill.png',
        coinLocked: false,
      });

      const store = makeStore();
      await store.dispatch(fetchAdminWithdrawals());
      await store.dispatch(fetchAdminWithdrawalManualTransferInfo('wd-701'));

      expect(store.getState().adminBilling.withdrawals.manualTransferInfo?.accountNumber).toBe(
        '01234568899',
      );

      const billFile = new File(['png-bytes'], 'bill.png', { type: 'image/png' });
      await store.dispatch(
        confirmAdminManualWithdrawalTransfer({
          id: 'wd-701',
          file: billFile,
          expectedVersion: 1,
        }),
      );

      const wdState = store.getState().adminBilling.withdrawals;
      expect({
        status: wdState.items[0]?.status,
        payoutMethod: wdState.items[0]?.payoutMethod,
        billImageUrl: wdState.items[0]?.billImageUrl,
        manualInfo: wdState.manualTransferInfo,
      }).toStrictEqual({
        status: 'PAID',
        payoutMethod: 'MANUAL',
        billImageUrl: 'https://res.cloudinary.com/demo/image/upload/v1765000000/bill.png',
        manualInfo: null,
      });

      store.dispatch(clearAdminManualTransferInfo());
      expect(store.getState().adminBilling.withdrawals.manualTransferInfoStatus).toBe('idle');
    });
  });
});
