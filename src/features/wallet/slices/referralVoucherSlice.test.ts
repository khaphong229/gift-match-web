import { afterEach, describe, expect, it, vi } from 'vitest';
import { setUser } from '@/features/auth/slices/authSlice';
import { referralVoucherService } from '@/features/wallet/services/referralVoucherService';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  PublicVoucherItemDto,
  RedeemVoucherResponseDto,
  UserOwnedVoucherItemDto,
} from '@/features/wallet/types/referralVoucher.types';
import {
  resolveReferralErrorCode,
  resolveVoucherErrorCode,
} from '@/features/wallet/types/referralVoucher.types';
import type { WalletResponseDto } from '@/features/wallet/types/wallet.types';
import { makeStore } from '@/stores/store';
import {
  backToVoucherList,
  clearReferralFeedback,
  clearVoucherFeedback,
  executeRedeemVoucher,
  fetchMyVouchers,
  fetchPublicVouchers,
  fetchRevealedVoucherCode,
  openCatalogVoucherDetail,
  openOwnedVoucherDetail,
  referralVoucherReducer,
  resetReferralVoucherState,
  setCatalogFilters,
  setMyVouchersFilters,
  setReferralHistoryFilters,
  setReferralScreen,
  setVoucherTab,
  submitReferralCode,
} from './referralVoucherSlice';

const sampleWallet: WalletResponseDto = {
  userId: 42,
  coinBalance: 1000,
  availableCoin: 1000,
  lockedCoin: 0,
  totalCoin: 1000,
  currentStreak: 3,
  lastCheckinDate: '2026-11-14',
  todayCheckedIn: true,
  todaySpinsLeft: 1,
  ledgers: [],
  deadLetterQueueCount: 0,
};

const sampleCatalogItem: PublicVoucherItemDto = {
  id: 'vou-1',
  voucherId: 'vou-1',
  codePrefix: 'GM30',
  title: 'Giảm 30K đơn từ 150K',
  description: 'Ưu đãi dành riêng cho hội viên Ví Xu',
  sourceType: 'INTERNAL',
  partnerName: 'GiftMatch',
  costCoin: 300,
  availableQuantity: 5,
  totalQuantity: 100,
  maxPerUser: 2,
  validFrom: '2026-11-01T00:00:00.000Z',
  validUntil: '2026-12-31T23:59:59.000Z',
  benefit: 'Giảm ngay 30.000đ',
  conditions: 'Áp dụng cho mọi sản phẩm quà tặng',
  status: 'ACTIVE',
  inStock: true,
  isRedeemable: true,
  myRedeemedCount: 0,
  remainingQuotaForMe: 2,
};

const sampleRedeemResponse: RedeemVoucherResponseDto = {
  id: 'uv-101',
  userVoucherId: 'uv-101',
  redemptionId: 'red-101',
  voucherId: 'vou-1',
  voucherCodeId: 'vc-101',
  userId: 42,
  codePrefix: 'GM30',
  title: 'Giảm 30K đơn từ 150K',
  costCoinPaid: 300,
  debitLedgerId: 902,
  maskedCode: 'GM30-••••-AB',
  code: null,
  codeRevealed: false,
  benefit: 'Giảm ngay 30.000đ',
  conditions: 'Áp dụng cho mọi sản phẩm quà tặng',
  validFrom: '2026-11-01T00:00:00.000Z',
  validUntil: '2026-12-31T23:59:59.000Z',
  status: 'ISSUED',
  channel: 'WEB',
  issuedAt: '2026-11-14T11:00:00.000Z',
  redeemedAt: null,
  idempotentReplay: false,
  walletBalance: {
    availableCoin: 700,
    lockedCoin: 0,
    totalCoin: 700,
  },
  remainingAvailableQuantity: 4,
  userRedeemedCountForVoucher: 1,
  remainingUserQuota: 1,
};

describe('referral and voucher error code resolvers', () => {
  it('maps referral domain errors from BillingApiErrorInfo', () => {
    expect(
      resolveReferralErrorCode({
        status: 404,
        errorCode: 'REFERRAL_CODE_NOT_FOUND',
        message: 'Not found',
      }),
    ).toBe('REFERRAL_CODE_NOT_FOUND');

    expect(
      resolveReferralErrorCode({
        status: 422,
        errorCode: 'SELF_REFERRAL_FORBIDDEN',
        message: 'Cannot refer yourself',
      }),
    ).toBe('SELF_REFERRAL_FORBIDDEN');

    expect(
      resolveReferralErrorCode({
        status: 422,
        errorCode: 'REFERRAL_LOOP_DETECTED',
        message: 'Circular referral detected',
      }),
    ).toBe('REFERRAL_LOOP_DETECTED');
  });

  it('maps voucher redemption domain errors from BillingApiErrorInfo', () => {
    expect(
      resolveVoucherErrorCode({
        status: 400,
        errorCode: 'INSUFFICIENT_COIN_BALANCE',
        message: 'Insufficient balance',
      }),
    ).toBe('INSUFFICIENT_COIN_BALANCE');

    expect(
      resolveVoucherErrorCode({
        status: 409,
        errorCode: 'VOUCHER_USER_QUOTA_EXCEEDED',
        message: 'Quota exceeded',
      }),
    ).toBe('VOUCHER_USER_QUOTA_EXCEEDED');
  });
});

