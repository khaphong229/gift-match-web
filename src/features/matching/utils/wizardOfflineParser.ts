import type { MatchingRelationship } from '../types';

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

const OCCASION_RULES: { phrases: string[]; occasion: string; slug: string }[] = [
  {
    phrases: ['20/10', '20-10', 'phụ nữ việt nam', 'phụ nữ vn'],
    occasion: '20/10 (Phụ nữ VN)',
    slug: '20-10',
  },
  { phrases: ['8/3', '8-3', 'quốc tế phụ nữ'], occasion: '8/3 (Quốc tế Phụ nữ)', slug: '8-3' },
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
    slug: '20-11',
  },
  { phrases: ['sinh nhật', 'sn', 'birthday'], occasion: 'Sinh nhật', slug: 'sinh-nhat' },
  { phrases: ['tết', 'năm mới', 'tet'], occasion: 'Tết Nguyên Đán', slug: 'tet' },
  { phrases: ['giáng sinh', 'noel', 'xmas'], occasion: 'Giáng sinh', slug: 'giang-sinh' },
  { phrases: ['tân gia', 'nhà mới'], occasion: 'Tân gia', slug: 'tan-gia' },
  {
    phrases: ['ký hợp đồng', 'hợp đồng', 'chốt deal'],
    occasion: 'Ký hợp đồng',
    slug: 'ky-hop-dong',
  },
  {
    phrases: ['14/2', '14-2', 'valentine', 'lễ tình nhân'],
    occasion: 'Valentine (14/2)',
    slug: 'valentine',
  },
  {
    phrases: ['tốt nghiệp', 'ra trường', 'nhận bằng', 'đậu đại học', 'thi đỗ'],
    occasion: 'Lễ tốt nghiệp',
    slug: 'tot-nghiep',
  },
  {
    phrases: ['thăng chức', 'lên chức', 'bổ nhiệm'],
    occasion: 'Mừng thăng chức',
    slug: 'thang-chuc',
  },
  {
    phrases: ['khai trương', 'mở tiệm', 'mở cửa hàng'],
    occasion: 'Mừng khai trương',
    slug: 'ky-hop-dong',
  },
  {
    phrases: ['đầy tháng', 'thôi nôi'],
    occasion: 'Đầy tháng & Thôi nôi',
    slug: 'sinh-nhat',
  },
  { phrases: ['trung thu', 'rằm tháng 8'], occasion: 'Tết Trung thu', slug: 'trung-thu' },
  { phrases: ['thăm ốm', 'xuất viện'], occasion: 'Thăm hỏi sức khỏe', slug: 'tham-om' },
  {
    phrases: ['xin lỗi', 'làm hòa', 'làm lành', 'dỗ dành'],
    occasion: 'Xin lỗi & Làm hòa',
    slug: 'xin-loi',
  },
  {
    phrases: ['hâm nóng tình cảm', 'làm mới tình cảm', 'hâm nóng', 'giữ lửa', 'tỏ tình', 'hẹn hò'],
    occasion: 'Hâm nóng tình cảm',
    slug: 'ky-niem',
  },
  {
    phrases: [
      'tặng bất ngờ',
      'không nhân dịp',
      'không có dịp',
      'chưa tới dịp',
      'ngày thường',
      'tự nhiên muốn tặng',
    ],
    occasion: 'Tặng bất ngờ',
    slug: 'tang-bat-ngo',
  },
];

const normalizeOccasionTypos = (text: string): string =>
  text
    .replaceAll(/(?<=^|[^\p{L}\p{N}])nhua(?=$|[^\p{L}\p{N}])/giu, 'nhau')
    .replaceAll(/(?<=^|[^\p{L}\p{N}])ki\s+niem(?=$|[^\p{L}\p{N}])/giu, 'kỷ niệm')
    .replaceAll(/(?<=^|[^\p{L}\p{N}])kỉ\s+niệm(?=$|[^\p{L}\p{N}])/giu, 'kỷ niệm')
    .replaceAll(/(?<=^|[^\p{L}\p{N}])sinh\s+nhat(?=$|[^\p{L}\p{N}])/giu, 'sinh nhật');

