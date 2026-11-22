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

export type RecipientGender = 'female' | 'male' | 'other';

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

// ─────────────────────────────────────────
// Form / Action Payloads
// ─────────────────────────────────────────

/** Payload gửi lên server khi tạo người nhận mới */
export type CreateRecipientPayload = {
  name: string;
  relationship: RecipientRelationship;
  customRelationship?: string;
  gender?: RecipientGender;
  birthday?: string;
  notes?: string;
};
