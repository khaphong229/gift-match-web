/**
 * Component MatchingWizard: Luồng Trợ Lý AI GiGi Tìm Quà Tương Tác Thật Sự.
 *
 * Tính năng chính:
 * 1. Guided Chat tương tác từng bước (Ai -> Dịp -> Ngân sách -> Sở thích/Ý nghĩa).
 * 2. Hiển thị gợi ý sản phẩm THẬT kèm ảnh Shopee/TikTok ngay trong luồng chat.
 * 3. Smart NLP Entity Parser: Cho phép gõ câu tự do (VD: "Tìm quà 20/10 cho mẹ tầm 500k")
 *    để bóc tách tiêu chí và gợi ý ngay trong 1 nốt nhạc.
 * 4. Đồng bộ thời gian thực với Sidebar tóm tắt hồ sơ và điểm thấu hiểu.
 */

'use client';

import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  FilterIcon,
  PlusIcon,
  RefreshIcon,
  SparkleIcon,
  UsersIcon,
} from '@/components/icons';
import { Badge, Button, Card, Modal, ProductCard, TextField, toast } from '@/components/ui';
import { recipientApi } from '@/features/recipient/services/recipientApi';
import { createRecipient, fetchRecipients } from '@/features/recipient/slices/recipientSlice';
import type {
  Recipient,
  RecipientAgeGroup,
  RecipientGender,
  RecipientRelationship,
  RecipientRelationshipCode,
} from '@/features/recipient/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { matchingApi } from '../services/matchingApi';
import {
  fetchRecommendations,
  resetChatSession,
  setActiveStep,
  setBudgetRange,
  setChatMessages,
  setCriteria,
  setSelectedProduct,
  setWizardStep,
  toggleInterest,
  toggleMeaning,
  toggleWishlistProduct,
} from '../slices/matchingSlice';
import type {
  GigiAiIntentResult,
  MatchingCriteria,
  MatchingRelationship,
  WizardChatMessage,
  WizardStep,
} from '../types';
import { AGE_GROUP_ESTIMATE_MAP, buildCriteriaFromRecipient } from '../utils/recipientCriteria';
import { MatchingProductDetailModal } from './MatchingProductDetailModal';

// 10 Mối quan hệ phổ biến
const relationshipOptions: { value: MatchingRelationship; label: string; icon: string }[] = [
  { value: 'mother', label: 'Mẹ', icon: '👩' },
  { value: 'father', label: 'Bố', icon: '👨' },
  { value: 'parent', label: 'Bố mẹ', icon: '👪' },
  { value: 'lover', label: 'Người yêu', icon: '❤️' },
  { value: 'friend', label: 'Bạn bè', icon: '🤝' },
  { value: 'colleague', label: 'Đồng nghiệp', icon: '💼' },
  { value: 'boss', label: 'Sếp', icon: '👔' },
  { value: 'partner', label: 'Đối tác', icon: '🤝' },
  { value: 'child', label: 'Bé yêu / Trẻ em', icon: '👶' },
  { value: 'other', label: 'Khác', icon: '🎁' },
];

