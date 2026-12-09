import type { CatalogMeaningSummary, CatalogTagSummary } from '@/features/catalog/types';
import type { GiftProduct, MatchingCriteria, MerchantPlatform } from '../types';

export type BackendMatchingRecommendation = {
  id?: number;
  sessionId?: string;
  productId: number;
  productName: string;
  price: number;
  originalPrice?: number;
  thumbnailUrl?: string | null;
  images?: string[];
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
  teacher: 'TEACHER',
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
  'Valentine (14/2)': 'valentine',
  'Tặng bất ngờ': 'tang-bat-ngo',
  'Hâm nóng tình cảm': 'ky-niem',
  'Xin lỗi & Làm hòa': 'xin-loi',
  'Trung thu': 'trung-thu',
  'Tết Trung thu': 'trung-thu',
  'Tốt nghiệp': 'tot-nghiep',
  'Lễ tốt nghiệp': 'tot-nghiep',
  'Mừng thi đỗ': 'tot-nghiep',
  'Thăng chức': 'thang-chuc',
  'Mừng thăng chức': 'thang-chuc',
  'Mừng khai trương': 'ky-hop-dong',
  'Đám cưới': 'dam-cuoi',
  'Mừng đám cưới': 'dam-cuoi',
  'Đầy tháng & Thôi nôi': 'sinh-nhat',
  'Thăm ốm': 'tham-om',
  'Thăm hỏi sức khỏe': 'tham-om',
  'Quà cảm ơn & Tri ân': 'ky-niem',
  'Nghỉ hưu & Kỷ niệm chia tay': 'nghi-huu',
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

const SEMANTIC_OCCASION_RULES: { pattern: RegExp; slug: string }[] = [
  { pattern: /\b(20-10|20-thang-10|phu-nu-viet-nam|phu-nu-vn)\b/u, slug: '20-10' },
  { pattern: /\b(8-3|8-thang-3|quoc-te-phu-nu)\b/u, slug: '8-3' },
  { pattern: /\b(20-11|20-thang-11|nha-giao|thay-co)\b/u, slug: '20-11' },
  { pattern: /\b(valentine|14-2|le-tinh-nhan)\b/u, slug: 'valentine' },
  { pattern: /\b(nghi-huu|ve-huu|het-cong-tac)\b/u, slug: 'nghi-huu' },
  { pattern: /\b(xin-loi|lam-hoa|lam-lanh|do-danh)\b/u, slug: 'xin-loi' },
  {
    pattern: /\b(tot-nghiep|ra-truong|bao-ve|thi-do|dau-dai-hoc|nhan-bang|hoc-bong)\b/u,
    slug: 'tot-nghiep',
  },
  { pattern: /\b(thang-chuc|len-chuc|bo-nhiem)\b/u, slug: 'thang-chuc' },
  { pattern: /\b(khai-truong|hop-dong|chot-deal)\b/u, slug: 'ky-hop-dong' },
  { pattern: /\b(dam-cuoi|tan-hon|ket-hon)\b/u, slug: 'dam-cuoi' },
  { pattern: /\b(trung-thu|ram-thang-8)\b/u, slug: 'trung-thu' },
  { pattern: /\b(tham-om|xuat-vien)\b/u, slug: 'tham-om' },
  { pattern: /\b(tan-gia|nha-moi)\b/u, slug: 'tan-gia' },
  { pattern: /\b(giang-sinh|noel|xmas)\b/u, slug: 'giang-sinh' },
  { pattern: /\b(tet-nguyen-dan|tet-am|nam-moi|tet)\b/u, slug: 'tet' },
  {
    pattern:
      /\b(quen-nhau|quen-nhua|yeu-nhau|ky-niem|ngay-cuoi|hen-ho|first-date|ham-nong|to-tinh|cam-on|tri-an|100-ngay)\b/u,
    slug: 'ky-niem',
  },
  { pattern: /\b(day-thang|thoi-noi|sinh-nhat|birthday)\b/u, slug: 'sinh-nhat' },
  { pattern: /\b(tang-bat-ngo|ngay-thuong|khong-nhan-dip)\b/u, slug: 'tang-bat-ngo' },
];

const slugify = (text: string): string =>
  text
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/gu, '')
    .toLowerCase()
    .replaceAll(/[đĐ]/gu, 'd')
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/(^-|-$)+/gu, '');

const resolveSemanticOccasionSlug = (occasion: string, explicitSlug?: string): string => {
  if (explicitSlug?.trim()) {
    return explicitSlug.trim();
  }
  const trimmed = occasion.trim();
  if (!trimmed) {
    return 'sinh-nhat';
  }
  const directMapped = OCCASION_SLUG_MAP[trimmed];
  if (directMapped) {
    return directMapped;
  }
  const slugified = slugify(trimmed).replaceAll(/\bnhua\b/gu, 'nhau');
  const matched = SEMANTIC_OCCASION_RULES.find((rule) => rule.pattern.test(slugified));
  return matched ? matched.slug : 'tang-bat-ngo';
};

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

