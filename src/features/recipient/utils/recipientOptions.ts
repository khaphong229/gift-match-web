/**
 * Danh sách lựa chọn trên form người nhận và các hàm đổi giá trị lưu trữ thành nhãn hiển thị.
 */

import { normalizeSearchText } from '@/utils/normalizeSearchText';
import type {
  Recipient,
  RecipientAgeGroup,
  RecipientGender,
  RecipientRelationship,
  RecipientRelationshipCode,
} from '../types';

export type Option<T extends string = string> = {
  value: T;
  label: string;
};

export const RELATIONSHIP_CODE_OPTIONS: Option<RecipientRelationshipCode>[] = [
  { value: 'father', label: 'Bố' },
  { value: 'mother', label: 'Mẹ' },
  { value: 'lover', label: 'Người yêu' },
  { value: 'best_friend', label: 'Bạn thân' },
  { value: 'boss', label: 'Sếp' },
  { value: 'colleague', label: 'Đồng nghiệp' },
];

/** Nhóm quan hệ tương ứng với từng quan hệ cụ thể */
export const RELATIONSHIP_CODE_CATEGORY: Record<RecipientRelationshipCode, RecipientRelationship> =
  {
    father: 'family',
    mother: 'family',
    lover: 'other',
    best_friend: 'friend',
    boss: 'colleague',
    colleague: 'colleague',
  };

const RELATIONSHIP_CATEGORY_LABELS: Record<RecipientRelationship, string> = {
  friend: 'Bạn bè',
  family: 'Gia đình',
  colleague: 'Đồng nghiệp',
  teacher: 'Thầy / Cô',
  other: 'Khác',
};

export const GENDER_OPTIONS: Option<RecipientGender>[] = [
  { value: 'male', label: 'Nam' },
  { value: 'female', label: 'Nữ' },
  { value: 'other', label: 'Khác' },
];

export const AGE_GROUP_OPTIONS: Option<RecipientAgeGroup>[] = [
  { value: 'under_18', label: 'Dưới 18' },
  { value: '18_25', label: '18–25' },
  { value: '26_40', label: '26–40' },
  { value: '41_60', label: '41–60' },
  { value: 'over_60', label: 'Trên 60' },
];

export const MAX_INTERESTS = 10;

export const INTEREST_OPTIONS: Option[] = [
  { value: 'tra', label: 'Trà' },
  { value: 'gom-su', label: 'Gốm sứ' },
  { value: 'sach', label: 'Sách' },
  { value: 'ca-phe', label: 'Cà phê' },
  { value: 'cay-canh', label: 'Cây cảnh' },
  { value: 'nau-an', label: 'Nấu ăn' },
  { value: 'thoi-trang', label: 'Thời trang' },
  { value: 'cong-nghe', label: 'Công nghệ' },
  { value: 'the-thao', label: 'Thể thao' },
  { value: 'du-lich', label: 'Du lịch' },
  { value: 'am-nhac', label: 'Âm nhạc' },
  { value: 'lam-dep', label: 'Làm đẹp' },
];

export const AVOID_OPTIONS: Option[] = [
  { value: 'ruou', label: 'Rượu' },
  { value: 'do-ngot', label: 'Đồ ngọt' },
  { value: 'nuoc-hoa', label: 'Nước hoa' },
  { value: 'do-dien-tu', label: 'Đồ điện tử' },
  { value: 'hoa-tuoi', label: 'Hoa tươi' },
];

const AVATAR_CORAL = { background: '#EF6B5B', text: '#FFFFFF' };
const AVATAR_COLORS = [
  AVATAR_CORAL,
  { background: '#23272D', text: '#FFFFFF' },
  { background: '#F2B544', text: '#23272D' },
];

const findLabel = (options: Option[], value: string) =>
  options.find((option) => option.value === value)?.label;

/**
 * Tạo slug tag từ chữ người dùng tự nhập (bỏ dấu, viết thường, nối bằng `-`), cùng quy ước với slug tag của catalog.
 *
 * @param label - Chữ người dùng nhập, vd `Trà thảo mộc`.
 * @returns Slug dạng `tra-thao-moc`, hoặc chuỗi rỗng khi không có chữ/số nào.
 */
export const toTagSlug = (label: string) =>
  normalizeSearchText(label)
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '');

