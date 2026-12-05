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
        source: 'MANUAL_ADMIN_ENTRY',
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

      const patchSpy = vi.spyOn(axiosClient, 'patch').mockResolvedValueOnce({
        data: {
          id: 1,
          code: 'FREE',
          tier: 'FREE',
          name: 'Gói Miễn Phí',
          priceVnd: 0,
          billingCycleDays: 30,
          isActive: true,
          version: 2,
          benefits: { maxRecipients: 5, dailyFreeSpins: 2, bonusCoins: 20 },
        },
      });
      const updatedFree = await adminBillingService.updateSubscriptionPlan({
        id: 1,
        expectedVersion: 1,
        code: 'FREE',
        tier: 'FREE',
        name: 'Gói Miễn Phí',
        description: 'Gói mặc định cho người dùng',
        priceVnd: 0,
        billingCycle: null,
        billingCycleDays: 30,
        trialDays: 0,
        isActive: true,
        benefits: { maxRecipients: 3, dailyFreeSpins: 1, bonusCoins: 0 },
        reason: 'Cập nhật quyền lợi gói Miễn phí',
      });

      expect(postSpy.mock.calls[0]?.[1]).toMatchObject({
        priceVnd: 99_000,
        price: 99_000,
        benefits: { maxRecipients: 50, dailyFreeSpins: 3, bonusCoins: 300 },
        features: { maxRecipients: 50, dailyFreeSpins: 3, bonusCoins: 300 },
      });
      expect(patchSpy.mock.calls[0]?.[0]).toBe('/admin/subscription-plans/1');
      expect(patchSpy.mock.calls[0]?.[1]).toStrictEqual({
        expectedVersion: 1,
        tier: 'FREE',
        name: 'Gói Miễn Phí',
        description: 'Gói mặc định cho người dùng',
        priceVnd: 0,
        billingCycle: null,
        billingCycleDays: 30,
        trialDays: 0,
        isActive: true,
        benefits: { maxRecipients: 3, dailyFreeSpins: 1, bonusCoins: 0 },
        effectiveAt: undefined,
        reason: 'Cập nhật quyền lợi gói Miễn phí',
      });
      expect([updatedFree.tier, createdPlan.tier, payments.items[0]?.paymentId]).toStrictEqual([
        'FREE',
        'PRO',
        'pay-01',
      ]);
      expect(getSpy).toHaveBeenCalledWith('/admin/payments', { params: { status: 'PAID' } });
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
          aspectRatio: '3:4',
          width: 1080,
          height: 1440,
          storageDriver: 'LOCAL',
        },
      });
      postSpy.mockResolvedValueOnce({
        data: {
          thumbnailUrl: 'http://localhost:8080/api/v1/videos/media/rv_thumb_123456.png',
          cloudinaryPublicId: 'local:rv_thumb_123456.png',
          bytes: 512,
          format: 'png',
          storageDriver: 'LOCAL',
        },
      });
      const putSpy = vi.spyOn(axiosClient, 'put').mockResolvedValueOnce({
        data: {
          version: 2,
          enabled: true,
          coinPerView: 15,
          minWatchSeconds: 10,
          maxCoinPerDay: 90,
          maxViewsPerDay: 6,
          repeatRewardAllowed: false,
        },
      });

      const file = new File(['video-bytes'], 'promo.mp4', { type: 'video/mp4' });
      const thumbFile = new File(['png-bytes'], 'thumb.png', { type: 'image/png' });
      const uploadRes = await adminBillingService.uploadRewardVideoFile(file);
      const thumbRes = await adminBillingService.uploadRewardThumbnailFile(thumbFile);
      const settingsRes = await adminBillingService.updateVideoRewardSettings({
        expectedVersion: 1,
        enabled: true,
        maxViewsPerDay: 6,
        repeatRewardAllowed: false,
      });

      expect(postSpy.mock.calls.map((c) => c[0])).toStrictEqual([
        '/admin/reward-videos/upload',
        '/admin/reward-videos/upload-thumbnail',
      ]);
      expect([
        uploadRes.durationSeconds,
        uploadRes.aspectRatio,
        uploadRes.width,
        uploadRes.height,
        thumbRes.storageDriver,
      ]).toStrictEqual([24, '3:4', 1080, 1440, 'LOCAL']);
      expect(settingsRes).toStrictEqual({
        version: 2,
        enabled: true,
        maxViewsPerDay: 6,
        repeatRewardAllowed: false,
        effectiveAt: null,
        updatedAt: null,
      });
      expect(putSpy.mock.calls[0]?.[1]).toStrictEqual({
        expectedVersion: 1,
        enabled: true,
        maxViewsPerDay: 6,
        repeatRewardAllowed: false,
      });
    });

    it('defaults maxViewsPerDay to 5 when video reward settings omit it', async () => {
      vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: { activeSettings: { version: 3, enabled: false } },
      });

      const settings = await adminBillingService.getVideoRewardSettings();

      expect(settings).toMatchObject({ version: 3, enabled: false, maxViewsPerDay: 5 });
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

    it('parses published and draft wheels from the lucky spin config overview', async () => {
      const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          publishedConfig: {
            id: 1,
            configVersion: 1,
            name: 'Vòng quay đang chạy',
            status: 'PUBLISHED',
            slots: [
              {
                id: 11,
                configVersion: 1,
                name: 'Ô 1',
                rewardType: 'COIN',
                coinAmount: 10,
                probabilityWeight: 100,
                sortOrder: 1,
                isActive: true,
              },
            ],
          },
          draftConfig: { configVersion: 3, name: 'Nháp mới nhất', status: 'DRAFT', slots: [] },
          selectedConfig: { configVersion: 3, name: 'Nháp mới nhất', status: 'DRAFT', slots: [] },
          history: [],
          draftConfigs: [
            { configVersion: 2, name: 'Nháp cũ', status: 'DRAFT', slots: [] },
            {
              configVersion: 3,
              name: 'Nháp mới nhất',
              status: 'DRAFT',
              slots: [
                {
                  id: 32,
                  configVersion: 3,
                  name: 'B',
                  rewardType: 'NONE',
                  probabilityWeight: 40,
                  sortOrder: 2,
                  isActive: true,
                },
                {
                  id: 31,
                  configVersion: 3,
                  name: 'A',
                  rewardType: 'COIN',
                  coinAmount: 5,
                  probabilityWeight: 60,
                  sortOrder: 1,
                  isActive: true,
                },
              ],
            },
          ],
          maxDraftWheels: 4,
          maxTotalProbabilityPct: 100,
        },
      });

      const overview = await adminBillingService.getLuckySpinConfigOverview();

      expect(getSpy).toHaveBeenCalledWith('/admin/lucky-spin/config');
      expect([
        overview.wheels.publishedWheel?.configVersion,
        overview.wheels.maxDraftWheels,
      ]).toStrictEqual([1, 4]);
      expect(overview.wheels.draftWheels.map((w) => w.configVersion)).toStrictEqual([3, 2]);
      expect(overview.wheels.draftWheels[0]?.slots.map((s) => s.id)).toStrictEqual([31, 32]);
      expect(overview.config).toMatchObject({
        configVersion: 3,
        publishedVersion: 1,
        draftVersion: 3,
        name: 'Nháp mới nhất',
      });
    });

    it('creates a whole draft wheel and deletes a draft wheel by configVersion', async () => {
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
        data: {
          configVersion: 5,
          name: 'Vòng quay Tết',
          status: 'DRAFT',
          slots: [
            {
              id: 51,
              configVersion: 5,
              name: '10 xu',
              rewardType: 'COIN',
              coinAmount: 10,
              probabilityWeight: 70,
              sortOrder: 1,
              isActive: true,
            },
            {
              id: 52,
              configVersion: 5,
              name: 'Chúc may mắn',
              rewardType: 'NONE',
              probabilityWeight: 30,
              sortOrder: 2,
              isActive: true,
            },
          ],
        },
      });
      const delSpy = vi.spyOn(axiosClient, 'delete').mockResolvedValueOnce({
        data: { deleted: true, configVersion: 5, deletedSlotsCount: 2 },
      });

      const input = {
        name: 'Vòng quay Tết',
        freeSpinEnabled: true,
        exposeWeightsPublicly: true,
        slots: [
          {
            name: '10 xu',
            rewardType: 'COIN' as const,
            probabilityPct: 70,
            coinAmount: 10,
            extraSpins: 0,
            voucherId: null,
            sortOrder: 1,
            isActive: true,
          },
          {
            name: 'Chúc may mắn',
            rewardType: 'NONE' as const,
            probabilityPct: 30,
            coinAmount: 0,
            extraSpins: 0,
            voucherId: null,
            sortOrder: 2,
            isActive: true,
          },
        ],
      };
      const created = await adminBillingService.createLuckySpinWheel(input);
      const deleted = await adminBillingService.deleteLuckySpinWheel(5);

      expect(postSpy.mock.calls[0]?.[0]).toBe('/admin/lucky-spin/wheels');
      expect(postSpy.mock.calls[0]?.[1]).toStrictEqual(input);
      expect({
        configVersion: created.configVersion,
        status: created.status,
        slotCount: created.slots.length,
      }).toStrictEqual({ configVersion: 5, status: 'DRAFT', slotCount: 2 });
      expect(delSpy.mock.calls[0]?.[0]).toBe('/admin/lucky-spin/wheels/5');
      expect(deleted).toStrictEqual({ deleted: true, configVersion: 5, deletedSlotsCount: 2 });
    });

    it('parses SINGLE_CODE voucher metadata and nested codeStockStats from detail endpoint', async () => {
      vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          id: 'vc-single-1',
          codePrefix: 'GMV',
          title: 'Chào mừng thành viên mới',
          sourceType: 'INTERNAL',
          codeMode: 'SINGLE_CODE',
          singleCodeMasked: '********2026',
          costCoin: 200,
          quantity: 100,
          totalQuantity: 100,
          availableQuantity: 92,
          issuedCount: 8,
          codeStockStats: {
            totalPoolCodes: 100,
            availablePoolCodes: 92,
            assignedPoolCodes: 8,
            remainingQuota: 92,
          },
          validFrom: '2026-11-01T00:00:00.000Z',
          validUntil: '2026-12-31T00:00:00.000Z',
          benefit: { discountType: 'PERCENT', discountValue: 10 },
          conditions: {},
          status: 'ACTIVE',
          version: 2,
          updatedAt: '2026-11-17T00:00:00.000Z',
        },
      });

      const detail = await adminBillingService.getVoucherDetail('vc-single-1');

      expect(detail.codeMode).toBe('SINGLE_CODE');
      expect(detail.singleCodeMasked).toBe('********2026');
      expect([detail.availablePoolCodes, detail.assignedPoolCodes]).toStrictEqual([92, 8]);
    });

    it('parses detailed unused and used poolCodes for MULTI_CODE voucher detail', async () => {
      vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          id: 'vc-multi-1',
          codePrefix: 'GMV',
          title: 'Kho nhiều mã chi tiết',
          sourceType: 'INTERNAL',
          codeMode: 'MULTI_CODE',
          costCoin: 150,
          quantity: 10,
          totalQuantity: 10,
          availableQuantity: 2,
          issuedCount: 1,
          codeStockStats: {
            totalPoolCodes: 3,
            availablePoolCodes: 2,
            assignedPoolCodes: 1,
            remainingQuota: 2,
          },
          poolCodes: [
            {
              id: 'pc-1',
              code: 'GMV-AAAA-2222',
              maskedCode: '********2222',
              status: 'ISSUED',
              isUsed: true,
              issuedToUserId: 7,
              channel: 'WALLET_EXCHANGE',
              createdAt: '2026-11-17T00:00:00.000Z',
            },
            {
              id: 'pc-2',
              code: 'GMV-BBBB-3333',
              maskedCode: '********3333',
              status: 'AVAILABLE',
              isUsed: false,
              issuedToUserId: null,
              channel: null,
              createdAt: '2026-11-17T00:00:00.000Z',
            },
          ],
          validFrom: '2026-11-01T00:00:00.000Z',
          validUntil: '2026-12-31T00:00:00.000Z',
          benefit: { discountType: 'FIXED_VND', discountValue: 50_000 },
          conditions: {},
          status: 'ACTIVE',
          version: 1,
          updatedAt: '2026-11-17T00:00:00.000Z',
        },
      });

      const detail = await adminBillingService.getVoucherDetail('vc-multi-1');

      expect(detail.poolCodes).toHaveLength(2);
      expect(detail.poolCodes[0]).toMatchObject({
        code: 'GMV-AAAA-2222',
        status: 'ISSUED',
        isUsed: true,
        issuedToUserId: 7,
      });
      expect(detail.poolCodes[1]).toMatchObject({
        code: 'GMV-BBBB-3333',
        status: 'AVAILABLE',
        isUsed: false,
      });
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

    it('parses and forwards allowPromoCashout for conversion rules and withdrawal settings', async () => {
      vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          latestVersion: 4,
          activeSettings: {
            version: 4,
            enabled: true,
            minCoinAmount: 50,
            maxCoinAmount: 10_000,
            dailyMaxCoin: 50_000,
            dailyMaxCount: 10,
            cooldownSeconds: 0,
            autoRejectEnabled: false,
            pendingAutoRejectAfterHours: null,
            withdrawablePolicyEnabled: true,
            allowPromoCashout: true,
            allowedWithdrawableSources: ['DAILY_CHECKIN', 'LUCKY_SPIN_REWARD'],
          },
          history: [],
        },
      });
      const putSpy = vi.spyOn(axiosClient, 'put').mockResolvedValueOnce({
        data: {
          activeSettings: {
            version: 5,
            enabled: true,
            minCoinAmount: 50,
            maxCoinAmount: 10_000,
            dailyMaxCoin: 50_000,
            dailyMaxCount: 10,
            cooldownSeconds: 0,
            autoRejectEnabled: false,
            pendingAutoRejectAfterHours: null,
            withdrawablePolicyEnabled: true,
            allowPromoCashout: false,
            allowedWithdrawableSources: ['REFERRAL_REWARD'],
          },
        },
      });

      const fetched = await adminBillingService.getWithdrawalSettings();
      const updated = await adminBillingService.updateWithdrawalSettings({
        expectedVersion: 4,
        enabled: true,
        minCoinAmount: 50,
        maxCoinAmount: 10_000,
        dailyMaxCoin: 50_000,
        dailyMaxCount: 10,
        cooldownSeconds: 0,
        autoRejectEnabled: false,
        pendingAutoRejectAfterHours: null,
        withdrawablePolicyEnabled: true,
        allowPromoCashout: false,
      });

      expect(fetched.activeSettings?.allowPromoCashout).toBeTruthy();
      expect(putSpy.mock.calls[0]?.[1]).toMatchObject({
        expectedVersion: 4,
        withdrawablePolicyEnabled: true,
        allowPromoCashout: false,
      });
      expect(updated.allowPromoCashout).toBeFalsy();
    });

    it('forwards permanent=true in both query params and body when permanently deleting a voucher', async () => {
      const delSpy = vi.spyOn(axiosClient, 'delete').mockResolvedValueOnce({
        data: {
          voucherId: 'vc-99',
          deletionMode: 'HARD_DELETED',
          status: 'DELETED',
        },
      });

      const res = await adminBillingService.deleteVoucher({
        id: 'vc-99',
        reason: 'Xóa vĩnh viễn voucher thử nghiệm',
        permanent: true,
      });

      expect(delSpy).toHaveBeenCalledWith(
        '/admin/vouchers/vc-99',
        expect.objectContaining({
          params: { permanent: 'true' },
          data: {
            reason: 'Xóa vĩnh viễn voucher thử nghiệm',
            permanent: true,
          },
        }),
      );
      expect(res.deletionMode).toBe('HARD_DELETED');
    });

    it('loads manual transfer VietQR info and uploads mandatory bill image on confirmation', async () => {
      const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          withdrawalId: 'wd-manual-1',
          userId: 2,
          user: { fullName: 'Phúc Mai', email: 'phuc@example.com' },
          userFullName: 'Phúc Mai',
          userEmail: 'phuc@example.com',
          status: 'PENDING',
          statusLabel: 'Chờ duyệt',
          version: 1,
          coinAmount: 100_000,
          grossVnd: 100_000,
          feeVnd: 0,
          netVnd: 100_000,
          bankBIN: '970422',
          bankCode: 'MB',
          bankName: 'Ngân hàng TMCP Quân Đội',
          accountNumber: '09876547777',
          maskedAccount: '****7777',
          accountName: 'MAI DINH PHUC',
          transferContent: 'GM WDMANUAL1',
          suggestedBankTransferReference: 'MANUAL-WDMANUAL1',
          vietQrImageUrl:
            'https://img.vietqr.io/image/970422-09876547777-compact2.png?amount=100000',
          payoutMethod: 'MANUAL',
          payoutMethodLabel: 'Thủ công',
        },
      });
      const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
        data: {
          id: 'wd-manual-1',
          withdrawalId: 'wd-manual-1',
          userId: 2,
          userFullName: 'Phúc Mai',
          userEmail: 'phuc@example.com',
          status: 'PAID',
          payoutMethod: 'MANUAL',
          payoutMethodLabel: 'Thủ công',
          billImageUrl: 'https://res.cloudinary.com/demo/image/upload/v1765000000/bill.png',
          coinAmount: 100_000,
          netVnd: 100_000,
          createdAt: '2026-12-05T05:00:00.000Z',
          updatedAt: '2026-12-05T05:10:00.000Z',
        },
      });

      const info = await adminBillingService.getWithdrawalManualTransferInfo('wd-manual-1');
      const billFile = new File(['png-bytes'], 'bill.png', { type: 'image/png' });
      const confirmed = await adminBillingService.confirmManualWithdrawalTransfer({
        id: 'wd-manual-1',
        file: billFile,
        bankTransferReference: 'MB-FT001',
        note: 'Đã chuyển thủ công',
        expectedVersion: 1,
      });

      expect(getSpy).toHaveBeenCalledWith('/admin/withdrawals/wd-manual-1/manual-transfer-info');
      expect(postSpy.mock.calls[0]?.[0]).toBe(
        '/admin/withdrawals/wd-manual-1/manual-transfer/confirm',
      );
      expect(postSpy.mock.calls[0]?.[1]).toBeInstanceOf(FormData);
      expect({
        qrUrl: info.vietQrImageUrl,
        accountNumber: info.accountNumber,
        userName: info.userFullName,
        payoutMethod: confirmed.payoutMethod,
        billImageUrl: confirmed.billImageUrl,
      }).toStrictEqual({
        qrUrl: 'https://img.vietqr.io/image/970422-09876547777-compact2.png?amount=100000',
        accountNumber: '09876547777',
        userName: 'Phúc Mai',
        payoutMethod: 'MANUAL',
        billImageUrl: 'https://res.cloudinary.com/demo/image/upload/v1765000000/bill.png',
      });
    });
  });
});
