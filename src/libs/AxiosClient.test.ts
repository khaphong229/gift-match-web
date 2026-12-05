/**
 * Bộ kiểm thử đơn vị cho AxiosClient, ApiError và unwrapApiResponse.
 */

import { describe, expect, it } from 'vitest';
import type { AxiosResponseWithMeta } from './AxiosClient';
import {
  ApiError,
  axiosClient,
  createAxiosClient,
  normalizeApiError,
  normalizeBaseUrl,
  unwrapApiResponse,
} from './AxiosClient';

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

    it('extracts top-level errorCode when error envelope is flat', () => {
      const fakeAxiosError = {
        isAxiosError: true,
        message: 'Request failed with status code 422',
        response: {
          status: 422,
          data: {
            statusCode: 422,
            errorCode: 'INVALID_PRODUCT_PRICE',
            message: 'Giá bán sản phẩm phải là số nguyên dương.',
          },
        },
      };

      const result = normalizeApiError(fakeAxiosError);

      expect(result).toBeInstanceOf(ApiError);
      expect(result.status).toBe(422);
      expect(result.code).toBe('INVALID_PRODUCT_PRICE');
      expect(result.message).toBe('Giá bán sản phẩm phải là số nguyên dương.');
    });
  });

  describe(normalizeBaseUrl, () => {
    it('defaults to /api/v1 when rawUrl is omitted or empty', () => {
      expect(normalizeBaseUrl()).toBe('/api/v1');
      expect(normalizeBaseUrl('')).toBe('/api/v1');
    });

    it('ensures /api/v1 suffix for host-only or /api base URLs', () => {
      expect(normalizeBaseUrl('http://localhost:8080')).toBe('http://localhost:8080/api/v1');
      expect(normalizeBaseUrl('http://localhost:8080/')).toBe('http://localhost:8080/api/v1');
      expect(normalizeBaseUrl('http://localhost:8080/api')).toBe('http://localhost:8080/api/v1');
      expect(normalizeBaseUrl('/api')).toBe('/api/v1');
    });

    it('preserves existing /api/v1 suffix without duplicating it', () => {
      expect(normalizeBaseUrl('http://localhost:8080/api/v1')).toBe('http://localhost:8080/api/v1');
      expect(normalizeBaseUrl('http://localhost:8080/api/v1/')).toBe(
        'http://localhost:8080/api/v1',
      );
      expect(normalizeBaseUrl('/api/v1')).toBe('/api/v1');
    });
  });

  describe(createAxiosClient, () => {
    it('creates an axios instance with custom baseURL override normalized to /api/v1', () => {
      const customClient = createAxiosClient({
        baseURL: 'http://custom-api:9000/api',
        timeout: 5000,
      });

      expect(customClient.defaults.baseURL).toBe('http://custom-api:9000/api/v1');
      expect(customClient.defaults.timeout).toBe(5000);
    });

    it('provides a default singleton instance configured with API Gateway URL ending in /api/v1', () => {
      expect(axiosClient.defaults.baseURL).toMatch(/\/api\/v1$/u);
      expect(axiosClient.defaults.headers['Content-Type']).toBe('application/json');
    });

    it('preserves /v1 in baseURL and avoids duplicating /v1 or /api/v1 prefixes', async () => {
      const client = createAxiosClient({
        baseURL: 'http://localhost:8080/api/v1/',
      });
      const requestedUrls: string[] = [];

      client.defaults.adapter = async (config) => {
        requestedUrls.push(`${config.baseURL ?? ''}${config.url ?? ''}`);
        await Promise.all([]);
        return {
          data: { ok: true },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      };

      expect(client.defaults.baseURL).toBe('http://localhost:8080/api/v1');

      await client.post('/auth/email/login', {});
      await client.get('/v1/events');
      await client.get('/api/v1/products');

      expect(requestedUrls).toStrictEqual([
        'http://localhost:8080/api/v1/auth/email/login',
        'http://localhost:8080/api/v1/events',
        'http://localhost:8080/api/v1/products',
      ]);
    });

    it('preserves top-level pagination meta on axios response when unwrapping paginated envelopes', async () => {
      const client = createAxiosClient({
        baseURL: 'http://localhost:8080/api/v1',
      });
      const expectedMeta = {
        page: 1,
        limit: 8,
        total: 12,
        totalPages: 2,
        hasNext: true,
        hasPrev: false,
      };
      client.defaults.adapter = async (config) => {
        await Promise.all([]);
        return {
          data: {
            success: true,
            statusCode: 200,
            message: 'Thành công',
            data: [{ id: 'wd-1' }],
            meta: expectedMeta,
          },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      };

      const response: AxiosResponseWithMeta = await client.get('/wallet/withdrawals');

      expect(response.data).toStrictEqual([{ id: 'wd-1' }]);
      expect(response.meta).toStrictEqual(expectedMeta);
    });
  });

  describe(unwrapApiResponse, () => {
    it('unwraps successful API envelopes', () => {
      const data = [{ id: 1 }];

      expect(
        unwrapApiResponse({
          success: true,
          statusCode: 200,
          message: 'Thành công',
          data,
        }),
      ).toBe(data);
    });

    it('preserves non-envelope response bodies', () => {
      const data = [{ id: 1 }];

      expect(unwrapApiResponse(data)).toBe(data);
    });

    it('surfaces failed API envelopes as errors', () => {
      expect(() =>
        unwrapApiResponse({
          success: false,
          statusCode: 400,
          message: 'Yêu cầu không hợp lệ',
          data: null,
        }),
      ).toThrow('Yêu cầu không hợp lệ');
    });
  });
});
