/**
 * Unit tests cho BillingCheckoutValidation schema.
 */

import { describe, expect, it } from 'vitest';
import { BillingCheckoutValidation } from './BillingValidation';

describe('billing checkout validation schema', () => {
  describe('valid payloads', () => {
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
  });

  describe('invalid payloads', () => {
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
});
