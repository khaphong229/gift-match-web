/**
 * API Service cho feature Matching (Gợi Ý Quà Tặng).
 *
 * Giao tiếp trực tiếp với API Gateway (:8080/api/v1/matching/*) kết nối SVC-3 (Matching Service).
 * Hỗ trợ tạo phiên Saga (POST /matching/sessions), lấy chi tiết phiên, lọc kết quả
 * và lưu sản phẩm đã gợi ý vào DB (matching_db / user_db).
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  AstrologyInsight,
  GiftProduct,
  GigiAiIntentResult,
  MatchingApiResponse,
  MatchingCriteria,
  MatchingFilter,
  MerchantPlatform,
} from '../types';
import { computeAstrologyInsight } from '../utils/astrology';

const computeUnderstandingScore = (criteria: MatchingCriteria): number => {
  let score = 0;
  if (criteria.relationship) {
    score += 2;
  }
  if (criteria.occasion) {
    score += 1.5;
  }
  if (criteria.budgetMax > 0) {
    score += 2;
  }
  if (criteria.interests && criteria.interests.length > 0) {
    score += 1.5;
  }
  if (criteria.meanings && criteria.meanings.length > 0) {
    score += 1;
  }
  if (criteria.recipientName) {
    score += 1;
  }
  if (criteria.avoidNotes) {
    score += 1;
  }
  return Number(Math.min(10, score).toFixed(1));
};

export type BackendMatchingRecommendation = {
  id?: number;
  sessionId?: string;
  productId: number;
  productName: string;
  price: number;
  originalPrice?: number;
  thumbnailUrl?: string | null;
  affiliateUrl?: string | null;
  matchScore: number;
  tierMatched: number;
  scoreBreakdown?: Record<string, number>;
  matchReasons?: string[];
  meaningStatement?: string;
  rankOrder?: number;
  rating?: number;
  reviewCount?: number;
  psychologicalRole?: 'safe' | 'unique' | 'premium';
  aiReason?: string;
  rerankSource?: 'gemini' | 'deterministic_stratified';
};

export type BackendMatchingSession = {
  id: string;
  userId: number;
  recipientId: number;
  relationship: string;
  occasionSlug: string;
  budgetMin: number;
  budgetMax: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED_COMPENSATED';
  walletTxRef?: string;
  recommendations: BackendMatchingRecommendation[];
  telemetry?: Record<string, unknown>;
  createdAt: string;
};

/** Danh sách sản phẩm mẫu theo đúng đặc tả V1-Match-Results.html */
export const defaultMockProducts: GiftProduct[] = [
  // Tầng 1: GiGi chọn kỹ nhất (điểm 8.5 - 9.6)
  {
    id: 'prod-1',
    title: 'Set trà Shan Tuyết cổ thụ hộp gỗ',
    price: 289_000,
    originalPrice: 360_000,
    discountPercent: 20,
    matchScore: 9.4,
    meaningQuote: '“Biết ơn người đã dẫn đường”',
    merchantName: 'TikTok Shop',
    deliveryBadge: '4.9 ★',
    badgeLabel: '-20%',
    category: 'an-uong',
    bgIndex: 0,
    rating: 4.9,
    reviewCount: 382,
    isWishlisted: false,
    tier: 1,
    colorTag: '#6B4F3A',
  },
  {
    id: 'prod-2',
    title: 'Chậu lan hồ điệp mini để bàn',
    price: 450_000,
    originalPrice: 450_000,
    matchScore: 9.1,
    meaningQuote: '“Chúc công việc nở rộ, thăng tiến”',
    merchantName: 'Shopee',
    deliveryBadge: 'Giao 2h',
    badgeLabel: undefined,
    category: 'trang-tri',
    bgIndex: 1,
    rating: 4.9,
    reviewCount: 215,
    isWishlisted: false,
    tier: 1,
    colorTag: '#15803D',
  },
  {
    id: 'prod-3',
    title: 'Bình gốm men lam Bát Tràng vẽ tay',
    price: 389_000,
    originalPrice: 520_000,
    discountPercent: 25,
    matchScore: 8.8,
    meaningQuote: '“Chúc bình an, vững vàng như gốm nung”',
    merchantName: 'Shopee',
    deliveryBadge: 'Freeship',
    badgeLabel: 'HOT',
    category: 'thu-cong',
    bgIndex: 2,
    rating: 4.8,
    reviewCount: 149,
    isWishlisted: false,
    tier: 1,
    colorTag: '#EF6B5B',
  },
  {
    id: 'prod-4',
    title: 'Sổ tay bìa da khắc tên cao cấp',
    price: 245_000,
    originalPrice: 280_000,
    matchScore: 8.5,
    meaningQuote: '“Ghi lại những điều tốt đẹp sắp tới”',
    merchantName: 'Shopee',
    deliveryBadge: 'Khắc tên miễn phí',
    badgeLabel: undefined,
    category: 'do-dung',
    bgIndex: 2,
    rating: 4.7,
    reviewCount: 512,
    isWishlisted: false,
    tier: 1,
    colorTag: '#6B4F3A',
  },

  // Tầng 2: Thêm lựa chọn (điểm 7.0 - 8.4)
  {
    id: 'prod-5',
    title: 'Đồng hồ để bàn gỗ óc chó thủ công',
    price: 690_000,
    originalPrice: 690_000,
    matchScore: 8.2,
    meaningQuote: '“Trân trọng từng phút bên nhau”',
    merchantName: 'TikTok Shop',
    deliveryBadge: '4.8 ★',
    badgeLabel: undefined,
    category: 'trang-tri',
    bgIndex: 1,
    rating: 4.8,
    reviewCount: 94,
    isWishlisted: false,
    tier: 2,
    colorTag: '#6B4F3A',
  },
  {
    id: 'prod-6',
    title: 'Nến thơm tinh dầu bưởi handmade tự nhiên',
    price: 159_000,
    originalPrice: 199_000,
    discountPercent: 20,
    matchScore: 7.9,
    meaningQuote: '“Mong mỗi tối của bạn đều bình yên”',
    merchantName: 'TikTok Shop',
    deliveryBadge: 'Dưới 200K',
    badgeLabel: 'Quà dưới 200K',
    category: 'thu-cong',
    bgIndex: 3,
    rating: 4.7,
    reviewCount: 620,
    isWishlisted: false,
    tier: 2,
    colorTag: '#ECE6DA',
  },
  {
    id: 'prod-7',
    title: 'Khăn lụa tơ tằm Bảo Lộc dệt tay',
    price: 520_000,
    originalPrice: 650_000,
    discountPercent: 20,
    matchScore: 7.6,
    meaningQuote: '“Dịu dàng và ấm áp như bạn”',
    merchantName: 'Shopee',
    deliveryBadge: 'Freeship',
    badgeLabel: 'Flash sale',
    category: 'do-dung',
    bgIndex: 0,
    rating: 4.8,
    reviewCount: 304,
    isWishlisted: false,
    tier: 2,
    colorTag: '#D95D4C',
  },
  {
    id: 'prod-8',
    title: 'Hộp quà Tết an khang 6 món truyền thống',
    price: 799_000,
    originalPrice: 950_000,
    discountPercent: 16,
    matchScore: 7.1,
    meaningQuote: '“Năm mới an khang, vạn sự như ý”',
    merchantName: 'Shopee',
    deliveryBadge: 'Có thiệp',
    badgeLabel: 'Mùa Tết',
    category: 'an-uong',
    bgIndex: 3,
    rating: 4.9,
    reviewCount: 420,
    isWishlisted: false,
    tier: 2,
    colorTag: '#D95D4C',
  },
];

