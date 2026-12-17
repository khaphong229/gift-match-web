/**
 * API Service cho feature Matching (Gợi Ý Quà Tặng).
 *
 * Giao tiếp trực tiếp với API Gateway (:8080/api/v1/matching/*) kết nối SVC-3 (Matching Service).
 * Hỗ trợ tạo phiên Saga (POST /matching/sessions), lấy chi tiết phiên, lọc kết quả
 * và lưu sản phẩm đã gợi ý vào DB (matching_db / user_db).
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  GiftProduct,
  GigiAiIntentResult,
  MatchingApiResponse,
  MatchingCriteria,
  MatchingFilter,
} from '../types';
import { computeAstrologyInsight } from '../utils/astrology';
import {
  buildCreateSessionPayload,
  computeUnderstandingScore,
  extractSessionFromResponse,
  getStoredUserId,
  mapBackendRecommendationToGiftProduct,
} from './matchingPayloadMapper';
import type {
  BackendMatchingRecommendation,
  BackendMatchingSession,
} from './matchingPayloadMapper';

export { defaultMockAstrology, defaultMockProducts } from './matchingMocks';

export const matchingApi = {
  /**
   * Gửi tiêu chí matching và nhận danh sách gợi ý quà tặng từ GiGi (kết nối SVC-3 qua API Gateway).
   *
   * @param criteria - Tiêu chí người nhận quà.
   * @returns Dữ liệu phân tích và danh sách sản phẩm quà tặng.
   */
  async getRecommendations(criteria: MatchingCriteria): Promise<MatchingApiResponse> {
    const userId = getStoredUserId();
    const payload = buildCreateSessionPayload(criteria, userId);

    const response = await axiosClient.post<
      { data?: BackendMatchingSession } | BackendMatchingSession
    >('/matching/sessions', payload);

    const session = extractSessionFromResponse(response.data);
    const products = (session?.recommendations ?? []).map((rec, idx) =>
      mapBackendRecommendationToGiftProduct(rec, idx),
    );

    return {
      success: true,
      data: {
        criteria,
        understandingScore: computeUnderstandingScore(criteria),
        astrologyInsight: computeAstrologyInsight(criteria),
        totalMatched: products.length,
        products,
        sessionId: session?.id,
      },
    };
  },

  /**
   * Bật/tắt lưu sản phẩm vào Wishlist (SVC-1) và đồng thời lưu vào matching_db (SVC-3).
   *
   * @param productId - Mã ID sản phẩm.
   * @param isWishlisted - Trạng thái mong muốn.
   * @param meta - Thông tin bổ sung cho bản ghi recipient_saved_product.
   */
  async toggleWishlist(
    productId: string,
    isWishlisted: boolean,
    meta?: {
      productName?: string;
      price?: number;
      recipientId?: number;
      sessionId?: string;
      matchScore?: number;
    },
  ): Promise<void> {
    try {
      if (isWishlisted) {
        const userId = getStoredUserId();
        await Promise.allSettled([
          axiosClient.post('/wishlists/items', { productId }),
          axiosClient.post('/matching/saved-products', {
            userId,
            recipientId: meta?.recipientId ?? 1,
            productId: Number(productId) || 101,
            sessionId: meta?.sessionId,
            productName: meta?.productName ?? `Sản phẩm #${productId}`,
            price: meta?.price ?? 200_000,
            matchScore: meta?.matchScore ?? 9,
          }),
        ]);
      } else {
        await axiosClient.delete(`/wishlists/items/${productId}`);
      }
    } catch {
      // Fallback không ném lỗi để UI lạc quan (optimistic UI) hoạt động trơn tru
    }
  },

  /**
   * Lọc và sắp xếp lại kết quả gợi ý của một phiên qua SVC-3 (/matching/sessions/:id/recommendations).
   *
   * @param sessionId - Mã định danh UUID của phiên matching.
   * @param filter - Bộ lọc nâng cao (khoảng giá, sắp xếp).
   * @returns Danh sách sản phẩm gợi ý sau khi lọc từ backend.
   */
  async filterRecommendations(
    sessionId: string,
    filter: Partial<MatchingFilter>,
  ): Promise<GiftProduct[]> {
    try {
      const sortByMap: Record<string, string> = {
        match: 'SCORE_DESC',
        price_asc: 'PRICE_ASC',
        price_desc: 'PRICE_DESC',
      };

      const params: Record<string, unknown> = {};
      if (filter.budgetMin && filter.budgetMin > 0) {
        params.minPrice = filter.budgetMin;
      }
      if (filter.budgetMax && filter.budgetMax > 0 && filter.budgetMax < 5_000_000) {
        params.maxPrice = filter.budgetMax;
      }
      if (filter.tier === 1 || filter.tier === 2) {
        params.tier = filter.tier;
      }
      if (filter.sortBy && sortByMap[filter.sortBy]) {
        params.sortBy = sortByMap[filter.sortBy];
      }

      const response = await axiosClient.get<
        | BackendMatchingRecommendation[]
        | { recommendations?: BackendMatchingRecommendation[] }
        | { data?: BackendMatchingRecommendation[] }
      >(`/matching/sessions/${sessionId}/recommendations`, { params });

      const raw = response.data;
      let list: BackendMatchingRecommendation[] = [];
      if (Array.isArray(raw)) {
        list = raw;
      } else if (raw && typeof raw === 'object') {
        if ('recommendations' in raw && Array.isArray(raw.recommendations)) {
          list = raw.recommendations;
        } else if ('data' in raw && Array.isArray(raw.data)) {
          list = raw.data;
        }
      }

      return list.map((rec, idx) => mapBackendRecommendationToGiftProduct(rec, idx));
    } catch {
      return [];
    }
  },

  /**
   * Lấy danh sách lịch sử phiên gợi ý theo userId có phân trang (SVC-3 GET /matching/sessions).
   *
   * @param page - Trang hiện tại.
   * @param limit - Số phiên trên mỗi trang.
   * @returns Danh sách phiên gợi ý và thông tin phân trang.
   */
  async listSessions(
    page = 1,
    limit = 5,
  ): Promise<{
    items: BackendMatchingSession[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const userId = getStoredUserId();
      const response = await axiosClient.get<
        | BackendMatchingSession[]
        | { items?: BackendMatchingSession[]; total?: number; page?: number; limit?: number }
        | {
            data?: {
              items?: BackendMatchingSession[];
              total?: number;
              page?: number;
              limit?: number;
            };
          }
      >('/matching/sessions', { params: { userId, page, limit } });

      const raw = response.data;
      if (Array.isArray(raw)) {
        return { items: raw, total: raw.length, page, limit };
      }
      const payload = raw && typeof raw === 'object' && 'data' in raw && raw.data ? raw.data : raw;
      if (
        payload &&
        typeof payload === 'object' &&
        'items' in payload &&
        Array.isArray(payload.items)
      ) {
        return {
          items: payload.items,
          total: typeof payload.total === 'number' ? payload.total : payload.items.length,
          page: typeof payload.page === 'number' ? payload.page : page,
          limit: typeof payload.limit === 'number' ? payload.limit : limit,
        };
      }
      return { items: [], total: 0, page, limit };
    } catch {
      return { items: [], total: 0, page, limit };
    }
  },

  /**
   * Xóa một phiên gợi ý khỏi lịch sử (SVC-3 DELETE /matching/sessions/:id).
   *
   * @param sessionId - Mã UUID phiên cần xóa.
   * @returns True nếu xóa thành công.
   */
  async deleteSession(sessionId: string): Promise<boolean> {
    try {
      await axiosClient.delete(`/matching/sessions/${sessionId}`);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Lấy chi tiết phiên gợi ý từ SVC-3.
   *
   * @param sessionId - Mã định danh UUID của phiên matching.
   * @returns Thông tin phiên gợi ý hoặc null nếu không tìm thấy.
   */
  async getSession(sessionId: string): Promise<BackendMatchingSession | null> {
    try {
      const response = await axiosClient.get<
        { data?: BackendMatchingSession } | BackendMatchingSession
      >(`/matching/sessions/${sessionId}`);
      return extractSessionFromResponse(response.data) ?? null;
    } catch {
      return null;
    }
  },

  /**
   * GiGi AI Semantic Parser & Guardrails (SVC-3 /matching/ai/parse-intent).
   * Phân tích câu nói tự do của người dùng bằng AI (hoặc quy tắc thông minh) và bảo vệ phạm vi tư vấn.
   *
   * @param message - Tin nhắn người dùng nhập.
   * @param context - Ngữ cảnh hội thoại nhiều lượt và tiêu chí hồ sơ đang tìm quà.
   * @returns Kết quả phân tích tiêu chí hoặc lời từ chối ngoài luồng.
   */
  async parseAiIntent(
    message: string,
    context?: {
      history?: { sender: 'user' | 'gigi'; text: string }[];
      currentCriteria?: Partial<MatchingCriteria>;
      currentStep?: 'recipient' | 'occasion' | 'budget' | 'interests' | 'results';
    },
  ): Promise<GigiAiIntentResult> {
    try {
      const response = await axiosClient.post<
        { success?: boolean; data?: GigiAiIntentResult } | GigiAiIntentResult
      >('/matching/ai/parse-intent', {
        message,
        ...context,
      });

      const raw = response.data;
      if (raw && typeof raw === 'object') {
        if ('data' in raw && raw.data) {
          return raw.data;
        }
        if ('isGiftRelated' in raw) {
          return raw;
        }
      }
      return {
        isGiftRelated: true,
        extractedCriteria: {},
        source: 'rule_based_fallback',
      };
    } catch {
      return {
        isGiftRelated: true,
        extractedCriteria: {},
        source: 'rule_based_fallback',
      };
    }
  },
};
