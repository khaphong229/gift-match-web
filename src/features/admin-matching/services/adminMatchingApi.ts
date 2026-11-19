/**
 * API Service cho Quản trị Matching (SVC-3: Matching Service :3003 qua API Gateway :8080).
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  AdminMatchingSession,
  AdminMatchingStats,
  AdminSessionsFilter,
  MatchingRuleConfig,
} from '../types';

const fallbackStats: AdminMatchingStats = {
  totalSessions: 20,
  completedSessions: 18,
  failedCompensatedSessions: 2,
  pendingSessions: 0,
  successRatePercentage: 90.0,
  occasionBreakdown: [
    { occasionSlug: 'sinh-nhat', count: 9 },
    { occasionSlug: '20-10', count: 5 },
    { occasionSlug: '20-11', count: 3 },
    { occasionSlug: 'tet', count: 2 },
    { occasionSlug: 'ky-niem', count: 1 },
  ],
  averageBudget: {
    avgBudgetMin: 250000,
    avgBudgetMax: 950000,
  },
};

const fallbackRules: MatchingRuleConfig[] = [
  {
    id: 1,
    ruleCode: 'INTEREST_MATCH',
    ruleName: 'Cộng điểm khớp Tag sở thích của người nhận (Tầng 1)',
    tierLevel: 1,
    scoreDelta: 1.5,
    maxCap: 3.0,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    ruleCode: 'MEANING_MATCH',
    ruleName: 'Cộng điểm khớp thông điệp Ý nghĩa món quà (Tầng 2)',
    tierLevel: 2,
    scoreDelta: 1.2,
    maxCap: 1.2,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 3,
    ruleCode: 'BUDGET_FIT',
    ruleName: 'Cộng điểm nằm trong khoảng ngân sách tối ưu (Tầng 2)',
    tierLevel: 2,
    scoreDelta: 0.8,
    maxCap: 0.8,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 4,
    ruleCode: 'RATING_BONUS',
    ruleName: 'Cộng điểm sản phẩm có đánh giá >= 4.8 sao (Tầng 2)',
    tierLevel: 2,
    scoreDelta: 0.5,
    maxCap: 0.5,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 5,
    ruleCode: 'DUPLICATE_GIFT_PENALTY',
    ruleName: 'Trừ điểm nếu món quà đã từng tặng trong lịch sử',
    tierLevel: 1,
    scoreDelta: -2.5,
    maxCap: -2.5,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 6,
    ruleCode: 'BUDGET_PROXIMITY',
    ruleName: 'Cộng điểm tiệm cận trần ngân sách Sweet Spot (65%-98%)',
    tierLevel: 2,
    scoreDelta: 1.0,
    maxCap: 1.0,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 7,
    ruleCode: 'MMR_DIVERSITY',
    ruleName: 'Đa dạng hóa danh mục gợi ý MMR (Lambda: 0.1 - 1.0)',
    tierLevel: 3,
    scoreDelta: 0.7,
    maxCap: 1.0,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
];

export const adminMatchingApi = {
  /**
   * Lấy thống kê tổng quan phiên matching (ADM05).
   */
  async getStats(): Promise<AdminMatchingStats> {
    try {
      const res = await axiosClient.get<{
        success: boolean;
        data: AdminMatchingStats;
      }>('/matching/admin/stats');
      return res.data.data ?? fallbackStats;
    } catch {
      return fallbackStats;
    }
  },

  /**
   * Lấy danh sách các phiên matching kèm phân trang và lọc (ADM05).
   */
  async getSessions(filter: AdminSessionsFilter = {}): Promise<{
    items: AdminMatchingSession[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const res = await axiosClient.get<{
        success: boolean;
        data: {
          items: AdminMatchingSession[];
          total: number;
          page: number;
          limit: number;
        };
      }>('/matching/admin/sessions', {
        params: {
          page: filter.page ?? 1,
          limit: filter.limit ?? 15,
          status: filter.status || undefined,
          occasionSlug: filter.occasionSlug || undefined,
        },
      });

      return (
        res.data.data ?? {
          items: [],
          total: 0,
          page: 1,
          limit: 15,
        }
      );
    } catch {
      return {
        items: [],
        total: 0,
        page: 1,
        limit: 15,
      };
    }
  },

  /**
   * Xóa một phiên matching theo ID (ADM05).
   */
  async deleteSession(sessionId: string): Promise<boolean> {
    try {
      await axiosClient.delete(`/matching/admin/sessions/${sessionId}`);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Lấy danh sách cấu hình trọng số thuật toán (ADM05).
   */
  async getRules(): Promise<MatchingRuleConfig[]> {
    try {
      const res = await axiosClient.get<{
        success: boolean;
        data: MatchingRuleConfig[];
      }>('/matching/admin/rules');
      return res.data.data ?? fallbackRules;
    } catch {
      return fallbackRules;
    }
  },

  /**
   * Cập nhật trọng số hoặc bật/tắt một luật matching (ADM05).
   */
  async updateRule(
    id: number,
    data: { scoreDelta?: number; isActive?: boolean },
  ): Promise<boolean> {
    try {
      await axiosClient.patch(`/matching/admin/rules/${id}`, data);
      return true;
    } catch {
      return false;
    }
  },
};
