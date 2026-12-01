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

    it('normalizes unwrapped array payload and response meta on GET /vouchers', async () => {
      vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: [
          {
            id: 'vou-2027',
            voucherId: 'vou-2027',
            codePrefix: 'GMV',
            title: 'Chào mừng 2027',
            description: null,
            sourceType: 'INTERNAL',
            partnerName: null,
            costCoin: 200,
            availableQuantity: 100,
            totalQuantity: 100,
            maxPerUser: 1,
            validFrom: '2026-11-27T22:38:00.000Z',
            validUntil: '2026-12-27T22:38:00.000Z',
            benefit: { discountType: 'PERCENT', discountValue: 100, maxDiscountVnd: null },
            conditions: { termsText: null, minOrderVnd: null },
            status: 'ACTIVE',
            inStock: true,
            isRedeemable: true,
          },
        ],
        meta: { page: 1, limit: 8, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      });

      const result = await referralVoucherService.getPublicVouchers({
        page: 1,
        limit: 8,
        includeOutOfStock: true,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.title).toBe('Chào mừng 2027');
      expect(result.items[0]?.benefit).toBe('Giảm 100%');
      expect(result.meta.total).toBe(1);
    });

    it('normalizes unwrapped array payload and response meta on GET /vouchers/me and GET /referrals/history', async () => {
      vi.spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({
          data: [mockRedeemResponse],
          meta: { page: 1, limit: 8, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
        })
        .mockResolvedValueOnce({
          data: [
            {
              recordId: 701,
              role: 'REFERRER',
              referrerUserId: 18,
              referredUserId: 19,
              referralCode: 'GIGI_PHUC18',
              rewardStage: 'REGISTERED',
              status: 'REWARDED',
              coinsEarned: 50,
              referrerCoinsRewarded: 50,
              refereeCoinsRewarded: 50,
              configVersion: 1,
              rewardSnapshot: null,
              qualifiedAt: '2026-11-28T00:00:00.000Z',
              rewardedAt: '2026-11-28T00:00:00.000Z',
              createdAt: '2026-11-28T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
        });

      const myVouchers = await referralVoucherService.getMyVouchers({ page: 1, limit: 8 });
      const history = await referralVoucherService.getReferralHistory({ page: 1, limit: 10 });

      expect(myVouchers.items).toHaveLength(1);
      expect(myVouchers.meta.total).toBe(1);
      expect(history.items).toHaveLength(1);
      expect(history.meta.total).toBe(1);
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

    it('passes channel and search filters on GET /vouchers/me and normalizes summary and JSONB terms', async () => {
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          userId: 18,
          items: [
            {
              ...mockRedeemResponse,
              channel: 'LUCKY_SPIN',
              costCoinPaid: 0,
              benefit: { discountType: 'PERCENT', discountValue: 20 },
              conditions: { minOrderVnd: 150_000 },
            },
          ],
          meta: { page: 1, limit: 12, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
          summary: {
            totalAll: 3,
            exchangedCount: 2,
            rewardWonCount: 1,
            usableCount: 3,
            usedCount: 0,
            expiredCount: 0,
          },
        },
      });

      const res = await referralVoucherService.getMyVouchers({
        page: 1,
        limit: 12,
        channel: 'LUCKY_SPIN',
        search: '  Highlands  ',
      });

      expect(spy).toHaveBeenCalledWith('/vouchers/me', {
        params: {
          page: 1,
          limit: 12,
          channel: 'LUCKY_SPIN',
          search: 'Highlands',
        },
      });
      expect(res.summary?.rewardWonCount).toBe(1);
      expect(res.items[0]?.benefit).toBe('Giảm 20%');
      expect(res.items[0]?.conditions).toContain('150.000đ');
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
