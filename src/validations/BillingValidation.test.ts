/**
 * Unit tests cho BillingCheckoutValidation, DirectDebitAuthorizeValidation và StartTrialValidation schemas.
 */

import { describe, expect, it } from 'vitest';
import {
  BillingCheckoutValidation,
  DirectDebitAuthorizeValidation,
  StartTrialValidation,
} from './BillingValidation';

describe('BillingValidation schemas', () => {
  describe('checkout form schema', () => {
    it('accepts BANK_TRANSFER Tingee payload when autoRenewConsent is false', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'TINGEE',
        autoRenewConsent: false,
        couponCode: 'GIGI2026',
      });

      expect(result.success).toBeTruthy();
    });

    it('accepts DIRECT_DEBIT Tingee payload with active mandateId and autoRenewConsent enabled', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'PRO_MONTHLY',
        paymentMethod: 'DIRECT_DEBIT',
        provider: 'TINGEE',
        mandateId: 'mnd_tingee_01',
        autoRenewConsent: true,
      });

      expect(result.success).toBeTruthy();
    });

    it('rejects FREE planCode in checkout payload', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'FREE',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'TINGEE',
        autoRenewConsent: false,
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects autoRenewConsent true when paymentMethod is BANK_TRANSFER', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'TINGEE',
        autoRenewConsent: true,
      });

      const issuePaths = result.success
        ? []
        : result.error.issues.map((issue) => issue.path.join('.'));

      expect(result.success).toBeFalsy();
      expect(issuePaths).toContain('autoRenewConsent');
    });

    it('rejects DIRECT_DEBIT checkout when mandateId is empty', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'PRO_MONTHLY',
        paymentMethod: 'DIRECT_DEBIT',
        provider: 'TINGEE',
        mandateId: '   ',
        autoRenewConsent: true,
      });

      const issuePaths = result.success
        ? []
        : result.error.issues.map((issue) => issue.path.join('.'));

      expect(result.success).toBeFalsy();
      expect(issuePaths).toContain('mandateId');
    });

    it('rejects deprecated non-TINGEE payment providers', () => {
      const result = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'SEPAY',
        autoRenewConsent: false,
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects coupon code exceeding 20 characters or containing special characters', () => {
      const tooLong = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'TINGEE',
        couponCode: 'VERY-LONG-COUPON-CODE-2026',
        autoRenewConsent: false,
      });
      const invalidChars = BillingCheckoutValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        paymentMethod: 'BANK_TRANSFER',
        provider: 'TINGEE',
        couponCode: 'PROMO@50%',
        autoRenewConsent: false,
      });

      expect(tooLong.success).toBeFalsy();
      expect(invalidChars.success).toBeFalsy();
    });
  });

  describe('direct debit mandate authorization schema', () => {
    it('preserves leading zero in bankBin string and accepts valid Vietnamese mobile number', () => {
      const result = DirectDebitAuthorizeValidation.safeParse({
        bankBin: '01202001',
        phone: '0912345678',
        accountHolderName: 'NGUYEN VAN A',
        consent: true,
      });

      expect(result).toMatchObject({
        success: true,
        data: {
          bankBin: '01202001',
        },
      });
    });

    it('accepts +84 prefix Vietnamese mobile numbers', () => {
      const result = DirectDebitAuthorizeValidation.safeParse({
        bankBin: '970436',
        phone: '+84987654321',
        consent: true,
      });

      expect(result.success).toBeTruthy();
    });

    it('rejects malformed bankBin or invalid phone prefix', () => {
      const badBin = DirectDebitAuthorizeValidation.safeParse({
        bankBin: 'VCB01',
        phone: '0912345678',
        consent: true,
      });
      const badPhone = DirectDebitAuthorizeValidation.safeParse({
        bankBin: '01202001',
        phone: '0123456789',
        consent: true,
      });

      expect(badBin.success).toBeFalsy();
      expect(badPhone.success).toBeFalsy();
    });

    it('rejects mandate authorization when consent is false', () => {
      const result = DirectDebitAuthorizeValidation.safeParse({
        bankBin: '01202001',
        phone: '0912345678',
        consent: false,
      });

      expect(result.success).toBeFalsy();
    });
  });

  describe('start trial form schema', () => {
    it('accepts paid plan trial when autoRenewAfterTrial is disabled', () => {
      const result = StartTrialValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        autoRenewAfterTrial: false,
        trialAutoRenewConsent: false,
        mandateId: '',
      });

      expect(result.success).toBeTruthy();
    });

    it('accepts trial with autoRenewAfterTrial enabled when consent and active mandateId exist', () => {
      const result = StartTrialValidation.safeParse({
        planCode: 'PRO_MONTHLY',
        autoRenewAfterTrial: true,
        trialAutoRenewConsent: true,
        mandateId: 'MND-ACTIVE-2026',
      });

      expect(result.success).toBeTruthy();
    });

    it('rejects FREE planCode in start trial payload', () => {
      const result = StartTrialValidation.safeParse({
        planCode: 'FREE',
        autoRenewAfterTrial: false,
        trialAutoRenewConsent: false,
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects empty planCode in start trial payload', () => {
      const result = StartTrialValidation.safeParse({
        planCode: '   ',
        autoRenewAfterTrial: false,
        trialAutoRenewConsent: false,
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects autoRenewAfterTrial without explicit consent and mandateId', () => {
      const result = StartTrialValidation.safeParse({
        planCode: 'PLUS_MONTHLY',
        autoRenewAfterTrial: true,
        trialAutoRenewConsent: false,
        mandateId: '',
      });

      const issuePaths = result.success
        ? []
        : result.error.issues.map((issue) => issue.path.join('.'));

      expect(result.success).toBeFalsy();
      expect(issuePaths).toContain('trialAutoRenewConsent');
      expect(issuePaths).toContain('mandateId');
    });
  });
});
