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
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  FilterIcon,
  RefreshIcon,
  SparkleIcon,
} from '@/components/icons';
import { ProductCard } from '@/components/ui';
import { fetchRecipients } from '@/features/recipient/slices/recipientSlice';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { matchingApi } from '../services/matchingApi';
import {
  fetchRecommendations,
  resetCriteria,
  setActiveStep,
  setBudgetRange,
  setCriteria,
  setSelectedProduct,
  toggleInterest,
  toggleMeaning,
  toggleWishlistProduct,
} from '../slices/matchingSlice';
import type {
  GiftProduct,
  GigiAiIntentResult,
  MatchingCriteria,
  MatchingRelationship,
} from '../types';
import { MatchingProductDetailModal } from './MatchingProductDetailModal';
import { MatchingProgress } from './MatchingProgress';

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

/** Sinh lời khuyên động của GiGi theo đối tượng */
const getAdviceForRelationship = (rel: MatchingRelationship, name: string): string => {
  switch (rel) {
    case 'mother':
    case 'parent': {
      return `Dành cho ${name || 'Mẹ'}: Ưu tiên các món quà ấm áp, chăm sóc sức khỏe, trà thảo mộc hoặc khăn lụa thể hiện lòng biết ơn và sự hiếu kính.`;
    }
    case 'father': {
      return `Dành cho ${name || 'Bố'}: Nên trang trọng, thiết thực, tốt cho sức khỏe hoặc thú vui tao nhã (trà ngon, đồ thủ công, đồ da).`;
    }
    case 'lover': {
      return `Dành cho ${name || 'Người yêu'}: Ưu tiên quà tặng lãng mạn, tinh tế, nến thơm, mỹ phẩm, trang sức giúp gắn kết tình cảm.`;
    }
    case 'boss': {
      return `Dành cho ${name || 'Sếp'}: Lựa chọn quà tặng trang trọng, cao cấp (bút ký, đồ da, trà thượng hạng) thể hiện sự trân trọng và chuyên nghiệp.`;
    }
    case 'partner': {
      return `Dành cho ${name || 'Đối tác'}: Quà tặng lịch sự, chỉn chu, mang thông điệp hợp tác bền vững, chúc khởi sắc và thăng tiến.`;
    }
    case 'friend': {
      return `Dành cho ${name || 'Bạn bè'}: Quà tặng trẻ trung, thiết thực theo sở thích hoặc đồ ăn vặt, phụ kiện độc đáo.`;
    }
    case 'colleague': {
      return `Dành cho ${name || 'Đồng nghiệp'}: Quà tặng tinh tế, hữu ích nơi văn phòng hoặc góc làm việc thư giãn.`;
    }
    case 'child': {
      return `Dành cho ${name || 'Bé yêu'}: Ưu tiên an toàn, màu sắc sinh động, đồ chơi hoặc thời trang trẻ em.`;
    }
    default: {
      return `Món quà chân thành, đúng sở thích và nằm trong tầm ngân sách sẽ mang lại niềm vui lớn nhất cho ${name || 'người nhận'}.`;
    }
  }
};

/** Kiểm tra xem văn bản có chứa cụm từ tiếng Việt không (chuẩn hóa ranh giới từ Unicode) */
const containsVietnamesePhrase = (text: string, phrases: string[]): boolean => {
  const norm = ` ${text.toLowerCase()} `;
  return phrases.some((phrase) => {
    const p = phrase.toLowerCase().replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(
      `(?<=^|[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])${p}(?=[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]|$)`,
      'i',
    );
    return regex.test(norm);
  });
};

/**
 * Smart NLP Entity Parser: Bóc tách đối tượng, dịp, ngân sách và sở thích từ câu gõ tự do
 */