/** Phân tích chiêm tinh và phong thủy mặc định của GiGi */
export const defaultMockAstrology: AstrologyInsight = {
  zodiac: 'Song Ngư',
  numerology: 'Số chủ đạo 11/2',
  element: 'Mệnh Thổ · Bính Thìn',
  personalitySummary:
    'Song Ngư + số 11: nhạy cảm, trọng tinh thần — hợp quà tinh tế, có tính nghệ thuật hơn là đắt tiền.',
  colorSuggestion: 'Mệnh Thổ: hợp màu vàng đất, nâu, đồ gốm, gỗ.',
  suitableGiftsAdvice: 'Đối tác ~50 tuổi: nên trang trọng, có thể dùng ở văn phòng.',
};

const RELATIONSHIP_MAP: Record<string, string> = {
  partner: 'PARTNER',
  boss: 'BOSS',
  colleague: 'COLLEAGUE',
  friend: 'FRIEND',
  lover: 'LOVER',
  parent: 'PARENT',
  mother: 'MOTHER',
  father: 'FATHER',
  child: 'CHILD',
  relative: 'RELATIVE',
  other: 'OTHER',
};

const OCCASION_SLUG_MAP: Record<string, string> = {
  'Ký hợp đồng': 'ky-hop-dong',
  'Sinh nhật': 'sinh-nhat',
  'Kỷ niệm': 'ky-niem',
  '20/10': '20-10',
  'Phụ nữ Việt Nam 20/10': '20-10',
  '20/10 (Phụ nữ VN)': '20-10',
  '8/3': '8-3',
  'Quốc tế Phụ nữ 8/3': '8-3',
  '8/3 (Quốc tế Phụ nữ)': '8-3',
  '20/11': '20-11',
  '20-11': '20-11',
  '20/11 (Nhà giáo VN)': '20-11',
  'Nhà giáo Việt Nam': '20-11',
  'Ngày Nhà giáo Việt Nam': '20-11',
  Tết: 'tet',
  'Tết Nguyên Đán': 'tet',
  'Giáng sinh': 'giang-sinh',
  'Giáng sinh Noel': 'giang-sinh',
  'Tân gia': 'tan-gia',
  'Tân gia nhà mới': 'tan-gia',
  Valentine: 'valentine',
  'Tặng bất ngờ': 'tang-bat-ngo',
  'Hâm nóng tình cảm': 'ky-niem',
  'Xin lỗi & Làm hòa': 'xin-loi',
  'Trung thu': 'trung-thu',
  'Tốt nghiệp': 'tot-nghiep',
  'Thăng chức': 'thang-chuc',
  'Đám cưới': 'dam-cuoi',
  'Thăm ốm': 'tham-om',
};