// 8 Dịp tặng quà từ Database Matrix
const occasionOptions: { label: string; slug: string; icon: string }[] = [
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

// 5 Khoảng ngân sách
const budgetPresets = [
  { min: 50_000, max: 200_000, label: 'Dưới 200K' },
  { min: 200_000, max: 500_000, label: '200K – 500K' },
  { min: 500_000, max: 1_000_000, label: '500K – 1tr' },
  { min: 1_000_000, max: 2_000_000, label: '1tr – 2tr' },
  { min: 2_000_000, max: 5_000_000, label: 'Trên 2tr' },
];

// 13 Tag sở thích khớp với Catalog Database
const interestOptions = [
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

// 6 Nhóm ý nghĩa thông điệp
const meaningOptions = [
  { label: 'Sức khỏe & Dồi dào', slug: 'suc-khoe' },
  { label: 'Biết ơn & Trân quý', slug: 'biet-on' },
  { label: 'Yêu thương & Gắn kết', slug: 'yeu-thuong' },
  { label: 'Bình an & An yên', slug: 'binh-an' },
  { label: 'Chúc mừng & Khởi sắc', slug: 'chuc-mung' },
  { label: 'Thăng tiến & Thành công', slug: 'thang-tien' },
];

// Gợi ý nhanh mẫu câu cho người dùng bấm thử 1-click
const QUICK_PROMPTS = [
  'Tìm quà sinh nhật cho mẹ 500k',
  'Quà 20/10 cho người yêu lãng mạn',
  'Tặng sếp nam lịch sự 1 triệu',
];

let messageSequence = 0;
const nextMessageId = (prefix: string): string => {
  messageSequence += 1;
  return `${prefix}-${messageSequence}`;
};

/**
 * Sinh lời khuyên động của GiGi theo đối tượng.
 *
 * @param rel - Mối quan hệ với người nhận.
 * @param name - Tên người nhận.
 * @returns Lời khuyên phù hợp từ GiGi.
 */
const getAdviceForRelationship = (rel: MatchingRelationship, name: string): string => {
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
    child: `Dành cho ${name || 'Bé yêu'}: Ưu tiên an toàn, màu sắc sinh động, đồ chơi hoặc thời trang trẻ em.`,
  };
  return (
    adviceByRel[rel] ??
    `Món quà chân thành, đúng sở thích và nằm trong tầm ngân sách sẽ mang lại niềm vui lớn nhất cho ${displayName}.`
  );
};

/**
 * Kiểm tra xem văn bản có chứa cụm từ tiếng Việt không (chuẩn hóa ranh giới từ Unicode).
 *
 * @param text - Chuỗi đầu vào.
 * @param phrases - Danh sách cụm từ cần kiểm tra.
 * @returns True nếu văn bản chứa ít nhất một cụm từ.
 */
const containsVietnamesePhrase = (text: string, phrases: string[]): boolean => {
  const norm = ` ${text.toLowerCase()} `;
  return phrases.some((phrase) => {
    const p = phrase.toLowerCase().replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    const regex = new RegExp(
      `(?<=^|[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])${p}(?=[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]|$)`,
      'iu',
    );
    return regex.test(norm);
  });
};

const RELATIONSHIP_RULES: {
  phrases: string[];
  relationship: MatchingRelationship;
  recipientName: string;
}[] = [
  {
    phrases: ['bố mẹ', 'cha mẹ', 'phụ huynh', 'parents'],
    relationship: 'parent',
    recipientName: 'Bố mẹ',
  },
  {
    phrases: ['mẹ', 'má', 'mẹ yêu', 'mẹ ruột', 'mom', 'mother'],
    relationship: 'mother',
    recipientName: 'Mẹ',
  },
  {
    phrases: ['bố', 'ba', 'cha', 'tía', 'bố yêu', 'dad', 'father'],
    relationship: 'father',
    recipientName: 'Bố',
  },
  {
    phrases: [
      'người yêu',
      'bạn gái',
      'bạn trai',
      'crush',
      'vợ',
      'chồng',
      'bà xã',
      'ông xã',
      'ny',
      'lover',
    ],
    relationship: 'lover',
    recipientName: 'Người yêu',
  },
  {
    phrases: ['sếp', 'boss', 'cấp trên', 'trưởng phòng', 'giám đốc'],
    relationship: 'boss',
    recipientName: 'Sếp',
  },
  {
    phrases: ['đối tác', 'khách hàng', 'partner'],
    relationship: 'partner',
    recipientName: 'Đối tác',
  },
  {
    phrases: ['đồng nghiệp', 'colleague'],
    relationship: 'colleague',
    recipientName: 'Đồng nghiệp',
  },
  {
    phrases: ['bạn thân', 'bạn bè', 'bạn', 'tri kỷ', 'friend'],
    relationship: 'friend',
    recipientName: 'Bạn bè',
  },
  {
    phrases: ['bé', 'cháu', 'con', 'con gái', 'con trai', 'trẻ em', 'em bé', 'baby', 'kid'],
    relationship: 'child',
    recipientName: 'Bé yêu',
  },
];

const detectTeacherName = (lower: string): string => {
  if (lower.includes('cô chủ nhiệm')) {
    return lower.includes('cấp 3') ? 'Cô chủ nhiệm cấp 3' : 'Cô chủ nhiệm';
  }
  if (lower.includes('thầy chủ nhiệm')) {
    return 'Thầy chủ nhiệm';
  }
  if (lower.includes('cô')) {
    return 'Cô giáo';
  }
  if (lower.includes('thầy')) {
    return 'Thầy giáo';
  }
  return 'Thầy cô';
};

const detectRelationship = (
  lower: string,
): { relationship?: MatchingRelationship; recipientName?: string } => {
  for (const rule of RELATIONSHIP_RULES) {
    if (containsVietnamesePhrase(lower, rule.phrases)) {
      return { relationship: rule.relationship, recipientName: rule.recipientName };
    }
  }
  if (
    containsVietnamesePhrase(lower, [
      'cô chủ nhiệm',
      'thầy chủ nhiệm',
      'cô giáo',
      'thầy giáo',
      'thầy cô',
      'giáo viên',
      'cô',
      'thầy',
      'teacher',
    ])
  ) {
    return { relationship: 'other', recipientName: detectTeacherName(lower) };
  }
  return {};
};

const OCCASION_RULES: { phrases: string[]; occasion: string }[] = [
  { phrases: ['20/10', '20-10', 'phụ nữ việt nam', 'phụ nữ vn'], occasion: '20/10 (Phụ nữ VN)' },
  { phrases: ['8/3', '8-3', 'quốc tế phụ nữ'], occasion: '8/3 (Quốc tế Phụ nữ)' },
  {
    phrases: [
      '20/11',
      '20-11',
      '20 / 11',
      '20 tháng 11',
      'nhà giáo việt nam',
      'nhà giáo vn',
      'thầy cô',
      'ngày nhà giáo',
    ],
    occasion: '20/11 (Nhà giáo VN)',
  },
  { phrases: ['sinh nhật', 'sn', 'birthday'], occasion: 'Sinh nhật' },
  { phrases: ['tết', 'năm mới', 'tet'], occasion: 'Tết Nguyên Đán' },
  { phrases: ['giáng sinh', 'noel', 'xmas'], occasion: 'Giáng sinh' },
  { phrases: ['tân gia', 'nhà mới'], occasion: 'Tân gia' },
  { phrases: ['ký hợp đồng', 'hợp đồng', 'chốt deal'], occasion: 'Ký hợp đồng' },
];

const detectOccasion = (lower: string): string | undefined => {
  for (const rule of OCCASION_RULES) {
    if (containsVietnamesePhrase(lower, rule.phrases)) {
      return rule.occasion;
    }
  }
  if (
    containsVietnamesePhrase(lower, [
      'nghỉ hưu',
      'về hưu',
      'hết công tác',
      'chia tay',
      'kỉ niệm',
      'kỷ niệm',
      'anniversary',
    ])
  ) {
    return lower.includes('nghỉ hưu') || lower.includes('về hưu') || lower.includes('hết công tác')
      ? 'Nghỉ hưu & Kỷ niệm chia tay'
      : 'Kỷ niệm';
  }
  return undefined;
};

const scaleAmount = (raw: number, unit: string | undefined): number => {
  if (unit === 'tr' || unit === 'triệu') {
    return raw * 1_000_000;
  }
  if (unit === 'k' || unit === 'nghìn' || unit === 'ngàn') {
    return raw * 1000;
  }
  if (raw <= 10) {
    return raw * 1_000_000;
  }
  if (raw <= 1000) {
    return raw * 1000;
  }
  return raw;
};

const ignorePromise = (_promise: Promise<unknown>): void => {
  // Fire-and-forget wrapper for already try/catch-guarded async thunks
};

const resolveUnittedMinAmount = (rawMin: number, max: number, unitMax?: string): number => {
  if (unitMax === 'tr' || unitMax === 'triệu' || max >= 1_000_000) {
    return rawMin <= 10 ? rawMin * 1_000_000 : rawMin * 1000;
  }
  return rawMin * 1000;
};

const parseRangeMatch = (rangeMatch: RegExpExecArray): { min: number; max: number } => {
  const rawMin = Number((rangeMatch[1] ?? '').replace(',', '.'));
  const unitMin = rangeMatch[2]?.toLowerCase();
  const rawMax = Number((rangeMatch[3] ?? '').replace(',', '.'));
  const unitMax = rangeMatch[4]?.toLowerCase();
  let max = scaleAmount(rawMax, unitMax);
  let min = unitMin ? scaleAmount(rawMin, unitMin) : resolveUnittedMinAmount(rawMin, max, unitMax);
  if (min > max) {
    [min, max] = [max, min];
  }
  return { min, max };
};

const parseUnderMatch = (underMatch: RegExpExecArray): { min: number; max: number } => {
  let val = Number((underMatch[1] ?? '').replace(',', '.'));
  const unit = underMatch[2]?.toLowerCase();
  if (unit === 'tr' || unit === 'triệu') {
    val *= 1_000_000;
  } else if (unit === 'k' || unit === 'nghìn') {
    val *= 1000;
  } else if (val < 100) {
    val *= 1_000_000;
  } else if (val <= 1000) {
    val *= 1000;
  }
  return { min: Math.max(50_000, Math.round(val * 0.3)), max: val };
};

const detectBudget = (lower: string): { budgetMin?: number; budgetMax?: number } => {
  const rangeMatch =
    /(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)?\s*(?:-|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)?/iu.exec(
      lower,
    );
  const underMatch =
    /(?:dưới|tầm|khoảng|<=|<)\s*(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đ|vnd)?/iu.exec(lower);

  let budgetMin: number | undefined;
  let budgetMax: number | undefined;

  if (rangeMatch) {
    const parsed = parseRangeMatch(rangeMatch);
    budgetMin = parsed.min;
    budgetMax = parsed.max;
  } else if (underMatch) {
    const parsed = parseUnderMatch(underMatch);
    budgetMin = parsed.min;
    budgetMax = parsed.max;
  }

  if (budgetMin !== undefined && budgetMax !== undefined) {
    budgetMin = Math.max(50_000, budgetMin);
    if (budgetMin === budgetMax) {
      budgetMin = Math.max(50_000, Math.round(budgetMax * 0.7));
      budgetMax = Math.round(budgetMax * 1.15);
    }
  }
  return { budgetMin, budgetMax };
};

const resolveGenderFromText = (
  text: string,
  extractedGender: MatchingCriteria['gender'],
  fallbackGender: MatchingCriteria['gender'],
): MatchingCriteria['gender'] => {
  if (extractedGender) {
    return extractedGender;
  }
  if (/\b(nữ|bạn gái|cô|chị|mẹ|vợ|bà xã)\b/iu.test(text)) {
    return 'female';
  }
  if (/\b(nam|bạn trai|anh|bố|ba|chồng|ông xã)\b/iu.test(text)) {
    return 'male';
  }
  return fallbackGender;
};

const resolveFreeTextBudget = (text: string): { min: number; max: number } | null => {
  if (
    /bao nhiêu(?:\s+tiền)?\s+cũng\s+được|không\s+giới\s+hạn|không\s+quan\s+trọng\s+(?:giá|tiền|ngân\s+sách)|thoải\s+mái(?:\s+ngân\s+sách|\s+đi)?|tùy\s+ý|sao\s+cũng\s+được|vô\s+tư|không\s+lo\s+về\s+giá/iu.test(
      text,
    )
  ) {
    return { min: 50_000, max: 20_000_000 };
  }
  if (
    /(?:mức\s+)?(?:lớn|cao|đắt|xịn|sang|tốt|hoành\s+tráng)\s+nhất|trên\s*2\s*(?:tr|triệu)|hạng\s+sang/iu.test(
      text,
    )
  ) {
    return { min: 2_000_000, max: 20_000_000 };
  }
  if (/(?:mức\s+)?(?:nhỏ|rẻ|thấp|ít|tiết\s+kiệm)\s+nhất|dưới\s*200\s*k/iu.test(text)) {
    return { min: 50_000, max: 200_000 };
  }
  if (/tầm\s+trung|trung\s+bình|vừa\s+vừa|ở\s+giữa/iu.test(text)) {
    return { min: 500_000, max: 1_000_000 };
  }

  const budgetMatch = /(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|đ|vnd)?/iu.exec(text);
  if (!budgetMatch) {
    return null;
  }
  let val = Number((budgetMatch[1] ?? '').replace(',', '.'));
  const unit = budgetMatch[2]?.toLowerCase();
  if (unit === 'tr' || unit === 'triệu') {
    val *= 1_000_000;
  } else if (unit === 'k' || unit === 'nghìn') {
    val *= 1000;
  } else if (val < 100) {
    val *= 1_000_000;
  } else if (val <= 1000) {
    val *= 1000;
  }
  return { min: Math.max(50_000, Math.round(val * 0.3)), max: val };
};

const resolveMergedInterests = (
  relChanged: boolean,
  baseInterests: string[],
  combinedInterests: string[],
): string[] => {
  if (combinedInterests.length > 0) {
    return [...new Set([...baseInterests, ...combinedInterests])];
  }
  return relChanged ? [] : baseInterests;
};

const resolveMergedRecipientName = (
  targetRecipientName: string | undefined,
  relChanged: boolean,
  currentName: string,
): string => {
  if (targetRecipientName) {
    return targetRecipientName;
  }
  return relChanged ? 'Người nhận' : currentName || 'Người nhận';
};

const checkWantsInstantResults = (text: string): boolean =>
  /\b(gợi ý luôn|chọn luôn|xem luôn|xem ngay|kết quả|tìm luôn|gợi ý ngay)\b/iu.test(text);

const resolveMergedMeanings = (
  baseMeanings: string[],
  extractedMeanings: string[] | undefined,
  localMeanings: string[],
): string[] => {
  const combined = [...new Set([...(extractedMeanings ?? []), ...localMeanings])];
  return combined.length > 0 ? [...new Set([...baseMeanings, ...combined])] : baseMeanings;
};

const resolveTargetStage = (
  text: string,
  extractedStage: MatchingCriteria['relationshipStage'],
  fallbackStage: MatchingCriteria['relationshipStage'],
): MatchingCriteria['relationshipStage'] => {
  if (extractedStage) {
    return extractedStage;
  }
  return /mới quen|mới yêu|mới hẹn hò|mới tìm hiểu|vừa quen/iu.test(text)
    ? 'new_dating'
    : fallbackStage;
};

const resolveMergedAvoidNotes = (
  relChanged: boolean,
  existingNotes?: string,
  extractedNotes?: string,
): string | undefined => {
  const base = relChanged ? undefined : existingNotes;
  if (!extractedNotes) {
    return base;
  }
  if (!base) {
    return extractedNotes;
  }
  return base.toLowerCase().includes(extractedNotes.toLowerCase())
    ? base
    : `${base}, ${extractedNotes}`;
};

const isClosenessValue = (v?: string): v is NonNullable<MatchingCriteria['closeness']> =>
  v === 'formal' || v === 'casual' || v === 'close';

const isGiftStyleValue = (v?: string): v is NonNullable<MatchingCriteria['giftStyle']> =>
  v === 'practical' || v === 'sentimental' || v === 'self_care' || v === 'luxury';

const PLACEHOLDER_CRITERIA_TEXTS = new Set([
  'chưa xác định',
  'chưa rõ',
  'chưa chọn',
  'không rõ',
  'không xác định',
  'unknown',
  'null',
  'none',
  'n/a',
  'người nhận',
]);

const isPlaceholderCriteriaText = (value?: string): boolean => {
  if (!value) {
    return false;
  }
  return PLACEHOLDER_CRITERIA_TEXTS.has(value.trim().toLowerCase());
};

const pickNonEmptyText = <T extends string | undefined>(
  primary: string | undefined,
  fallback: T,
): string | T => (primary && primary.length > 0 ? primary : fallback);

const resolveExtractedMergeInputs = (
  criteria: MatchingCriteria,
  extracted: GigiAiIntentResult['extractedCriteria'],
  localParsed: ReturnType<typeof parseGiftQuery>,
) => {
  const rawTargetRel = extracted.relationship ?? localParsed.relationship;
  const targetRel =
    criteria.relationship && criteria.relationship !== 'other' && rawTargetRel === 'other'
      ? undefined
      : rawTargetRel;
  const cleanExtractedName =
    criteria.recipientName && isPlaceholderCriteriaText(extracted.recipientName)
      ? undefined
      : extracted.recipientName;
  const cleanExtractedOccasion = isPlaceholderCriteriaText(extracted.occasion)
    ? undefined
    : extracted.occasion;

  return {
    targetRel,
    targetRecipientName: cleanExtractedName ?? localParsed.recipientName,
    targetOccasion: pickNonEmptyText(cleanExtractedOccasion, localParsed.occasion),
    targetBudgetMin: extracted.budgetMin ?? localParsed.budgetMin,
    targetBudgetMax: extracted.budgetMax ?? localParsed.budgetMax,
  };
};

const buildMergedCriteriaFromIntent = (
  text: string,
  criteria: MatchingCriteria,
  extracted: GigiAiIntentResult['extractedCriteria'],
  localParsed: ReturnType<typeof parseGiftQuery>,
): {
  mergedCriteria: MatchingCriteria;
  wantsInstantResults: boolean;
} => {
  const { targetRel, targetRecipientName, targetOccasion, targetBudgetMin, targetBudgetMax } =
    resolveExtractedMergeInputs(criteria, extracted, localParsed);
  const targetStage = resolveTargetStage(
    text,
    extracted.relationshipStage,
    criteria.relationshipStage,
  );
  const combinedInterests = [
    ...new Set([...(extracted.interests ?? []), ...localParsed.interests]),
  ];

  const relChanged = Boolean(targetRel && targetRel !== criteria.relationship);
  const finalRel = targetRel ?? criteria.relationship;

  const mergedCriteria: MatchingCriteria = {
    ...criteria,
    recipientId: relChanged ? undefined : (extracted.recipientId ?? criteria.recipientId),
    relationship: finalRel,
    recipientName: resolveMergedRecipientName(
      targetRecipientName,
      relChanged,
      criteria.recipientName,
    ),
    occasion: pickNonEmptyText(targetOccasion, criteria.occasion),
    budgetMin: targetBudgetMin ?? criteria.budgetMin,
    budgetMax: targetBudgetMax ?? criteria.budgetMax,
    interests: resolveMergedInterests(
      relChanged,
      relChanged ? [] : criteria.interests,
      combinedInterests,
    ),
    meanings: resolveMergedMeanings(
      relChanged ? [] : criteria.meanings,
      extracted.meanings,
      localParsed.meanings,
    ),
    gender: resolveGenderFromText(text, extracted.gender, criteria.gender),
    relationshipStage: targetStage,
    understandingLevel: targetStage === 'new_dating' ? 'new' : criteria.understandingLevel,
    avoidNotes: resolveMergedAvoidNotes(relChanged, criteria.avoidNotes, extracted.avoidNotes),
    ...(isClosenessValue(extracted.closeness) ? { closeness: extracted.closeness } : {}),
    ...(isGiftStyleValue(extracted.giftStyle) ? { giftStyle: extracted.giftStyle } : {}),
    ...(localParsed.tone ? { tone: localParsed.tone } : {}),
  };

  return {
    mergedCriteria,
    wantsInstantResults: checkWantsInstantResults(text),
  };
};

const resolveNextWizardStep = (
  merged: MatchingCriteria,
  aiNextStep?: WizardStep,
): Exclude<WizardStep, 'results'> => {
  if (!merged.relationship) {
    return 'recipient';
  }
  if (aiNextStep === 'occasion' || aiNextStep === 'budget' || aiNextStep === 'interests') {
    return aiNextStep;
  }
  if (!merged.occasion) {
    return 'occasion';
  }
  if (merged.budgetMax < 50_000) {
    return 'budget';
  }
  return 'interests';
};

const extractCleanOccasionInput = (rawText: string): string | undefined => {
  const trimmed = rawText.trim();
  if (
    !trimmed ||
    trimmed.length > 60 ||
    /đây không phải|đây là một dịp|không phải sở thích|nhầm rồi|sao lại|tư vấn|gợi ý|\?/iu.test(
      trimmed,
    ) ||
    /\d+\s*(?:k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)/iu.test(trimmed)
  ) {
    return undefined;
  }
  const cleaned = trimmed
    .replace(/^(?:tôi|mình|em|anh)\s+(?:đang|muốn|chỉ|cần)\s+/iu, '')
    .replace(/\s+(?:thì|nhé|nha|ạ|thôi)$/iu, '')
    .trim();
  return cleaned.length >= 2 ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : undefined;
};

const buildFallbackChatResponse = (params: {
  text: string;
  currentStep: WizardStep;
  mergedCriteria: MatchingCriteria;
  aiResult: GigiAiIntentResult;
}): {
  criteriaToSave: MatchingCriteria;
  replyText: string;
  nextStep: Exclude<WizardStep, 'results'>;
} => {
  const { text, currentStep, mergedCriteria, aiResult } = params;
  const extracted = aiResult.extractedCriteria;
  const recipientLabel = mergedCriteria.recipientName || 'người nhận';

  if (currentStep === 'occasion' && !mergedCriteria.occasion) {
    const cleanOcc = extractCleanOccasionInput(text);
    if (cleanOcc) {
      const updated = { ...mergedCriteria, occasion: cleanOcc };
      return {
        criteriaToSave: updated,
        replyText:
          aiResult.replyMessage ??
          `GiGi hiểu rồi! Chọn quà cho ${recipientLabel} dịp "${cleanOcc}" thì mình ưu tiên món tinh tế và hợp gu của người nhận. Bạn dự định ngân sách khoảng bao nhiêu nhé?`,
        nextStep: 'budget',
      };
    }
  }

  const nextStep = resolveNextWizardStep(mergedCriteria, aiResult.nextStep);
  if (aiResult.replyMessage) {
    return { criteriaToSave: mergedCriteria, replyText: aiResult.replyMessage, nextStep };
  }

  if (nextStep === 'budget') {
    const occText = mergedCriteria.occasion ? ` cho dịp ${mergedCriteria.occasion}` : '';
    const advicePrefix = extracted.greetingAdvice ? `${extracted.greetingAdvice}\n\n` : '';
    return {
      criteriaToSave: mergedCriteria,
      replyText: `${advicePrefix}Bạn dự định chi khoảng ngân sách bao nhiêu cho món quà tặng ${recipientLabel}${occText} nhé?`,
      nextStep,
    };
  }

  if (nextStep === 'occasion') {
    return {
      criteriaToSave: mergedCriteria,
      replyText: `GiGi đang giữ hồ sơ ${recipientLabel}. Bạn muốn tặng quà vào dịp nào hay hoàn cảnh gì (hoặc chọn "Tặng bất ngờ" nếu chưa tới dịp lễ) để GiGi tư vấn chuẩn hơn nhé?`,
      nextStep,
    };
  }

  if (nextStep === 'recipient') {
    return {
      criteriaToSave: mergedCriteria,
      replyText:
        'Dạ GiGi đã lắng nghe! Bạn đang muốn tìm quà cho ai thế ạ? (Chọn người nhận bên dưới hoặc gõ tự nhiên như "tặng bạn gái", "quà cho mẹ"...) 🎁',
      nextStep,
    };
  }

  return {
    criteriaToSave: mergedCriteria,
    replyText: `${recipientLabel} có sở thích gì đặc biệt (hoặc món gì cần tránh) không? Bạn có thể chọn nhanh bên dưới, nhắn tự nhiên hoặc bấm "Gợi ý quà ngay" nhé!`,
    nextStep,
  };
};

const INTEREST_REGEX_RULES: { regex: RegExp; interest: string; meaning?: string }[] = [
  {
    regex: /sức khỏe|dầu gió|bổ|đau lưng|mất ngủ|khỏe/iu,
    interest: 'Chăm sóc sức khỏe',
    meaning: 'Sức khỏe & Dồi dào',
  },
  { regex: /trà|uống trà|thảo mộc/iu, interest: 'Trà thảo mộc' },
  { regex: /nến|thơm|tinh dầu|thư giãn/iu, interest: 'Nến thơm thư giãn' },
  { regex: /khăn|lụa|choàng/iu, interest: 'Khăn lụa & Phụ kiện' },
  { regex: /mỹ phẩm|son|dưỡng da|skincare|trang điểm/iu, interest: 'Mỹ phẩm & Làm đẹp' },
  { regex: /trang sức|dây chuyền|nhẫn|vòng|bông tai/iu, interest: 'Trang sức tinh tế' },
  { regex: /bút|công sở|sổ tay|văn phòng/iu, interest: 'Đồ công sở & Bút ký' },
  { regex: /đồ da|ví|bóp|thắt lưng/iu, interest: 'Đồ da cao cấp' },
  { regex: /gia dụng|ly|cốc|bình giữ nhiệt/iu, interest: 'Đồ gia dụng' },
  { regex: /ăn vặt|bánh|kẹo|đặc sản/iu, interest: 'Đồ ăn vặt & Đặc sản' },
  {
    regex: /độc lạ|độc đáo|mới lạ|ấn tượng|thủ công|handmade/iu,
    interest: 'Thủ công mỹ nghệ',
    meaning: 'Yêu thương & Gắn kết',
  },
];

const detectInterestsAndMeanings = (
  lower: string,
  recipientName?: string,
): { interests: string[]; meanings: string[] } => {
  const interests: string[] = [];
  const meanings: string[] = [];
  for (const rule of INTEREST_REGEX_RULES) {
    if (rule.regex.test(lower)) {
      interests.push(rule.interest);
      if (rule.meaning) {
        meanings.push(rule.meaning);
      }
    }
  }
  if (recipientName && /cô|thầy|giáo viên/iu.test(recipientName)) {
    for (const item of ['Trà thảo mộc', 'Chăm sóc sức khỏe', 'Đồ công sở & Bút ký']) {
      if (!interests.includes(item)) {
        interests.push(item);
      }
    }
    for (const m of ['Biết ơn & Trân quý', 'Sức khỏe & Dồi dào']) {
      if (!meanings.includes(m)) {
        meanings.push(m);
      }
    }
  }
  return { interests, meanings };
};

const detectTone = (lower: string): string | undefined => {
  if (containsVietnamesePhrase(lower, ['nghỉ hưu', 'về hưu', 'kỷ niệm', 'tri ân', 'trang trọng'])) {
    return 'formal';
  }
  if (
    containsVietnamesePhrase(lower, ['người yêu', 'bạn gái', 'bạn trai', 'vợ', 'chồng', 'lãng mạn'])
  ) {
    return 'romantic';
  }
  if (containsVietnamesePhrase(lower, ['buồn', 'stress', 'mệt', 'thăm ốm', 'chữa lành', 'an ủi'])) {
    return 'healing';
  }
  if (containsVietnamesePhrase(lower, ['tân gia', 'thăng chức', 'khai trương', 'chúc mừng'])) {
    return 'celebratory';
  }
  return undefined;
};

/**
 * Smart NLP Entity Parser: Bóc tách đối tượng, dịp, ngân sách và sở thích từ câu gõ tự do.
 *
 * @param text - Câu nhập tự nhiên của người dùng.
 * @returns Tập tiêu chí bóc tách được.
 */
const parseGiftQuery = (text: string) => {
  const lower = text.toLowerCase();
  const { relationship, recipientName } = detectRelationship(lower);
  const occasion = detectOccasion(lower);
  const { budgetMin, budgetMax } = detectBudget(lower);
  const { interests, meanings } = detectInterestsAndMeanings(lower, recipientName);
  const tone = detectTone(lower);

  return {
    relationship,
    recipientName,
    occasion,
    budgetMin,
    budgetMax,
    interests,
    meanings,
    tone,
  };
};

type ChatMessage = WizardChatMessage;

type QuickRecipientRoleOption = {
  id: string;
  label: string;
  relationship: RecipientRelationship;
  relationshipCode?: RecipientRelationshipCode;
  matchingRelationship: MatchingRelationship;
};

const QUICK_RECIPIENT_ROLE_OPTIONS: QuickRecipientRoleOption[] = [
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
    id: 'other',
    label: 'Khác',
    relationship: 'other',
    matchingRelationship: 'other',
  },
];

