/**
 * Unit tests cho BillingCheckoutValidation và StartTrialValidation schemas.
 */

import { describe, expect, it } from 'vitest';
import { BillingCheckoutValidation, StartTrialValidation } from './BillingValidation';

describe('BillingValidation schemas', () => {
  describe('checkout form schema', () => {
    it('accepts BANK_TRANSFER payOS payload with optional couponCode and isRenewal', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'PAYOS',
        isRenewal: true,
        couponCode: 'GIGI2026',
      });

      expect(result.success).toBeTruthy();
    });

    it('rejects FREE planCode in checkout payload', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'FREE',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'PAYOS',
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects unsupported payment methods such as DIRECT_DEBIT', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'PRO_MONTHLY',
        paymentMethod: 'DIRECT_DEBIT',
        provider: 'PAYOS',
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects deprecated non-PAYOS payment providers', () => {
      const tingee = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'TINGEE',
      });
      const sepay = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'SEPAY',
      });

      expect(tingee.success).toBeFalsy();
      expect(sepay.success).toBeFalsy();
    });

    it('rejects coupon code exceeding 64 characters or containing special characters', () => {
      const tooLong = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'PAYOS',
        couponCode: 'A'.repeat(65),
      });
      const invalidChars = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'PAYOS',
        couponCode: 'PROMO@50%',
      });

      expect(tooLong.success).toBeFalsy();
      expect(invalidChars.success).toBeFalsy();
    });
  });

  describe('start trial form schema', () => {
    it('accepts paid plan trial payload', () => {
      const result = StartTrialValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
      });

      expect(result.success).toBeTruthy();
    });

    it('rejects FREE planCode in start trial payload', () => {
      const result = StartTrialValidation.safeParse({
        planCode: 'FREE',
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects empty planCode in start trial payload', () => {
      const result = StartTrialValidation.safeParse({
        planCode: '   ',
      });

      expect(result.success).toBeFalsy();
    });
  });
});
