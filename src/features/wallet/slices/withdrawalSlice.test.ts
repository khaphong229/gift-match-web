import { afterEach, describe, expect, it, vi } from 'vitest';
import { setUser } from '@/features/auth/slices/authSlice';
import { withdrawalService } from '@/features/wallet/services/withdrawalService';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type { WalletResponseDto } from '@/features/wallet/types/wallet.types';
import type {
  BankAccountItemDto,
  ConversionQuoteResponseDto,
  ConversionRateResponseDto,
  WithdrawalItemDto,
} from '@/features/wallet/types/withdrawal.types';
import {
  applyConversionRounding,
  estimateConversionBreakdown,
  resolveWithdrawalErrorCode,
} from '@/features/wallet/types/withdrawal.types';
import { ApiError } from '@/libs/AxiosClient';
import { makeStore } from '@/stores/store';
import { POPULAR_VIETNAM_BANKS } from '@/validations/WithdrawalValidation';
import {
  addBankAccount,
  clearWithdrawalFeedback,
  fetchBankAccounts,
  fetchConversionRate,
  fetchSupportedUserBanks,
  fetchWithdrawalDetail,
  fetchWithdrawals,
  navigateWithdrawalBack,
  openAddBankStep,
  openWithdrawalTimelineStep,
  removeBankAccount,
  requestConversionQuote,
  resetWithdrawalState,
  selectBankAccountForWithdrawal,
  setCoinAmountDraft,
  setIncludeDisabledBanks,
  setWithdrawalHistoryFilters,
  setWithdrawalTab,
  submitWithdrawal,
  verifyBankAccount,
  withdrawalReducer,
} from './withdrawalSlice';

const sampleWallet: WalletResponseDto = {
  userId: 42,
  coinBalance: 2500,
  availableCoin: 2500,
  lockedCoin: 0,
  totalCoin: 2500,
  currentStreak: 4,
  lastCheckinDate: '2026-11-14',
  todayCheckedIn: true,
  todaySpinsLeft: 1,
  ledgers: [],
  deadLetterQueueCount: 0,
};

const sampleRate: ConversionRateResponseDto = {
  userId: 42,
  version: 2,
  rateVersion: 2,
  effectiveAt: '2026-11-01T00:00:00.000Z',
  expiresAt: null,
  enabled: true,
  coinUnit: 1,
  vndUnit: 100,
  roundingMode: 'HALF_UP',
  minCoinAmount: 500,
  maxCoinAmount: 20_000,
  feeType: 'FLAT_PLUS_BPS',
  flatFeeVnd: 2000,
  feeBps: 150,
  minNetVnd: 40_000,
  quoteTtlSeconds: 180,
  withdrawablePolicyEnabled: true,
  allowedWithdrawableSources: ['DAILY_CHECKIN', 'REFERRAL'],
  nonCashoutPromoSources: ['WELCOME_PROMO'],
  availableCoin: 2500,
  lockedCoin: 0,
  totalCoin: 2500,
  withdrawableCoinBalance: 2000,
  withdrawalEligible: true,
  withdrawalBlockedReason: null,
  rule: {
    version: 2,
    coinUnit: 1,
    vndUnit: 100,
    roundingMode: 'HALF_UP',
    minCoinAmount: 500,
    maxCoinAmount: 20_000,
    feeType: 'FLAT_PLUS_BPS',
    flatFeeVnd: 2000,
    feeBps: 150,
    minNetVnd: 40_000,
    quoteTtlSeconds: 180,
    effectiveAt: '2026-11-01T00:00:00.000Z',
    expiresAt: null,
  },
};

const sampleQuote: ConversionQuoteResponseDto = {
  quoteId: 'qt-101',
  ownerUserId: 42,
  userId: 42,
  coinAmount: 1000,
  grossVnd: 100_000,
  feeVnd: 3500,
  netVnd: 96_500,
  coinUnit: 1,
  vndUnit: 100,
  roundingMode: 'HALF_UP',
  rateVersion: 2,
  version: 2,
  ruleEffectiveAt: '2026-11-01T00:00:00.000Z',
  expiresAt: '2026-11-14T11:05:00.000Z',
  status: 'ACTIVE',
  coinLocked: false,
  lockedCoinDelta: 0,
  withdrawablePolicyEnabled: true,
  withdrawableCoinBalance: 2000,
  withdrawalEligible: true,
  withdrawalBlockedReason: null,
  ruleSnapshot: null,
  idempotentReplay: false,
  createdAt: '2026-11-14T11:02:00.000Z',
};