const INTEREST_SLUG_MAP: Record<string, string> = {
  Trà: 'tra-thao-moc',
  'Trà thảo mộc': 'tra-thao-moc',
  'Uống trà': 'tra-thao-moc',
  'Gốm sứ': 'thu-cong',
  'Chăm sóc sức khỏe': 'cham-soc-suc-khoe',
  'Khăn lụa': 'khan-lua',
  'Khăn lụa & Phụ kiện': 'khan-lua',
  'Nến thơm': 'nen-thom',
  'Nến thơm thư giãn': 'nen-thom',
  'Làm đẹp': 'my-pham',
  'Mỹ phẩm & Làm đẹp': 'my-pham',
  'Đồ ăn vặt': 'do-an-vat',
  'Đồ ăn vặt & Đặc sản': 'do-an-vat',
  'Cà phê': 'tra-thao-moc',
  'Đồ công sở': 'do-cong-so',
  'Đồ công sở & Bút ký': 'do-cong-so',
  'Đồ da': 'do-da',
  'Đồ da cao cấp': 'do-da',
  'Đồ gia dụng': 'do-gia-dung',
  'Nấu ăn': 'do-gia-dung',
  'Mẹ và bé': 'me-va-be',
  'Phụ kiện thời trang': 'phu-kien',
  'Du lịch': 'phu-kien',
  'Âm nhạc': 'nen-thom',
  'Công nghệ': 'do-cong-so',
  'Thể thao': 'cham-soc-suc-khoe',
  'Thời trang': 'thoi-trang',
  'Thủ công mỹ nghệ': 'thu-cong',
  'Trang sức tinh tế': 'trang-suc',
  'Bút ký cao cấp': 'but-ky',
  'Đồ gỗ': 'thu-cong',
  'Đọc sách': 'do-cong-so',
  'Đeo đồng hồ cơ': 'phu-kien',
  'Cây cảnh': 'cham-soc-suc-khoe',
  'Trồng cây cảnh': 'cham-soc-suc-khoe',
};

