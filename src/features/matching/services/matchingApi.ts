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
import { defaultMockProducts } from './matchingMocks';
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

    try {
      const response = await axiosClient.post<
        { data?: BackendMatchingSession } | BackendMatchingSession
      >('/matching/sessions', payload);

      const session = extractSessionFromResponse(response.data);

      if (session?.recommendations && session.recommendations.length > 0) {
        const products = session.recommendations.map((rec, idx) =>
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
            sessionId: session.id,
          },
        };
      }
    } catch (error) {
      console.warn(
        '[matchingApi] Gọi POST /matching/sessions thất bại, kích hoạt cơ chế fallback dữ liệu chuẩn MVP:',
        error,
      );
    }

    // Mock Fallback thông minh: điều chỉnh điểm và số lượng dựa theo tiêu chí
    const adjustedProducts = defaultMockProducts.map((p) => {
      let score = p.matchScore;
      if (p.price < criteria.budgetMin || p.price > criteria.budgetMax) {
        score = Math.max(5, score - 2.5);
      }
      return { ...p, matchScore: Number(score.toFixed(1)) };
    });

    return {
      success: true,
      data: {
        criteria,
        understandingScore: computeUnderstandingScore(criteria),
        astrologyInsight: computeAstrologyInsight(criteria),
        totalMatched: adjustedProducts.length,
        products: adjustedProducts,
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
        match: 'MATCH_SCORE',
        price_asc: 'PRICE_ASC',
        price_desc: 'PRICE_DESC',
      };

      const params: Record<string, unknown> = {};
      if (filter.budgetMin && filter.budgetMin > 0) {
        params.minPrice = filter.budgetMin;
      }
      if (filter.budgetMax && filter.budgetMax < 2_000_000) {
        params.maxPrice = filter.budgetMax;
      }
      if (filter.sortBy && sortByMap[filter.sortBy]) {
        params.sortBy = sortByMap[filter.sortBy];
      }

      const response = await axiosClient.get<{
        sessionId: string;
        totalRecommendations: number;
        recommendations: BackendMatchingRecommendation[];
      }>(`/matching/sessions/${sessionId}/recommendations`, { params });

      return response.data.recommendations.map(mapBackendRecommendationToGiftProduct);
    } catch {
      return [];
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
      const response = await axiosClient.get<BackendMatchingSession>(
        `/matching/sessions/${sessionId}`,
      );
      return response.data;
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