const resolveAvoidSlugs = (avoidNotes?: string): string[] => {
  if (!avoidNotes) {
    return [];
  }
  return AVOID_LABEL_TO_SLUG.filter((rule) => rule.pattern.test(avoidNotes)).map(
    (rule) => rule.slug,
  );
};

export const computeUnderstandingScore = (criteria: MatchingCriteria): number => {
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

const SLUG_DISPLAY_LABELS: Record<string, string> = {
  'tra-thao-moc': 'Trà thảo mộc',
  'cham-soc-suc-khoe': 'Chăm sóc sức khỏe',
  'khan-lua': 'Khăn lụa & Phụ kiện',
  'nen-thom': 'Nến thơm thư giãn',
  'my-pham': 'Mỹ phẩm & Làm đẹp',
  'trang-suc': 'Trang sức tinh tế',
  'do-cong-so': 'Đồ công sở & Bút ký',
  'do-da': 'Đồ da cao cấp',
  'do-gia-dung': 'Đồ gia dụng',
  'do-an-vat': 'Đồ ăn vặt & Đặc sản',
  'me-va-be': 'Mẹ và bé',
  'thu-cong': 'Thủ công mỹ nghệ',
  'thoi-trang': 'Thời trang',
  'phu-kien': 'Phụ kiện thời trang',
  'but-ky': 'Bút ký cao cấp',
  ruou: 'Rượu vang',
  'do-ngot': 'Đồ ngọt',
  'nuoc-hoa': 'Nước hoa',
  'do-dien-tu': 'Đồ điện tử',
  'hoa-tuoi': 'Hoa tươi',
  'ky-hop-dong': 'Ký hợp đồng',
  'sinh-nhat': 'Sinh nhật',
  'ky-niem': 'Kỷ niệm',
  '20-10': '20/10 (Phụ nữ VN)',
  '8-3': '8/3 (Quốc tế Phụ nữ)',
  '20-11': '20/11 (Nhà giáo VN)',
  tet: 'Tết Nguyên Đán',
  'giang-sinh': 'Giáng sinh',
  'tan-gia': 'Tân gia',
  valentine: 'Valentine (14/2)',
  'tang-bat-ngo': 'Tặng bất ngờ',
  'xin-loi': 'Xin lỗi & Làm hòa',
  'trung-thu': 'Tết Trung thu',
  'tot-nghiep': 'Lễ tốt nghiệp',
  'thang-chuc': 'Mừng thăng chức',
  'dam-cuoi': 'Mừng đám cưới',
  'tham-om': 'Thăm hỏi sức khỏe',
  'nghi-huu': 'Nghỉ hưu & Kỷ niệm',
  'suc-khoe': 'Sức khỏe & Dồi dào',
  'biet-on': 'Biết ơn & Trân quý',
  'yeu-thuong': 'Yêu thương & Gắn kết',
  'binh-an': 'Bình an & An yên',
  'chuc-mung': 'Chúc mừng & Khởi sắc',
  'thang-tien': 'Thăng tiến & Thành công',
  'tri-an': 'Tri ân',
  'phat-trien': 'Phát triển',
};

const SLUG_TOKEN_REGEX = new RegExp(
  `(?<=^|[^a-z0-9-])(${Object.keys(SLUG_DISPLAY_LABELS)
    .toSorted((a, b) => b.length - a.length)
    .join('|')})(?=$|[^a-z0-9-])`,
  'gu',
);

const dynamicInterestSlugByLabel = new Map<string, string>();
const dynamicMeaningSlugByLabel = new Map<string, string>();
const dynamicLabelBySlug = new Map<string, string>();

const escapeRegExp = (value: string): string => value.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/**
 * Đồng bộ bảng ánh xạ label ↔ slug động từ cấu hình Tags & Meanings trên Admin (`/admin/tags-meanings`).
 *
 * @param tags - Danh sách tag đang hoạt động từ `GET /products/tags`.
 * @param meanings - Danh sách thông điệp đang hoạt động từ `GET /products/meanings`.
 */
export const registerDynamicCatalogOptions = (
  tags: readonly CatalogTagSummary[],
  meanings: readonly CatalogMeaningSummary[],
): void => {
  for (const tag of tags) {
    if (tag.isActive === false) {
      continue;
    }
    const name = tag.name.trim();
    const slug = tag.slug.trim().toLowerCase();
    if (!name || !slug) {
      continue;
    }
    const category = tag.category.trim().toUpperCase();
    if (category === 'INTEREST') {
      dynamicInterestSlugByLabel.set(name, slug);
      dynamicLabelBySlug.set(slug, name);
    } else if (category === 'OCCASION') {
      dynamicLabelBySlug.set(slug, name);
    }
  }

  for (const meaning of meanings) {
    if (meaning.isActive === false) {
      continue;
    }
    const name = meaning.name.trim();
    const slug = meaning.slug.trim().toLowerCase();
    if (!name || !slug) {
      continue;
    }
    dynamicMeaningSlugByLabel.set(name, slug);
    dynamicLabelBySlug.set(slug, name);
  }
};

/**
 * Chuyển các slug kỹ thuật trong chuỗi lý do gợi ý sang tiếng Việt có dấu tự nhiên cho người dùng cuối.
 *
 * @param reason - Chuỗi lý do gợi ý hoặc nhãn tiêu chí từ backend.
 * @returns Chuỗi tiếng Việt thân thiện, không còn slug thô.
 */
export const humanizeMatchingText = (reason: string): string => {
  if (dynamicLabelBySlug.size === 0) {
    return reason.replaceAll(
      SLUG_TOKEN_REGEX,
      (matched) => SLUG_DISPLAY_LABELS[matched] ?? matched,
    );
  }
  const combinedLabels: Record<string, string> = {
    ...SLUG_DISPLAY_LABELS,
    ...Object.fromEntries(dynamicLabelBySlug),
  };
  const dynamicRegex = new RegExp(
    `(?<=^|[^a-z0-9-])(${Object.keys(combinedLabels)
      .toSorted((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|')})(?=$|[^a-z0-9-])`,
    'gu',
  );
  return reason.replaceAll(dynamicRegex, (matched) => combinedLabels[matched] ?? matched);
};

export const mapBackendRecommendationToGiftProduct = (
  rec: BackendMatchingRecommendation,
  index: number,
): GiftProduct => {
  const merchantName = mapMerchantFromUrl(rec.affiliateUrl);
  const humanizedReasons = rec.matchReasons?.map(humanizeMatchingText);
  let badgeLabel: string | undefined;
  if (humanizedReasons && humanizedReasons.length > 0) {
    const [firstReason] = humanizedReasons;
    badgeLabel = firstReason;
  } else if (rec.tierMatched === 1) {
    badgeLabel = 'GiGi chọn kỹ';
  }

  const originalPrice = rec.originalPrice ?? Math.round(rec.price * 1.15);
  const discountPercent =
    originalPrice > rec.price
      ? Math.round(((originalPrice - rec.price) / originalPrice) * 100)
      : undefined;

  let resolvedImages: string[] | undefined;
  if (Array.isArray(rec.images) && rec.images.length > 0) {
    resolvedImages = rec.images;
  } else if (rec.thumbnailUrl) {
    resolvedImages = [rec.thumbnailUrl];
  }

  return {
    id: String(rec.productId),
    title: rec.productName,
    price: rec.price,
    originalPrice,
    discountPercent,
    matchScore: Number(rec.matchScore.toFixed(1)),
    meaningQuote: rec.meaningStatement ?? '“Món quà ý nghĩa gửi trao chân tình”',
    merchantName,
    deliveryBadge: rec.tierMatched === 1 ? `${(rec.rating ?? 4.9).toFixed(1)} ★` : 'Freeship',
    badgeLabel,
    category: 'do-dung',
    imageUrl: rec.thumbnailUrl ?? undefined,
    images: resolvedImages,
    bgIndex: index % 5,
    rating: rec.rating ?? 4.8,
    reviewCount: rec.reviewCount ?? 0,
    isWishlisted: false,
    tier: rec.tierMatched === 1 ? 1 : 2,
    affiliateUrl: rec.affiliateUrl ?? undefined,
    matchReasons: humanizedReasons,
    scoreBreakdown: rec.scoreBreakdown,
    psychologicalRole: rec.psychologicalRole,
    aiReason: rec.aiReason,
    rerankSource: rec.rerankSource,
  };
};

export const getStoredUserId = (): number => {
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

export const extractSessionFromResponse = (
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

export const buildCreateSessionPayload = (criteria: MatchingCriteria, userId: number) => {
  const relationship = RELATIONSHIP_MAP[criteria.relationship] ?? 'PARTNER';
  const occasionSlug = resolveSemanticOccasionSlug(criteria.occasion, criteria.occasionSlug);
  const interestSlugs = criteria.interests
    .map((it) => dynamicInterestSlugByLabel.get(it) ?? INTEREST_SLUG_MAP[it] ?? slugify(it))
    .filter(Boolean);
  const meaningSlugs = criteria.meanings
    .map((m) => dynamicMeaningSlugByLabel.get(m) ?? MEANING_SLUG_MAP[m] ?? slugify(m))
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
    useCoinBoost: Boolean(criteria.useCoinBoost),
  };
};