const AVOID_LABEL_TO_SLUG: { pattern: RegExp; slug: string }[] = [
  { pattern: /rượu|bia|vang|cồn/iu, slug: 'ruou' },
  { pattern: /đồ ngọt|kẹo|socola|chocolate|bánh ngọt/iu, slug: 'do-ngot' },
  { pattern: /nước hoa|perfume|mùi nồng/iu, slug: 'nuoc-hoa' },
  { pattern: /điện tử|tai nghe|loa|công nghệ/iu, slug: 'do-dien-tu' },
  { pattern: /hoa tươi|hoa hồng|bó hoa/iu, slug: 'hoa-tuoi' },
];

const MEANING_SLUG_MAP: Record<string, string> = {
  'Sức khỏe': 'suc-khoe',
  'Sức khỏe & Dồi dào': 'suc-khoe',
  'Biết ơn': 'biet-on',
  'Biết ơn & Trân quý': 'biet-on',
  'Yêu thương': 'yeu-thuong',
  'Yêu thương & Gắn kết': 'yeu-thuong',
  'Bình an': 'binh-an',
  'Bình an & An yên': 'binh-an',
  'Chúc mừng': 'chuc-mung',
  'Chúc mừng & Khởi sắc': 'chuc-mung',
  'Thăng tiến': 'thang-tien',
  'Thăng tiến & Thành công': 'thang-tien',
  'tri-an': 'biet-on',
  'phat-trien': 'thang-tien',
};

const slugify = (text: string): string =>
  text
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/gu, '')
    .toLowerCase()
    .replaceAll(/[đĐ]/gu, 'd')
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/(^-|-$)+/gu, '');

const mapMerchantFromUrl = (url?: string | null): MerchantPlatform => {
  if (!url) {
    return 'Shopee';
  }
  const lower = url.toLowerCase();
  if (lower.includes('tiktok')) {
    return 'TikTok Shop';
  }
  if (lower.includes('lazada')) {
    return 'Lazada';
  }
  return 'Shopee';
};

const mapBackendRecommendationToGiftProduct = (
  rec: BackendMatchingRecommendation,
  index: number,
): GiftProduct => {
  const merchantName = mapMerchantFromUrl(rec.affiliateUrl);
  let badgeLabel: string | undefined;
  if (rec.matchReasons && rec.matchReasons.length > 0) {
    const [firstReason] = rec.matchReasons;
    badgeLabel = firstReason;
  } else if (rec.tierMatched === 1) {
    badgeLabel = 'GiGi chọn kỹ';
  }

  const originalPrice = rec.originalPrice ?? Math.round(rec.price * 1.15);
  const discountPercent =
    originalPrice > rec.price
      ? Math.round(((originalPrice - rec.price) / originalPrice) * 100)
      : undefined;

  return {
    id: String(rec.productId),
    title: rec.productName,
    price: rec.price,
    originalPrice,
    discountPercent,
    matchScore: Number(rec.matchScore.toFixed(1)),
    meaningQuote: rec.aiReason ?? rec.meaningStatement ?? '“Món quà ý nghĩa gửi trao chân tình”',
    merchantName,
    deliveryBadge: rec.tierMatched === 1 ? `${(rec.rating ?? 4.9).toFixed(1)} ★` : 'Freeship',
    badgeLabel,
    category: 'do-dung',
    imageUrl: rec.thumbnailUrl ?? undefined,
    bgIndex: index % 5,
    rating: rec.rating ?? 4.8,
    reviewCount: rec.reviewCount ?? 0,
    isWishlisted: false,
    tier: rec.tierMatched === 1 ? 1 : 2,
    affiliateUrl: rec.affiliateUrl ?? undefined,
    matchReasons: rec.matchReasons,
    scoreBreakdown: rec.scoreBreakdown,
    psychologicalRole: rec.psychologicalRole,
    aiReason: rec.aiReason,
    rerankSource: rec.rerankSource,
  };
};

