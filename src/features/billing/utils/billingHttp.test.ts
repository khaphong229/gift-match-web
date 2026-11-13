import { describe, expect, it } from 'vitest';
import { ApiError } from '@/libs/AxiosClient';
import {
  buildIdempotentConfig,
  createIdempotencyKey,
  extractBillingError,
  formatCoinAmount,
  formatDateTimeVi,
} from './billingHttp';
import type { BillingApiErrorInfo } from './billingHttp';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

describe('billingHttp utilities', () => {
  describe('error extraction', () => {
    it('prioritizes details.errorCode and includes requestId from ApiError details', () => {
      const apiError = new ApiError('Request failed', {
        status: 409,
        code: 'ERR_BAD_REQUEST',
        details: {
          errorCode: 'ALREADY_CHECKED_IN_TODAY',
          message: 'Hôm nay bạn đã điểm danh nhận xu rồi',
          requestId: 'req-checkin-01',
        },
      });

      const info: BillingApiErrorInfo = extractBillingError(apiError, 'Lỗi mặc định');

      expect(info).toStrictEqual({
        status: 409,
        errorCode: 'ALREADY_CHECKED_IN_TODAY',
        message: 'Hôm nay bạn đã điểm danh nhận xu rồi',
        requestId: 'req-checkin-01',
      });
    });

    it('falls back to ApiError.code when details.errorCode is absent', () => {
      const apiError = new ApiError('Gateway timeout', {
        status: 504,
        code: 'GATEWAY_TIMEOUT',
        details: {},
      });

      const info = extractBillingError(apiError, 'Không thể kết nối');

      expect(info).toStrictEqual({
        status: 504,
        errorCode: 'GATEWAY_TIMEOUT',
        message: 'Gateway timeout',
      });
    });

    it('returns UNKNOWN_ERROR and fallback message for non-ApiError values', () => {
      const fromError = extractBillingError(new Error('Network down'), 'Lỗi dự phòng');
      const fromNull = extractBillingError(null, 'Lỗi dự phòng');

      expect(fromError).toStrictEqual({
        status: 500,
        errorCode: 'UNKNOWN_ERROR',
        message: 'Network down',
      });
      expect(fromNull).toStrictEqual({
        status: 500,
        errorCode: 'UNKNOWN_ERROR',
        message: 'Lỗi dự phòng',
      });
    });
  });

  describe('idempotency helpers', () => {
    it('generates UUID keys with optional trimmed prefix', () => {
      const plainKey = createIdempotencyKey();
      const prefixedKey = createIdempotencyKey('spin');

      expect(plainKey).toMatch(UUID_REGEX);
      expect(prefixedKey.startsWith('spin-')).toBeTruthy();
      expect(prefixedKey.slice(5)).toMatch(UUID_REGEX);
    });

    it('builds Idempotency-Key header config from provided or generated key', () => {
      const explicitConfig = buildIdempotentConfig('custom-idem-key-01');
      const generatedConfig = buildIdempotentConfig();

      expect(explicitConfig).toStrictEqual({
        headers: {
          'Idempotency-Key': 'custom-idem-key-01',
        },
      });
      expect(generatedConfig.headers['Idempotency-Key']).toMatch(UUID_REGEX);
    });
  });

  describe('formatting helpers', () => {
    it('formats positive, negative, zero, and non-finite coin amounts', () => {
      expect(formatCoinAmount(0)).toBe('0');
      expect(formatCoinAmount(1250)).toBe('1.250');
      expect(formatCoinAmount(-15_000)).toBe('-15.000');
      expect(formatCoinAmount(Number.NaN)).toBe('0');
    });

    it('formats ISO timestamps in Vietnam timezone and returns em-dash for invalid inputs', () => {
      expect(formatDateTimeVi('2026-11-13T07:30:00.000Z')).toBe('14:30 13/11/2026');
      expect(formatDateTimeVi(null)).toBe('—');
      expect(formatDateTimeVi('')).toBe('—');
      expect(formatDateTimeVi('not-a-date')).toBe('—');
    });
  });
});
