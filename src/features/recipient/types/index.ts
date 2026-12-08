/**
 * Types cho feature Recipient (Người Nhận Quà).
 *
 * Định nghĩa các TypeScript types được dùng xuyên suốt feature:
 * entity, Redux state, API response payloads, và form payload.
 */

// ─────────────────────────────────────────
// Entity: đại diện cho 1 người nhận quà
// ─────────────────────────────────────────

/** Mối quan hệ giữa user và người nhận */
export type RecipientRelationship = 'friend' | 'family' | 'colleague' | 'teacher' | 'other';

/** Quan hệ cụ thể chọn sẵn trên form (lưu lên server dạng chữ hoa, vd `MOTHER`) */
export type RecipientRelationshipCode =
  | 'father'
  | 'mother'
  | 'lover'
  | 'best_friend'
  | 'boss'
  | 'colleague';

export type RecipientGender = 'female' | 'male' | 'other';

/** Nhóm tuổi chọn trên form */
export type RecipientAgeGroup = 'under_18' | '18_25' | '26_40' | '41_60' | 'over_60';

/** Entity người nhận quà — phản ánh dữ liệu từ server */
export type Recipient = {
  /** ID duy nhất do server tạo (dạng string hoặc number đã chuẩn hóa thành string) */
  id: string;
  /** ID người dùng sở hữu */
  userId?: number;
  /** Tên người nhận */
  name: string;
  /** Mối quan hệ với user */
  relationship: RecipientRelationship;
  /** Quan hệ cụ thể khi server lưu một mã chọn sẵn (vd `MOTHER`) */
  relationshipCode?: RecipientRelationshipCode;
  /** Tên mối quan hệ tùy chỉnh khi relationship được chuẩn hóa thành other */
  customRelationship?: string;
  gender?: RecipientGender;
  /** Nhóm tuổi */
  ageGroup?: string;
  /** Danh sách slug sở thích */
  interestSlugs?: string[];
  /** Danh sách slug tránh tặng */
  avoidSlugs?: string[];
  /** Ngân sách tối thiểu */
  budgetMin?: number;
  /** Ngân sách tối đa */
  budgetMax?: number;
  /** Điểm hoàn thiện hồ sơ */
  completenessScore?: number;
  /** Ngày sinh (định dạng ISO 8601, vd: "1995-03-15") — tùy chọn */
  birthday?: string;
  /** Ghi chú thêm về người nhận — tùy chọn */
  notes?: string;
  /** Thời điểm tạo (ISO 8601) */
  createdAt: string;
  /** Thời điểm cập nhật lần cuối (ISO 8601) */
  updatedAt: string;
};

// ─────────────────────────────────────────
// Redux State
// ─────────────────────────────────────────

/** Trạng thái Redux của feature recipient */
export type RecipientState = {
  /** Danh sách người nhận đã tải về */
  items: Recipient[];
  /** ID của người nhận đang được chọn (null nếu chưa chọn) */
  selectedId: string | null;
  /** Trạng thái async: idle | loading | failed */
  status: 'idle' | 'loading' | 'failed';
  /** Thông báo lỗi khi status là 'failed' */
  errorMessage: string | null;
};

// ─────────────────────────────────────────
// API Response Types
// ─────────────────────────────────────────

/** Lỗi trả về từ API người nhận, giữ nguyên `errorCode` và `details` của backend */
export type RecipientRequestError = {
  message: string;
  code?: string;
  details?: unknown;
};

/** `details` của lỗi `FORBIDDEN_FREE_PLAN_LIMIT` khi đã dùng hết hạn mức hồ sơ */
export type RecipientPlanLimitDetails = {
  currentCount: number;
  maxAllowed: number;
  subscriptionTier: string;
};

// ─────────────────────────────────────────
// Form / Action Payloads
// ─────────────────────────────────────────

/** Payload gửi lên server khi tạo người nhận mới */
export type CreateRecipientPayload = {
  name: string;
  relationship: RecipientRelationship;
  relationshipCode?: RecipientRelationshipCode;
  customRelationship?: string;
  gender?: RecipientGender;
  ageGroup?: RecipientAgeGroup;
  interestSlugs?: string[];
  avoidSlugs?: string[];
  birthday?: string;
  notes?: string;
};

// ─────────────────────────────────────────
// Quà theo người nhận (bảng `recipient_gift`)
// ─────────────────────────────────────────

/** `SAVED` là món đã lưu để tặng, `GIFTED` là món đã tặng */
type RecipientGiftStatus = 'SAVED' | 'GIFTED';

/** Nơi người dùng bấm lưu món quà */
type RecipientGiftSource = 'CATALOG' | 'MATCHING';

/** Một món quà gắn với người nhận, đi qua hai trạng thái SAVED → GIFTED */
export type RecipientGift = {
  id: number;
  recipientId: string;
  status: RecipientGiftStatus;
  source: RecipientGiftSource;
  productId: number;
  productName: string;
  thumbnailUrl: string | null;
  affiliateUrl: string | null;
  merchantSource: string | null;
  /** Giá lúc lưu; khi đã tặng là giá thực trả */
  price: number;
  occasion: string | null;
  matchScore: number | null;
  /** Ngày tặng `yyyy-MM-dd`, chỉ có khi `GIFTED` */
  giftedDate: string | null;
  notes: string | null;
  createdAt: string;
};

/** Sản phẩm hiển thị trong popup "Lưu để tặng ai?" */
export type RecipientGiftProductSnapshot = {
  productId: number;
  productName: string;
  price: number;
};

/** Backend tự chụp lại tên, ảnh, giá từ catalog nên chỉ cần `productId` */
export type SaveRecipientGiftPayload = {
  productId: number;
  occasion?: string;
  source?: RecipientGiftSource;
  matchingSessionId?: string;
  matchScore?: number;
};

export type MarkRecipientGiftGiftedPayload = {
  giftedDate: string;
  price?: number;
  occasion?: string;
  notes?: string;
};

/** Trạng thái của một sản phẩm với từng người nhận, dùng cho popup "Lưu để tặng ai?" */
export type ProductRecipientGiftStatus = {
  /** ID dòng quà đang lưu theo người nhận, dùng để bỏ lưu khi bỏ chọn */
  savedGiftIdByRecipient: Record<string, number>;
  /** Ngày tặng gần nhất theo người nhận */
  lastGiftedDateByRecipient: Record<string, string>;
};
