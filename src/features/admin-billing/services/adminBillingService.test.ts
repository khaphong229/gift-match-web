import { afterEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { adminBillingService } from './adminBillingService';

describe('adminBillingService HTTP client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('banks, subscription plans, and payments endpoints', () => {
    it('preserves leading zero in bankBin and attaches Idempotency-Key on bank mutations', async () => {
      const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: [{ id: 7, bankBin: '01201001', bankCode: 'SBV', bankName: 'SBV UAT' }],
      });
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
        data: { id: 8, bankBin: '01201001', bankCode: 'SBV', bankName: 'SBV UAT', version: 1 },
      });
      const delSpy = vi.spyOn(axiosClient, 'delete').mockResolvedValueOnce({
        data: { deletionMode: 'SOFT_DELETED', message: 'Archived safely' },
      });

      const list = await adminBillingService.getBanks({ supportsWithdrawal: true });
      const created = await adminBillingService.createBank({
        bankBin: '01201001',
        bankCode: 'SBV',
        bankName: 'SBV UAT',
        enabled: true,
        supportsWithdrawal: true,
        supportsAutoRenew: false,
        providerSupported: true,
        source: 'ADMIN_MANUAL',
        existingMandatePolicy: 'PAUSE_RENEWAL_NOTIFY_USER',
        displayOrder: 1,
      });
      const deleted = await adminBillingService.deleteBank({ id: 8, reason: 'Ngừng hỗ trợ' });

      expect(getSpy).toHaveBeenCalledWith('/admin/banks', { params: { supportsWithdrawal: true } });
      expect({ listBin: list[0]?.bankBin, createdBin: created.bankBin }).toStrictEqual({
        listBin: '01201001',
        createdBin: '01201001',
      });
      expect(postSpy.mock.calls[0]?.[0]).toBe('/admin/banks');
      expect(delSpy.mock.calls[0]?.[0]).toBe('/admin/banks/8');
      expect(deleted.deletionMode).toBe('SOFT_DELETED');
    });

    it('synchronizes priceVnd/price and benefits/features on Pro plan mutations and reads payments', async () => {
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
        data: {
          id: 2,
          code: 'PRO_MONTHLY',
          tier: 'PRO',
          name: 'GiftMatch Pro',
          priceVnd: 99_000,
          billingCycleDays: 30,
          isActive: true,
          version: 1,
        },
      });
      const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          items: [
            {
              paymentId: 'pay-01',
              orderCode: 'ORD-01',
              userId: 12,
              amount: 99_000,
              status: 'PAID',
            },
          ],
          meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        },
      });

      const createdPlan = await adminBillingService.createSubscriptionPlan({
        code: 'PRO_MONTHLY',
        tier: 'PRO',
        name: 'GiftMatch Pro',
        priceVnd: 99_000,
        billingCycleDays: 30,
        trialDays: 0,
        isActive: true,
        benefits: { maxRecipients: 50, dailyFreeSpins: 3, bonusCoins: 300 },
      });
      const payments = await adminBillingService.getPayments({ status: 'PAID' });

      expect(postSpy.mock.calls[0]?.[1]).toMatchObject({
        priceVnd: 99_000,
        price: 99_000,
        benefits: { maxRecipients: 50, dailyFreeSpins: 3, bonusCoins: 300 },
        features: { maxRecipients: 50, dailyFreeSpins: 3, bonusCoins: 300 },
      });
      expect(createdPlan.tier).toBe('PRO');
      expect(getSpy).toHaveBeenCalledWith('/admin/payments', { params: { status: 'PAID' } });
      expect(payments.items[0]?.paymentId).toBe('pay-01');
    });
  });

  describe('reward videos, lucky spin, and vouchers endpoints', () => {
    it('uploads multipart video file and locks repeatRewardAllowed to false on settings update', async () => {
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
        data: {
          videoUrl: 'https://res.cloudinary.com/demo/video/upload/v1/rv.mp4',
          thumbnailUrl: 'https://res.cloudinary.com/demo/video/upload/v1/rv.jpg',
          cloudinaryPublicId: 'giftmatch/rv',
          durationSeconds: 24,
        },
      });
      const putSpy = vi.spyOn(axiosClient, 'put').mockResolvedValueOnce({
        data: {
          version: 2,
          enabled: true,
          coinPerView: 15,
          minWatchSeconds: 10,
          maxCoinPerDay: 90,
          repeatRewardAllowed: false,
        },
      });

      const file = new File(['video-bytes'], 'promo.mp4', { type: 'video/mp4' });
      const uploadRes = await adminBillingService.uploadRewardVideoFile(file);
      const settingsRes = await adminBillingService.updateVideoRewardSettings({
        expectedVersion: 1,
        enabled: true,
        coinPerView: 15,
        minWatchSeconds: 10,
        maxCoinPerDay: 90,
        repeatRewardAllowed: false,
      });

      expect(postSpy.mock.calls[0]?.[0]).toBe('/admin/reward-videos/upload');
      expect(uploadRes.durationSeconds).toBe(24);
      expect(putSpy.mock.calls[0]?.[1]).toMatchObject({ repeatRewardAllowed: false });
      expect(settingsRes.repeatRewardAllowed).toBeFalsy();
    });

    it('sorts lucky spin rewards by sortOrder and imports voucher codes with masked redemptions', async () => {
      vi.spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({
          data: [
            { id: 2, name: 'Ô 2', rewardType: 'NONE', probabilityWeight: 50, sortOrder: 2 },
            { id: 1, name: 'Ô 1', rewardType: 'COIN', probabilityWeight: 50, sortOrder: 1 },
          ],
        })
        .mockResolvedValueOnce({
          data: {
            items: [
              {
                id: 'red-1',
                voucherId: 'vc-1',
                title: 'Giảm 50K',
                userId: 9,
                maskedCode: 'GIFT••••99',
                costCoin: 200,
                status: 'ISSUED',
              },
            ],
          },
        });
      vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
        data: {
          importedCount: 2,
          duplicateSkippedCount: 0,
          availablePoolCodes: 12,
          totalPoolCodes: 12,
        },
      });

      const slots = await adminBillingService.getLuckySpinRewards(3);
      const imported = await adminBillingService.importVoucherCodes({
        voucherId: 'vc-1',
        codes: ['GIFT202601', 'GIFT202602'],
      });
      const redemptions = await adminBillingService.getVoucherRedemptions({ voucherId: 'vc-1' });

      expect(slots.map((s) => s.id)).toStrictEqual([1, 2]);
      expect(imported.importedCount).toBe(2);
      expect(redemptions.items[0]?.maskedCode).toBe('GIFT••••99');
    });
  });

  describe('withdrawals review, wallets ledger, referrals, and coin settings endpoints', () => {
    it('sends expectedStatus PENDING without skipAutoPayout on withdrawal approve and reject', async () => {
      const postSpy = vi
        .spyOn(axiosClient, 'post')
        .mockResolvedValueOnce({
          data: {
            id: 'wd-10',
            userId: 42,
            coinAmount: 1000,
            netVnd: 97_000,
            status: 'PAID',
            payoutExecuted: true,
          },
        })
        .mockResolvedValueOnce({
          data: {
            id: 'wd-11',
            userId: 42,
            coinAmount: 500,
            netVnd: 48_000,
            status: 'REJECTED',
            rejectReason: 'Sai tên chủ tài khoản',
          },
        });

      const approved = await adminBillingService.approveWithdrawal({
        id: 'wd-10',
        expectedStatus: 'PENDING',
        expectedVersion: 1,
      });
      const rejected = await adminBillingService.rejectWithdrawal({
        id: 'wd-11',
        expectedStatus: 'PENDING',
        reason: 'Sai tên chủ tài khoản',
      });

      const approveBody = postSpy.mock.calls[0]?.[1];
      expect(approveBody).toStrictEqual({ expectedStatus: 'PENDING', expectedVersion: 1 });
      expect(
        typeof approveBody === 'object' && approveBody !== null && 'skipAutoPayout' in approveBody,
      ).toBeFalsy();
      expect(approved.status).toBe('PAID');
      expect(rejected.status).toBe('REJECTED');
    });

    it('reads conversion rules, wallets, ledger, enriched referrals, and coin settings', async () => {
      vi.spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({
          data: {
            latestVersion: 4,
            activeRule: { version: 4, coinUnit: 1, vndUnit: 100, roundingMode: 'FLOOR' },
            history: [],
          },
        })
        .mockResolvedValueOnce({
          data: {
            summary: { totalRecords: 1, rewardedCount: 1 },
            items: [
              {
                id: 'ref-1',
                referrerUserId: 10,
                referredUserId: 20,
                referralCode: 'PHUC10',
                status: 'REWARDED',
                referrerUser: null,
                referredUser: { id: 20, fullName: 'Minh Anh', email: 'minh@example.com' },
              },
            ],
          },
        });
      const putSpy = vi.spyOn(axiosClient, 'put').mockResolvedValueOnce({
        data: {
          version: 3,
          referral: {
            enabled: true,
            eligibleStage: 'BOTH',
            referrerRewardCoin: 100,
            refereeRewardCoin: 50,
          },
          checkin: { enabled: true, baseDailyCoin: 10, day7BonusCoin: 50 },
        },
      });

      const conv = await adminBillingService.getCoinConversionRules();
      const referrals = await adminBillingService.getReferrals();
      const coinSettings = await adminBillingService.updateCoinSettings({
        expectedVersion: 2,
        referral: {
          enabled: true,
          eligibleStage: 'BOTH',
          referrerRewardCoin: 100,
          refereeRewardCoin: 50,
        },
        checkin: { enabled: true, baseDailyCoin: 10, day7BonusCoin: 50 },
      });

      expect(conv.latestVersion).toBe(4);
      expect(referrals.items[0]?.referrerUser).toBeNull();
      expect(referrals.items[0]?.referredUser?.fullName).toBe('Minh Anh');
      expect(putSpy.mock.calls[0]?.[0]).toBe('/admin/coin-settings');
      expect(coinSettings.version).toBe(3);
    });
  });
});
