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

const reservedRelationshipLabels = new Set(
  [...RELATIONSHIP_CODE_OPTIONS.map((option) => option.label), 'Khác'].map(normalizeSearchText),
);

/**
 * Lấy các quan hệ tùy chỉnh đã lưu để dùng lại ở form người nhận và lịch nhắc.
 *
 * @param recipients - Danh sách hồ sơ người nhận.
 * @returns Quan hệ tùy chỉnh duy nhất, không trùng các lựa chọn có sẵn.
 */
export const getCustomRelationshipOptions = (
  recipients: Pick<Recipient, 'customRelationship'>[],
): Option[] => {
  const options = new Map<string, Option>();
  for (const recipient of recipients) {
    const label = recipient.customRelationship?.trim();
    const normalizedLabel = label ? normalizeSearchText(label) : '';
    if (label && normalizedLabel && !reservedRelationshipLabels.has(normalizedLabel)) {
      options.set(normalizedLabel, { value: label, label });
    }
  }
  return [...options.values()];
};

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
export const humanizeSlug = (slug: string) => {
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

const CATALOG_INTEREST_LABELS: Record<string, string> = {
  'my-pham': 'Mỹ phẩm & Làm đẹp',
  'nen-thom': 'Nến thơm thư giãn',
  'trang-suc': 'Trang sức tinh tế',
  'tra-thao-moc': 'Trà thảo mộc',
  'cham-soc-suc-khoe': 'Chăm sóc sức khỏe',
  'khan-lua': 'Khăn lụa & Phụ kiện',
  'do-cong-so': 'Đồ công sở & Bút ký',
  'do-da': 'Đồ da cao cấp',
  'do-gia-dung': 'Đồ gia dụng',
  'do-an-vat': 'Đồ ăn vặt & Đặc sản',
  'me-va-be': 'Mẹ và bé',
  'thu-cong': 'Thủ công mỹ nghệ',
  'phu-kien': 'Phụ kiện thời trang',
  'but-ky': 'Bút ký cao cấp',
};

/**
 * Lấy nhãn sở thích theo slug.
 *
 * @param slug - Slug sở thích.
 * @returns Nhãn hiển thị.
 */
export const getInterestLabel = (slug: string) =>
  findLabel(INTEREST_OPTIONS, slug) ?? CATALOG_INTEREST_LABELS[slug] ?? humanizeSlug(slug);

/**
 * Lấy nhãn điều cần tránh theo slug.
 *
 * @param slug - Slug điều cần tránh.
 * @returns Nhãn hiển thị.
 */
export const getAvoidLabel = (slug: string) => findLabel(AVOID_OPTIONS, slug) ?? humanizeSlug(slug);

/**
 * Lấy chữ cái đầu của tên người nhận để hiện trên avatar.
 *
 * @param name - Tên người nhận.
 * @returns Chữ cái đầu viết hoa.
 */
export const getRecipientInitial = (name: string) => name.trim().charAt(0).toUpperCase();

/** Bộ lọc nhóm quan hệ trên trang danh sách người nhận */
export type RecipientFilter = 'all' | 'family' | 'lover' | 'friend' | 'colleague' | 'other';

export const RECIPIENT_FILTER_OPTIONS: Option<RecipientFilter>[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'family', label: 'Gia đình' },
  { value: 'lover', label: 'Người yêu' },
  { value: 'friend', label: 'Bạn bè' },
  { value: 'colleague', label: 'Đồng nghiệp' },
  { value: 'other', label: 'Khác' },
];

/**
 * Kiểm tra người nhận có thuộc nhóm lọc không. "Người yêu" lọc theo mã quan hệ vì nhóm của nó là `other`.
 *
 * @param recipient - Người nhận cần kiểm tra.
 * @param filter - Nhóm lọc đang chọn.
 * @returns `true` khi người nhận thuộc nhóm.
 */
export const matchesRecipientFilter = (
  recipient: Pick<Recipient, 'relationship' | 'relationshipCode'>,
  filter: RecipientFilter,
) => {
  if (filter === 'all') {
    return true;
  }
  if (filter === 'lover') {
    return recipient.relationshipCode === 'lover';
  }
  if (filter === 'other') {
    return (
      recipient.relationship === 'teacher' ||
      (recipient.relationship === 'other' && recipient.relationshipCode !== 'lover')
    );
  }
  return recipient.relationship === filter;
};

/**
 * Đường dẫn sang màn gợi ý quà, điền sẵn người nhận và câu hỏi cho GiGi.
 *
 * @param recipient - Người nhận cần gợi ý quà.
 * @returns Đường dẫn `/goi-y-qua` kèm query.
 */
export const getGiftSuggestionHref = (recipient: Recipient) => {
  const relationshipLabel = getRelationshipLabel(recipient);
  const query =
    relationshipLabel && relationshipLabel !== recipient.name
      ? `Gợi ý quà cho ${recipient.name} (${relationshipLabel})`
      : `Gợi ý quà cho ${recipient.name}`;
  return `/goi-y-qua?recipientId=${encodeURIComponent(recipient.id)}&q=${encodeURIComponent(query)}`;
};
