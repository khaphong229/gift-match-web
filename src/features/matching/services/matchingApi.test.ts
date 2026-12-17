/**
 * Bộ kiểm thử đơn vị cho matchingApi (kết nối SVC-3 Matching Service qua API Gateway).
 */

import { describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import type { MatchingCriteria } from '../types';
import { matchingApi } from './matchingApi';

describe('matchingApi service', () => {
  const sampleCriteria: MatchingCriteria = {
    recipientName: 'Mẹ',
    relationship: 'parent',
    occasion: 'Sinh nhật',
    understandingLevel: 'moderate',
    interests: ['Uống trà', 'Chăm sóc sức khỏe'],
    meanings: ['Biết ơn', 'Sức khỏe'],
    budgetMin: 200_000,
    budgetMax: 800_000,
    recipientId: 1,
  };

  it('should call POST /matching/sessions with mapped payload and return recommendations', async () => {
    const mockBackendSession = {
      id: 'session-uuid-123',
      userId: 1,
      recipientId: 1,
      relationship: 'PARENT',
      occasionSlug: 'sinh-nhat',
      budgetMin: 200_000,
      budgetMax: 800_000,
      status: 'COMPLETED',
      recommendations: [
        {
          id: 10,
          sessionId: 'session-uuid-123',
          productId: 201,
          productName: 'Combo sản phẩm bầu và quần lót',
          price: 200_000,
          thumbnailUrl: 'https://cf.shopee.vn/file/img1',
          affiliateUrl:
            'https://go.isclix.com/deep_link/7109316026742958272?url=https%3A%2F%2Fshopee.vn%2Fproduct%2F1',
          matchScore: 9.4,
          tierMatched: 1,
          scoreBreakdown: { interestScore: 3, budgetFitScore: 2.5 },
          matchReasons: ['Khớp với ngân sách 200.000đ - 800.000đ'],
          meaningStatement: '“Biết ơn người đã dẫn đường”',
          rankOrder: 1,
        },
      ],
      createdAt: '2026-11-16T12:00:00Z',
    };

    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
      data: mockBackendSession,
    });

    const result = await matchingApi.getRecommendations(sampleCriteria);

    expect(postSpy).toHaveBeenCalledWith('/matching/sessions', {
      userId: 1,
      recipientId: 1,
      recipientName: 'Mẹ',
      relationship: 'PARENT',
      occasionSlug: 'sinh-nhat',
      interestSlugs: ['tra-thao-moc', 'cham-soc-suc-khoe'],
      meaningSlugs: ['biet-on', 'suc-khoe'],
      budgetMin: 200_000,
      budgetMax: 800_000,
      useCoinBoost: false,
    });

    expect(result.success).toBeTruthy();
    expect(result.data.sessionId).toBe('session-uuid-123');
    expect(result.data.totalMatched).toBe(1);
    expect(result.data.products[0]).toMatchObject({
      id: '201',
      merchantName: 'Shopee',
      matchScore: 9.4,
      tier: 1,
    });
  });

  it('should propagate error instead of returning mock products when POST /matching/sessions fails', async () => {
    vi.spyOn(axiosClient, 'post').mockRejectedValueOnce(new Error('Network error'));

    await expect(matchingApi.getRecommendations(sampleCriteria)).rejects.toThrow('Network error');
  });

  it('should call wishlist and saved-product APIs when toggleWishlist is true', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValue({ data: null });

    await matchingApi.toggleWishlist('201', true, {
      productName: 'Hộp trà Shan Tuyết',
      price: 289_000,
      recipientId: 1,
      sessionId: 'session-uuid-123',
      matchScore: 9.4,
    });

    expect(postSpy).toHaveBeenCalledWith('/wishlists/items', { productId: '201' });
    expect(postSpy).toHaveBeenCalledWith('/matching/saved-products', {
      userId: 1,
      recipientId: 1,
      productId: 201,
      sessionId: 'session-uuid-123',
      productName: 'Hộp trà Shan Tuyết',
      price: 289_000,
      matchScore: 9.4,
    });
  });

  it('should call DELETE /wishlists/items/:id when toggleWishlist is false', async () => {
    const deleteSpy = vi.spyOn(axiosClient, 'delete').mockResolvedValueOnce({ data: null });

    await matchingApi.toggleWishlist('201', false);

    expect(deleteSpy).toHaveBeenCalledWith('/wishlists/items/201');
  });

  it('should query /matching/sessions/:id/recommendations with array response and tier/sortBy params', async () => {
    const mockRecommendations = [
      {
        productId: 205,
        productName: 'Túi Treo Khung Xe Đạp',
        price: 230_600,
        matchScore: 8.5,
        tierMatched: 1,
        matchReasons: ['Hợp ngân sách'],
      },
    ];

    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
      data: mockRecommendations,
    });

    const products = await matchingApi.filterRecommendations('session-123', {
      budgetMin: 200_000,
      budgetMax: 500_000,
      tier: 1,
      sortBy: 'match',
    });

    expect(getSpy).toHaveBeenCalledWith('/matching/sessions/session-123/recommendations', {
      params: {
        minPrice: 200_000,
        maxPrice: 500_000,
        tier: 1,
        sortBy: 'SCORE_DESC',
      },
    });
    expect(products[0]?.id).toBe('205');
    expect(products[0]?.tier).toBe(1);
  });

  it('should call GET /matching/sessions and DELETE /matching/sessions/:id', async () => {
    const getSpy = vi.spyOn(axiosClient, 'get').mockResolvedValueOnce({
      data: {
        items: [
          {
            id: 'sess-1',
            userId: 1,
            recipientId: 1,
            relationship: 'FRIEND',
            occasionSlug: 'sinh-nhat',
            budgetMin: 100_000,
            budgetMax: 500_000,
            status: 'COMPLETED',
            recommendations: [],
            createdAt: '2026-12-17T00:00:00Z',
          },
        ],
        total: 1,
        page: 1,
        limit: 5,
      },
    });
    const deleteSpy = vi
      .spyOn(axiosClient, 'delete')
      .mockResolvedValueOnce({ data: { deleted: true } });

    const listRes = await matchingApi.listSessions(1, 5);
    expect(getSpy).toHaveBeenCalledWith('/matching/sessions', {
      params: { userId: 1, page: 1, limit: 5 },
    });
    expect(listRes.items).toHaveLength(1);

    const deleted = await matchingApi.deleteSession('sess-1');
    expect(deleteSpy).toHaveBeenCalledWith('/matching/sessions/sess-1');
    expect(deleted).toBeTruthy();
  });

  it('should call POST /matching/ai/parse-intent and return parsed result', async () => {
    const mockAiResponse = {
      isGiftRelated: true,
      extractedCriteria: {
        relationship: 'mother',
        recipientName: 'Mẹ',
        occasionSlug: '20-10',
        budgetMax: 500_000,
      },
      source: 'gemini',
    };

    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
      data: mockAiResponse,
    });

    const result = await matchingApi.parseAiIntent('Tìm quà 20/10 cho mẹ 500k');

    expect(postSpy).toHaveBeenCalledWith('/matching/ai/parse-intent', {
      message: 'Tìm quà 20/10 cho mẹ 500k',
    });
    expect(result.isGiftRelated).toBeTruthy();
    expect(result.extractedCriteria.relationship).toBe('mother');
  });

  it('should fallback gracefully when parseAiIntent network call fails', async () => {
    vi.spyOn(axiosClient, 'post').mockRejectedValueOnce(new Error('Network error'));

    const result = await matchingApi.parseAiIntent('hãy gợi ý quà');

    expect(result.isGiftRelated).toBeTruthy();
    expect(result.source).toBe('rule_based_fallback');
  });

  it('should map custom romantic anniversary occasion to ky-niem occasionSlug in session payload', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValue({
      data: {
        id: 'session-anniv-1',
        userId: 1,
        recipientId: 1,
        relationship: 'LOVER',
        occasionSlug: 'ky-niem',
        budgetMin: 200_000,
        budgetMax: 600_000,
        status: 'COMPLETED',
        recommendations: [],
        createdAt: '2026-12-08T12:00:00Z',
      },
    });

    await matchingApi.getRecommendations({
      recipientName: 'Kỳ',
      relationship: 'lover',
      occasion: 'Kỷ niệm ngày 2 đứa quen nhau',
      understandingLevel: 'moderate',
      interests: [],
      meanings: ['Yêu thương & Gắn kết'],
      budgetMin: 200_000,
      budgetMax: 600_000,
    });

    expect(postSpy).toHaveBeenCalledWith(
      '/matching/sessions',
      expect.objectContaining({
        relationship: 'LOVER',
        occasionSlug: 'ky-niem',
      }),
    );

    await matchingApi.getRecommendations({
      recipientName: 'Minh',
      relationship: 'friend',
      occasion: 'Mừng bạn bảo vệ khóa luận',
      occasionSlug: 'tot-nghiep',
      understandingLevel: 'moderate',
      interests: [],
      meanings: [],
      budgetMin: 200_000,
      budgetMax: 600_000,
    });

    expect(postSpy).toHaveBeenLastCalledWith(
      '/matching/sessions',
      expect.objectContaining({
        relationship: 'FRIEND',
        occasionSlug: 'tot-nghiep',
      }),
    );
  });

  it('should humanize technical slugs inside matchReasons for display', async () => {
    vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
      data: {
        id: 'session-slug-1',
        userId: 1,
        recipientId: 1,
        relationship: 'BOSS',
        occasionSlug: 'ky-hop-dong',
        budgetMin: 200_000,
        budgetMax: 800_000,
        status: 'COMPLETED',
        recommendations: [
          {
            productId: 301,
            productName: 'Bút ký Pentel',
            price: 572_000,
            matchScore: 10,
            tierMatched: 1,
            matchReasons: [
              'Khớp sở thích của Sếp: do-cong-so',
              'Rất phù hợp cho dịp ky-hop-dong',
              'Truyền tải đúng thông điệp: biet-on',
            ],
          },
        ],
        createdAt: '2026-12-09T11:00:00Z',
      },
    });

    const result = await matchingApi.getRecommendations(sampleCriteria);

    expect(result.data.products[0]?.matchReasons).toStrictEqual([
      'Khớp sở thích của Sếp: Đồ công sở & Bút ký',
      'Rất phù hợp cho dịp Ký hợp đồng',
      'Truyền tải đúng thông điệp: Biết ơn & Trân quý',
    ]);
  });

  it('should forward teacher relationship and useCoinBoost flag when enabled', async () => {
    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce({
      data: {
        id: 'session-teacher-1',
        userId: 1,
        recipientId: 1,
        relationship: 'TEACHER',
        occasionSlug: '20-11',
        budgetMin: 200_000,
        budgetMax: 600_000,
        status: 'COMPLETED',
        recommendations: [],
        createdAt: '2026-12-09T17:00:00Z',
      },
    });

    await matchingApi.getRecommendations({
      recipientName: 'Cô Hoa',
      relationship: 'teacher',
      occasion: '20/11',
      understandingLevel: 'moderate',
      interests: [],
      meanings: ['Biết ơn & Trân quý'],
      budgetMin: 200_000,
      budgetMax: 600_000,
      useCoinBoost: true,
    });

    expect(postSpy).toHaveBeenCalledWith(
      '/matching/sessions',
      expect.objectContaining({
        relationship: 'TEACHER',
        occasionSlug: '20-11',
        useCoinBoost: true,
      }),
    );
  });
});