const parseGiftQuery = (text: string) => {
  const lower = text.toLowerCase();
  let relationship: MatchingRelationship | undefined;
  let recipientName: string | undefined;
  let occasion: string | undefined;
  let budgetMin: number | undefined;
  let budgetMax: number | undefined;
  const interests: string[] = [];
  const meanings: string[] = [];

  // 1. Nhận diện mối quan hệ (ưu tiên quan hệ kép trước)
  if (containsVietnamesePhrase(lower, ['bố mẹ', 'cha mẹ', 'phụ huynh', 'parents'])) {
    relationship = 'parent';
    recipientName = 'Bố mẹ';
  } else if (containsVietnamesePhrase(lower, ['mẹ', 'má', 'mẹ yêu', 'mẹ ruột', 'mom', 'mother'])) {
    relationship = 'mother';
    recipientName = 'Mẹ';
  } else if (
    containsVietnamesePhrase(lower, ['bố', 'ba', 'cha', 'tía', 'bố yêu', 'dad', 'father'])
  ) {
    relationship = 'father';
    recipientName = 'Bố';
  } else if (
    containsVietnamesePhrase(lower, [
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
    ])
  ) {
    relationship = 'lover';
    recipientName = 'Người yêu';
  } else if (
    containsVietnamesePhrase(lower, ['sếp', 'boss', 'cấp trên', 'trưởng phòng', 'giám đốc'])
  ) {
    relationship = 'boss';
    recipientName = 'Sếp';
  } else if (containsVietnamesePhrase(lower, ['đối tác', 'khách hàng', 'partner'])) {
    relationship = 'partner';
    recipientName = 'Đối tác';
  } else if (containsVietnamesePhrase(lower, ['đồng nghiệp', 'colleague'])) {
    relationship = 'colleague';
    recipientName = 'Đồng nghiệp';
  } else if (containsVietnamesePhrase(lower, ['bạn thân', 'bạn bè', 'bạn', 'tri kỷ', 'friend'])) {
    relationship = 'friend';
    recipientName = 'Bạn bè';
  } else if (
    containsVietnamesePhrase(lower, [
      'bé',
      'cháu',
      'con',
      'con gái',
      'con trai',
      'trẻ em',
      'em bé',
      'baby',
      'kid',
    ])
  ) {
    relationship = 'child';
    recipientName = 'Bé yêu';
  } else if (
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
    relationship = 'other';
    if (lower.includes('cô chủ nhiệm')) {
      recipientName = lower.includes('cấp 3') ? 'Cô chủ nhiệm cấp 3' : 'Cô chủ nhiệm';
    } else if (lower.includes('thầy chủ nhiệm')) {
      recipientName = 'Thầy chủ nhiệm';
    } else if (lower.includes('cô')) {
      recipientName = 'Cô giáo';
    } else if (lower.includes('thầy')) {
      recipientName = 'Thầy giáo';
    } else {
      recipientName = 'Thầy cô';
    }
  }

  // 2. Nhận diện dịp
  if (containsVietnamesePhrase(lower, ['20/10', '20-10', 'phụ nữ việt nam', 'phụ nữ vn'])) {
    occasion = '20/10 (Phụ nữ VN)';
  } else if (containsVietnamesePhrase(lower, ['8/3', '8-3', 'quốc tế phụ nữ'])) {
    occasion = '8/3 (Quốc tế Phụ nữ)';
  } else if (
    containsVietnamesePhrase(lower, [
      '20/11',
      '20-11',
      '20 / 11',
      '20 tháng 11',
      'nhà giáo việt nam',
      'nhà giáo vn',
      'thầy cô',
      'ngày nhà giáo',
    ])
  ) {
    occasion = '20/11 (Nhà giáo VN)';
  } else if (containsVietnamesePhrase(lower, ['sinh nhật', 'sn', 'birthday'])) {
    occasion = 'Sinh nhật';
  } else if (containsVietnamesePhrase(lower, ['tết', 'năm mới', 'tet'])) {
    occasion = 'Tết Nguyên Đán';
  } else if (containsVietnamesePhrase(lower, ['giáng sinh', 'noel', 'xmas'])) {
    occasion = 'Giáng sinh';
  } else if (containsVietnamesePhrase(lower, ['tân gia', 'nhà mới'])) {
    occasion = 'Tân gia';
  } else if (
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
    if (lower.includes('nghỉ hưu') || lower.includes('về hưu') || lower.includes('hết công tác')) {
      occasion = 'Nghỉ hưu & Kỷ niệm chia tay';
    } else {
      occasion = 'Kỷ niệm';
    }
  } else if (containsVietnamesePhrase(lower, ['ký hợp đồng', 'hợp đồng', 'chốt deal'])) {
    occasion = 'Ký hợp đồng';
  }

  // 3. Nhận diện ngân sách (hỗ trợ cả dải rộng: vd 50 nghìn - 1 triệu, 100k - 500k, 1 - 2 triệu)
  const rangeMatch = lower.match(
    /(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)?\s*(?:-|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)?/i,
  );
  const underMatch = lower.match(
    /(?:dưới|tầm|khoảng|<=|<)\s*(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đ|vnd)?/i,
  );

  if (rangeMatch) {
    const rawMin = Number((rangeMatch[1] ?? '').replace(',', '.'));
    const unitMin = rangeMatch[2]?.toLowerCase();
    const rawMax = Number((rangeMatch[3] ?? '').replace(',', '.'));
    const unitMax = rangeMatch[4]?.toLowerCase();

    let max = rawMax;
    if (unitMax === 'tr' || unitMax === 'triệu') {
      max *= 1_000_000;
    } else if (unitMax === 'k' || unitMax === 'nghìn' || unitMax === 'ngàn') {
      max *= 1000;
    } else if (max <= 10) {
      max *= 1_000_000;
    } else if (max <= 1000) {
      max *= 1000;
    }

    let min = rawMin;
    if (unitMin === 'tr' || unitMin === 'triệu') {
      min *= 1_000_000;
    } else if (unitMin === 'k' || unitMin === 'nghìn' || unitMin === 'ngàn') {
      min *= 1000;
    } else if (!unitMin) {
      if (unitMax === 'tr' || unitMax === 'triệu' || max >= 1_000_000) {
        if (rawMin <= 10) {
          min *= 1_000_000;
        } else {
          min *= 1000;
        }
      } else if (unitMax === 'k' || unitMax === 'nghìn' || unitMax === 'ngàn' || max <= 1_000_000) {
        min *= 1000;
      }
    }

    if (min > max) {
      const temp = min;
      min = max;
      max = temp;
    }

    budgetMin = min;
    budgetMax = max;
  } else if (underMatch) {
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
    budgetMin = Math.max(50_000, Math.round(val * 0.3));
    budgetMax = val;
  }

  // Chuẩn hóa khoảng ngân sách:
  // 1. Luôn áp sàn tối thiểu 50.000đ cho quà tặng chất lượng (chặn đồ 1k-2k vụn vặt)
  // 2. Nếu người dùng nhập min === max (VD: "từ 1 - 1 triệu", "1 triệu", "tầm 1tr"):
  //    Tự động mở rộng khoảng giá dung sai thông minh: 70% đến 115% (khoảng 700k - 1.15tr)
  if (budgetMin !== undefined && budgetMax !== undefined) {
    budgetMin = Math.max(50_000, budgetMin);
    if (budgetMin === budgetMax) {
      budgetMin = Math.max(50_000, Math.round(budgetMax * 0.7));
      budgetMax = Math.round(budgetMax * 1.15);
    }
  }

  // 4. Nhận diện sở thích
  if (/sức khỏe|dầu gió|bổ|đau lưng|mất ngủ|khỏe/i.test(lower)) {
    interests.push('Chăm sóc sức khỏe');
    meanings.push('Sức khỏe & Dồi dào');
  }
  if (/trà|uống trà|thảo mộc/i.test(lower)) {
    interests.push('Trà thảo mộc');
  }
  if (/nến|thơm|tinh dầu|thư giãn/i.test(lower)) {
    interests.push('Nến thơm thư giãn');
  }
  if (/khăn|lụa|choàng/i.test(lower)) {
    interests.push('Khăn lụa & Phụ kiện');
  }
  if (/mỹ phẩm|son|dưỡng da|skincare|trang điểm/i.test(lower)) {
    interests.push('Mỹ phẩm & Làm đẹp');
  }
  if (/trang sức|dây chuyền|nhẫn|vòng|bông tai/i.test(lower)) {
    interests.push('Trang sức tinh tế');
  }
  if (/bút|công sở|sổ tay|văn phòng/i.test(lower)) {
    interests.push('Đồ công sở & Bút ký');
  }
  if (/đồ da|ví|bóp|thắt lưng/i.test(lower)) {
    interests.push('Đồ da cao cấp');
  }
  if (/gia dụng|ly|cốc|bình giữ nhiệt/i.test(lower)) {
    interests.push('Đồ gia dụng');
  }
  if (/ăn vặt|bánh|kẹo|đặc sản/i.test(lower)) {
    interests.push('Đồ ăn vặt & Đặc sản');
  }
  if (/độc lạ|độc đáo|mới lạ|ấn tượng|thủ công|handmade/i.test(lower)) {
    interests.push('Thủ công mỹ nghệ');
    meanings.push('Yêu thương & Gắn kết');
  }

  // Tự động bổ sung sở thích và ý nghĩa chuẩn khi nhận diện người nhận là giáo viên / nghỉ hưu
  if (recipientName && /cô|thầy|giáo viên/i.test(recipientName)) {
    if (!interests.includes('Trà thảo mộc')) {interests.push('Trà thảo mộc');}
    if (!interests.includes('Chăm sóc sức khỏe')) {interests.push('Chăm sóc sức khỏe');}
    if (!interests.includes('Đồ công sở & Bút ký')) {interests.push('Đồ công sở & Bút ký');}
    if (!meanings.includes('Biết ơn & Trân quý')) {meanings.push('Biết ơn & Trân quý');}
    if (!meanings.includes('Sức khỏe & Dồi dào')) {meanings.push('Sức khỏe & Dồi dào');}
  }

  // 5. Nhận diện tone từ keywords
  let tone: string | undefined;
  if (containsVietnamesePhrase(lower, ['nghỉ hưu', 'về hưu', 'kỷ niệm', 'tri ân', 'trang trọng'])) {
    tone = 'formal';
  } else if (
    containsVietnamesePhrase(lower, ['người yêu', 'bạn gái', 'bạn trai', 'vợ', 'chồng', 'lãng mạn'])
  ) {
    tone = 'romantic';
  } else if (
    containsVietnamesePhrase(lower, ['buồn', 'stress', 'mệt', 'thăm ốm', 'chữa lành', 'an ủi'])
  ) {
    tone = 'healing';
  } else if (
    containsVietnamesePhrase(lower, ['tân gia', 'thăng chức', 'khai trương', 'chúc mừng'])
  ) {
    tone = 'celebratory';
  }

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

type ChatMessage = {
  id: string;
  sender: 'gigi' | 'user';
  text: string;
  step?: 'recipient' | 'occasion' | 'budget' | 'interests' | 'results';
  products?: GiftProduct[];
  advice?: string;
};

export const MatchingWizard = () => {
  const dispatch = useAppDispatch();
  const criteria = useAppSelector((state) => state.matching.criteria);
  const understandingScore = useAppSelector((state) => state.matching.understandingScore);
  const understandingPercent = useAppSelector((state) => state.matching.understandingPercent);
  const products = useAppSelector((state) => state.matching.products);
  const sessionId = useAppSelector((state) => state.matching.sessionId);
  const selectedProduct = useAppSelector((state) => state.matching.selectedProduct);

  const [inputAnswer, setInputAnswer] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentStep, setCurrentStep] = useState<
    'recipient' | 'occasion' | 'budget' | 'interests' | 'results'
  >('recipient');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q');
  const hasTriggeredQueryRef = useRef(false);

  // Task 1: Reset state khi mount mới nếu không có initialQuery
  useEffect(() => {
    if (!initialQuery) {
      dispatch(resetCriteria());
    }
  }, []); // dependency array rỗng = chỉ chạy 1 lần khi mount

  // Khởi tạo tin nhắn chào đầu tiên của GiGi
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      sender: 'gigi',
      text: 'Chào bạn! 👋 Hôm nay GiGi có thể giúp bạn tìm món quà ý nghĩa cho ai nè?',
      step: 'recipient',
    },
  ]);

  useEffect(() => {
    void dispatch(fetchRecipients());
  }, [dispatch]);

  // Lắng nghe câu hỏi từ trang chủ truyền sang (?q=...) để GiGi tự động xử lý ngay
  useEffect(() => {
    if (initialQuery && !hasTriggeredQueryRef.current) {
      hasTriggeredQueryRef.current = true;
      void handleSendMessage(undefined, initialQuery);
    } else if (!initialQuery && !sessionId && criteria.relationship) {
      dispatch(resetCriteria());
    }
  }, [initialQuery]);

  // Tự động cuộn nội bộ khung chat xuống dưới cùng mà KHÔNG làm giật trang web (không cuộn window)
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  /** Thực hiện gọi API gợi ý quà và chuyển mượt sang màn hình kết quả chuyên dụng (Phương án A) */
  const triggerMatchingRecommendations = async (
    criteriaToUse: MatchingCriteria,
    customAdvice?: string,
  ) => {
    setIsTyping(true);
    try {
      const resultAction = await dispatch(fetchRecommendations(criteriaToUse));
      setIsTyping(false);

      if (fetchRecommendations.fulfilled.match(resultAction)) {
        const advice =
          customAdvice ||
          getAdviceForRelationship(criteriaToUse.relationship, criteriaToUse.recipientName);

        const botMsg: ChatMessage = {
          id: `msg-${Date.now()}`,
          sender: 'gigi',
          text: `Tuyệt vời! Dựa trên tiêu chí cho ${criteriaToUse.recipientName || 'người nhận'} vào dịp ${criteriaToUse.occasion} (ngân sách ${criteriaToUse.budgetMin.toLocaleString('vi-VN')}đ – ${criteriaToUse.budgetMax.toLocaleString('vi-VN')}đ), GiGi đã chọn lọc được 3 phương án quà tặng tối ưu theo tâm lý học. Đang mở bảng kết quả chi tiết cho bạn... 🎁✨`,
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
            id: `msg-${Date.now()}`,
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

  /** Xử lý khi chọn người nhận từ nút bấm */
  const handleSelectRecipient = (opt: (typeof relationshipOptions)[number]) => {
    const defaultInterestsForRel: Record<string, string[]> = {
      lover: ['Mỹ phẩm & Làm đẹp', 'Nến thơm thư giãn', 'Trang sức tinh tế'],
      mother: ['Chăm sóc sức khỏe', 'Trà thảo mộc', 'Khăn lụa & Phụ kiện'],
      father: ['Chăm sóc sức khỏe', 'Trà thảo mộc', 'Đồ da cao cấp'],
      parent: ['Chăm sóc sức khỏe', 'Trà thảo mộc'],
      friend: ['Đồ ăn vặt & Đặc sản', 'Đồ gia dụng'],
      colleague: ['Đồ công sở & Bút ký', 'Trà thảo mộc'],
      boss: ['Đồ công sở & Bút ký', 'Đồ da cao cấp'],
      partner: ['Đồ công sở & Bút ký', 'Thủ công mỹ nghệ'],
      child: ['Mẹ và bé', 'Đồ ăn vặt & Đặc sản'],
      other: [],
    };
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
      interests: defaultInterestsForRel[opt.value] ?? [],
      meanings: defaultMeaningsForRel[opt.value] ?? [],
    };
    dispatch(setCriteria(newCriteria));

    // Thêm tin nhắn của User
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: `Tôi muốn tìm quà cho ${opt.label}`,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'gigi',
        text: `Tuyệt vời! Bạn muốn tặng ${opt.label} vào dịp đặc biệt nào?`,
        step: 'occasion',
      };
      setMessages((prev) => [...prev, botMsg]);
      setCurrentStep('occasion');
    }, 350);
  };

  /** Xử lý khi chọn dịp tặng từ nút bấm */
  const handleSelectOccasion = (occ: (typeof occasionOptions)[number]) => {
    const newCriteria: MatchingCriteria = {
      ...criteria,
      occasion: occ.label,
    };
    dispatch(setCriteria(newCriteria));

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: `Dịp ${occ.label}`,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'gigi',
        text: 'Khoảng ngân sách dự kiến của bạn là bao nhiêu cho món quà này?',
        step: 'budget',
      };
      setMessages((prev) => [...prev, botMsg]);
      setCurrentStep('budget');
    }, 350);
  };

  /** Xử lý khi chọn khoảng ngân sách */
  const handleSelectBudget = (preset: (typeof budgetPresets)[number]) => {
    const newCriteria: MatchingCriteria = {
      ...criteria,
      budgetMin: preset.min,
      budgetMax: preset.max,
    };
    dispatch(setCriteria(newCriteria));
    dispatch(setBudgetRange({ min: preset.min, max: preset.max }));

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: `Tầm giá: ${preset.label}`,
    };

    setMessages((prev) => [...prev, userMsg]);

    // Nếu đã có sở thích hoặc đã đủ thông tin cốt lõi -> Gợi ý quà ngay
    if (newCriteria.interests && newCriteria.interests.length > 0) {
      void triggerMatchingRecommendations(newCriteria);
      return;
    }

    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'gigi',
        text: `${newCriteria.recipientName || 'Người nhận'} có sở thích gì đặc biệt hoặc bạn muốn gửi gắm thông điệp nào không? (Chọn bên dưới hoặc bấm Xem gợi ý ngay)`,
        step: 'interests',
      };
      setMessages((prev) => [...prev, botMsg]);
      setCurrentStep('interests');
    }, 350);
  };

  /** Xử lý khi người dùng gõ tin nhắn tự do vào ô input (hoặc truyền từ trang chủ) */
  const handleSendMessage = async (e?: React.SyntheticEvent, manualText?: string) => {
    if (e) {
      e.preventDefault();
    }
    const text = (manualText ?? inputAnswer).trim();
    if (!text) {return;}

    if (!manualText) {
      setInputAnswer('');
    }

    // 1. Thêm tin nhắn của User
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    // 2. Gọi GiGi AI Semantic Parser & Guardrails qua API Gateway (SVC-3 /api/v1/matching/ai/parse-intent)
    let aiResult: GigiAiIntentResult;
    try {
      aiResult = await matchingApi.parseAiIntent(text);
    } catch {
      aiResult = {
        isGiftRelated: true,
        extractedCriteria: {},
        source: 'rule_based_fallback',
      };
    }
    setIsTyping(false);

    // 3. Nếu người dùng hỏi chủ đề ngoài luồng (viết code, giải toán, kiến thức chung...) -> Guardrail từ chối thân thiện
    if (!aiResult.isGiftRelated) {
      const refusalMsg: ChatMessage = {
        id: `bot-refusal-${Date.now()}`,
        sender: 'gigi',
        text:
          aiResult.refusalMessage ??
          'Dạ em là GiGi - chuyên gia tư vấn quà tặng của GiftMatch thôi nè! 🌸 Em chỉ có thể hỗ trợ các thông tin tìm và chọn quà tặng thôi ạ. Bạn đang cần tìm quà cho ai hay dịp nào thế ạ? 🎁',
      };
      setMessages((prev) => [...prev, refusalMsg]);
      return;
    }

    // 4. Kết hợp dữ liệu bóc tách từ AI và quy tắc cục bộ
    const localParsed = parseGiftQuery(text);
    const extracted = aiResult.extractedCriteria;

    const targetRel =
      (extracted.relationship) ?? localParsed.relationship;
    const targetRecipientName = extracted.recipientName ?? localParsed.recipientName;
    const targetOccasion = extracted.occasion ?? localParsed.occasion;
    const targetBudgetMin = extracted.budgetMin ?? localParsed.budgetMin;
    const targetBudgetMax = extracted.budgetMax ?? localParsed.budgetMax;
    const targetGender =
      extracted.gender ??
      (/\b(nữ|bạn gái|cô|chị|mẹ|vợ|bà xã)\b/i.test(text)
        ? 'female'
        : (/\b(nam|bạn trai|anh|bố|ba|chồng|ông xã)\b/i.test(text)
          ? 'male'
          : criteria.gender));
    const targetStage =
      extracted.relationshipStage ??
      (/mới quen|mới yêu|mới hẹn hò|mới tìm hiểu|vừa quen/i.test(text)
        ? 'new_dating'
        : criteria.relationshipStage);
    const combinedInterests = [...new Set([...extracted.interests ?? [], ...localParsed.interests])];
    const combinedMeanings = [...new Set([...extracted.meanings ?? [], ...localParsed.meanings])];

    const hasExplicitBudget =
      Boolean(targetBudgetMax) ||
      /\b(\d+\s*(?:k|tr|triệu|nghìn|đ|vnd|lít|củ)|dưới\s*\d+|khoảng\s*\d+|tầm\s*\d+|ngân sách|giá tầm)\b/i.test(
        text,
      );

    const wantsInstantResults =
      hasExplicitBudget ||
      /\b(gợi ý luôn|chọn luôn|xem luôn|xem ngay|kết quả|tìm luôn|gợi ý ngay)\b/i.test(text);

    // 5. Nếu phát hiện đối tượng, dịp hoặc ngân sách
    if (targetRel || targetOccasion || targetBudgetMax) {
      const relChanged = Boolean(targetRel && targetRel !== criteria.relationship);
      const baseInterests = relChanged ? [] : criteria.interests;
      const baseMeanings = relChanged ? [] : criteria.meanings;

      const finalRel = targetRel ?? criteria.relationship;
      const defaultInterestsForRel: Record<string, string[]> = {
        lover: ['Mỹ phẩm & Làm đẹp', 'Nến thơm thư giãn', 'Trang sức tinh tế'],
        mother: ['Chăm sóc sức khỏe', 'Trà thảo mộc', 'Khăn lụa & Phụ kiện'],
        father: ['Chăm sóc sức khỏe', 'Trà thảo mộc', 'Đồ da cao cấp'],
        parent: ['Chăm sóc sức khỏe', 'Trà thảo mộc'],
        friend: ['Đồ ăn vặt & Đặc sản', 'Đồ gia dụng'],
        colleague: ['Đồ công sở & Bút ký', 'Trà thảo mộc'],
        boss: ['Đồ công sở & Bút ký', 'Đồ da cao cấp'],
        partner: ['Đồ công sở & Bút ký', 'Thủ công mỹ nghệ'],
        child: ['Mẹ và bé', 'Đồ ăn vặt & Đặc sản'],
        other: [],
      };

      const resolvedInterests =
        combinedInterests.length > 0
          ? [...new Set([...baseInterests, ...combinedInterests])]
          : (relChanged
            ? (defaultInterestsForRel[finalRel] ?? [])
            : baseInterests);

      const mergedCriteria: MatchingCriteria = {
        ...criteria,
        recipientId: undefined,
        relationship: finalRel,
        recipientName:
          targetRecipientName ?? (relChanged ? undefined : criteria.recipientName) ?? 'Người nhận',
        occasion: targetOccasion ?? criteria.occasion,
        budgetMin: targetBudgetMin ?? criteria.budgetMin,
        budgetMax: targetBudgetMax ?? criteria.budgetMax,
        interests: resolvedInterests,
        meanings:
          combinedMeanings.length > 0
            ? [...new Set([...baseMeanings, ...combinedMeanings])]
            : baseMeanings,
        gender: targetGender,
        relationshipStage: targetStage,
        understandingLevel: targetStage === 'new_dating' ? 'new' : criteria.understandingLevel,
        ...(localParsed.tone ? { tone: localParsed.tone } : {}),
      };

      dispatch(setCriteria(mergedCriteria));

      // NẾU đã có ngân sách cụ thể HOẶC người dùng bảo xem luôn -> Gợi ý quà ngay
      if (wantsInstantResults) {
        void triggerMatchingRecommendations(mergedCriteria, extracted.greetingAdvice);
        return;
      }

      // NẾU chưa có ngân sách -> GiGi đưa lời khuyên tư vấn và khai thác tiếp ngân sách
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        let ackMessage = extracted.greetingAdvice
          ? `${extracted.greetingAdvice}\n\n`
          : `GiGi đã hiểu bạn muốn tìm một món quà đặc biệt dành tặng ${targetRecipientName || 'người nhận'}${targetOccasion ? ` vào dịp ${targetOccasion}` : ''} rồi nè! 🥰\n\n`;
        ackMessage +=
          'Để GiGi chọn lọc những món quà vừa độc đáo vừa hợp túi tiền nhất, khoảng ngân sách dự kiến của bạn là bao nhiêu thế ạ? (Bạn có thể bấm chọn nhanh các mức bên dưới hoặc bấm "Xem gợi ý ngay" nhé!)';

        setMessages((prev) => [
          ...prev,
          {
            id: `bot-ask-budget-${Date.now()}`,
            sender: 'gigi',
            text: ackMessage,
            step: 'budget',
          },
        ]);
        setCurrentStep('budget');
      }, 350);
      return;
    }

    // 6. Nếu đang ở bước Budget mà người dùng gõ số tiền tự do
    if (currentStep === 'budget') {
      const budgetMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|đ|vnd)?/i);
      if (budgetMatch) {
        let val = Number((budgetMatch[1] ?? '').replace(',', '.'));
        const unit = budgetMatch[2]?.toLowerCase();
        if (unit === 'tr' || unit === 'triệu') {val *= 1_000_000;}
        else if (unit === 'k' || unit === 'nghìn') {val *= 1_000;}
        else if (val < 100) {val *= 1_000_000;}
        else if (val <= 1000) {val *= 1_000;}

        const updatedCriteria: MatchingCriteria = {
          ...criteria,
          budgetMin: Math.max(50_000, Math.round(val * 0.3)),
          budgetMax: val,
        };
        dispatch(setCriteria(updatedCriteria));
        void triggerMatchingRecommendations(updatedCriteria);
        return;
      }
    }

    // 6. Nếu ở bước nhập tên người nhận
    if (currentStep === 'recipient') {
      const isSentence =
        text.trim().split(/\s+/).length > 2 ||
        /\b(tôi|mình|muốn|tìm|quà|cho|tặng|đang|nhờ|cần)\b/i.test(text);

      if (isSentence) {
        setIsTyping(true);
        setTimeout(() => {
          setIsTyping(false);
          setMessages((prev) => [
            ...prev,
            {
              id: `bot-${Date.now()}`,
              sender: 'gigi',
              text: 'Dạ GiGi đã lắng nghe! Để GiGi có thể gợi ý món quà phù hợp nhất, bạn có thể chọn người nhận bên dưới hoặc cho GiGi biết rõ hơn nhé! 🎁',
              step: 'recipient',
            },
          ]);
        }, 350);
        return;
      }

      const updated: MatchingCriteria = {
        ...criteria,
        recipientName: text,
      };
      dispatch(setCriteria(updated));
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            sender: 'gigi',
            text: `Bạn muốn tặng ${text} vào dịp đặc biệt nào?`,
            step: 'occasion',
          },
        ]);
        setCurrentStep('occasion');
      }, 350);
      return;
    }

    // 7. Nếu người dùng nhập thêm sở thích ở bước interests
    dispatch(toggleInterest(text));
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'gigi',
          text: `GiGi đã ghi nhận thêm sở thích "${text}". Bạn có thể bấm "Xem gợi ý quà ngay" bất kỳ lúc nào nhé!`,
          step: 'interests',
        },
      ]);
    }, 300);
  };

  /** Xử lý wishlist */
  const handleToggleWishlist = (productId: string, currentWishlisted?: boolean) => {
    dispatch(toggleWishlistProduct(productId));
    const target = products.find((p) => p.id === productId);
    void matchingApi.toggleWishlist(productId, !currentWishlisted, {
      productName: target?.title,
      price: target?.price,
      sessionId: sessionId ?? undefined,
      recipientId: criteria.recipientId ?? 1,
      matchScore: target?.matchScore,
    });
  };

  /** Reset cuộc trò chuyện để tìm người khác */
  const handleResetChat = () => {
    dispatch(resetCriteria());
    setCurrentStep('recipient');
    setMessages([
      {
        id: `msg-${Date.now()}`,
        sender: 'gigi',
        text: 'Chào bạn! 👋 Hôm nay GiGi có thể giúp bạn tìm món quà ý nghĩa cho ai nè?',
        step: 'recipient',
      },
    ]);
  };

  // Tính chu vi vòng tròn Gauge
  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - circumference * (understandingScore / 10);

  // Task 2: Điều kiện hiển thị nút Xem gợi ý ngay
  const canShowResults = Boolean(criteria.relationship && criteria.budgetMax > 0);

  const relationshipLabel =
    relationshipOptions.find((r) => r.value === criteria.relationship)?.label ??
    criteria.relationship;

  // Tính toán bước Stepper động theo ngữ cảnh (đảm bảo hiển thị đúng từng bước và sạch khi mới vào)
  const stepperStep: 1 | 2 | 3 | 4 = (() => {
    if (
      currentStep === 'results' ||
      messages.some((m) => m.step === 'results' || (m.products && m.products.length > 0))
    ) {
      return 4;
    }
    if (currentStep === 'budget' || currentStep === 'interests') {
      return 3;
    }
    if (currentStep === 'occasion') {
      return 2;
    }
    if (currentStep === 'recipient') {
      return criteria.relationship ? 2 : 1;
    }
    return 1;
  })();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 lg:px-8">
      {/* Top Bar: Nút quay lại & Tiến trình */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/trang-chu"
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#DAD6CE] bg-white px-4 py-2 text-sm font-bold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
        >
          <ArrowLeftIcon size={16} strokeWidth={2.4} />
          <span>Quay lại trang chủ</span>
        </Link>

        <MatchingProgress currentStep={stepperStep} />
      </div>

      {/* Main Grid: Cột trái Khung Chat & Cột phải Sidebar Tóm Tắt */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* KHUNG CHAT GI-GI */}
        <section
          aria-label="Trò chuyện tương tác với GiGi"
          className="flex h-[750px] flex-col overflow-hidden rounded-[28px] border border-[#DAD6CE] bg-white shadow-[0_10px_30px_rgba(28,31,38,0.07)] lg:col-span-8"
        >
          {/* Header khung chat */}
          <div className="flex items-center justify-between border-b border-[#EFECE6] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="relative h-10 w-10 shrink-0">
                <Image
                  src="/assets/gigi-default.svg"
                  alt="Linh vật GiGi"
                  width={40}
                  height={40}
                  className="h-10 w-10"
                />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-[#1C1F26]">
                  GiGi Trợ Lý Tìm Quà Thông Minh
                </h1>
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#0E7C6B]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#0E7C6B]" />
                  Đang trực tuyến · Tư vấn tức thì
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-white px-3 py-1.5 text-xs font-semibold text-[#5B6170] hover:bg-[#F7F5F0]"
            >
              <RefreshIcon size={14} />
              <span>Tìm mới</span>
            </button>
          </div>

          {/* Danh sách tin nhắn hội thoại (Cuộn nội bộ êm ái, không giật màn hình) */}
          <div
            ref={chatContainerRef}
            className="flex-1 space-y-5 overflow-y-auto bg-[#FBFAF7] p-4 sm:p-6"
          >
            {messages.map((msg) => (
              <div key={msg.id} className="space-y-3">
                {msg.sender === 'user' ? (
                  /* Tin nhắn của User */
                  <div className="flex justify-end">
                    <div className="max-w-[80%] rounded-[20px] rounded-br-[6px] bg-[#0E7C6B] px-4 py-2.5 text-[15px] font-semibold text-white shadow-xs">
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  /* Tin nhắn của GiGi */
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <Image
                        src="/assets/gigi-happy.svg"
                        alt="GiGi"
                        width={36}
                        height={36}
                        className="mt-0.5 h-9 w-9 shrink-0"
                      />
                      <div className="max-w-[88%] rounded-[20px] rounded-bl-[6px] bg-white p-3.5 px-4.5 text-[15px] leading-relaxed text-[#1C1F26] shadow-[0_4px_14px_rgba(28,31,38,0.06)]">
                        <div>{msg.text}</div>

                        {/* Lời khuyên động nếu có */}
                        {msg.advice && (
                          <div className="mt-3 rounded-xl bg-[#F7F5F0] p-3 text-xs leading-relaxed text-[#3A3F4A]">
                            <p>
                              <b>💡 Góc nhìn GiGi:</b> {msg.advice}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* SẢN PHẨM GỢI Ý NGAY TRONG LUỒNG CHAT (KHI BƯỚC RESULTS) */}
                    {msg.products && msg.products.length > 0 && (
                      <div className="ml-12 space-y-3">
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
                              onToggleWishlist={() =>{ 
                                handleToggleWishlist(prod.id, prod.isWishlisted); }
                              }
                            />
                          ))}
                        </div>

                        {/* Thanh nút hành động nhanh sau khi nhận gợi ý */}
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => dispatch(setActiveStep('results'))}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#14213D] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#1E2E52]"
                          >
                            <FilterIcon size={14} />
                            <span>Xem tất cả {products.length} món quà trên trang kết quả</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleResetChat}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1F26] hover:bg-[#F7F5F0]"
                          >
                            <RefreshIcon size={14} />
                            <span>Tìm cho người khác</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* NÚT CHỌN NHANH DƯỚI BƯỚC RECIPIENT */}
                    {msg.step === 'recipient' && currentStep === 'recipient' && (
                      <div className="ml-12 flex flex-wrap gap-2 pt-1">
                        {relationshipOptions.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>{  handleSelectRecipient(opt); }}
                            className="cursor-pointer rounded-full border border-[#DAD6CE] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#1C1F26] transition-all hover:border-[#0E7C6B] hover:bg-[#E2F1EE] hover:text-[#0A5F52]"
                          >
                            <span>
                              {opt.icon} {opt.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* NÚT CHỌN NHANH DƯỚI BƯỚC OCCASION */}
                    {msg.step === 'occasion' && currentStep === 'occasion' && (
                      <div className="ml-12 flex flex-wrap gap-2 pt-1">
                        {occasionOptions.map((occ) => (
                          <button
                            key={occ.slug}
                            type="button"
                            onClick={() =>{  handleSelectOccasion(occ); }}
                            className="cursor-pointer rounded-full border border-[#DAD6CE] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#1C1F26] transition-all hover:border-[#0E7C6B] hover:bg-[#E2F1EE] hover:text-[#0A5F52]"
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
                      <div className="ml-12 flex flex-wrap gap-2 pt-1">
                        {budgetPresets.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>{  handleSelectBudget(preset); }}
                            className="cursor-pointer rounded-full border border-[#DAD6CE] bg-white px-3.5 py-1.5 text-sm font-bold text-[#1C1F26] transition-all hover:border-[#0E7C6B] hover:bg-[#0E7C6B] hover:text-white"
                          >
                            {preset.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => void triggerMatchingRecommendations(criteria)}
                          className="cursor-pointer rounded-full border border-[#0E7C6B] bg-[#E2F1EE] px-3.5 py-1.5 text-sm font-bold text-[#0E7C6B] transition-all hover:bg-[#0E7C6B] hover:text-white"
                        >
                          ✨ Xem gợi ý ngay
                        </button>
                      </div>
                    )}

                    {/* NÚT CHỌN NHANH DƯỚI BƯỚC SỞ THÍCH & Ý NGHĨA */}
                    {msg.step === 'interests' && currentStep === 'interests' && (
                      <div className="ml-12 space-y-3 pt-1">
                        {/* Sở thích */}
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-[#5B6170]">
                            Gợi ý sở thích phổ biến:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {interestOptions.map((item) => {
                              const isChecked = criteria.interests.includes(item);
                              return (
                                <button
                                  key={item}
                                  type="button"
                                  onClick={() => dispatch(toggleInterest(item))}
                                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                                    isChecked
                                      ? 'border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] text-[#0A5F52]'
                                      : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                                  }`}
                                >
                                  {item}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Ý nghĩa */}
                        <div className="space-y-1.5">
                          <span className="text-xs font-bold text-[#5B6170]">
                            Thông điệp muốn gửi:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {meaningOptions.map((m) => {
                              const isChecked = criteria.meanings.includes(m.label);
                              return (
                                <button
                                  key={m.slug}
                                  type="button"
                                  onClick={() => dispatch(toggleMeaning(m.label))}
                                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                                    isChecked
                                      ? 'border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] text-[#0A5F52]'
                                      : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#F7F5F0]'
                                  }`}
                                >
                                  {m.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Nút chốt tìm quà */}
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => void triggerMatchingRecommendations(criteria)}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0E7C6B] px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#0A5F52]"
                          >
                            <SparkleIcon size={16} />
                            <span>Gợi ý quà ngay 🚀</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {/* Hiệu ứng GiGi đang suy nghĩ / typing */}
            {isTyping && (
              <div className="flex items-center gap-3">
                <Image
                  src="/assets/gigi-thinking.svg"
                  alt="GiGi đang suy nghĩ"
                  width={36}
                  height={36}
                  className="h-9 w-9 shrink-0"
                />
                <div className="flex items-center gap-1.5 rounded-[20px] rounded-bl-[6px] bg-white px-4 py-3 shadow-[0_4px_14px_rgba(28,31,38,0.06)]">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0E7C6B]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0E7C6B] [animation-delay:0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0E7C6B] [animation-delay:0.4s]" />
                  <span className="ml-2 text-xs font-medium text-[#5B6170]">
                    GiGi đang lọc quà phù hợp...
                  </span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Ô nhập tin nhắn trả lời phía dưới */}
          <div className="border-t border-[#F0ECE1] bg-gradient-to-b from-white to-[#FDFCFB] p-4 sm:p-5">
            {/* Quick Prompt Pills */}
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#6F7582]">Gợi ý mẫu:</span>
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void handleSendMessage(undefined, prompt)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E7E3DA] bg-[#F7F5F0] px-3 py-1 text-[11px] font-bold text-[#1C1F26] shadow-2xs transition-all hover:border-[#0E7C6B] hover:bg-[#E2F1EE] hover:text-[#0E7C6B] active:scale-95"
                >
                  <SparkleIcon size={11} className="text-[#0E7C6B]" />
                  <span>{prompt}</span>
                </button>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={inputAnswer}
                onChange={(e) =>{  setInputAnswer(e.target.value); }}
                placeholder="Nhập tự nhiên, vd: 'Tìm quà sinh nhật cho mẹ tầm 500k'..."
                className="flex-1 rounded-full border border-[#DAD6CE] bg-[#FDFCFB] px-5 py-3 text-sm font-medium text-[#1C1F26] placeholder-[#8C92A0] shadow-inner transition-all focus:border-[#0E7C6B] focus:bg-white focus:ring-2 focus:ring-[#0E7C6B]/20 focus:outline-hidden"
              />
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#0E7C6B] to-[#129A85] px-6 py-3 text-sm font-extrabold text-white shadow-md transition-all hover:from-[#0A5F52] hover:to-[#0E7C6B] hover:shadow-lg active:scale-95"
              >
                <span>Gửi</span>
                <ArrowRightIcon size={14} strokeWidth={2.6} />
              </button>
            </form>
            <div className="mt-2 text-center text-[11px] font-medium text-[#8C92A0]">
              Mẹo: Bạn có thể chọn nhanh các nút phía trên hoặc gõ câu nói tự do để GiGi AI tự bóc
              tách tiêu chí.
            </div>
          </div>
        </section>

        {/* CỘT PHẢI: STICKY SIDEBAR TÓM TẮT TIÊU CHÍ */}
        <aside className="sticky top-6 flex flex-col gap-4 lg:col-span-4">
          {/* Card Đen/Tím than: Gauge tiến độ thấu hiểu GiGi */}
          <div className="flex flex-col gap-4 rounded-[28px] border border-white/10 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#111827] p-5 text-white shadow-xl">
            <div className="flex items-center gap-4">
              <div
                aria-label={`Độ phù hợp ${understandingScore} trên 10`}
                className="relative h-[86px] w-[86px] shrink-0"
              >
                <svg className="h-[86px] w-[86px] -rotate-90" viewBox="0 0 86 86">
                  <circle
                    cx="43"
                    cy="43"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="43"
                    cy="43"
                    r={radius}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[26px] leading-none font-black text-white">
                    {understandingScore}
                  </span>
                  <span className="text-[9px] font-extrabold tracking-wider text-emerald-400 uppercase">
                    /10 AI Score
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#F2B544] uppercase">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F2B544]" />
                  GIGI ĐÃ HIỂU
                </div>
                <div className="max-w-[170px] truncate text-lg font-black text-white">
                  {criteria.relationship
                    ? `${criteria.recipientName || relationshipLabel} · ${understandingPercent}%`
                    : `Chờ thông tin · ${understandingPercent}%`}
                </div>
                <div className="text-xs text-[#94A3B8]">
                  {understandingPercent >= 50
                    ? 'Đủ tiêu chí để gợi ý chuẩn xác'
                    : (understandingPercent > 0
                      ? 'Đang tiếp tục lắng nghe...'
                      : 'Hãy chọn đối tượng nhận quà để bắt đầu')}
                </div>
              </div>
            </div>
          </div>

          {/* Card Trắng: Tóm tắt thông tin hồ sơ đang ghi nhận */}
          <div className="flex flex-col gap-3 rounded-[24px] border border-[#DAD6CE] bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2.5 border-b border-[#EFECE6] pb-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#CFE8D8] text-sm font-black text-[#1C1F26]">
                {criteria.recipientName ? criteria.recipientName.slice(0, 2).toUpperCase() : 'GM'}
              </div>
              <b className="text-base text-[#1C1F26]">Hồ sơ đang tìm quà</b>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                {criteria.relationship ? (
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#E2F1EE] text-[#0A5F52]">
                    <CheckIcon size={12} strokeWidth={2.4} />
                  </span>
                ) : (
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#F0EEE6] text-[10px] font-bold text-[#7C8293]">
                    ·
                  </span>
                )}
                <div>
                  <div className="font-bold text-[#5B6170]">Người nhận & Quan hệ</div>
                  <div className="text-sm font-semibold text-[#1C1F26]">
                    {criteria.relationship ? (
                      `${criteria.recipientName || relationshipLabel} (${relationshipLabel})`
                    ) : (
                      <span className="font-normal text-[#7C8293] italic">Chưa chọn</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                {criteria.occasion ? (
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#E2F1EE] text-[#0A5F52]">
                    <CheckIcon size={12} strokeWidth={2.4} />
                  </span>
                ) : (
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#F0EEE6] text-[10px] font-bold text-[#7C8293]">
                    ·
                  </span>
                )}
                <div>
                  <div className="font-bold text-[#5B6170]">Dịp tặng</div>
                  <div className="text-sm font-semibold text-[#1C1F26]">
                    {criteria.occasion || (
                      <span className="font-normal text-[#7C8293] italic">Chưa chọn</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                {criteria.budgetMax > 0 ? (
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#E2F1EE] text-[#0A5F52]">
                    <CheckIcon size={12} strokeWidth={2.4} />
                  </span>
                ) : (
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#F0EEE6] text-[10px] font-bold text-[#7C8293]">
                    ·
                  </span>
                )}
                <div>
                  <div className="font-bold text-[#5B6170]">Khoảng ngân sách</div>
                  <div className="text-sm font-semibold text-[#1C1F26]">
                    {criteria.budgetMax > 0 ? (
                      `${criteria.budgetMin.toLocaleString('vi-VN')}đ – ${criteria.budgetMax.toLocaleString('vi-VN')}đ`
                    ) : (
                      <span className="font-normal text-[#7C8293] italic">Chưa chọn</span>
                    )}
                  </div>
                </div>
              </div>

              {criteria.interests.length > 0 && (
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#E2F1EE] text-[#0A5F52]">
                    <CheckIcon size={12} strokeWidth={2.4} />
                  </span>
                  <div>
                    <div className="font-bold text-[#5B6170]">Sở thích</div>
                    <div className="text-sm font-semibold text-[#1C1F26]">
                      {criteria.interests.join(', ')}
                    </div>
                  </div>
                </div>
              )}

              {criteria.meanings.length > 0 && (
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#E2F1EE] text-[#0A5F52]">
                    <CheckIcon size={12} strokeWidth={2.4} />
                  </span>
                  <div>
                    <div className="font-bold text-[#5B6170]">Ý nghĩa thông điệp</div>
                    <div className="text-sm font-semibold text-[#1C1F26]">
                      {criteria.meanings.join(', ')}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Nút Xem Gợi Ý Ngay */}
          <button
            type="button"
            disabled={!canShowResults}
            onClick={() => void triggerMatchingRecommendations(criteria)}
            className={`flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-base font-extrabold shadow-md transition-all duration-300 ${
              canShowResults
                ? 'cursor-pointer bg-gradient-to-r from-[#0E7C6B] to-[#129A85] text-white shadow-[#0E7C6B]/25 hover:from-[#0A5F52] hover:to-[#0E7C6B] hover:shadow-xl active:scale-98'
                : 'pointer-events-none cursor-not-allowed bg-[#E7E3DA] text-[#8C92A0] opacity-50'
            }`}
          >
            <span>Xem gợi ý ngay</span>
            <ArrowRightIcon size={18} strokeWidth={2.6} />
          </button>
          {!canShowResults && (
            <p className="mt-1 text-center text-xs text-[#7C8293]">
              Chọn người nhận và ngân sách để xem gợi ý
            </p>
          )}
        </aside>
      </div>

      {/* Modal Chi tiết sản phẩm khi click vào card */}
      <MatchingProductDetailModal
        product={selectedProduct}
        onClose={() => dispatch(setSelectedProduct(null))}
        onToggleWishlist={handleToggleWishlist}
      />
    </div>
  );
};