const sampleBank: BankAccountItemDto = {
  id: 'bank-1',
  userId: 42,
  bankBIN: '01203001',
  bankBin: '01203001',
  bankName: 'Ngân hàng UAT',
  accountName: 'NGUYEN VAN PHUC',
  maskedAccount: '•••• •••• 1234',
  last4: '1234',
  accountLast4: '1234',
  isVerified: true,
  verificationStatus: 'VERIFIED',
  verifiedAt: '2026-11-12T08:00:00.000Z',
  status: 'ACTIVE',
  disabledAt: null,
  createdAt: '2026-11-12T08:00:00.000Z',
  updatedAt: '2026-11-12T08:00:00.000Z',
};

const sampleCreatedWithdrawal: WithdrawalItemDto = {
  id: 'wd-901',
  withdrawalId: 'wd-901',
  userId: 42,
  quoteId: 'qt-101',
  bankAccountId: 'bank-1',
  reservationId: 'res-901',
  coinAmount: 1000,
  rateVersion: 2,
  coinUnit: 1,
  vndUnit: 100,
  grossVnd: 100_000,
  feeVnd: 3500,
  netVnd: 96_500,
  status: 'PENDING',
  coinLocked: true,
  lockedCoinDelta: 1000,
  walletBalance: {
    availableCoin: 1500,
    lockedCoin: 1000,
    totalCoin: 2500,
  },
  bankAccountSnapshot: {
    id: 'bank-1',
    bankBin: '01203001',
    bankName: 'Ngân hàng UAT',
    accountName: 'NGUYEN VAN PHUC',
    maskedAccount: '•••• •••• 1234',
  },
  timeline: [
    {
      status: 'PENDING',
      action: 'SUBMITTED',
      note: 'Đã tiếp nhận đơn rút và khóa 1.000 Gift Coin',
      at: '2026-11-14T11:03:00.000Z',
    },
  ],
  rejectReason: null,
  reviewedAt: null,
  completedAt: null,
  pendingExpireAt: '2026-11-15T11:03:00.000Z',
  payoutExecuted: false,
  idempotentReplay: false,
  createdAt: '2026-11-14T11:03:00.000Z',
  updatedAt: '2026-11-14T11:03:00.000Z',
};

describe('conversion preview math and withdrawal error resolvers', () => {
  it('calculates rounding modes and FLAT_PLUS_BPS conversion preview accurately', () => {
    expect(applyConversionRounding(100.2, 'CEIL')).toBe(101);
    expect(applyConversionRounding(100.5, 'HALF_UP')).toBe(101);
    expect(applyConversionRounding(100.9, 'FLOOR')).toBe(100);
    expect(estimateConversionBreakdown(1000, sampleRate)).toStrictEqual({
      grossVnd: 100_000,
      feeVnd: 3500,
      netVnd: 96_500,
    });
  });

  it('maps domain error codes from BillingApiErrorInfo payloads', () => {
    expect(
      resolveWithdrawalErrorCode({
        status: 409,
        errorCode: 'CONVERSION_QUOTE_OUTDATED',
        message: 'Quote expired',
      }),
    ).toBe('CONVERSION_QUOTE_OUTDATED');

    expect(
      resolveWithdrawalErrorCode({
        status: 422,
        errorCode: 'CONVERSION_NET_AMOUNT_BELOW_MIN',
        message: 'Net VND too low',
      }),
    ).toBe('CONVERSION_NET_AMOUNT_BELOW_MIN');

    expect(
      resolveWithdrawalErrorCode({
        status: 400,
        errorCode: 'INSUFFICIENT_WITHDRAWABLE_COIN',
        message: 'Not enough withdrawable coins',
      }),
    ).toBe('INSUFFICIENT_WITHDRAWABLE_COIN');

    expect(
      resolveWithdrawalErrorCode({
        status: 403,
        errorCode: 'DAILY_WITHDRAWAL_QUOTA_EXCEEDED',
        message: 'Daily limit reached',
      }),
    ).toBe('DAILY_WITHDRAWAL_QUOTA_EXCEEDED');

    expect(
      resolveWithdrawalErrorCode({
        status: 422,
        errorCode: 'UNSUPPORTED_USER_BANK_BIN',
        message: 'Bank BIN is not enabled for user cashout',
      }),
    ).toBe('UNSUPPORTED_USER_BANK_BIN');
  });
});

