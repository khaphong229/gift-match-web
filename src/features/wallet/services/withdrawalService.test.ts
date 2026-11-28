import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  BankAccountItemDto,
  BankAccountListResponseDto,
  ConversionQuoteResponseDto,
  ConversionRateResponseDto,
  WithdrawalItemDto,
  WithdrawalListResponseDto,
} from '@/features/wallet/types/withdrawal.types';
import { axiosClient } from '@/libs/AxiosClient';
import { withdrawalService } from './withdrawalService';

const sampleRate: ConversionRateResponseDto = {
  userId: 42,
  version: 3,
  rateVersion: 3,
  effectiveAt: '2026-11-01T00:00:00.000Z',
  expiresAt: null,
  enabled: true,
  coinUnit: 1,
  vndUnit: 100,
  roundingMode: 'FLOOR',
  minCoinAmount: 500,
  maxCoinAmount: 50_000,
  feeType: 'FLAT_PLUS_BPS',
  flatFeeVnd: 2000,
  feeBps: 100,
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
    version: 3,
    coinUnit: 1,
    vndUnit: 100,
    roundingMode: 'FLOOR',
    minCoinAmount: 500,
    maxCoinAmount: 50_000,
    feeType: 'FLAT_PLUS_BPS',
    flatFeeVnd: 2000,
    feeBps: 100,
    minNetVnd: 40_000,
    quoteTtlSeconds: 180,
    effectiveAt: '2026-11-01T00:00:00.000Z',
    expiresAt: null,
  },
};

const sampleQuote: ConversionQuoteResponseDto = {
  quoteId: 'qt-900',
  ownerUserId: 42,
  userId: 42,
  coinAmount: 1000,
  grossVnd: 100_000,
  feeVnd: 3000,
  netVnd: 97_000,
  coinUnit: 1,
  vndUnit: 100,
  roundingMode: 'FLOOR',
  rateVersion: 3,
  version: 3,
  ruleEffectiveAt: '2026-11-01T00:00:00.000Z',
  expiresAt: '2026-11-14T10:15:00.000Z',
  status: 'ACTIVE',
  coinLocked: false,
  lockedCoinDelta: 0,
  withdrawablePolicyEnabled: true,
  withdrawableCoinBalance: 2000,
  withdrawalEligible: true,
  withdrawalBlockedReason: null,
  ruleSnapshot: null,
  idempotentReplay: false,
  createdAt: '2026-11-14T10:12:00.000Z',
};

const sampleBankAccount: BankAccountItemDto = {
  id: 'ba-01',
  userId: 42,
  bankBIN: '01203001',
  bankBin: '01203001',
  bankName: 'Ngân hàng UAT',
  accountName: 'NGUYEN VAN PHUC',
  maskedAccount: '•••• •••• 8899',
  last4: '8899',
  accountLast4: '8899',
  isVerified: true,
  verificationStatus: 'VERIFIED',
  verifiedAt: '2026-11-10T09:00:00.000Z',
  status: 'ACTIVE',
  disabledAt: null,
  createdAt: '2026-11-10T09:00:00.000Z',
  updatedAt: '2026-11-10T09:00:00.000Z',
};

const sampleWithdrawal: WithdrawalItemDto = {
  id: 'wd-501',
  withdrawalId: 'wd-501',
  userId: 42,
  quoteId: 'qt-900',
  bankAccountId: 'ba-01',
  reservationId: 'res-501',
  coinAmount: 1000,
  rateVersion: 3,
  coinUnit: 1,
  vndUnit: 100,
  grossVnd: 100_000,
  feeVnd: 3000,
  netVnd: 97_000,
  status: 'PENDING',
  coinLocked: true,
  lockedCoinDelta: 1000,
  walletBalance: {
    availableCoin: 1500,
    lockedCoin: 1000,
    totalCoin: 2500,
  },
  bankAccountSnapshot: {
    id: 'ba-01',
    bankBin: '01203001',
    bankName: 'Ngân hàng UAT',
    accountName: 'NGUYEN VAN PHUC',
    maskedAccount: '•••• •••• 8899',
    accountLast4: '8899',
  },
  timeline: [
    {
      status: 'PENDING',
      action: 'CREATED',
      note: 'Đã tạo yêu cầu rút tiền và tạm khóa 1.000 xu',
      at: '2026-11-14T10:13:00.000Z',
    },
  ],
  rejectReason: null,
  reviewedAt: null,
  completedAt: null,
  pendingExpireAt: '2026-11-15T10:13:00.000Z',
  payoutExecuted: false,
  idempotentReplay: false,
  createdAt: '2026-11-14T10:13:00.000Z',
  updatedAt: '2026-11-14T10:13:00.000Z',
};

