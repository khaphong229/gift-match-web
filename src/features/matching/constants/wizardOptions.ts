import type {
  RecipientAgeGroup,
  RecipientGender,
  RecipientRelationship,
  RecipientRelationshipCode,
} from '@/features/recipient/types';
import type { MatchingRelationship, WizardStep } from '../types';

export const relationshipOptions: { value: MatchingRelationship; label: string; icon: string }[] = [
  { value: 'mother', label: 'Mẹ', icon: '👩' },
  { value: 'father', label: 'Bố', icon: '👨' },
  { value: 'parent', label: 'Bố mẹ', icon: '👪' },
  { value: 'lover', label: 'Người yêu', icon: '❤️' },
  { value: 'friend', label: 'Bạn bè', icon: '🤝' },
  { value: 'colleague', label: 'Đồng nghiệp', icon: '💼' },
  { value: 'boss', label: 'Sếp', icon: '👔' },
  { value: 'partner', label: 'Đối tác', icon: '🤝' },
  { value: 'child', label: 'Bé yêu / Trẻ em', icon: '👶' },
  { value: 'teacher', label: 'Thầy / Cô giáo', icon: '🎓' },
  { value: 'other', label: 'Khác', icon: '🎁' },
];

export const occasionOptions: { label: string; slug: string; icon: string }[] = [
  { label: '20/10 (Phụ nữ VN)', slug: '20-10', icon: '💐' },
  { label: 'Sinh nhật', slug: 'sinh-nhat', icon: '🎂' },
  { label: '8/3 (Quốc tế Phụ nữ)', slug: '8-3', icon: '🌸' },
  { label: '20/11 (Nhà giáo VN)', slug: '20-11', icon: '🎓' },
  { label: 'Tết Nguyên Đán', slug: 'tet', icon: '🧧' },
  { label: 'Giáng sinh', slug: 'giang-sinh', icon: '🎄' },
  { label: 'Tân gia', slug: 'tan-gia', icon: '🏡' },
  { label: 'Kỷ niệm', slug: 'ky-niem', icon: '🥂' },
  { label: 'Ký hợp đồng', slug: 'ky-hop-dong', icon: '✒️' },
  { label: 'Tặng bất ngờ', slug: 'tang-bat-ngo', icon: '🎁' },
];

export const budgetPresets = [
  { min: 50_000, max: 200_000, label: 'Dưới 200K' },
  { min: 200_000, max: 500_000, label: '200K – 500K' },
  { min: 500_000, max: 1_000_000, label: '500K – 1tr' },
  { min: 1_000_000, max: 2_000_000, label: '1tr – 2tr' },
  { min: 2_000_000, max: 5_000_000, label: 'Trên 2tr' },
];

export const interestOptions = [
  'Trà thảo mộc',
  'Chăm sóc sức khỏe',
  'Khăn lụa & Phụ kiện',
  'Nến thơm thư giãn',
  'Mỹ phẩm & Làm đẹp',
  'Trang sức tinh tế',
  'Đồ công sở & Bút ký',
  'Đồ da cao cấp',
  'Đồ gia dụng',
  'Đồ ăn vặt & Đặc sản',
  'Mẹ và bé',
  'Thủ công mỹ nghệ',
  'Thời trang',
];

export const meaningOptions = [
  { label: 'Sức khỏe & Dồi dào', slug: 'suc-khoe' },
  { label: 'Biết ơn & Trân quý', slug: 'biet-on' },
  { label: 'Yêu thương & Gắn kết', slug: 'yeu-thuong' },
  { label: 'Bình an & An yên', slug: 'binh-an' },
  { label: 'Chúc mừng & Khởi sắc', slug: 'chuc-mung' },
  { label: 'Thăng tiến & Thành công', slug: 'thang-tien' },
];

export const QUICK_PROMPTS = [
  'Tìm quà sinh nhật cho mẹ 500k',
  'Quà 20/10 cho người yêu lãng mạn',
  'Tặng sếp nam lịch sự 1 triệu',
];

type QuickRecipientRoleOption = {
  id: string;
  label: string;
  relationship: RecipientRelationship;
  relationshipCode?: RecipientRelationshipCode;
  matchingRelationship: MatchingRelationship;
};

export const QUICK_RECIPIENT_ROLE_OPTIONS: QuickRecipientRoleOption[] = [
  {
    id: 'mother',
    label: 'Mẹ',
    relationship: 'family',
    relationshipCode: 'mother',
    matchingRelationship: 'mother',
  },
  {
    id: 'father',
    label: 'Bố',
    relationship: 'family',
    relationshipCode: 'father',
    matchingRelationship: 'father',
  },
  {
    id: 'lover',
    label: 'Người yêu',
    relationship: 'family',
    relationshipCode: 'lover',
    matchingRelationship: 'lover',
  },
  {
    id: 'best_friend',
    label: 'Bạn thân',
    relationship: 'friend',
    relationshipCode: 'best_friend',
    matchingRelationship: 'friend',
  },
  {
    id: 'boss',
    label: 'Sếp',
    relationship: 'colleague',
    relationshipCode: 'boss',
    matchingRelationship: 'boss',
  },
  {
    id: 'colleague',
    label: 'Đồng nghiệp',
    relationship: 'colleague',
    relationshipCode: 'colleague',
    matchingRelationship: 'colleague',
  },
  {
    id: 'teacher',
    label: 'Thầy / Cô giáo',
    relationship: 'teacher',
    matchingRelationship: 'teacher',
  },
  {
    id: 'other',
    label: 'Khác',
    relationship: 'other',
    matchingRelationship: 'other',
  },
];