const ROMANTIC_MILESTONE_PATTERNS: { pattern: RegExp; occasion: string }[] = [
  {
    pattern:
      /(?:\bngày\s+)?\b(?:2|hai)\s+đứa\s+quen(?:\s+nhau)?\b|\bngay\s+(?:2|hai)\s+dua\s+quen\b/iu,
    occasion: 'Kỷ niệm ngày 2 đứa quen nhau',
  },
  {
    pattern: /\b100\s+ngày(?:\s+(?:yêu|quen)(?:\s+nhau)?)?\b|\b100\s+ngay\b/iu,
    occasion: 'Kỷ niệm 100 ngày yêu nhau',
  },
  {
    pattern: /\b(?:first\s+date|buổi\s+hẹn\s+đầu|lần\s+đầu\s+gặp)\b/iu,
    occasion: 'Kỷ niệm buổi hẹn đầu',
  },
  {
    pattern: /\b(?:ngày\s+(?:đầu\s+)?)?yêu\s+nhau\b|\bngay\s+yeu\s+nhau\b/iu,
    occasion: 'Kỷ niệm ngày yêu nhau',
  },
  {
    pattern: /\b(?:ngày\s+(?:đầu\s+)?)?quen\s+nhau\b|\bngay\s+quen\s+nhau\b/iu,
    occasion: 'Kỷ niệm ngày quen nhau',
  },
  {
    pattern: /\b(?:kỷ\s+niệm\s+)?ngày\s+cưới\b/iu,
    occasion: 'Kỷ niệm ngày cưới',
  },
];

export const inferLocalOccasionSlug = (occasionLabel: string): string => {
  const lower = normalizeOccasionTypos(occasionLabel).toLowerCase();
  if (/quen nhau|yêu nhau|ngày cưới|kỷ niệm|hẹn hò|first date|100 ngày/iu.test(lower)) {
    return 'ky-niem';
  }
  if (/tốt nghiệp|ra trường|bảo vệ|thi đỗ|đậu đại học/iu.test(lower)) {
    return 'tot-nghiep';
  }
  if (/thăng chức|lên chức/iu.test(lower)) {
    return 'thang-chuc';
  }
  if (/khai trương|hợp đồng|chốt deal/iu.test(lower)) {
    return 'ky-hop-dong';
  }
  if (/xin lỗi|làm hòa|làm lành/iu.test(lower)) {
    return 'xin-loi';
  }
  if (/valentine|14\/2/iu.test(lower)) {
    return 'valentine';
  }
  if (/đầy tháng|thôi nôi|sinh nhật/iu.test(lower)) {
    return 'sinh-nhat';
  }
  return 'tang-bat-ngo';
};

const detectExplicitOccasionIntroducer = (
  fixedText: string,
): { occasion?: string; occasionSlug?: string } => {
  const match =
    /(?:vào\s+dịp|nhân\s+dịp|cho\s+dịp|tặng\s+dịp|dịp\s+là|mừng\s+dịp|mừng\s+ngày)\s+([^,.;?!]+)/iu.exec(
      fixedText,
    );
  const rawCandidate = match?.[1];
  if (!rawCandidate) {
    return {};
  }
  const candidate = rawCandidate
    .replace(/\s+(?:tầm|khoảng|dưới|trên|giá|ngân\s+sách)\s+\d+.*$/iu, '')
    .replace(/\s+(?:cho|tặng)\s+(?:người\s+yêu|mẹ|bố|bạn|sếp).*$/iu, '')
    .replace(/\s+(?:thì|nhé|nha|ạ|thôi)$/iu, '')
    .trim();
  if (
    candidate.length < 2 ||
    candidate.length > 60 ||
    /\d+\s*(?:k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)(?=$|[^\p{L}\p{N}])/iu.test(candidate)
  ) {
    return {};
  }
  const occasion = candidate.charAt(0).toUpperCase() + candidate.slice(1);
  return { occasion, occasionSlug: inferLocalOccasionSlug(occasion) };
};

