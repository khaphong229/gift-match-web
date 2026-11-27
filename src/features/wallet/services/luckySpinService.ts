/**
 * Dịch vụ HTTP gọi các endpoint Vòng Quay May Mắn (`SVC-5`) qua API Gateway (`:8080/api/v1`),
 * đảm bảo cơ chế Idempotency-Key và lọc trắng payload chống gian lận kết quả.
 */

import { buildIdempotentConfig, createIdempotencyKey } from '@/features/billing/utils/billingHttp';
import type {
  ExecuteLuckySpinRequestDto,
  ExecuteLuckySpinResponseDto,
  LuckySpinConfigResponseDto,
  LuckySpinHistoryQueryParams,
  LuckySpinHistoryResponseDto,
} from '@/features/wallet/types/luckySpin.types';
import { axiosClient } from '@/libs/AxiosClient';

const ISO_DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/u;

/**
 * Checks whether an optional date filter string conforms to `YYYY-MM-DD`.
 *
 * @param value - Candidate date string.
 * @returns `true` when `value` is a valid `YYYY-MM-DD` date string.
 */
const isValidIsoDateString = (value: string | undefined): value is string =>
  typeof value === 'string' && ISO_DATE_REGEX.test(value.trim());

/**
 * HTTP client methods for GiftMatch Lucky Spin configuration, execution, and spin history (`SVC-5`).
 */
export const luckySpinService = {
  /**
   * Fetches the active public wheel configuration and slots (`GET /wallet/lucky-spin/config`).
   *
   * @returns Active config version, free/paid spin policy flags, cost, and ordered slots.
   */
  async getConfig(): Promise<LuckySpinConfigResponseDto> {
    const response = await axiosClient.get<LuckySpinConfigResponseDto>('/wallet/lucky-spin/config');
    return response.data;
  },

  /**
   * Executes a single Lucky Spin (`POST /wallet/lucky-spin`) with strict anti-cheat whitelisting.
   * Only sends `{ userId, mode, idempotencyKey }` in body alongside `Idempotency-Key` header.
   *
   * @param input - User ID, optional spin mode (`FREE` or `PAID`), and optional idempotency key.
   * @returns Server-determined spin outcome, ledger references, and updated balance/quota snapshot.
   */
  async executeSpin(input: ExecuteLuckySpinRequestDto): Promise<ExecuteLuckySpinResponseDto> {
    const cleanKey = input.idempotencyKey?.trim();
    const idempotencyKey =
      cleanKey && cleanKey.length > 0 ? cleanKey : createIdempotencyKey('lucky-spin');

    const safeBody: ExecuteLuckySpinRequestDto = {
      userId: Math.trunc(input.userId),
      ...(input.mode === 'FREE' || input.mode === 'PAID' ? { mode: input.mode } : {}),
      idempotencyKey,
    };

    const response = await axiosClient.post<ExecuteLuckySpinResponseDto>(
      '/wallet/lucky-spin',
      safeBody,
      buildIdempotentConfig(idempotencyKey),
    );
    return response.data;
  },

  /**
   * Fetches paginated spin history and today's spin quota (`GET /wallet/lucky-spin/history`).
   *
   * @param query - Required `userId` plus optional pagination, mode, rewardType, and date bounds.
   * @returns Paginated spin log entries and `todayQuota` counters.
   */
  async getHistory(query: LuckySpinHistoryQueryParams): Promise<LuckySpinHistoryResponseDto> {
    const params: Record<string, string | number> = {
      userId: Math.trunc(query.userId),
      page: query.page && query.page > 0 ? Math.trunc(query.page) : 1,
      limit: query.limit && query.limit > 0 ? Math.trunc(query.limit) : 10,
    };

    if (query.mode === 'FREE' || query.mode === 'PAID') {
      params.mode = query.mode;
    }

    if (query.rewardType) {
      params.rewardType = query.rewardType;
    }

    if (isValidIsoDateString(query.fromDate)) {
      params.fromDate = query.fromDate.trim();
    }

    if (isValidIsoDateString(query.toDate)) {
      params.toDate = query.toDate.trim();
    }

    const response = await axiosClient.get<LuckySpinHistoryResponseDto>(
      '/wallet/lucky-spin/history',
      { params },
    );
    return response.data;
  },
};