describe('referralVoucher Redux slice', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('navigation and filter reducers', () => {
    it('switches referral screen and resets history page when status changes', () => {
      let state = referralVoucherReducer(undefined, setReferralScreen('history'));
      expect(state.referralScreen).toBe('history');

      state = referralVoucherReducer(state, setReferralHistoryFilters({ page: 3 }));
      expect(state.referralHistoryFilters.page).toBe(3);

      state = referralVoucherReducer(state, setReferralHistoryFilters({ status: 'REWARDED' }));
      expect(state.referralHistoryFilters.page).toBe(1);
      expect(state.referralHistoryFilters.status).toBe('REWARDED');
    });

    it('transitions inline voucher steps with backToVoucherList', () => {
      let state = referralVoucherReducer(undefined, openCatalogVoucherDetail('vou-1'));
      expect(state.voucherStep).toStrictEqual({ mode: 'catalog-detail', voucherId: 'vou-1' });

      state = referralVoucherReducer(state, backToVoucherList());
      expect(state.voucherStep).toStrictEqual({ mode: 'list' });

      state = referralVoucherReducer(state, setVoucherTab('my-vouchers'));
      state = referralVoucherReducer(state, openOwnedVoucherDetail('uv-101'));
      expect(state.voucherStep).toStrictEqual({ mode: 'owned-detail', userVoucherId: 'uv-101' });
    });

    it('resets catalog and owned pages on filter change and resets slice state', () => {
      let state = referralVoucherReducer(undefined, setCatalogFilters({ page: 2 }));
      state = referralVoucherReducer(state, setCatalogFilters({ sourceType: 'THIRD_PARTY' }));
      expect(state.catalogFilters.page).toBe(1);

      state = referralVoucherReducer(state, setMyVouchersFilters({ page: 2 }));
      state = referralVoucherReducer(state, setMyVouchersFilters({ status: 'ISSUED' }));
      expect(state.myVouchersFilters.page).toBe(1);

      state = referralVoucherReducer(state, setMyVouchersFilters({ page: 3 }));
      state = referralVoucherReducer(state, setMyVouchersFilters({ channel: 'LUCKY_SPIN' }));
      expect(state.myVouchersFilters.page).toBe(1);
      expect(state.myVouchersFilters.channel).toBe('LUCKY_SPIN');

      state = referralVoucherReducer(state, clearReferralFeedback());
      state = referralVoucherReducer(state, clearVoucherFeedback());
      state = referralVoucherReducer(state, resetReferralVoucherState());
      expect(state.voucherTab).toBe('catalog');
    });
  });

  describe('voucher redemption and code reveal synchronization', () => {
    it('syncs availableCoin into walletSlice and authSlice and updates catalog stock upon redeem', async () => {
      vi.spyOn(referralVoucherService, 'redeemVoucher').mockResolvedValueOnce(sampleRedeemResponse);

      const store = makeStore();
      store.dispatch(
        setUser({
          id: '42',
          email: 'phuc@example.com',
          name: 'Phuc',
          initials: 'PH',
          coinBalance: 1000,
          tier: 'FREE',
          notificationsCount: 0,
        }),
      );
      store.dispatch({
        type: fetchWalletOverview.fulfilled.type,
        payload: sampleWallet,
      });
      store.dispatch({
        type: fetchPublicVouchers.fulfilled.type,
        payload: {
          items: [sampleCatalogItem],
          meta: { page: 1, limit: 8, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
        },
      });

      await store.dispatch(executeRedeemVoucher({ voucherId: 'vou-1' }));

      const nextState = store.getState();
      expect(nextState.wallet.wallet?.availableCoin).toBe(700);
      expect(nextState.auth.user?.coinBalance).toBe(700);
      expect(nextState.referralVoucher.catalogItems[0]?.availableQuantity).toBe(4);
      expect(nextState.referralVoucher.catalogItems[0]?.remainingQuotaForMe).toBe(1);
      expect(nextState.referralVoucher.myVoucherItems[0]?.maskedCode).toBe('GM30-••••-AB');
    });

    it('reveals real code only for the requested owned voucher and preserves masked codes for others', async () => {
      const otherOwned: UserOwnedVoucherItemDto = {
        ...sampleRedeemResponse,
        id: 'uv-202',
        userVoucherId: 'uv-202',
        maskedCode: 'GM30-••••-ZZ',
        code: null,
        codeRevealed: false,
      };

      const store = makeStore();
      store.dispatch({
        type: fetchMyVouchers.fulfilled.type,
        payload: {
          userId: 42,
          items: [sampleRedeemResponse, otherOwned],
          meta: { page: 1, limit: 8, total: 2, totalPages: 1, hasNext: false, hasPrev: false },
        },
      });

      vi.spyOn(referralVoucherService, 'revealOwnedVoucherCode').mockResolvedValueOnce({
        voucherId: 'vou-1',
        userVoucherId: 'uv-101',
        code: 'GM30-REAL-9999',
        maskedCode: 'GM30-••••-AB',
        codeRevealed: true,
      });

      await store.dispatch(
        fetchRevealedVoucherCode({ voucherId: 'vou-1', userVoucherId: 'uv-101' }),
      );

      const items = store.getState().referralVoucher.myVoucherItems;
      expect(items[0]?.codeRevealed).toBeTruthy();
      expect(items[0]?.code).toBe('GM30-REAL-9999');
      expect(items[1]?.codeRevealed).toBeFalsy();
      expect(items[1]?.code).toBeNull();
    });

    it('records domain errorCode when applying an invalid referral code fails', () => {
      const store = makeStore();
      store.dispatch(
        submitReferralCode.rejected(null, 'req-apply', 'SELF1234', {
          status: 409,
          errorCode: 'REFERRAL_ALREADY_APPLIED',
          message: 'Already applied',
        }),
      );

      expect(store.getState().referralVoucher.applyErrorCode).toBe('REFERRAL_ALREADY_APPLIED');
    });
  });
});
