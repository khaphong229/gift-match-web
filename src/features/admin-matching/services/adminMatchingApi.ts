/**
 * API Service cho Quản trị Matching (SVC-3: Matching Service :3003 qua API Gateway :8080).
 *
 * AxiosClient đã tự unwrap envelope `{ success, data }`, hàm hỗ trợ cả dạng trực tiếp và dạng bọc.
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  AdminMatchingSession,
  AdminMatchingStats,
  AdminSessionsFilter,
  MatchingRuleConfig,
} from '../types';

const EMPTY_STATS: AdminMatchingStats = {
  totalSessions: 0,
  completedSessions: 0,
  failedCompensatedSessions: 0,
  pendingSessions: 0,
  successRatePercentage: 0,
  occasionBreakdown: [],
  relationshipBreakdown: [],
  averageBudget: {
    avgBudgetMin: 0,
    avgBudgetMax: 0,
  },
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const unwrapRawPayload = (raw: unknown): unknown => {
  if (isRecord(raw) && 'data' in raw && raw.data !== undefined && raw.data !== null) {
    return raw.data;
  }
  return raw;
};

const parseStatsPayload = (raw: unknown): AdminMatchingStats => {
  const payload = unwrapRawPayload(raw);
  if (!isRecord(payload) || typeof payload.totalSessions !== 'number') {
    return EMPTY_STATS;
  }

  const rawBreakdown = Array.isArray(payload.occasionBreakdown) ? payload.occasionBreakdown : [];
  const occasionBreakdown = rawBreakdown
    .filter(
      (entry): entry is { occasionSlug: string; count: number } =>
        isRecord(entry) &&
        typeof entry.occasionSlug === 'string' &&
        typeof entry.count === 'number',
    )
    .map((entry) => ({ occasionSlug: entry.occasionSlug, count: entry.count }));

  const rawRelationships = Array.isArray(payload.relationshipBreakdown)
    ? payload.relationshipBreakdown
    : [];
  const relationshipBreakdown = rawRelationships
    .filter(
      (entry): entry is { relationship: string; count: number } =>
        isRecord(entry) &&
        typeof entry.relationship === 'string' &&
        typeof entry.count === 'number',
    )
    .map((entry) => ({ relationship: entry.relationship, count: entry.count }));

  const avgBudgetRaw = isRecord(payload.averageBudget) ? payload.averageBudget : {};

  return {
    totalSessions: payload.totalSessions,
    completedSessions:
      typeof payload.completedSessions === 'number' ? payload.completedSessions : 0,
    failedCompensatedSessions:
      typeof payload.failedCompensatedSessions === 'number' ? payload.failedCompensatedSessions : 0,
    pendingSessions: typeof payload.pendingSessions === 'number' ? payload.pendingSessions : 0,
    successRatePercentage:
      typeof payload.successRatePercentage === 'number' ? payload.successRatePercentage : 0,
    occasionBreakdown,
    relationshipBreakdown,
    averageBudget: {
      avgBudgetMin: typeof avgBudgetRaw.avgBudgetMin === 'number' ? avgBudgetRaw.avgBudgetMin : 0,
      avgBudgetMax: typeof avgBudgetRaw.avgBudgetMax === 'number' ? avgBudgetRaw.avgBudgetMax : 0,
    },
  };
};

const isMatchingRuleConfig = (item: unknown): item is MatchingRuleConfig =>
  isRecord(item) &&
  typeof item.id === 'number' &&
  typeof item.ruleCode === 'string' &&
  typeof item.ruleName === 'string';

const isAdminMatchingSession = (item: unknown): item is AdminMatchingSession =>
  isRecord(item) && typeof item.id === 'string';

export const adminMatchingApi = {
  /**
   * Lấy thống kê tổng quan phiên matching (ADM05).
   *
   * @returns Thống kê tổng quan các phiên matching từ matching_db.
   */
  async getStats(): Promise<AdminMatchingStats> {
    try {
      const res = await axiosClient.get<unknown>('/admin/matching/stats');
      return parseStatsPayload(res.data);
    } catch {
      return EMPTY_STATS;
    }
  },

  /**
   * Lấy danh sách các phiên matching kèm phân trang và lọc (ADM05).
   *
   * @param filter - Bộ lọc phân trang, trạng thái và dịp tặng quà.
   * @returns Danh sách phiên matching kèm thông tin phân trang.
   */
  async getSessions(filter: AdminSessionsFilter = {}): Promise<{
    items: AdminMatchingSession[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const res = await axiosClient.get<unknown>('/admin/matching/sessions', {
        params: {
          page: filter.page ?? 1,
          limit: filter.limit ?? 15,
          status: filter.status ?? undefined,
          occasionSlug: filter.occasionSlug ?? undefined,
        },
      });

      const payload = unwrapRawPayload(res.data);
      if (!isRecord(payload)) {
        return {
          items: [],
          total: 0,
          page: filter.page ?? 1,
          limit: filter.limit ?? 15,
        };
      }

      const items = Array.isArray(payload.items)
        ? payload.items.filter(isAdminMatchingSession)
        : [];

      return {
        items,
        total: typeof payload.total === 'number' ? payload.total : items.length,
        page: typeof payload.page === 'number' ? payload.page : (filter.page ?? 1),
        limit: typeof payload.limit === 'number' ? payload.limit : (filter.limit ?? 15),
      };
    } catch {
      return {
        items: [],
        total: 0,
        page: filter.page ?? 1,
        limit: filter.limit ?? 15,
      };
    }
  },

  /**
   * Xóa một phiên matching theo ID (ADM05).
   *
   * @param sessionId - Mã phiên matching cần xóa.
   * @returns True nếu xóa thành công.
   */
  async deleteSession(sessionId: string): Promise<boolean> {
    try {
      await axiosClient.delete(`/admin/matching/sessions/${sessionId}`);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Lấy danh sách cấu hình trọng số thuật toán (ADM05).
   *
   * @returns Danh sách cấu hình trọng số thuật toán thật từ matching_db.
   */
  async getRules(): Promise<MatchingRuleConfig[]> {
    try {
      const res = await axiosClient.get<unknown>('/admin/matching/rules');
      const payload = unwrapRawPayload(res.data);
      if (!Array.isArray(payload)) {
        return [];
      }
      return payload.filter(isMatchingRuleConfig);
    } catch {
      return [];
    }
  },

  /**
   * Cập nhật trọng số, giới hạn trần hoặc bật/tắt một luật matching (ADM05).
   *
   * @param id - ID của quy tắc matching.
   * @param data - Dữ liệu cập nhật trọng số, giới hạn trần hoặc trạng thái bật/tắt.
   * @returns True nếu cập nhật thành công.
   */
  async updateRule(
    id: number,
    data: { scoreDelta?: number; maxCap?: number | null; isActive?: boolean },
  ): Promise<boolean> {
    try {
      await axiosClient.patch(`/admin/matching/rules/${id}`, data);
      return true;
    } catch {
      return false;
    }
  },
};
