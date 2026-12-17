/**
 * Types cho feature Matching (Gợi Ý Quà Tặng Thông Minh).
 *
 * Định nghĩa đầy đủ kiểu dữ liệu: tiêu chí matching, hồ sơ người nhận,
 * sản phẩm quà tặng, bộ lọc kết quả, và trạng thái Redux.
 */

/** Mối quan hệ giữa người tặng và người nhận */
export type MatchingRelationship =
  | ''
  | 'partner'
  | 'boss'
  | 'friend'
  | 'lover'
  | 'parent'
  | 'mother'
  | 'father'
  | 'child'
  | 'colleague'
  | 'teacher'
  | 'other';

/** Mức độ thấu hiểu của người dùng về người nhận */
type UnderstandingLevel = 'new' | 'moderate' | 'deep';

/** Danh sách cung hoàng đạo được GiGi tính toán */
type ZodiacSign =
  | 'Song Ngư'
  | 'Bạch Dương'
  | 'Kim Ngưu'
  | 'Song Tử'
  | 'Cự Giải'
  | 'Sư Tử'
  | 'Xử Nữ'
  | 'Thiên Bình'
  | 'Bọ Cạp'
  | 'Nhân Mã'
  | 'Ma Kết'
  | 'Bảo Bình';

/** Thông tin phân tích chiêm tinh và phong thuỷ của GiGi */
export type AstrologyInsight = {
  zodiac: ZodiacSign;
  numerology: string;
  element: string;
  personalitySummary: string;
  colorSuggestion: string;
  suitableGiftsAdvice: string;
};

/** Tiêu chí matching quà tặng từ Form GiGi Hỏi */
export type MatchingCriteria = {
  recipientName: string;
  relationship: MatchingRelationship;
  occasion: string;
  occasionSlug?: string;
  occasionDate?: string;
  understandingLevel: UnderstandingLevel;
  jobTitle?: string;
  estimatedAge?: number;
  birthDate?: string;
  interests: string[];
  avoidNotes?: string;
  meanings: string[];
  budgetMin: number;
  budgetMax: number;
  recipientId?: number;
  ageGroup?: string;
  notes?: string;
  closeness?: 'formal' | 'casual' | 'close';
  giftStyle?: 'practical' | 'sentimental' | 'self_care' | 'luxury';
  conversationSummary?: string;
  daysUntilEvent?: number;
  tone?: string;
  gender?: 'male' | 'female' | 'unknown';
  relationshipStage?: 'new_dating' | 'dating' | 'committed' | 'married' | 'unknown';
  useCoinBoost?: boolean;
};

/** Sàn thương mại điện tử đối tác */
export type MerchantPlatform = 'Shopee' | 'TikTok Shop' | 'Lazada';

/** Sản phẩm quà tặng được gợi ý */
export type GiftProduct = {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  matchScore: number; // Thang điểm 0 - 10, vd: 9.4
  meaningQuote: string; // Câu thông điệp ý nghĩa, vd: “Biết ơn người đã dẫn đường”
  merchantName: MerchantPlatform;
  merchantLogo?: string;
  deliveryBadge?: string; // vd: Freeship, Giao 2h, Có thiệp...
  badgeLabel?: string; // vd: HOT, Mùa Tết, Flash sale, Quà dưới 200K...
  category: string; // 'do-dung' | 'an-uong' | 'trang-tri' | 'trai-nghiem' | 'voucher' | 'thu-cong'
  imageUrl?: string;
  images?: string[];
  bgIndex?: number;
  rating?: number; // vd: 4.9
  reviewCount?: number;
  isWishlisted?: boolean;
  tier: 1 | 2; // 1: GiGi chọn kỹ nhất, 2: Thêm lựa chọn
  affiliateUrl?: string;
  colorTag?: string;
  matchReasons?: string[];
  scoreBreakdown?: Record<string, number>;
  psychologicalRole?: 'safe' | 'unique' | 'premium';
  aiReason?: string;
  rerankSource?: 'gemini' | 'groq' | 'deterministic_stratified';
};

/** Bộ lọc nâng cao kết quả gợi ý quà tặng */
export type MatchingFilter = {
  sortBy: 'match' | 'price_asc' | 'price_desc' | 'bestseller' | 'rating';
  budgetMin: number;
  budgetMax: number;
  minScore: number;
  tier?: 1 | 2;
  categories: string[];
  meanings: string[];
  merchants: MerchantPlatform[];
  delivery: string[];
};

/** Các bước trong trải nghiệm Matching */
export type MatchingStep = 'wizard' | 'waiting' | 'results' | 'no-results';

/** Các bước hội thoại trong Wizard GiGi */
export type WizardStep = 'recipient' | 'occasion' | 'budget' | 'interests' | 'results';

/** Tin nhắn trong khung chat GiGi Wizard */
export type WizardChatMessage = {
  id: string;
  sender: 'gigi' | 'user';
  text: string;
  step?: WizardStep;
  products?: GiftProduct[];
  advice?: string;
};

/** Trạng thái Redux của Feature Matching */
export type MatchingState = {
  activeStep: MatchingStep;
  chatMessages: WizardChatMessage[];
  wizardStep: WizardStep;
  criteria: MatchingCriteria;
  understandingScore: number; // Thang điểm 0 - 10, vd: 5.8
  understandingPercent: number; // 0 - 100%
  astrologyInsight: AstrologyInsight | null;
  products: GiftProduct[];
  filteredProducts: GiftProduct[];
  filter: MatchingFilter;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  errorMessage: string | null;
  waitingProgress: number; // 0 - 100% tiến độ màn hình chờ
  sessionId: string | null;
  selectedProduct: GiftProduct | null;
};

/** Response trả về từ API Matching Recommendations */
export type MatchingApiResponse = {
  success: boolean;
  data: {
    criteria: MatchingCriteria;
    understandingScore: number;
    astrologyInsight: AstrologyInsight;
    totalMatched: number;
    products: GiftProduct[];
    sessionId?: string;
  };
};

/** Kết quả bóc tách ý định người dùng từ GiGi AI (SVC-3 /api/v1/matching/ai/parse-intent) */
export type GigiAiIntentResult = {
  isGiftRelated: boolean;
  refusalMessage?: string;
  replyMessage?: string;
  nextStep?: 'recipient' | 'occasion' | 'budget' | 'interests' | 'results';
  readyToRecommend?: boolean;
  extractedCriteria: {
    recipientId?: number;
    relationship?: MatchingRelationship;
    recipientName?: string;
    occasion?: string;
    occasionSlug?: string;
    budgetMin?: number;
    budgetMax?: number;
    interestSlugs?: string[];
    interests?: string[];
    removeInterestSlugs?: string[];
    removeInterests?: string[];
    meaningSlugs?: string[];
    meanings?: string[];
    contextSummary?: string;
    avoidSlugs?: string[];
    avoidNotes?: string;
    closeness?: 'formal' | 'casual' | 'close';
    giftStyle?: 'practical' | 'sentimental' | 'self_care' | 'luxury';
    emotionalTone?: string;
    greetingAdvice?: string;
    gender?: 'male' | 'female' | 'unknown';
    relationshipStage?: 'new_dating' | 'dating' | 'committed' | 'married' | 'unknown';
  };
  source: 'gemini' | 'groq' | 'rule_based_fallback' | 'cache';
};