describe('withdrawal Redux slice', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('multi-step navigation and filter reducers', () => {
    it('navigates between quote-confirm and bank-add while preserving coin draft on back', () => {
      let state = withdrawalReducer(undefined, setCoinAmountDraft('1000'));
      state = withdrawalReducer(state, {
        type: requestConversionQuote.fulfilled.type,
        payload: sampleQuote,
        meta: { arg: { coinAmount: 1000 } },
      });
      expect(state.step).toStrictEqual({ mode: 'quote-confirm' });

      state = withdrawalReducer(state, openAddBankStep('quote-confirm'));
      expect(state.step).toStrictEqual({ mode: 'bank-add', returnTo: 'quote-confirm' });

      state = withdrawalReducer(state, navigateWithdrawalBack());
      expect(state.step).toStrictEqual({ mode: 'quote-confirm' });

      state = withdrawalReducer(state, navigateWithdrawalBack());
      expect(state).toMatchObject({
        step: { mode: 'tabs' },
        activeTab: 'convert',
        coinAmountDraft: '1000',
      });
    });

    it('opens timeline-detail and returns to history tab on navigateWithdrawalBack', () => {
      let state = withdrawalReducer(undefined, openWithdrawalTimelineStep('wd-901'));
      expect(state.step).toStrictEqual({ mode: 'timeline-detail', withdrawalId: 'wd-901' });

      state = withdrawalReducer(state, navigateWithdrawalBack());
      expect(state.activeTab).toBe('history');
      expect(state.step).toStrictEqual({ mode: 'tabs' });
    });

    it('resets history page on status filter change and resets slice state cleanly', () => {
      let state = withdrawalReducer(undefined, setWithdrawalTab('history'));
      state = withdrawalReducer(state, setWithdrawalHistoryFilters({ page: 3 }));
      expect(state.withdrawalFilters.page).toBe(3);

      state = withdrawalReducer(state, setWithdrawalHistoryFilters({ status: 'PAID' }));
      expect(state.withdrawalFilters.page).toBe(1);
      expect(state.withdrawalFilters.status).toBe('PAID');

      state = withdrawalReducer(state, setIncludeDisabledBanks(true));
      expect(state.includeDisabledBanks).toBeTruthy();

      state = withdrawalReducer(state, selectBankAccountForWithdrawal('bank-1'));
      state = withdrawalReducer(state, clearWithdrawalFeedback());
      state = withdrawalReducer(state, resetWithdrawalState());
      expect(state.activeTab).toBe('convert');
    });
  });

  describe('wallet balance synchronization and 409 auto-requote', () => {
    it('syncs availableCoin and lockedCoin into walletSlice and authSlice immediately upon submitWithdrawal', async () => {
      vi.spyOn(withdrawalService, 'getConversionRate').mockResolvedValueOnce(sampleRate);
      vi.spyOn(withdrawalService, 'createWithdrawal').mockResolvedValueOnce(
        sampleCreatedWithdrawal,
      );

      const store = makeStore();
      store.dispatch(
        setUser({
          id: '42',
          email: 'phuc@example.com',
          name: 'Phuc',
          initials: 'PH',
          coinBalance: 2500,
          tier: 'FREE',
          notificationsCount: 0,
        }),
      );
      store.dispatch({
        type: fetchWalletOverview.fulfilled.type,
        payload: sampleWallet,
      });

      await store.dispatch(fetchConversionRate());
      await store.dispatch(
        submitWithdrawal({
          quoteId: 'qt-101',
          bankAccountId: 'bank-1',
          coinAmount: 1000,
        }),
      );

      const nextState = store.getState();
      expect(nextState.wallet.wallet).toMatchObject({
        availableCoin: 1500,
        lockedCoin: 1000,
        totalCoin: 2500,
      });
      expect(nextState.auth.user?.coinBalance).toBe(1500);
      expect(nextState.withdrawal.conversionRate?.withdrawableCoinBalance).toBe(1000);
      expect(nextState.withdrawal.step).toStrictEqual({
        mode: 'timeline-detail',
        withdrawalId: 'wd-901',
        justCreated: true,
      });
    });

    it('automatically fetches a fresh quote when submitWithdrawal rejects with 409 CONVERSION_QUOTE_OUTDATED', async () => {
      const refreshedQuote: ConversionQuoteResponseDto = {
        ...sampleQuote,
        quoteId: 'qt-202-fresh',
        netVnd: 96_000,
      };

      vi.spyOn(withdrawalService, 'createWithdrawal').mockRejectedValueOnce(
        new ApiError('Quote expired', {
          status: 409,
          code: 'CONVERSION_QUOTE_OUTDATED',
          details: { errorCode: 'CONVERSION_QUOTE_OUTDATED', message: 'Quote expired' },
        }),
      );
      const requoteSpy = vi
        .spyOn(withdrawalService, 'createConversionQuote')
        .mockResolvedValueOnce(refreshedQuote);
      vi.spyOn(withdrawalService, 'getConversionRate').mockResolvedValueOnce(sampleRate);

      const store = makeStore();
      store.dispatch({
        type: requestConversionQuote.fulfilled.type,
        payload: sampleQuote,
        meta: { arg: { coinAmount: 1000 } },
      });

      await store.dispatch(
        submitWithdrawal({
          quoteId: 'qt-101',
          bankAccountId: 'bank-1',
          coinAmount: 1000,
        }),
      );

      // Flush background auto-requote promise microtasks
      await vi.waitFor(() => {
        expect(store.getState().withdrawal.activeQuote?.quoteId).toBe('qt-202-fresh');
      });

      expect(requoteSpy).toHaveBeenCalledWith({
        coinAmount: 1000,
        isAutoRefresh: true,
      });
      expect(store.getState().withdrawal.quoteAutoRefreshedCode).toBe('CONVERSION_QUOTE_OUTDATED');
      expect(store.getState().withdrawal.step).toStrictEqual({ mode: 'quote-confirm' });
    });

    it('manages bank account list, creation returnToquote, removal, history, and detail thunks', async () => {
      vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValueOnce({
        userId: 42,
        activeCount: 0,
        maxAllowedActiveAccounts: 3,
        items: [],
      });
      vi.spyOn(withdrawalService, 'createBankAccount').mockResolvedValueOnce(sampleBank);
      vi.spyOn(withdrawalService, 'deleteBankAccount').mockResolvedValueOnce({
        id: 'bank-1',
        status: 'DISABLED',
      });
      vi.spyOn(withdrawalService, 'getWithdrawals').mockResolvedValueOnce({
        items: [sampleCreatedWithdrawal],
        meta: { page: 1, limit: 8, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      });
      vi.spyOn(withdrawalService, 'getWithdrawalDetail').mockResolvedValueOnce(
        sampleCreatedWithdrawal,
      );

      const store = makeStore();
      await store.dispatch(fetchBankAccounts());
      store.dispatch({
        type: requestConversionQuote.fulfilled.type,
        payload: sampleQuote,
        meta: { arg: { coinAmount: 1000 } },
      });
      store.dispatch(openAddBankStep('quote-confirm'));

      await store.dispatch(
        addBankAccount({
          bankBin: '01203001',
          bankName: 'Ngân hàng UAT',
          accountName: 'NGUYEN VAN PHUC',
          accountNumber: '0011221234',
        }),
      );

      expect(store.getState().withdrawal.selectedBankAccountId).toBe('bank-1');
      expect(store.getState().withdrawal.step).toStrictEqual({ mode: 'quote-confirm' });

      await store.dispatch(removeBankAccount({ id: 'bank-1' }));
      expect(store.getState().withdrawal.bankAccounts).toHaveLength(0);

      await store.dispatch(fetchWithdrawals({ page: 1 }));
      await store.dispatch(fetchWithdrawalDetail('wd-901'));
      expect(store.getState().withdrawal.selectedWithdrawalDetail?.withdrawalId).toBe('wd-901');
    });

    it('loads supported user banks and falls back to POPULAR_VIETNAM_BANKS on empty or error', async () => {
      vi.spyOn(withdrawalService, 'getSupportedBanks')
        .mockResolvedValueOnce([
          {
            bankBin: '01201001',
            bankCode: 'SBV',
            bankName: 'Ngân hàng UAT',
            shortName: 'SBV UAT',
            logoUrl: null,
          },
        ])
        .mockRejectedValueOnce(new Error('Gateway timeout'));

      const store = makeStore();
      await store.dispatch(fetchSupportedUserBanks());
      expect(store.getState().withdrawal.supportedBanks[0]?.bankBin).toBe('01201001');

      const fallbackStore = makeStore();
      await fallbackStore.dispatch(fetchSupportedUserBanks());
      expect(fallbackStore.getState().withdrawal.supportedBanks).toHaveLength(
        POPULAR_VIETNAM_BANKS.length,
      );
    });

    it('updates bank account verification status and handles provider unavailable errors on verifyBankAccount', async () => {
      const unverifiedBank: BankAccountItemDto = {
        ...sampleBank,
        isVerified: false,
        verificationStatus: 'UNVERIFIED',
        verifiedAt: null,
      };
      vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValueOnce({
        userId: 42,
        activeCount: 1,
        maxAllowedActiveAccounts: 5,
        items: [unverifiedBank],
      });
      vi.spyOn(withdrawalService, 'verifyBankAccount')
        .mockResolvedValueOnce({
          ...unverifiedBank,
          isVerified: true,
          verificationStatus: 'VERIFIED',
          verifiedAt: '2026-11-19T10:00:00.000Z',
          verified: true,
          verificationProvider: 'VIETQR_NAPAS',
          verificationReasonCode: 'MATCHED',
          verificationMessage: 'Xác minh thành công!',
          checkedAt: '2026-11-19T10:00:00.000Z',
        })
        .mockRejectedValueOnce(
          new ApiError('Provider unavailable', {
            status: 503,
            code: 'BANK_VERIFICATION_PROVIDER_UNAVAILABLE',
            details: {
              errorCode: 'BANK_VERIFICATION_PROVIDER_UNAVAILABLE',
              message: 'Provider unavailable',
            },
          }),
        );

      const store = makeStore();
      await store.dispatch(fetchBankAccounts());
      await store.dispatch(verifyBankAccount({ id: 'bank-1' }));

      expect(store.getState().withdrawal.bankAccounts[0]?.verificationStatus).toBe('VERIFIED');
      expect(store.getState().withdrawal.bankVerifyResult?.verified).toBeTruthy();

      await store.dispatch(verifyBankAccount({ id: 'bank-1' }));
      expect(store.getState().withdrawal.bankMutationErrorCode).toBe(
        'BANK_VERIFICATION_PROVIDER_UNAVAILABLE',
      );
    });

    it('removes permanently deleted bank account from state even when includeDisabledBanks is true', async () => {
      const disabledBank: BankAccountItemDto = {
        ...sampleBank,
        id: 'bank-disabled-1',
        status: 'DISABLED',
        disabledAt: '2026-11-20T10:00:00.000Z',
      };
      vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValueOnce({
        userId: 42,
        activeCount: 0,
        maxAllowedActiveAccounts: 5,
        items: [disabledBank],
      });
      vi.spyOn(withdrawalService, 'deleteBankAccount').mockResolvedValueOnce({
        id: 'bank-disabled-1',
        status: 'DISABLED',
        disabledAt: '2026-11-20T10:00:00.000Z',
        deletionMode: 'HARD_DELETED',
        deleted: true,
      });

      const store = makeStore();
      store.dispatch(setIncludeDisabledBanks(true));
      await store.dispatch(fetchBankAccounts({ includeDisabled: true }));
      expect(store.getState().withdrawal.bankAccounts).toHaveLength(1);

      await store.dispatch(removeBankAccount({ id: 'bank-disabled-1', permanent: true }));
      expect(store.getState().withdrawal.bankAccounts).toHaveLength(0);
    });
  });
});