/**
 * Đổi slug do server trả về thành chữ đọc được khi slug không có trong danh sách chọn sẵn.
 *
 * @param slug - Slug dạng `tra-thao-moc` hoặc `46_60`.
 * @returns Chuỗi viết hoa chữ đầu, vd `Tra thao moc`.
 */
const humanizeSlug = (slug: string) => {
  const text = slug.replaceAll(/[-_]+/gu, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * Kiểm tra một chuỗi có phải mã quan hệ chọn sẵn không.
 *
 * @param value - Giá trị quan hệ, viết thường.
 * @returns `true` nếu là mã chọn sẵn.
 */
export const isRelationshipCode = (value: string): value is RecipientRelationshipCode =>
  RELATIONSHIP_CODE_OPTIONS.some((option) => option.value === value);

/**
 * Lấy nhãn quan hệ: ưu tiên quan hệ cụ thể, rồi tên tự nhập, cuối cùng là nhóm quan hệ.
 *
 * @param recipient - Người nhận cần lấy nhãn.
 * @returns Nhãn quan hệ, vd `Mẹ`.
 */
export const getRelationshipLabel = (
  recipient: Pick<Recipient, 'relationship' | 'relationshipCode' | 'customRelationship'>,
) => {
  if (recipient.relationshipCode) {
    return findLabel(RELATIONSHIP_CODE_OPTIONS, recipient.relationshipCode) ?? '';
  }
  return recipient.customRelationship ?? RELATIONSHIP_CATEGORY_LABELS[recipient.relationship];
};

/**
 * Lấy nhãn nhóm tuổi, hỗ trợ cả dạng khoảng tuổi `46_60` từ dữ liệu cũ.
 *
 * @param ageGroup - Giá trị nhóm tuổi lưu trên server.
 * @returns Nhãn dạng `41–60 tuổi`.
 */
export const getAgeGroupLabel = (ageGroup: string) => {
  const preset = findLabel(AGE_GROUP_OPTIONS, ageGroup);
  if (preset) {
    return `${preset} tuổi`;
  }
  const range = /^(\d+)_(\d+)$/u.exec(ageGroup);
  return range ? `${range[1]}–${range[2]} tuổi` : humanizeSlug(ageGroup);
};

/**
 * Ghép dòng mô tả ngắn dưới tên người nhận.
 *
 * @param recipient - Người nhận cần mô tả.
 * @returns Chuỗi dạng `Mẹ · Nữ · 41–60 tuổi`.
 */
export const getRecipientSummary = (recipient: Recipient) =>
  [
    getRelationshipLabel(recipient),
    recipient.gender ? findLabel(GENDER_OPTIONS, recipient.gender) : undefined,
    recipient.ageGroup ? getAgeGroupLabel(recipient.ageGroup) : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

/**
 * Lấy nhãn sở thích theo slug.
 *
 * @param slug - Slug sở thích.
 * @returns Nhãn hiển thị.
 */
export const getInterestLabel = (slug: string) =>
  findLabel(INTEREST_OPTIONS, slug) ?? humanizeSlug(slug);

/**
 * Lấy nhãn điều cần tránh theo slug.
 *
 * @param slug - Slug điều cần tránh.
 * @returns Nhãn hiển thị.
 */
export const getAvoidLabel = (slug: string) => findLabel(AVOID_OPTIONS, slug) ?? humanizeSlug(slug);

/**
 * Lấy chữ viết tắt cho avatar: 2 chữ đầu nếu tên một từ, chữ đầu của từ đầu và từ cuối nếu nhiều từ.
 *
 * @param name - Tên người nhận.
 * @returns Chữ viết tắt viết hoa.
 */
export const getRecipientInitials = (name: string) => {
  const words = name.trim().split(/\s+/u).filter(Boolean);
  const first = words[0] ?? '';
  if (words.length <= 1) {
    return first.slice(0, 2).toUpperCase();
  }
  return `${first.charAt(0)}${(words.at(-1) ?? '').charAt(0)}`.toUpperCase();
};

/**
 * Chọn màu avatar xoay vòng coral → navy → amber theo vị trí trong danh sách.
 *
 * @param index - Vị trí người nhận trong danh sách.
 * @returns Màu nền và màu chữ.
 */
export const getRecipientAvatarColors = (index: number) =>
  AVATAR_COLORS[index % AVATAR_COLORS.length] ?? AVATAR_CORAL;