const detectOccasion = (rawLower: string): { occasion?: string; occasionSlug?: string } => {
  const fixedLower = normalizeOccasionTypos(rawLower);

  const milestone = ROMANTIC_MILESTONE_PATTERNS.find((rule) => rule.pattern.test(fixedLower));
  if (milestone) {
    return { occasion: milestone.occasion, occasionSlug: 'ky-niem' };
  }

  for (const rule of OCCASION_RULES) {
    if (containsVietnamesePhrase(fixedLower, rule.phrases)) {
      return { occasion: rule.occasion, occasionSlug: rule.slug };
    }
  }
  if (containsVietnamesePhrase(fixedLower, ['nghỉ hưu', 'về hưu', 'hết công tác', 'chia tay'])) {
    const isRetire =
      fixedLower.includes('nghỉ hưu') ||
      fixedLower.includes('về hưu') ||
      fixedLower.includes('hết công tác');
    return {
      occasion: isRetire ? 'Nghỉ hưu & Kỷ niệm chia tay' : 'Kỷ niệm',
      occasionSlug: isRetire ? 'nghi-huu' : 'ky-niem',
    };
  }

  const introducerMatch = detectExplicitOccasionIntroducer(fixedLower);
  if (introducerMatch.occasion) {
    return introducerMatch;
  }

  if (containsVietnamesePhrase(fixedLower, ['kỉ niệm', 'kỷ niệm', 'anniversary'])) {
    return { occasion: 'Kỷ niệm', occasionSlug: 'ky-niem' };
  }
  return {};
};