export const QUICK_RECIPIENT_GENDER_OPTIONS: readonly { value: RecipientGender; label: string }[] =
  [
    { value: 'female', label: 'Nữ' },
    { value: 'male', label: 'Nam' },
    { value: 'other', label: 'Khác' },
  ];

export const QUICK_RECIPIENT_AGE_OPTIONS: readonly { value: RecipientAgeGroup; label: string }[] = [
  { value: 'under_18', label: '<18' },
  { value: '18_25', label: '18–25' },
  { value: '26_40', label: '26–40' },
  { value: '41_60', label: '41–60' },
  { value: 'over_60', label: '60+' },
];

const CHAT_INPUT_PLACEHOLDER_BY_STEP: Record<WizardStep, string> = {
  occasion: "Gõ tự nhiên bất kỳ dịp nào, vd: 'Kỷ niệm ngày 2 đứa quen nhau', 'Mừng tốt nghiệp'...",
  budget: "Nhập ngân sách tự do, vd: 'Tầm 500k', '500k - 1 triệu', 'Thoải mái'...",
  interests: "Nhập sở thích hoặc điều cần tránh, vd: 'Thích nến thơm, tránh mùi nồng'...",
  recipient: "Nhập tự nhiên, vd: 'Tìm quà sinh nhật cho mẹ tầm 500k'...",
  results: "Nhập tự nhiên, vd: 'Tìm quà sinh nhật cho mẹ tầm 500k'...",
};

export const getChatInputPlaceholder = (step: WizardStep): string =>
  CHAT_INPUT_PLACEHOLDER_BY_STEP[step];

export const getAdviceForRelationship = (rel: MatchingRelationship, name: string): string => {
  const displayName = name || 'người nhận';
  const adviceByRel: Partial<Record<MatchingRelationship, string>> = {
    mother: `Dành cho ${name || 'Mẹ'}: Ưu tiên các món quà ấm áp, chăm sóc sức khỏe, trà thảo mộc hoặc khăn lụa thể hiện lòng biết ơn và sự hiếu kính.`,
    parent: `Dành cho ${name || 'Mẹ'}: Ưu tiên các món quà ấm áp, chăm sóc sức khỏe, trà thảo mộc hoặc khăn lụa thể hiện lòng biết ơn và sự hiếu kính.`,
    father: `Dành cho ${name || 'Bố'}: Nên trang trọng, thiết thực, tốt cho sức khỏe hoặc thú vui tao nhã (trà ngon, đồ thủ công, đồ da).`,
    lover: `Dành cho ${name || 'Người yêu'}: Ưu tiên quà tặng lãng mạn, tinh tế, nến thơm, mỹ phẩm, trang sức giúp gắn kết tình cảm.`,
    boss: `Dành cho ${name || 'Sếp'}: Lựa chọn quà tặng trang trọng, cao cấp (bút ký, đồ da, trà thượng hạng) thể hiện sự trân trọng và chuyên nghiệp.`,
    partner: `Dành cho ${name || 'Đối tác'}: Quà tặng lịch sự, chỉn chu, mang thông điệp hợp tác bền vững, chúc khởi sắc và thăng tiến.`,
    friend: `Dành cho ${name || 'Bạn bè'}: Quà tặng trẻ trung, thiết thực theo sở thích hoặc đồ ăn vặt, phụ kiện độc đáo.`,
    colleague: `Dành cho ${name || 'Đồng nghiệp'}: Quà tặng tinh tế, hữu ích nơi văn phòng hoặc góc làm việc thư giãn.`,
    teacher: `Dành cho ${name || 'Thầy / Cô giáo'}: Ưu tiên quà tặng trang trọng, giàu ý nghĩa tri ân (bút ký, trà thảo mộc, khăn lụa hoặc đồ thủ công).`,
    child: `Dành cho ${name || 'Bé yêu'}: Ưu tiên an toàn, màu sắc sinh động, đồ chơi hoặc thời trang trẻ em.`,
  };
  return (
    adviceByRel[rel] ??
    `Món quà chân thành, đúng sở thích và nằm trong tầm ngân sách sẽ mang lại niềm vui lớn nhất cho ${displayName}.`
  );
};

export const buildRecipientWizardGreeting = (
  recipientName: string,
  interestCount: number,
): string => {
  const interestNote =
    interestCount > 0 ? ` GiGi đã đồng bộ ${interestCount} sở thích từ hồ sơ này.` : '';
  return `Chào bạn!${interestNote} Bạn muốn tặng quà cho ${recipientName} vào dịp nào? (Nếu chưa tới dịp lễ cụ thể, chọn "Tặng bất ngờ" nhé!)`;
};

export const filterPillClass = (selected: boolean): string =>
  `inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-[14px] text-xs transition-colors whitespace-nowrap ${
    selected
      ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
      : 'border-gm-outline bg-gm-surface font-semibold text-gm-ink-secondary hover:border-gm-primary/60 hover:text-gm-ink'
  }`;