const getStoredUserId = (): number => {
  if (typeof window === 'undefined') {
    return 1;
  }
  try {
    const raw = localStorage.getItem('auth_user') ?? localStorage.getItem('user');
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null && 'id' in parsed) {
        const idVal = parsed.id;
        if (typeof idVal === 'number' || typeof idVal === 'string') {
          return Number(idVal) || 1;
        }
      }
    }
  } catch {
    // Ignore JSON error
  }
  return 1;
};

const resolveAvoidSlugs = (avoidNotes?: string): string[] => {
  if (!avoidNotes) {
    return [];
  }
  return AVOID_LABEL_TO_SLUG.filter((rule) => rule.pattern.test(avoidNotes)).map(
    (rule) => rule.slug,
  );
};

const extractSessionFromResponse = (
  raw: { data?: BackendMatchingSession } | BackendMatchingSession,
): BackendMatchingSession | undefined => {
  if (!raw || typeof raw !== 'object') {
    return undefined;
  }
  if ('data' in raw && raw.data?.recommendations) {
    return raw.data;
  }
  return 'recommendations' in raw ? raw : undefined;
};

const buildCreateSessionPayload = (criteria: MatchingCriteria, userId: number) => {
  const relationship = RELATIONSHIP_MAP[criteria.relationship] ?? 'PARTNER';
  const occasionSlug =
    OCCASION_SLUG_MAP[criteria.occasion] ?? (slugify(criteria.occasion) || 'sinh-nhat');
  const interestSlugs = criteria.interests
    .map((it) => INTEREST_SLUG_MAP[it] ?? slugify(it))
    .filter(Boolean);
  const meaningSlugs = criteria.meanings
    .map((m) => MEANING_SLUG_MAP[m] ?? slugify(m))
    .filter(Boolean);
  const avoidSlugs = resolveAvoidSlugs(criteria.avoidNotes);

  // Rule 4xx: Ngân sách tối đa >= 50.000đ và budgetMin <= budgetMax
  const budgetMin = Math.max(0, criteria.budgetMin);
  const budgetMax = Math.max(50_000, criteria.budgetMax);

  return {
    userId,
    ...(criteria.recipientId ? { recipientId: criteria.recipientId } : {}),
    recipientName: criteria.recipientName,
    relationship,
    occasionSlug,
    interestSlugs,
    meaningSlugs,
    ...(avoidSlugs.length > 0 ? { avoidSlugs } : {}),
    ...(criteria.avoidNotes ? { avoidNotes: criteria.avoidNotes } : {}),
    ...(criteria.notes ? { notes: criteria.notes } : {}),
    ...(criteria.ageGroup ? { ageGroup: criteria.ageGroup } : {}),
    ...(criteria.estimatedAge ? { estimatedAge: criteria.estimatedAge } : {}),
    ...(criteria.closeness ? { closeness: criteria.closeness } : {}),
    ...(criteria.giftStyle ? { giftStyle: criteria.giftStyle } : {}),
    ...(criteria.conversationSummary ? { conversationSummary: criteria.conversationSummary } : {}),
    ...(typeof criteria.daysUntilEvent === 'number'
      ? { daysUntilEvent: criteria.daysUntilEvent }
      : {}),
    budgetMin,
    budgetMax,
    tone: criteria.tone,
    gender: criteria.gender ? criteria.gender.toUpperCase() : undefined,
    relationshipStage: criteria.relationshipStage
      ? criteria.relationshipStage.toUpperCase()
      : undefined,
    useCoinBoost: false,
  };
};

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