const sanitizeBudgetInputText = (text: string): string =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replaceAll(/\b\d{1,2}\s*[-/]\s*\d{1,2}(?:\s*[-/]\s*\d{2,4})?\b/gu, ' ')
    .replaceAll(
      /(?<=^|[^\p{L}\p{N}])(?:ngày|tháng|năm|cấp|lớp|thứ|lần)\s+\d+(?=$|[^\p{L}\p{N}])/giu,
      ' ',
    )
    .replaceAll(
      /\b\d+(?:[.,]\d+)?\s*(?:tuổi|năm|tháng|tuần|ngày|giờ|phút|món|cái|người|đứa|bạn|lần|cấp)(?=$|[^\p{L}\p{N}])/giu,
      ' ',
    );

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
  const sanitized = sanitizeBudgetInputText(lower);
  const rangeMatch =
    /(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)?(?=$|[^\p{L}\p{N}\s-])\s*(?:-|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)?(?=$|[^\p{L}\p{N}])/iu.exec(
      sanitized,
    );
  const underMatch =
    /(?:dưới|tầm|khoảng|<=|<)\s*(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)(?=$|[^\p{L}\p{N}])/iu.exec(
      sanitized,
    );

  let budgetMin: number | undefined;
  let budgetMax: number | undefined;

  if (rangeMatch && (rangeMatch[2] || rangeMatch[4])) {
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

export const resolveFreeTextBudget = (text: string): { min: number; max: number } | null => {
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

  const sanitized = sanitizeBudgetInputText(text);
  const budgetMatch =
    /(\d+(?:[.,]\d+)?)\s*(k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)(?=$|[^\p{L}\p{N}])/iu.exec(sanitized) ??
    /^\s*(?:tầm|khoảng|dưới)?\s*(\d+(?:[.,]\d+)?)\s*$/iu.exec(sanitized);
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

export const extractCleanOccasionInput = (rawText: string): string | undefined => {
  const trimmed = normalizeOccasionTypos(rawText).trim();
  if (
    !trimmed ||
    trimmed.length > 80 ||
    /đây không phải|đây là một dịp|không phải sở thích|nhầm rồi|sao lại|chưa\s+biết|chưa\s+rõ|phân\s+vân|không\s+biết|đang\s+nghĩ|tư\s+vấn|gợi\s+ý|xin\s+chào|chào\s+gigi|^alo\b|^hi\b|^hello\b|\?/iu.test(
      trimmed,
    ) ||
    /\d+\s*(?:k|tr|triệu|nghìn|ngàn|đồng|đ|vnd)(?=$|[^\p{L}\p{N}])/iu.test(trimmed)
  ) {
    return undefined;
  }
  const cleaned = trimmed
    .replace(
      /^(?:(?:tôi|mình|em|anh|chị|bạn)\s+)?(?:đang\s+|muốn\s+|chỉ\s+|cần\s+|định\s+|sẽ\s+)*(?:tặng|mua|tìm)?\s*(?:quà\s+)?(?:vào\s+dịp|nhân\s+dịp|cho\s+dịp|tặng\s+dịp|dịp|vào)\s+/iu,
      '',
    )
    .replace(/^(?:tôi|mình|em|anh)\s+(?:đang|muốn|chỉ|cần)\s+/iu, '')
    .replace(/\s+(?:thì|nhé|nha|ạ|thôi)$/iu, '')
    .trim();
  return cleaned.length >= 2 ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : undefined;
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
  const positiveLower = lower.replaceAll(
    /(?:không\s+thích|ko\s+thích|chẳng\s+thích|không\s+dùng|ghét|dị\s+ứng|tránh|kiêng|đừng\s+(?:mua|tặng|chọn|lấy)|bỏ)\s+[^,.;?!\n]+/giu,
    ' ',
  );
  const interests: string[] = [];
  const meanings: string[] = [];
  for (const rule of INTEREST_REGEX_RULES) {
    if (rule.regex.test(positiveLower)) {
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
  const fixedLower = normalizeOccasionTypos(lower);
  const isRomantic = containsVietnamesePhrase(fixedLower, [
    'người yêu',
    'bạn gái',
    'bạn trai',
    'vợ',
    'chồng',
    'lãng mạn',
    'quen nhau',
    'yêu nhau',
    'valentine',
    'hâm nóng',
    'tỏ tình',
    'hẹn hò',
  ]);
  if (
    containsVietnamesePhrase(fixedLower, ['nghỉ hưu', 'về hưu', 'tri ân', 'trang trọng']) ||
    (containsVietnamesePhrase(fixedLower, ['kỷ niệm']) && !isRomantic)
  ) {
    return 'formal';
  }
  if (isRomantic) {
    return 'romantic';
  }
  if (
    containsVietnamesePhrase(fixedLower, ['buồn', 'stress', 'mệt', 'thăm ốm', 'chữa lành', 'an ủi'])
  ) {
    return 'healing';
  }
  if (
    containsVietnamesePhrase(fixedLower, [
      'tân gia',
      'thăng chức',
      'khai trương',
      'chúc mừng',
      'tốt nghiệp',
    ])
  ) {
    return 'celebratory';
  }
  return undefined;
};

/**
 * Smart NLP Entity Parser: Bóc tách đối tượng, dịp, ngân sách và sở thích từ câu gõ tự do (chế độ offline fallback).
 *
 * @param text - Câu nhập tự nhiên của người dùng.
 * @returns Tập tiêu chí bóc tách được.
 */
export const parseGiftQuery = (text: string) => {
  const lower = text.toLowerCase();
  const { relationship, recipientName } = detectRelationship(lower);
  const { occasion, occasionSlug } = detectOccasion(lower);
  const { budgetMin, budgetMax } = detectBudget(lower);
  const { interests, meanings } = detectInterestsAndMeanings(lower, recipientName);
  const tone = detectTone(lower);

  return {
    relationship,
    recipientName,
    occasion,
    occasionSlug,
    budgetMin,
    budgetMax,
    interests,
    meanings,
    tone,
  };
};

export const EMPTY_PARSED_QUERY: ReturnType<typeof parseGiftQuery> = {
  relationship: undefined,
  recipientName: undefined,
  occasion: undefined,
  occasionSlug: undefined,
  budgetMin: undefined,
  budgetMax: undefined,
  interests: [],
  meanings: [],
  tone: undefined,
};