const buildRecipientWizardGreeting = (recipientName: string, interestCount: number): string => {
  const interestNote =
    interestCount > 0 ? ` GiGi đã đồng bộ ${interestCount} sở thích từ hồ sơ này.` : '';
  return `Chào bạn!${interestNote} Bạn muốn tặng quà cho ${recipientName} vào dịp nào? (Nếu chưa tới dịp lễ cụ thể, chọn "Tặng bất ngờ" nhé!)`;
};

const filterPillClass = (selected: boolean): string =>
  `inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-[14px] text-xs transition-colors whitespace-nowrap ${
    selected
      ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
      : 'border-gm-outline bg-gm-surface font-semibold text-gm-ink-secondary hover:border-gm-primary/60 hover:text-gm-ink'
  }`;

const CriteriaStatusItem = ({
  active,
  label,
  value,
}: {
  active: boolean;
  label: string;
  value: string | null;
}) => (
  <div className="flex flex-col gap-0.5 rounded-[12px] bg-gm-canvas px-3 py-2">
    <div
      className={`text-xs font-semibold ${active ? 'text-gm-primary-ink' : 'text-gm-ink-muted'}`}
    >
      {active ? `✓  ${label}` : `·  ${label}`}
    </div>
    <div className="text-sm font-medium text-gm-ink">
      {value ?? <span className="text-xs font-normal text-gm-ink-muted italic">Chưa chọn</span>}
    </div>
  </div>
);

