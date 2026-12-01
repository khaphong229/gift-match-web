import { describe, expect, it } from 'vitest';
import {
  getCurrentHoChiMinhMonth,
  isValidWalletMonth,
  parseWalletModalParam,
  shiftWalletMonth,
  WalletLedgerFilterValidation,
  WalletLedgerTypeFilterSchema,
  WalletMonthSchema,
} from './WalletValidation';

describe('wallet validation schemas', () => {
  describe('month validation', () => {
    it('accepts valid YYYY-MM strings at calendar boundaries', () => {
      expect(WalletMonthSchema.safeParse('2026-01').success).toBeTruthy();
      expect(WalletMonthSchema.safeParse('2026-12').success).toBeTruthy();
      expect(isValidWalletMonth('2026-11')).toBeTruthy();
    });

    it('rejects out-of-range months, single-digit months, and non-strings', () => {
      expect(WalletMonthSchema.safeParse('2026-00').success).toBeFalsy();
      expect(WalletMonthSchema.safeParse('2026-13').success).toBeFalsy();
      expect(WalletMonthSchema.safeParse('2026-5').success).toBeFalsy();
      expect(WalletMonthSchema.safeParse('2019-12').success).toBeFalsy();
      expect(isValidWalletMonth(null)).toBeFalsy();
    });

    it('shifts YYYY-MM months across year boundaries', () => {
      expect(shiftWalletMonth('2026-01', -1)).toBe('2025-12');
      expect(shiftWalletMonth('2026-12', 1)).toBe('2027-01');
      expect(shiftWalletMonth('2020-01', -5)).toBe('2020-01');
    });

    it('formats Ho Chi Minh month from a fixed UTC date', () => {
      const fixedDate = new Date('2026-11-14T00:00:00.000Z');
      expect(getCurrentHoChiMinhMonth(fixedDate)).toBe('2026-11');
    });
  });

  describe('modal query param narrowing', () => {
    it('parses core check-in and ledger wallet modal slugs', () => {
      expect(parseWalletModalParam('checkin')).toBe('checkin');
      expect(parseWalletModalParam('ledger')).toBe('ledger');
      expect(parseWalletModalParam('vouchers')).toBe('vouchers');
      expect(parseWalletModalParam('voucher-vault')).toBe('voucher-vault');
      expect(parseWalletModalParam('withdrawal')).toBe('withdrawal');
    });

    it('parses M10 quest wallet modal slugs', () => {
      expect(parseWalletModalParam('lucky-spin')).toBe('lucky-spin');
      expect(parseWalletModalParam('swipe')).toBe('swipe');
      expect(parseWalletModalParam('video')).toBe('video');
      expect(parseWalletModalParam('referral')).toBe('referral');
    });

    it('returns null for unknown or empty modal query values', () => {
      expect(parseWalletModalParam('unknown-slug')).toBeNull();
      expect(parseWalletModalParam('')).toBeNull();
      expect(parseWalletModalParam(null)).toBeNull();
    });
  });

  describe('ledger filter validation', () => {
    it('accepts valid ledger filter combinations', () => {
      expect(WalletLedgerTypeFilterSchema.safeParse('CREDIT').success).toBeTruthy();

      const result = WalletLedgerFilterValidation.safeParse({
        type: 'ALL',
        month: '2026-11',
        sort: 'createdAt:desc',
      });
      expect(result.success).toBeTruthy();
    });

    it('accepts empty month string for all-months ledger filter', () => {
      const result = WalletLedgerFilterValidation.safeParse({
        type: 'DEBIT',
        month: '',
        sort: 'amount:desc',
      });
      expect(result.success).toBeTruthy();
    });

    it('rejects malformed month or unsupported sort option', () => {
      const badMonth = WalletLedgerFilterValidation.safeParse({
        type: 'ALL',
        month: '11-2026',
        sort: 'createdAt:desc',
      });
      expect(badMonth.success).toBeFalsy();
    });
  });
});
