import { describe, expect, it } from 'vitest';
import {
  getAdminLuckySpinErrorMessage,
  localizeAdminLuckySpinError,
} from './luckySpinErrorMessages';

describe('luckySpinErrorMessages', () => {
  it('maps multi-wheel lucky spin error codes to Vietnamese messages', () => {
    expect(getAdminLuckySpinErrorMessage('LUCKY_SPIN_TOTAL_PROBABILITY_EXCEEDED')).toContain(
      '100%',
    );
    expect(getAdminLuckySpinErrorMessage('lucky_spin_draft_wheel_limit_reached')).toContain(
      'vòng quay nháp',
    );
    expect(getAdminLuckySpinErrorMessage('PAID_SPIN_POLICY_NOT_ENABLED')).toContain(
      'lượt miễn phí',
    );
    expect(getAdminLuckySpinErrorMessage('UNKNOWN_ERROR')).toBeNull();
  });

  it('replaces the message only for known error codes', () => {
    const known = localizeAdminLuckySpinError({
      status: 422,
      errorCode: 'LUCKY_SPIN_TOTAL_PROBABILITY_NOT_100',
      message: 'Total must be 100',
    });
    const unknown = localizeAdminLuckySpinError({
      status: 500,
      errorCode: 'UNKNOWN_ERROR',
      message: 'Lỗi máy chủ',
    });

    expect(known).toMatchObject({ status: 422, errorCode: 'LUCKY_SPIN_TOTAL_PROBABILITY_NOT_100' });
    expect(known.message).not.toBe('Total must be 100');
    expect(unknown.message).toBe('Lỗi máy chủ');
  });
});
