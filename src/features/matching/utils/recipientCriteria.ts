import type {
  Recipient,
  RecipientRelationship,
  RecipientRelationshipCode,
} from '@/features/recipient/types';
import { getAvoidLabel, getInterestLabel } from '@/features/recipient/utils/recipientOptions';
import type { MatchingCriteria, MatchingRelationship } from '../types';

const MATCHING_RELATIONSHIP_BY_CODE: Record<RecipientRelationshipCode, MatchingRelationship> = {
  mother: 'mother',
  father: 'father',
  lover: 'lover',
  best_friend: 'friend',
  boss: 'boss',
  colleague: 'colleague',
};

const MATCHING_RELATIONSHIP_BY_CATEGORY: Record<RecipientRelationship, MatchingRelationship> = {
  family: 'parent',
  friend: 'friend',
  colleague: 'colleague',
  teacher: 'teacher',
  other: 'other',
};

export const AGE_GROUP_ESTIMATE_MAP: Record<string, number> = {
  under_18: 15,
  '18_25': 22,
  '26_40': 32,
  '41_60': 50,
  over_60: 65,
};

const DEFAULT_MEANINGS_BY_RELATIONSHIP: Partial<Record<MatchingRelationship, string[]>> = {
  lover: ['Yêu thương & Gắn kết'],
  mother: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
  father: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
  parent: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
  friend: ['Chúc mừng & Khởi sắc'],
  colleague: ['Chúc mừng & Khởi sắc', 'Thăng tiến & Thành công'],
  boss: ['Thăng tiến & Thành công', 'Biết ơn & Trân quý'],
  partner: ['Thăng tiến & Thành công', 'Biết ơn & Trân quý'],
  child: ['Yêu thương & Gắn kết'],
  teacher: ['Biết ơn & Trân quý'],
  other: [],
};

const RELATIONSHIP_TEXT_PATTERNS: {
  pattern: RegExp;
  relationship: MatchingRelationship;
}[] = [
  { pattern: /bạn gái|bạn trai|người yêu|vợ|chồng|crush/iu, relationship: 'lover' },
  { pattern: /\bmẹ\b|má/iu, relationship: 'mother' },
  { pattern: /\bbố\b|\bba\b|\bcha\b/iu, relationship: 'father' },
  { pattern: /\bsếp\b|giám đốc|trưởng phòng/iu, relationship: 'boss' },
  { pattern: /bạn thân|bạn bè/iu, relationship: 'friend' },
  { pattern: /đồng nghiệp/iu, relationship: 'colleague' },
  { pattern: /đối tác/iu, relationship: 'partner' },
  { pattern: /thầy|cô giáo|giáo viên/iu, relationship: 'teacher' },
];

/**
 * Quy đổi mối quan hệ lưu trên hồ sơ người nhận sang enum quan hệ của luồng gợi ý quà.
 *
 * @param recipient - Hồ sơ người nhận quà.
 * @returns Giá trị quan hệ tương ứng trong `MatchingRelationship`.
 */
export const mapRecipientToMatchingRelationship = (recipient: Recipient): MatchingRelationship => {
  if (recipient.relationshipCode) {
    return MATCHING_RELATIONSHIP_BY_CODE[recipient.relationshipCode];
  }
  const mappedCategory = MATCHING_RELATIONSHIP_BY_CATEGORY[recipient.relationship];
  if (mappedCategory !== 'other') {
    return mappedCategory;
  }
  const textToCheck = [recipient.customRelationship, recipient.name].filter(Boolean).join(' ');
  const matched = RELATIONSHIP_TEXT_PATTERNS.find((entry) => entry.pattern.test(textToCheck));
  return matched ? matched.relationship : mappedCategory;
};

const resolveMatchingGender = (gender?: Recipient['gender']): MatchingCriteria['gender'] =>
  gender === 'male' || gender === 'female' ? gender : 'unknown';

const resolveRecipientBudget = (
  recipient: Recipient,
  baseCriteria?: Partial<MatchingCriteria>,
): { min: number; max: number } => {
  const min =
    recipient.budgetMin !== undefined && recipient.budgetMin > 0
      ? recipient.budgetMin
      : (baseCriteria?.budgetMin ?? 0);
  const rawMax =
    recipient.budgetMax !== undefined && recipient.budgetMax >= 50_000
      ? recipient.budgetMax
      : (baseCriteria?.budgetMax ?? 0);
  return { min, max: rawMax > 0 ? Math.max(min, rawMax) : 0 };
};

const resolveRecipientInterests = (
  recipient: Recipient,
  baseCriteria?: Partial<MatchingCriteria>,
): string[] => {
  if (recipient.interestSlugs && recipient.interestSlugs.length > 0) {
    return recipient.interestSlugs.map((slug) => getInterestLabel(slug));
  }
  return [...(baseCriteria?.interests ?? [])];
};

const resolveRecipientMeanings = (
  relationship: MatchingRelationship,
  baseCriteria?: Partial<MatchingCriteria>,
): string[] => {
  if (baseCriteria?.meanings && baseCriteria.meanings.length > 0) {
    return [...baseCriteria.meanings];
  }
  return [...(DEFAULT_MEANINGS_BY_RELATIONSHIP[relationship] ?? [])];
};

const resolveRecipientAvoidNotes = (
  recipient: Recipient,
  baseCriteria?: Partial<MatchingCriteria>,
): string => {
  if (recipient.avoidSlugs && recipient.avoidSlugs.length > 0) {
    return recipient.avoidSlugs.map((slug) => getAvoidLabel(slug)).join(', ');
  }
  return baseCriteria?.avoidNotes ?? '';
};

/**
 * Tạo bộ tiêu chí ban đầu từ hồ sơ người nhận (giữ trống dịp và ngân sách nếu chưa chọn).
 *
 * @param recipient - Hồ sơ người nhận đã lưu.
 * @param baseCriteria - Tiêu chí nền tuỳ chọn để giữ lại dịp, sở thích hoặc thông điệp sẵn có.
 * @returns Tiêu chí `MatchingCriteria` để nạp vào `MatchingWizard`.
 */
export const buildCriteriaFromRecipient = (
  recipient: Recipient,
  baseCriteria?: Partial<MatchingCriteria>,
): MatchingCriteria => {
  const relationship = mapRecipientToMatchingRelationship(recipient);
  const budget = resolveRecipientBudget(recipient, baseCriteria);
  const interests = resolveRecipientInterests(recipient, baseCriteria);

  return {
    recipientId: Number(recipient.id) || undefined,
    recipientName: recipient.name,
    relationship,
    occasion: baseCriteria?.occasion ?? '',
    occasionDate: baseCriteria?.occasionDate ?? '',
    understandingLevel: interests.length >= 2 ? 'deep' : 'moderate',
    jobTitle: baseCriteria?.jobTitle ?? '',
    ageGroup: recipient.ageGroup ?? baseCriteria?.ageGroup,
    estimatedAge: recipient.ageGroup ? AGE_GROUP_ESTIMATE_MAP[recipient.ageGroup] : undefined,
    birthDate: recipient.birthday ?? '',
    interests,
    avoidNotes: resolveRecipientAvoidNotes(recipient, baseCriteria),
    notes: recipient.notes ?? baseCriteria?.notes,
    meanings: resolveRecipientMeanings(relationship, baseCriteria),
    budgetMin: budget.min,
    budgetMax: budget.max,
    gender: resolveMatchingGender(recipient.gender),
    relationshipStage: baseCriteria?.relationshipStage,
    tone: baseCriteria?.tone,
  };
};
