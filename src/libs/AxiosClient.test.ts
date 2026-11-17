/**
 * Bộ kiểm thử đơn vị cho AxiosClient và ApiError.
 */

import { describe, expect, it } from 'vitest';
import { ApiError, axiosClient, createAxiosClient, normalizeApiError } from './AxiosClient';

describe('AxiosClient', () => {
  describe(ApiError, () => {
    it('creates an ApiError with custom status and details', () => {
      const error = new ApiError('Not found', {
        status: 404,
        code: 'NOT_FOUND',
        details: { entity: 'Recipient' },
      });

      expect(error.name).toBe('ApiError');
      expect(error.message).toBe('Not found');
      expect(error.status).toBe(404);
      expect(error.code).toBe('NOT_FOUND');
      expect(error.details).toStrictEqual({ entity: 'Recipient' });
    });

    it('defaults to status 500 when options are omitted', () => {
      const error = new ApiError('Server crashed');

      expect(error.status).toBe(500);
      expect(error.code).toBeUndefined();
      expect(error.details).toBeUndefined();
    });
  });

  describe(normalizeApiError, () => {
    it('returns the same instance if already an ApiError', () => {
      const existing = new ApiError('Custom error', { status: 400 });
      const result = normalizeApiError(existing);

      expect(result).toBe(existing);
    });

    it('wraps a standard Error into an ApiError', () => {
      const standardError = new Error('Generic failure');
      const result = normalizeApiError(standardError);

      expect(result).toBeInstanceOf(ApiError);
      expect(result.message).toBe('Generic failure');
      expect(result.status).toBe(500);
    });

    it('wraps a raw string into an ApiError', () => {
      const result = normalizeApiError('Something went wrong');

      expect(result).toBeInstanceOf(ApiError);
      expect(result.message).toBe('Something went wrong');
      expect(result.status).toBe(500);
    });

    it('extracts errorCode, message, and details from unified backend error payload', () => {
      const fakeAxiosError = {
        isAxiosError: true,
        message: 'Request failed with status code 409',
        response: {
          status: 409,
          data: {
            success: false,
            statusCode: 409,
            error: {
              errorCode: 'DUPLICATE_SKU',
              message: 'SKU đã tồn tại trong catalog',
              details: { sku: 'GM-TEA-101' },
            },
            path: '/api/v1/products',
          },
        },
      };

      const result = normalizeApiError(fakeAxiosError);

      expect(result).toBeInstanceOf(ApiError);
      expect(result.status).toBe(409);
      expect(result.code).toBe('DUPLICATE_SKU');
      expect(result.message).toBe('SKU đã tồn tại trong catalog');
      expect(result.details).toStrictEqual({ sku: 'GM-TEA-101' });
    });
  });

  describe(createAxiosClient, () => {
    it('creates an axios instance with custom baseURL override', () => {
      const customClient = createAxiosClient({
        baseURL: 'http://custom-api:9000/api/v1',
        timeout: 5000,
      });

      expect(customClient.defaults.baseURL).toBe('http://custom-api:9000/api/v1');
      expect(customClient.defaults.timeout).toBe(5000);
    });

    it('provides a default singleton instance configured with API Gateway URL', () => {
      expect(axiosClient.defaults.baseURL).toBeDefined();
      expect(axiosClient.defaults.headers['Content-Type']).toBe('application/json');
    });
  });
});
