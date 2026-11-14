import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  ApplyReferralResponseDto,
  MyReferralOverviewResponseDto,
  MyVouchersResponseDto,
  PublicVouchersResponseDto,
  RedeemVoucherResponseDto,
  ReferralHistoryResponseDto,
} from '@/features/wallet/types/referralVoucher.types';
import { axiosClient } from '@/libs/AxiosClient';
import { referralVoucherService } from './referralVoucherService';

const mockReferralOverview: MyReferralOverviewResponseDto = {
  userId: 18,
  referralCode: 'GIGI_PHUC18',
  isActive: true,
  appliedReferralCode: null,
  appliedByReferrerUserId: null,
  totalInvitedCount: 4,
  rewardedInvitedCount: 3,
  pendingInvitedCount: 1,
  totalCoinsEarnedFromReferrals: 150,
  policy: {
    configVersion: 2,
    enabled: true,
    policyBlocked: false,
    eligibleStage: 'FIRST_QUALIFIED_ACTION',
    referrerRewardCoin: 50,
    refereeRewardCoin: 50,
  },
};

const mockApplyResponse: ApplyReferralResponseDto = {
  recordId: 701,
  referredUserId: 18,
  referrerUserId: 9,
  referralCode: 'MINH2026',
  rewardStage: 'APPLIED',
  status: 'PENDING_ELIGIBILITY',
  coinsGrantedNow: 0,
  message: 'Applied referral code',
  createdAt: '2026-11-14T10:00:00.000Z',
};

const mockRedeemResponse: RedeemVoucherResponseDto = {
  id: 'uv-1',
  userVoucherId: 'uv-1',
  redemptionId: 'red-1',
  voucherId: 'vou-100',
  voucherCodeId: 'vc-1',
  userId: 18,
  codePrefix: 'GM50',
  title: 'Giảm 50K đơn quà tặng',
  costCoinPaid: 200,
  debitLedgerId: 881,
  maskedCode: 'GM50-••••-99',
  code: null,
  codeRevealed: false,
  benefit: 'Giảm trực tiếp 50.000đ',
  conditions: 'Áp dụng đơn từ 299.000đ',
  validFrom: '2026-11-01T00:00:00.000Z',
  validUntil: '2026-12-31T23:59:59.000Z',
  status: 'ISSUED',
  channel: 'WEB',
  issuedAt: '2026-11-14T10:05:00.000Z',
  redeemedAt: null,
  idempotentReplay: false,
  walletBalance: {
    availableCoin: 800,
    lockedCoin: 0,
    totalCoin: 800,
  },
  remainingAvailableQuantity: 19,
  userRedeemedCountForVoucher: 1,
  remainingUserQuota: 1,
};

describe('referralVoucher HTTP service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('referral endpoints', () => {
    it('fetches referral overview from GET /referrals/me', async () => {
      const spy = vi
        .spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({ data: mockReferralOverview });

      const result = await referralVoucherService.getMyReferralOverview();

      expect(spy).toHaveBeenCalledWith('/referrals/me');
      expect(result.referralCode).toBe('GIGI_PHUC18');
    });

    it('sends strictly whitelisted referralCode body on POST /referrals/apply', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockApplyResponse });

      const result = await referralVoucherService.applyReferralCode('  MINH2026  ');

      expect(spy).toHaveBeenCalledWith('/referrals/apply', {
        referralCode: 'MINH2026',
      });
      expect(result.status).toBe('PENDING_ELIGIBILITY');
    });

    it('passes pagination and status filter on GET /referrals/history', async () => {
      const mockHistory: ReferralHistoryResponseDto = {
        items: [],
        meta: {
          page: 2,
          limit: 10,
          total: 12,
          totalPages: 2,
          hasNext: false,
          hasPrev: true,
        },
      };
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockHistory });

      const result = await referralVoucherService.getReferralHistory({
        page: 2,
        limit: 10,
        status: 'REWARDED',
      });

      expect(spy).toHaveBeenCalledWith('/referrals/history', {
        params: {
          page: 2,
          limit: 10,
          status: 'REWARDED',
        },
      });
      expect(result.meta.page).toBe(2);
    });
  });

  describe('voucher endpoints', () => {
    it('passes search, partner source, maxCostCoin, and stock filters on GET /vouchers', async () => {
      const mockCatalog: PublicVouchersResponseDto = {
        items: [],
        meta: { page: 1, limit: 8, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
      };
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockCatalog });

      await referralVoucherService.getPublicVouchers({
        page: 1,
        limit: 8,
        sourceType: 'THIRD_PARTY',
        maxCostCoin: 500,
        search: '  Highlands  ',
        includeOutOfStock: true,
      });

      expect(spy).toHaveBeenCalledWith('/vouchers', {
        params: {
          page: 1,
          limit: 8,
          sourceType: 'THIRD_PARTY',
          maxCostCoin: 500,
          search: 'Highlands',
          includeOutOfStock: true,
        },
      });
    });

    it('omits revealCode by default on GET /vouchers/me to keep codes masked', async () => {
      const mockOwned: MyVouchersResponseDto = {
        userId: 18,
        items: [],
        meta: { page: 1, limit: 8, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
      };
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockOwned });

      await referralVoucherService.getMyVouchers({
        page: 1,
        status: 'ISSUED',
      });

      expect(spy).toHaveBeenCalledWith('/vouchers/me', {
        params: {
          page: 1,
          limit: 8,
          status: 'ISSUED',
        },
      });
    });

    it('reveals real voucher code via GET /vouchers/:voucherId with userVoucherId and revealCode=true', async () => {
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          voucherId: 'vou-100',
          userVoucher: {
            userVoucherId: 'uv-1',
            maskedCode: 'GM50-••••-99',
            code: 'GM50-REAL-8899',
            codeRevealed: true,
          },
        },
      });

      const revealed = await referralVoucherService.revealOwnedVoucherCode({
        voucherId: 'vou-100',
        userVoucherId: 'uv-1',
      });

      expect(spy).toHaveBeenCalledWith('/vouchers/vou-100', {
        params: {
          userVoucherId: 'uv-1',
          revealCode: true,
        },
      });
      expect(revealed.code).toBe('GM50-REAL-8899');
      expect(revealed.codeRevealed).toBeTruthy();
    });

    it('attaches Idempotency-Key header and body on POST /vouchers/:id/redeem', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: mockRedeemResponse });

      const result = await referralVoucherService.redeemVoucher({
        voucherId: 'vou-100',
        idempotencyKey: 'voucher-key-777',
      });

      expect(spy).toHaveBeenCalledWith(
        '/vouchers/vou-100/redeem',
        { idempotencyKey: 'voucher-key-777' },
        {
          headers: {
            'Idempotency-Key': 'voucher-key-777',
          },
        },
      );
      expect(result.walletBalance.availableCoin).toBe(800);
    });
  });
});
