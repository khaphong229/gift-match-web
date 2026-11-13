/**
 * Unit tests cho BillingCheckoutValidation và StartTrialValidation schemas.
 */

import { describe, expect, it } from 'vitest';
import { BillingCheckoutValidation, StartTrialValidation } from './BillingValidation';

describe('BillingValidation schemas', () => {
  describe('checkout form schema', () => {
    it('accepts valid monthly VietQR checkout payload with coupon', () => {
      const result = BillingCheckoutValidation.safeParse({
        planId: 'monthly',
        method: 'vietqr',
        couponCode: 'GIGI2026',
        autoRenew: true,
      });

      expect(result.success).toBeTruthy();
    });

    it('accepts valid yearly card checkout payload without coupon', () => {
      const result = BillingCheckoutValidation.safeParse({
        planId: 'yearly',
        method: 'card',
        autoRenew: false,
      });

      expect(result.success).toBeTruthy();
    });

    it('rejects free plan in checkout payload', () => {
      const result = BillingCheckoutValidation.safeParse({
        planId: 'free',
        method: 'vietqr',
        autoRenew: true,
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects coupon code exceeding 20 characters', () => {
      const result = BillingCheckoutValidation.safeParse({
        planId: 'monthly',
        method: 'ewallet',
        couponCode: 'VERY-LONG-COUPON-CODE-2026',
        autoRenew: true,
      });

      expect(result.success).toBeFalsy();
    });

    it('rejects coupon code containing special characters', () => {
      const result = BillingCheckoutValidation.safeParse({
        planId: 'monthly',
        method: 'vietqr',
        couponCode: 'PROMO@50%',
        autoRenew: true,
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