const checkIsFinishingInterestsStep = (
  step: WizardStep,
  merged: MatchingCriteria,
  text: string,
): boolean =>
  step === 'interests' &&
  Boolean(merged.relationship && merged.budgetMax >= 50_000) &&
  (merged.interests.length > 0 ||
    Boolean(merged.avoidNotes) ||
    /không có|không rõ|bỏ qua|tùy|sao cũng được|gì cũng được|xong|ok/iu.test(text));

const checkIsDirectRecipientNameInput = (
  step: WizardStep,
  merged: MatchingCriteria,
  text: string,
): boolean =>
  step === 'recipient' &&
  !merged.relationship &&
  text.trim().split(/\s+/u).length <= 2 &&
  !/\b(tôi|mình|muốn|tìm|quà|cho|tặng|đang|nhờ|cần)\b/iu.test(text);

export const MatchingWizard = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);
  const messages = useAppSelector((state) => state.matching.chatMessages);
  const currentStep = useAppSelector((state) => state.matching.wizardStep);
  const understandingPercent = useAppSelector((state) => state.matching.understandingPercent);
  const products = useAppSelector((state) => state.matching.products);
  const sessionId = useAppSelector((state) => state.matching.sessionId);
  const selectedProduct = useAppSelector((state) => state.matching.selectedProduct);
  const savedRecipients = useAppSelector((state) => state.recipient.items);

  const [inputAnswer, setInputAnswer] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isCreateRecipientOpen, setIsCreateRecipientOpen] = useState(false);
  const [newRecipientName, setNewRecipientName] = useState('');
  const [newRecipientRoleId, setNewRecipientRoleId] = useState('mother');
  const [newRecipientGender, setNewRecipientGender] = useState<RecipientGender>('female');
  const [newRecipientAgeGroup, setNewRecipientAgeGroup] = useState<RecipientAgeGroup>('26_40');
  const [newRecipientNameError, setNewRecipientNameError] = useState<string | undefined>();
  const [isCreatingRecipient, setIsCreatingRecipient] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q');
  const initialRecipientId = searchParams.get('recipientId');
  const hasTriggeredQueryRef = useRef(false);
  const savedRecipientsRef = useRef(savedRecipients);
  const criteriaRef = useRef(criteria);
  const messagesRef = useRef(messages);
  const lastLoadedRecipientIdRef = useRef<string | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const setMessages = useCallback(
    (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => {
      const next = typeof updater === 'function' ? updater(messagesRef.current) : updater;
      messagesRef.current = next;
      dispatch(setChatMessages(next));
    },
    [dispatch],
  );

  const setCurrentStep = useCallback(
    (step: WizardStep) => {
      dispatch(setWizardStep(step));
    },
    [dispatch],
  );

  useEffect(() => {
    savedRecipientsRef.current = savedRecipients;
    criteriaRef.current = criteria;
  }, [savedRecipients, criteria]);

  useEffect(() => {
    ignorePromise(dispatch(fetchRecipients()));
  }, [dispatch]);

  useEffect(() => {
    let isCancelled = false;

    if (!initialRecipientId) {
      lastLoadedRecipientIdRef.current = null;
    } else if (lastLoadedRecipientIdRef.current !== initialRecipientId) {
      lastLoadedRecipientIdRef.current = initialRecipientId;

      const existing = criteriaRef.current;
      if (
        existing.recipientId === Number(initialRecipientId) &&
        (Boolean(existing.occasion) || existing.budgetMax > 0)
      ) {
        const resumeStep = existing.occasion ? 'budget' : 'occasion';
        setMessages([
          {
            id: nextMessageId('bot'),
            sender: 'gigi',
            text: `GiGi đang giữ thông tin của ${existing.recipientName || 'người nhận'}. Bạn muốn điều chỉnh lại dịp tặng hay khoảng ngân sách nào?`,
            step: resumeStep,
          },
        ]);
        setCurrentStep(resumeStep);
      } else {
        const loadRecipientProfile = async () => {
          try {
            const cached = savedRecipientsRef.current.find(
              (item) => item.id === initialRecipientId,
            );
            const recipient = cached ?? (await recipientApi.getById(initialRecipientId));
            if (isCancelled) {
              return;
            }
            const nextCriteria = buildCriteriaFromRecipient(recipient);
            dispatch(setCriteria(nextCriteria));
            setMessages([
              {
                id: nextMessageId('bot'),
                sender: 'gigi',
                text: buildRecipientWizardGreeting(recipient.name, nextCriteria.interests.length),
                step: 'occasion',
              },
            ]);
            setCurrentStep('occasion');
          } catch {
            if (!isCancelled) {
              toast.error('Không tìm thấy hồ sơ người nhận');
              setCurrentStep('recipient');
            }
          }
        };

        void loadRecipientProfile();
      }
    }

    return () => {
      isCancelled = true;
    };
  }, [dispatch, initialRecipientId, setCurrentStep, setMessages]);

  // Tự động cuộn nội bộ khung chat xuống dưới cùng mà KHÔNG làm giật trang web (không cuộn window)
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  /**
   * Thực hiện gọi API gợi ý quà và chuyển mượt sang màn hình kết quả chuyên dụng (Phương án A).
   *
   * @param criteriaToUse - Tiêu chí lọc quà để gửi lên server.
   * @param customAdvice - Lời khuyên tuỳ chỉnh từ GiGi (nếu có).
   */
  const triggerMatchingRecommendations = async (
    criteriaToUse: MatchingCriteria,
    customAdvice?: string,
  ) => {
    const userChatSummary = messages
      .filter((m) => m.sender === 'user' && m.text.trim().length > 0)
      .slice(-4)
      .map((m) => m.text.trim())
      .join(' | ');
    const enrichedCriteria: MatchingCriteria =
      userChatSummary && !criteriaToUse.conversationSummary
        ? { ...criteriaToUse, conversationSummary: userChatSummary }
        : criteriaToUse;

    setIsTyping(true);
    try {
      const resultAction = await dispatch(fetchRecommendations(enrichedCriteria));
      setIsTyping(false);

      if (resultAction.type === fetchRecommendations.fulfilled.type) {
        const advice =
          customAdvice ??
          getAdviceForRelationship(criteriaToUse.relationship, criteriaToUse.recipientName);
        const recipientLabel = criteriaToUse.recipientName || 'người nhận';

        const botMsg: ChatMessage = {
          id: nextMessageId('msg'),
          sender: 'gigi',
          text: `Tuyệt vời! Dựa trên tiêu chí cho ${recipientLabel} vào dịp ${criteriaToUse.occasion || 'tặng quà'} (ngân sách ${criteriaToUse.budgetMin.toLocaleString('vi-VN')}đ – ${criteriaToUse.budgetMax.toLocaleString('vi-VN')}đ), GiGi đã chọn lọc được 3 phương án quà tặng tối ưu theo tâm lý học. Đang mở bảng kết quả chi tiết cho bạn... 🎁✨`,
          step: 'results',
          advice,
        };

        setMessages((prev) => [...prev, botMsg]);
        setCurrentStep('results');

        // Phương án A: Tự động chuyển mượt sang màn hình MatchingResults sau 750ms
        setTimeout(() => {
          dispatch(setActiveStep('results'));
        }, 750);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId('msg'),
            sender: 'gigi',
            text: 'Rất tiếc, đã có lỗi khi tìm quà. Bạn vui lòng thử lại nhé!',
            step: 'results',
          },
        ]);
      }
    } catch {
      setIsTyping(false);
    }
  };

  /**
   * Xử lý khi chọn người nhận từ nút bấm.
   *
   * @param opt - Tùy chọn mối quan hệ được chọn.
   */
  const handleSelectRecipient = (opt: (typeof relationshipOptions)[number]) => {
    const defaultMeaningsForRel: Record<string, string[]> = {
      lover: ['Yêu thương & Gắn kết'],
      mother: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
      father: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
      parent: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
      friend: ['Chúc mừng & Khởi sắc'],
      colleague: ['Chúc mừng & Khởi sắc', 'Thăng tiến & Thành công'],
      boss: ['Thăng tiến & Thành công', 'Biết ơn & Trân quý'],
      partner: ['Thăng tiến & Thành công', 'Biết ơn & Trân quý'],
      child: ['Yêu thương & Gắn kết'],
      other: [],
    };

    const newCriteria: MatchingCriteria = {
      ...criteria,
      recipientId: undefined,
      relationship: opt.value,
      recipientName: opt.label,
      interests: [],
      meanings: defaultMeaningsForRel[opt.value] ?? [],
    };
    dispatch(setCriteria(newCriteria));

    // Thêm tin nhắn của User
    const userMsg: ChatMessage = {
      id: nextMessageId('usr'),
      sender: 'user',
      text: `Tôi muốn tìm quà cho ${opt.label}`,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const botMsg: ChatMessage = {
        id: nextMessageId('bot'),
        sender: 'gigi',
        text: `Tuyệt vời! Bạn muốn tặng ${opt.label} vào dịp đặc biệt nào?`,
        step: 'occasion',
      };
      setMessages((prev) => [...prev, botMsg]);
      setCurrentStep('occasion');
    }, 350);
  };

  /**
   * Xử lý khi chọn một hồ sơ người nhận đã lưu từ danh sách.
   *
   * @param recipient - Hồ sơ người nhận đã lưu trong tài khoản.
   */
  const handleSelectSavedRecipient = (recipient: Recipient) => {
    const newCriteria = buildCriteriaFromRecipient(recipient, criteria);
    dispatch(setCriteria(newCriteria));

    const userMsg: ChatMessage = {
      id: nextMessageId('usr'),
      sender: 'user',
      text: `Chọn hồ sơ ${recipient.name}`,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const interestNote =
        recipient.interestSlugs && recipient.interestSlugs.length > 0
          ? ` GiGi đã đồng bộ ${recipient.interestSlugs.length} sở thích từ hồ sơ này.`
          : '';
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot'),
          sender: 'gigi',
          text: `Tuyệt vời!${interestNote} Bạn muốn tặng quà cho ${recipient.name} vào dịp nào?`,
          step: 'occasion',
        },
      ]);
      setCurrentStep('occasion');
    }, 350);
  };

  /**
   * Tạo nhanh hồ sơ người nhận mới ngay trong Wizard và tiếp tục chọn dịp tặng.
   *
   * @param e - Sự kiện submit form modal.
   */
  const handleQuickCreateRecipient = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    const trimmedName = newRecipientName.trim();
    if (!trimmedName) {
      setNewRecipientNameError('Vui lòng nhập tên người nhận');
      return;
    }
    setNewRecipientNameError(undefined);

    const roleOption =
      QUICK_RECIPIENT_ROLE_OPTIONS.find((item) => item.id === newRecipientRoleId) ??
      QUICK_RECIPIENT_ROLE_OPTIONS[0];
    if (!roleOption) {
      return;
    }

    setIsCreatingRecipient(true);
    const resultAction = await dispatch(
      createRecipient({
        name: trimmedName,
        relationship: roleOption.relationship,
        ...(roleOption.relationshipCode ? { relationshipCode: roleOption.relationshipCode } : {}),
        gender: newRecipientGender,
        ageGroup: newRecipientAgeGroup,
      }),
    );
    setIsCreatingRecipient(false);

    const { payload } = resultAction;
    if (resultAction.type === createRecipient.fulfilled.type && payload && 'name' in payload) {
      toast.success(`Đã lưu hồ sơ ${payload.name}`);
      setIsCreateRecipientOpen(false);
      setNewRecipientName('');
      handleSelectSavedRecipient(payload);
      return;
    }

    // Fallback gracefully if guest or plan limit reached: vẫn tiếp tục luồng matching với thông tin vừa nhập
    const fallbackError =
      payload && 'message' in payload
        ? payload.message
        : 'Chưa lưu được lên tài khoản, GiGi vẫn ghi nhận tạm cho phiên này';
    toast.error(fallbackError);
    setIsCreateRecipientOpen(false);
    setNewRecipientName('');
    dispatch(
      setCriteria({
        ...criteria,
        recipientName: trimmedName,
        relationship: roleOption.matchingRelationship,
        gender: newRecipientGender === 'other' ? 'unknown' : newRecipientGender,
        estimatedAge: AGE_GROUP_ESTIMATE_MAP[newRecipientAgeGroup],
      }),
    );
    setMessages((prev) => [
      ...prev,
      { id: nextMessageId('usr'), sender: 'user', text: `Tìm quà cho ${trimmedName}` },
      {
        id: nextMessageId('bot'),
        sender: 'gigi',
        text: `GiGi đã ghi nhận ${trimmedName}. Bạn muốn tặng quà vào dịp đặc biệt nào?`,
        step: 'occasion',
      },
    ]);
    setCurrentStep('occasion');
  };

  /**
   * Xử lý khi chọn dịp tặng từ nút bấm.
   *
   * @param occ - Dịp tặng quà được chọn.
   */
  const handleSelectOccasion = (occ: (typeof occasionOptions)[number]) => {
    const newCriteria: MatchingCriteria = {
      ...criteria,
      occasion: occ.label,
    };
    dispatch(setCriteria(newCriteria));

    const userMsg: ChatMessage = {
      id: nextMessageId('usr'),
      sender: 'user',
      text: `Dịp ${occ.label}`,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const botMsg: ChatMessage = {
        id: nextMessageId('bot'),
        sender: 'gigi',
        text: 'Khoảng ngân sách dự kiến của bạn là bao nhiêu cho món quà này?',
        step: 'budget',
      };
      setMessages((prev) => [...prev, botMsg]);
      setCurrentStep('budget');
    }, 350);
  };

  /**
   * Xử lý khi chọn khoảng ngân sách.
   *
   * @param preset - Mức ngân sách được chọn.
   */
  const handleSelectBudget = (preset: (typeof budgetPresets)[number]) => {
    const newCriteria: MatchingCriteria = {
      ...criteria,
      budgetMin: preset.min,
      budgetMax: preset.max,
    };
    dispatch(setCriteria(newCriteria));
    dispatch(setBudgetRange({ min: preset.min, max: preset.max }));

    const userMsg: ChatMessage = {
      id: nextMessageId('usr'),
      sender: 'user',
      text: `Tầm giá: ${preset.label}`,
    };

    setMessages((prev) => [...prev, userMsg]);

    // Nếu đã có sở thích hoặc đã đủ thông tin cốt lõi -> Gợi ý quà ngay
    if (newCriteria.interests && newCriteria.interests.length > 0) {
      ignorePromise(triggerMatchingRecommendations(newCriteria));
      return;
    }

    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const botMsg: ChatMessage = {
        id: nextMessageId('bot'),
        sender: 'gigi',
        text: `${newCriteria.recipientName || 'Người nhận'} có sở thích gì đặc biệt hoặc bạn muốn gửi gắm thông điệp nào không? (Chọn bên dưới hoặc bấm Xem gợi ý ngay)`,
        step: 'interests',
      };
      setMessages((prev) => [...prev, botMsg]);
      setCurrentStep('interests');
    }, 350);
  };

  const tryHandleBudgetStepFreeText = (
    text: string,
    merged: MatchingCriteria,
    wantsInstantResults: boolean,
    customAdvice?: string,
  ): boolean => {
    if (currentStep !== 'budget' || merged.budgetMax >= 50_000) {
      return false;
    }
    const parsedBudget = resolveFreeTextBudget(text);
    if (!parsedBudget) {
      return false;
    }
    const updatedCriteria: MatchingCriteria = {
      ...merged,
      budgetMin: parsedBudget.min,
      budgetMax: parsedBudget.max,
    };
    dispatch(setCriteria(updatedCriteria));
    dispatch(setBudgetRange({ min: parsedBudget.min, max: parsedBudget.max }));
    if (updatedCriteria.interests.length > 0 || wantsInstantResults) {
      ignorePromise(triggerMatchingRecommendations(updatedCriteria, customAdvice));
      return true;
    }
    const recipientLabel = updatedCriteria.recipientName || 'Người nhận';
    setMessages((prev) => [
      ...prev,
      {
        id: nextMessageId('bot'),
        sender: 'gigi',
        text: `${recipientLabel} có sở thích gì đặc biệt (hoặc món gì cần tránh) không? Bạn có thể chọn nhanh bên dưới, nhắn tự nhiên hoặc bấm "Gợi ý quà ngay" nhé!`,
        step: 'interests',
      },
    ]);
    setCurrentStep('interests');
    return true;
  };

  /**
   * Xử lý khi người dùng gõ tin nhắn tự do vào ô input (hoặc truyền từ trang chủ).
   *
   * @param e - Sự kiện form (nếu có).
   * @param manualText - Chuỗi truyền trực tiếp (ví dụ từ quick prompt hoặc URL).
   */
  const handleSendMessage = async (e?: React.SyntheticEvent, manualText?: string) => {
    if (e) {
      e.preventDefault();
    }
    const text = (manualText ?? inputAnswer).trim();
    if (!text) {
      return;
    }

    if (!manualText) {
      setInputAnswer('');
    }

    const history = messages.slice(-8).map((m) => ({ sender: m.sender, text: m.text }));
    setMessages((prev) => [...prev, { id: nextMessageId('usr'), sender: 'user', text }]);
    setIsTyping(true);

    let aiResult: GigiAiIntentResult;
    try {
      aiResult = await matchingApi.parseAiIntent(text, {
        history,
        currentCriteria: criteria,
        currentStep,
      });
    } catch {
      aiResult = {
        isGiftRelated: true,
        extractedCriteria: {},
        source: 'rule_based_fallback',
      };
    }
    setIsTyping(false);

    if (!aiResult.isGiftRelated) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot-refusal'),
          sender: 'gigi',
          text:
            aiResult.refusalMessage ??
            'Dạ em là GiGi - chuyên gia tư vấn quà tặng của GiftMatch thôi nè! 🌸 Em chỉ có thể hỗ trợ các thông tin tìm và chọn quà tặng thôi ạ. Bạn đang cần tìm quà cho ai hay dịp nào thế ạ? 🎁',
        },
      ]);
      return;
    }

    const localParsed = parseGiftQuery(text);
    const extracted = aiResult.extractedCriteria;
    const { mergedCriteria, wantsInstantResults } = buildMergedCriteriaFromIntent(
      text,
      criteria,
      extracted,
      localParsed,
    );

    if (
      tryHandleBudgetStepFreeText(
        text,
        mergedCriteria,
        wantsInstantResults,
        aiResult.replyMessage ?? extracted.greetingAdvice,
      )
    ) {
      return;
    }

    const isFinishingInterestsStep = checkIsFinishingInterestsStep(
      currentStep,
      mergedCriteria,
      text,
    );

    const shouldRecommendNow =
      Boolean(mergedCriteria.relationship && mergedCriteria.budgetMax >= 50_000) &&
      (aiResult.readyToRecommend === true || wantsInstantResults || isFinishingInterestsStep);

    if (shouldRecommendNow) {
      dispatch(setCriteria(mergedCriteria));
      ignorePromise(
        triggerMatchingRecommendations(
          mergedCriteria,
          aiResult.replyMessage ?? extracted.greetingAdvice,
        ),
      );
      return;
    }

    if (checkIsDirectRecipientNameInput(currentStep, mergedCriteria, text)) {
      dispatch(setCriteria({ ...mergedCriteria, recipientName: text }));
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('bot'),
          sender: 'gigi',
          text: `Bạn muốn tặng ${text} vào dịp đặc biệt nào?`,
          step: 'occasion',
        },
      ]);
      setCurrentStep('occasion');
      return;
    }

    const { criteriaToSave, replyText, nextStep } = buildFallbackChatResponse({
      text,
      currentStep,
      mergedCriteria,
      aiResult,
    });
    dispatch(setCriteria(criteriaToSave));
    setMessages((prev) => [
      ...prev,
      {
        id: nextMessageId('bot'),
        sender: 'gigi',
        text: replyText,
        step: nextStep,
      },
    ]);
    setCurrentStep(nextStep);
  };

  // Lắng nghe câu hỏi từ trang chủ truyền sang (?q=...) để GiGi tự động xử lý ngay
  useEffect(() => {
    if (initialQuery && !hasTriggeredQueryRef.current && messages.length <= 1) {
      hasTriggeredQueryRef.current = true;
      ignorePromise(handleSendMessage(undefined, initialQuery));
    }
  });

  /**
   * Xử lý wishlist.
   *
   * @param productId - Mã sản phẩm.
   * @param currentWishlisted - Trạng thái đã lưu trước đó.
   */
  const handleToggleWishlist = (productId: string, currentWishlisted?: boolean) => {
    dispatch(toggleWishlistProduct(productId));
    const target = products.find((p) => p.id === productId);
    ignorePromise(
      matchingApi.toggleWishlist(productId, !currentWishlisted, {
        productName: target?.title,
        price: target?.price,
        sessionId: sessionId ?? undefined,
        recipientId: criteria.recipientId ?? 1,
        matchScore: target?.matchScore,
      }),
    );
  };

  /** Reset cuộc trò chuyện để tìm người khác */
  const handleResetChat = () => {
    lastLoadedRecipientIdRef.current = null;
    if (initialRecipientId || initialQuery) {
      router.replace('/goi-y-qua');
    }
    dispatch(resetChatSession());
  };

  const canShowResults = Boolean(criteria.relationship && criteria.budgetMax > 0);
  const lastGigiMsgId = messages.toReversed().find((m) => m.sender === 'gigi')?.id;

  const relationshipLabel =
    relationshipOptions.find((r) => r.value === criteria.relationship)?.label ??
    criteria.relationship;

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-7 px-4 py-7 sm:px-6 lg:flex-row lg:items-start lg:px-8">
      {/* KHUNG CHAT GI-GI */}
      <section
        aria-label="Trò chuyện tương tác với GiGi"
        className="flex h-[calc(100dvh-132px)] max-h-[820px] min-h-[580px] min-w-0 flex-1 flex-col overflow-hidden rounded-gm-card-lg border border-gm-outline bg-gm-surface shadow-gm-card-sm"
      >
        {/* Header khung chat gọn ngang, icon nằm bên trái */}
        <div className="flex items-center justify-between gap-3 border-b border-gm-outline bg-gm-surface px-5 py-3">
          <div className="flex items-center gap-3">
            <Image
              src="/assets/gigi-happy.svg"
              alt="Linh vật GiGi"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0"
            />
            <h1 className="text-base leading-6 font-bold text-gm-ink">Trợ lý AI GiGi</h1>
          </div>

          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RefreshIcon size={14} />}
            onClick={handleResetChat}
          >
            Tìm mới
          </Button>
        </div>

        {/* Danh sách tin nhắn hội thoại */}
        <div
          ref={chatContainerRef}
          className="flex-1 space-y-4 overflow-y-auto bg-gm-canvas px-6 py-5"
        >
          {messages.map((msg) => (
            <div key={msg.id} className="space-y-3">
              {msg.sender === 'user' ? (
                /* Tin nhắn của User (blush-soft + viền coral giống Figma) */
                <div className="flex justify-end">
                  <div className="max-w-[82%] rounded-[16px] border border-gm-primary bg-gm-primary-soft px-[18px] py-3 text-[14px] leading-[21px] font-medium text-gm-ink">
                    {msg.text}
                  </div>
                </div>
              ) : (
                /* Tin nhắn của GiGi (card trắng viền ấm, không lặp avatar) */
                <div className="space-y-3">
                  <div className="max-w-[88%] rounded-[16px] border border-gm-outline bg-gm-surface px-[18px] py-[14px] text-[14px] leading-[21px] text-gm-ink">
                    <div className="whitespace-pre-line">{msg.text}</div>

                    {/* Lời khuyên động nếu có */}
                    {msg.advice && (
                      <div className="mt-2.5 rounded-[12px] bg-gm-canvas px-3 py-2.5 text-xs leading-[18px] font-semibold text-gm-ink-secondary">
                        💡 Góc nhìn GiGi: {msg.advice}
                      </div>
                    )}
                  </div>

                  {/* SẢN PHẨM GỢI Ý NGAY TRONG LUỒNG CHAT */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {msg.products.map((prod) => (
                          <ProductCard
                            key={prod.id}
                            id={prod.id}
                            title={prod.title}
                            price={prod.price}
                            originalPrice={prod.originalPrice}
                            discountPercent={prod.discountPercent}
                            matchScore={prod.matchScore}
                            meaningQuote={prod.meaningQuote}
                            merchantName={prod.merchantName}
                            deliveryBadge={prod.deliveryBadge}
                            badgeLabel={prod.badgeLabel}
                            bgIndex={prod.bgIndex}
                            imageUrl={prod.imageUrl}
                            isWishlisted={prod.isWishlisted}
                            onSelect={() => dispatch(setSelectedProduct(prod))}
                            onToggleWishlist={() => {
                              handleToggleWishlist(prod.id, prod.isWishlisted);
                            }}
                          />
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          variant="primary"
                          size="sm"
                          leftIcon={<FilterIcon size={14} />}
                          onClick={() => dispatch(setActiveStep('results'))}
                        >
                          Xem tất cả {products.length} món quà trên trang kết quả
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          leftIcon={<RefreshIcon size={14} />}
                          onClick={handleResetChat}
                        >
                          Tìm cho người khác
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* NÚT CHỌN NHANH DƯỚI BƯỚC RECIPIENT */}
                  {msg.step === 'recipient' && currentStep === 'recipient' && (
                    <div className="space-y-3 pt-1">
                      {savedRecipients.length > 0 && (
                        <div className="space-y-2">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-gm-ink-muted">
                            <UsersIcon size={13} className="text-gm-primary" />
                            <span>Hồ sơ người nhận đã lưu:</span>
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {savedRecipients.slice(0, 6).map((recipient) => (
                              <button
                                key={recipient.id}
                                type="button"
                                onClick={() => {
                                  handleSelectSavedRecipient(recipient);
                                }}
                                className={filterPillClass(false)}
                              >
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gm-primary-soft text-[10px] font-bold text-gm-primary-ink">
                                  {recipient.name.slice(0, 1).toUpperCase()}
                                </span>
                                <span>{recipient.name}</span>
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                setIsCreateRecipientOpen(true);
                              }}
                              className={filterPillClass(true)}
                            >
                              <PlusIcon size={13} />
                              <span>Tạo hồ sơ mới</span>
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-gm-ink-muted">
                            {savedRecipients.length > 0
                              ? 'Hoặc chọn nhanh mối quan hệ:'
                              : 'Chọn người nhận hoặc tạo hồ sơ mới:'}
                          </span>
                          {savedRecipients.length === 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsCreateRecipientOpen(true);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-gm-primary-ink hover:underline"
                            >
                              <PlusIcon size={13} />
                              <span>Tạo hồ sơ người nhận</span>
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {relationshipOptions.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                handleSelectRecipient(opt);
                              }}
                              className={filterPillClass(criteria.relationship === opt.value)}
                            >
                              <span>
                                {opt.icon} {opt.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* NÚT CHỌN NHANH DƯỚI BƯỚC OCCASION */}
                  {msg.step === 'occasion' && currentStep === 'occasion' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {occasionOptions.map((occ) => (
                        <button
                          key={occ.slug}
                          type="button"
                          onClick={() => {
                            handleSelectOccasion(occ);
                          }}
                          className={filterPillClass(criteria.occasion === occ.label)}
                        >
                          <span>
                            {occ.icon} {occ.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* NÚT CHỌN NHANH DƯỚI BƯỚC BUDGET */}
                  {msg.step === 'budget' && currentStep === 'budget' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {budgetPresets.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            handleSelectBudget(preset);
                          }}
                          className={filterPillClass(
                            criteria.budgetMin === preset.min && criteria.budgetMax === preset.max,
                          )}
                        >
                          {preset.label}
                        </button>
                      ))}
                      <Button
                        variant="accent"
                        size="sm"
                        leftIcon={<SparkleIcon size={14} />}
                        onClick={async () => {
                          await triggerMatchingRecommendations(criteria);
                        }}
                      >
                        Xem gợi ý ngay
                      </Button>
                    </div>
                  )}

                  {/* NÚT CHỌN NHANH DƯỚI BƯỚC SỞ THÍCH & Ý NGHĨA */}
                  {currentStep === 'interests' &&
                    msg.id === lastGigiMsgId &&
                    (msg.step === 'interests' || msg.step === 'results') && (
                      <div className="space-y-2.5 pt-1">
                        <div className="space-y-2">
                          <span className="text-xs font-semibold text-gm-ink-muted">
                            Gợi ý sở thích phổ biến:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {interestOptions.map((item) => (
                              <button
                                key={item}
                                type="button"
                                onClick={() => dispatch(toggleInterest(item))}
                                className={filterPillClass(criteria.interests.includes(item))}
                              >
                                {item}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <span className="text-xs font-semibold text-gm-ink-muted">
                            Thông điệp muốn gửi:
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {meaningOptions.map((m) => (
                              <button
                                key={m.slug}
                                type="button"
                                onClick={() => dispatch(toggleMeaning(m.label))}
                                className={filterPillClass(criteria.meanings.includes(m.label))}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="pt-1">
                          <Button
                            variant="primary"
                            size="md"
                            rightIcon={<ArrowRightIcon size={15} strokeWidth={2.4} />}
                            onClick={async () => {
                              await triggerMatchingRecommendations(criteria);
                            }}
                          >
                            Gợi ý quà ngay
                          </Button>
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>
          ))}

          {/* Hiệu ứng GiGi đang suy nghĩ / typing */}
          {isTyping && (
            <div className="inline-flex items-center gap-2 rounded-[16px] border border-gm-outline bg-gm-surface px-4 py-3">
              <span className="h-2 w-2 animate-bounce rounded-full bg-gm-primary" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-gm-primary [animation-delay:0.2s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-gm-primary [animation-delay:0.4s]" />
              <span className="ml-1 text-xs font-medium text-gm-ink-muted">GiGi đang xử lý...</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Ô nhập tin nhắn trả lời phía dưới giống Figma 11:2125 */}
        <div className="flex flex-col gap-2.5 border-t border-gm-outline bg-gm-surface px-5 pt-3.5 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gm-ink-muted">Gợi ý mẫu:</span>
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={async () => {
                  await handleSendMessage(undefined, prompt);
                }}
                className={filterPillClass(false)}
              >
                <span>{prompt}</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2 rounded-full border border-gm-outline bg-gm-surface py-[6px] pr-[6px] pl-[18px] transition-all focus-within:border-gm-primary focus-within:ring-2 focus-within:ring-gm-primary/15"
          >
            <input
              type="text"
              value={inputAnswer}
              onChange={(e) => {
                setInputAnswer(e.target.value);
              }}
              placeholder="Nhập tự nhiên, vd: 'Tìm quà sinh nhật cho mẹ tầm 500k'..."
              className="min-w-0 flex-1 bg-transparent text-sm text-gm-ink placeholder:text-gm-ink-muted focus:outline-hidden"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              rightIcon={<ArrowRightIcon size={14} strokeWidth={2.5} />}
            >
              Gửi
            </Button>
          </form>
        </div>
      </section>

      {/* CỘT PHẢI: STICKY SIDEBAR TÓM TẮT TIÊU CHÍ (396px giống Figma) */}
      <aside className="sticky top-6 flex w-full shrink-0 flex-col gap-4 lg:w-[396px]">
        {/* Card 1: Độ thấu hiểu horizontal bar giống Figma 11:2137 */}
        <Card padding="md" radius="lg" className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gm-ink-muted">Độ thấu hiểu</span>
            <span className="text-sm font-bold text-gm-primary-ink tabular-nums">
              {understandingPercent}%
            </span>
          </div>
          <div className="h-[10px] w-full overflow-hidden rounded-full bg-gm-surface-muted">
            <div
              className="h-full rounded-full bg-gm-primary transition-all duration-500 ease-out"
              style={{ width: `${understandingPercent}%` }}
            />
          </div>
        </Card>

        {/* Card 2: Tóm tắt thông tin hồ sơ đang ghi nhận giống Figma 11:2143 */}
        <Card padding="md" radius="lg" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-gm-primary-soft text-xs font-bold text-gm-primary-ink">
                {criteria.recipientName ? criteria.recipientName.slice(0, 2).toUpperCase() : 'GM'}
              </div>
              <b className="text-[15px] font-bold text-gm-ink">Hồ sơ đang tìm quà</b>
            </div>
            {criteria.recipientId && <Badge variant="primary">Đã lưu</Badge>}
          </div>

          <div className="space-y-2.5">
            <CriteriaStatusItem
              active={Boolean(criteria.relationship)}
              label="Người nhận & Quan hệ"
              value={
                criteria.relationship
                  ? `${criteria.recipientName || relationshipLabel} (${relationshipLabel})`
                  : null
              }
            />
            <CriteriaStatusItem
              active={Boolean(criteria.occasion)}
              label="Dịp tặng"
              value={criteria.occasion || null}
            />
            <CriteriaStatusItem
              active={criteria.budgetMax > 0}
              label="Khoảng ngân sách"
              value={
                criteria.budgetMax > 0
                  ? `${criteria.budgetMin.toLocaleString('vi-VN')}đ – ${criteria.budgetMax.toLocaleString('vi-VN')}đ`
                  : null
              }
            />
            <CriteriaStatusItem
              active={criteria.interests.length > 0}
              label="Sở thích"
              value={criteria.interests.length > 0 ? criteria.interests.join(', ') : null}
            />
            <CriteriaStatusItem
              active={criteria.meanings.length > 0}
              label="Ý nghĩa thông điệp"
              value={criteria.meanings.length > 0 ? criteria.meanings.join(', ') : null}
            />
          </div>
        </Card>

        {/* Nút Xem Gợi Ý Ngay */}
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!canShowResults}
          rightIcon={<ArrowRightIcon size={18} strokeWidth={2.5} />}
          onClick={async () => {
            await triggerMatchingRecommendations(criteria);
          }}
        >
          Xem gợi ý ngay
        </Button>
      </aside>

      {/* Modal Tạo nhanh hồ sơ người nhận mới */}
      <Modal
        isOpen={isCreateRecipientOpen}
        onClose={() => {
          if (!isCreatingRecipient) {
            setIsCreateRecipientOpen(false);
          }
        }}
        size="sm"
        title="Tạo hồ sơ người nhận mới"
        subtitle="Lưu nhanh thông tin để GiGi matching chuẩn xác hơn cho lần sau."
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={isCreatingRecipient}
              onClick={() => {
                setIsCreateRecipientOpen(false);
              }}
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              form="quick-create-recipient-form"
              variant="primary"
              size="sm"
              isLoading={isCreatingRecipient}
            >
              Lưu & Tiếp tục
            </Button>
          </div>
        }
      >
        <form
          id="quick-create-recipient-form"
          onSubmit={handleQuickCreateRecipient}
          className="space-y-4"
        >
          <TextField
            id="wizard-new-recipient-name"
            label="Tên hoặc biệt danh"
            placeholder="Ví dụ: Mẹ Hoa, Chị Lan, Minh..."
            required
            value={newRecipientName}
            error={newRecipientNameError}
            onChange={(e) => {
              setNewRecipientName(e.target.value);
              if (newRecipientNameError) {
                setNewRecipientNameError(undefined);
              }
            }}
          />

          <div className="space-y-1.5">
            <span className="text-[13px] font-medium text-gm-ink">Mối quan hệ</span>
            <div className="flex flex-wrap gap-2">
              {QUICK_RECIPIENT_ROLE_OPTIONS.map((opt) => {
                const isSelected = newRecipientRoleId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setNewRecipientRoleId(opt.id);
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink'
                        : 'border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <span className="text-[13px] font-medium text-gm-ink">Giới tính</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { value: 'female', label: 'Nữ' },
                    { value: 'male', label: 'Nam' },
                    { value: 'other', label: 'Khác' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => {
                      setNewRecipientGender(g.value);
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      newRecipientGender === g.value
                        ? 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink'
                        : 'border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[13px] font-medium text-gm-ink">Độ tuổi</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { value: 'under_18', label: '<18' },
                    { value: '18_25', label: '18–25' },
                    { value: '26_40', label: '26–40' },
                    { value: '41_60', label: '41–60' },
                    { value: 'over_60', label: '60+' },
                  ] as const
                ).map((age) => (
                  <button
                    key={age.value}
                    type="button"
                    onClick={() => {
                      setNewRecipientAgeGroup(age.value);
                    }}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      newRecipientAgeGroup === age.value
                        ? 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink'
                        : 'border-gm-outline bg-gm-surface text-gm-ink hover:bg-gm-canvas'
                    }`}
                  >
                    {age.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal Chi tiết sản phẩm khi click vào card */}
      <MatchingProductDetailModal
        product={selectedProduct}
        onClose={() => dispatch(setSelectedProduct(null))}
        onToggleWishlist={handleToggleWishlist}
      />
    </div>
  );
};
