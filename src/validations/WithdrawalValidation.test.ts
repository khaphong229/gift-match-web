import { describe, expect, it } from 'vitest';
import {
  AddBankAccountValidation,
  BankBinSchema,
  createWithdrawalCoinAmountSchema,
  normalizeBankAccountHolderName,
  POPULAR_VIETNAM_BANKS,
  parseCoinAmountInput,
  WithdrawalStatusFilterSchema,
} from './WithdrawalValidation';

describe('withdrawal validation schemas', () => {
  describe('beneficiary bank account validation', () => {
    it('preserves leading zeros in bankBin and accountNumber strings', () => {
      const parsed = AddBankAccountValidation.parse({
        bankBin: '  01203001  ',
        bankName: '  Ngân hàng UAT Tingee  ',
        accountName: '  Nguyễn Văn   Phúc ',
        accountNumber: ' 001100998877 ',
      });

      expect(parsed.bankBin).toBe('01203001');
      expect(parsed.accountNumber).toBe('001100998877');
      expect(parsed.bankName).toBe('Ngân hàng UAT Tingee');
      expect(parsed.accountName).toBe('NGUYEN VAN PHUC');
    });

    it('normalizes Vietnamese diacritics and uppercase spacing in account holder name', () => {
      expect(normalizeBankAccountHolderName('  Đặng   Thị Quỳnh  ')).toBe('DANG THI QUYNH');
    });

    it('rejects non-numeric or out-of-range bankBin strings', () => {
      expect(BankBinSchema.safeParse('12345').success).toBeFalsy();
      expect(BankBinSchema.safeParse('1234567890123').success).toBeFalsy();
      expect(BankBinSchema.safeParse('9704AB').success).toBeFalsy();
    });

    it('rejects account numbers shorter than 6 digits, longer than 20 digits, or non-numeric', () => {
      const base = {
        bankBin: '970422',
        bankName: 'MB Bank',
        accountName: 'NGUYEN VAN A',
      };

      expect(
        AddBankAccountValidation.safeParse({ ...base, accountNumber: '12345' }).success,
      ).toBeFalsy();
      expect(
        AddBankAccountValidation.safeParse({
          ...base,
          accountNumber: '123456789012345678901',
        }).success,
      ).toBeFalsy();
      expect(
        AddBankAccountValidation.safeParse({ ...base, accountNumber: '00123ABC789' }).success,
      ).toBeFalsy();
      expect(
        AddBankAccountValidation.safeParse({
          ...base,
          accountNumber: '00123456789012345678',
        }).success,
      ).toBeTruthy();
    });

    it('exposes popular Vietnam Napas banks with valid 6-digit BINs', () => {
      expect(POPULAR_VIETNAM_BANKS.length).toBeGreaterThan(5);
      for (const bank of POPULAR_VIETNAM_BANKS) {
        expect(BankBinSchema.safeParse(bank.bankBin).success).toBeTruthy();
      }
    });
  });

  describe('coin withdrawal amount validation', () => {
    const schema = createWithdrawalCoinAmountSchema({
      minCoinAmount: 500,
      maxCoinAmount: 10_000,
      withdrawableCoinBalance: 2500,
      minNetVnd: 45_000,
      rate: {
        coinUnit: 1,
        vndUnit: 100,
        roundingMode: 'FLOOR',
        feeType: 'FLAT',
        flatFeeVnd: 10_000,
        feeBps: 0,
      },
    });

    it('accepts integer coin amounts within policy limits and minimum net payout', () => {
      expect(schema.safeParse(600).success).toBeTruthy();
      expect(schema.safeParse(2500).success).toBeTruthy();
    });

    it('rejects amounts below minCoinAmount, above withdrawableCoinBalance, or below minNetVnd', () => {
      // 500 coins * 100 = 50,000 gross - 10,000 fee = 40,000 net (< 45,000 minNetVnd)
      expect(schema.safeParse(500).success).toBeFalsy();
      expect(schema.safeParse(400).success).toBeFalsy();
      expect(schema.safeParse(2600).success).toBeFalsy();
      expect(schema.safeParse(600.5).success).toBeFalsy();
    });

    it('parses formatted coin amount inputs with thousand separators', () => {
      expect(parseCoinAmountInput('1.250')).toBe(1250);
      expect(parseCoinAmountInput(' 500 ')).toBe(500);
      expect(parseCoinAmountInput('0')).toBeNull();
      expect(parseCoinAmountInput('abc')).toBeNull();
    });
  });

  describe('withdrawal status filter schema', () => {
    it('accepts ALL and every lifecycle WithdrawalStatus value', () => {
      expect(WithdrawalStatusFilterSchema.safeParse('ALL').success).toBeTruthy();
      expect(WithdrawalStatusFilterSchema.safeParse('PENDING').success).toBeTruthy();
      expect(WithdrawalStatusFilterSchema.safeParse('PROCESSING_PAYOUT').success).toBeTruthy();
      expect(WithdrawalStatusFilterSchema.safeParse('PAID').success).toBeTruthy();
      expect(WithdrawalStatusFilterSchema.safeParse('UNKNOWN').success).toBeFalsy();
    });
  });
});