describe('withdrawal HTTP service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('conversion rate and quote endpoints', () => {
    it('fetches conversion rate and withdrawable balance from GET /wallet/conversion-rate', async () => {
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: sampleRate });

      const result = await withdrawalService.getConversionRate();

      expect(spy).toHaveBeenCalledWith('/wallet/conversion-rate');
      expect(result.withdrawableCoinBalance).toBe(2000);
    });

    it('attaches synchronized Idempotency-Key header and body on POST /wallet/conversion/quote', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: sampleQuote });

      const result = await withdrawalService.createConversionQuote({
        coinAmount: 1000,
        idempotencyKey: 'quote-key-01',
      });

      expect(spy).toHaveBeenCalledWith(
        '/wallet/conversion/quote',
        { coinAmount: 1000, idempotencyKey: 'quote-key-01' },
        { headers: { 'Idempotency-Key': 'quote-key-01' } },
      );
      expect(result.coinLocked).toBeFalsy();
      expect(result.quoteId).toBe('qt-900');
    });
  });

  describe('beneficiary bank account endpoints', () => {
    it('fetches supported user banks and preserves leading zero in bankBin', async () => {
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: {
          items: [
            {
              bankBin: '01201001',
              bankCode: 'SBV',
              bankName: 'Ngân hàng Nhà nước UAT',
              shortName: 'SBV UAT',
              enabled: true,
              supportsWithdrawal: true,
            },
            {
              bankBin: '970436',
              bankCode: 'VCB',
              bankName: 'Vietcombank',
              enabled: true,
              supportsWithdrawal: false,
            },
            {
              bankBin: '970407',
              bankCode: 'TCB',
              bankName: 'Techcombank',
              enabled: false,
              supportsWithdrawal: true,
            },
          ],
        },
      });

      const result = await withdrawalService.getSupportedBanks();

      expect(spy).toHaveBeenCalledWith('/wallet/bank-accounts/supported-banks');
      expect(result).toStrictEqual([
        {
          bankBin: '01201001',
          bankCode: 'SBV',
          bankName: 'Ngân hàng Nhà nước UAT',
          shortName: 'SBV UAT',
          logoUrl: null,
        },
      ]);
    });

    it('passes includeDisabled query param on GET /wallet/bank-accounts when provided', async () => {
      const mockList: BankAccountListResponseDto = {
        userId: 42,
        activeCount: 1,
        maxAllowedActiveAccounts: 3,
        items: [sampleBankAccount],
      };
      const spy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({ data: mockList });

      const result = await withdrawalService.getBankAccounts({ includeDisabled: true });

      expect(spy).toHaveBeenCalledWith('/wallet/bank-accounts', {
        params: { includeDisabled: true },
      });
      expect(result.items).toHaveLength(1);
    });

    it('preserves leading zero in bankBin and attaches Idempotency-Key on POST /wallet/bank-accounts', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: sampleBankAccount });

      await withdrawalService.createBankAccount({
        bankBin: '01203001',
        bankName: 'Ngân hàng UAT',
        accountName: 'Nguyễn Văn Phúc',
        accountNumber: '0011228899',
        idempotencyKey: 'bank-key-01',
      });

      expect(spy).toHaveBeenCalledWith(
        '/wallet/bank-accounts',
        {
          bankBin: '01203001',
          bankName: 'Ngân hàng UAT',
          accountName: 'NGUYEN VAN PHUC',
          accountNumber: '0011228899',
          idempotencyKey: 'bank-key-01',
        },
        { headers: { 'Idempotency-Key': 'bank-key-01' } },
      );
    });

    it('sends optional deletion reason body on DELETE /wallet/bank-accounts/:id', async () => {
      const spy = vi
        .spyOn(axiosClient, 'delete')
        .mockResolvedValueOnce({ data: { id: 'ba-01', status: 'DISABLED' } });

      await withdrawalService.deleteBankAccount({
        id: 'ba-01',
        reason: 'Đổi tài khoản nhận tiền',
      });

      expect(spy).toHaveBeenCalledWith('/wallet/bank-accounts/ba-01', {
        data: { reason: 'Đổi tài khoản nhận tiền' },
      });
    });

    it('sends permanent=true in query and body when permanently deleting a bank account', async () => {
      const spy = vi.spyOn(axiosClient, 'delete').mockResolvedValueOnce({
        data: { id: 'ba-01', status: 'DISABLED', deletionMode: 'HARD_DELETED', deleted: true },
      });

      const result = await withdrawalService.deleteBankAccount({
        id: 'ba-01',
        permanent: true,
      });

      expect(spy).toHaveBeenCalledWith('/wallet/bank-accounts/ba-01', {
        params: { permanent: true },
        data: { permanent: true },
      });
      expect(result.deleted).toBeTruthy();
    });

    it('calls POST /wallet/bank-accounts/:id/verify to verify account holder via provider', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
        data: {
          ...sampleBankAccount,
          verified: true,
          verificationProvider: 'VIETQR_NAPAS',
          verificationReasonCode: 'MATCHED',
          verificationMessage: 'Xác minh thành công!',
          checkedAt: '2026-11-19T10:00:00.000Z',
        },
      });

      const result = await withdrawalService.verifyBankAccount({ id: 'ba-01' });

      expect(spy).toHaveBeenCalledWith('/wallet/bank-accounts/ba-01/verify', {});
      expect(result.verified).toBeTruthy();
      expect(result.verificationStatus).toBe('VERIFIED');
    });
  });

  describe('withdrawal order endpoints', () => {
    it('submits quoteId and bankAccountId with Idempotency-Key on POST /wallet/withdrawals', async () => {
      const spy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({ data: sampleWithdrawal });

      const result = await withdrawalService.createWithdrawal({
        quoteId: 'qt-900',
        bankAccountId: 'ba-01',
        idempotencyKey: 'wd-key-01',
      });

      expect(spy).toHaveBeenCalledWith(
        '/wallet/withdrawals',
        {
          quoteId: 'qt-900',
          bankAccountId: 'ba-01',
          idempotencyKey: 'wd-key-01',
        },
        { headers: { 'Idempotency-Key': 'wd-key-01' } },
      );
      expect(result.coinLocked).toBeTruthy();
      expect(result.walletBalance.lockedCoin).toBe(1000);
    });

    it('fetches paginated withdrawals and single withdrawal detail', async () => {
      const mockHistory: WithdrawalListResponseDto = {
        items: [sampleWithdrawal],
        meta: { page: 1, limit: 8, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      };
      const getSpy = vi
        .spyOn(axiosClient, 'get')
        .mockResolvedValueOnce({ data: mockHistory })
        .mockResolvedValueOnce({ data: sampleWithdrawal });

      const list = await withdrawalService.getWithdrawals({
        page: 1,
        limit: 8,
        status: 'PENDING',
      });
      const detail = await withdrawalService.getWithdrawalDetail('wd-501');

      expect(getSpy).toHaveBeenNthCalledWith(1, '/wallet/withdrawals', {
        params: { page: 1, limit: 8, status: 'PENDING' },
      });
      expect(getSpy).toHaveBeenNthCalledWith(2, '/wallet/withdrawals/wd-501');
      expect(list.items).toHaveLength(1);
      expect(detail.withdrawalId).toBe('wd-501');
    });

    it('normalizes unwrapped array withdrawal responses with envelope pagination meta', async () => {
      const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
        data: [sampleWithdrawal],
        meta: {
          page: 1,
          limit: 8,
          total: 12,
          totalPages: 2,
          hasNext: true,
          hasPrev: false,
        },
      });

      const list = await withdrawalService.getWithdrawals({ page: 1, limit: 8 });

      expect(getSpy).toHaveBeenCalledWith('/wallet/withdrawals', {
        params: { page: 1, limit: 8 },
      });
      expect(list).toStrictEqual({
        items: [sampleWithdrawal],
        meta: {
          page: 1,
          limit: 8,
          total: 12,
          totalPages: 2,
          hasNext: true,
          hasPrev: false,
        },
      });
    });
  });
});
