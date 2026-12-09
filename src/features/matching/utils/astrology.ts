import type { AstrologyInsight, MatchingCriteria } from '../types';

type ZodiacSign = AstrologyInsight['zodiac'];

type ElementKey = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

const ZODIAC_BOUNDARIES: {
  month: number;
  cutoffDay: number;
  before: ZodiacSign;
  after: ZodiacSign;
}[] = [
  { month: 1, cutoffDay: 20, before: 'Ma Kết', after: 'Bảo Bình' },
  { month: 2, cutoffDay: 19, before: 'Bảo Bình', after: 'Song Ngư' },
  { month: 3, cutoffDay: 21, before: 'Song Ngư', after: 'Bạch Dương' },
  { month: 4, cutoffDay: 20, before: 'Bạch Dương', after: 'Kim Ngưu' },
  { month: 5, cutoffDay: 21, before: 'Kim Ngưu', after: 'Song Tử' },
  { month: 6, cutoffDay: 21, before: 'Song Tử', after: 'Cự Giải' },
  { month: 7, cutoffDay: 23, before: 'Cự Giải', after: 'Sư Tử' },
  { month: 8, cutoffDay: 23, before: 'Sư Tử', after: 'Xử Nữ' },
  { month: 9, cutoffDay: 23, before: 'Xử Nữ', after: 'Thiên Bình' },
  { month: 10, cutoffDay: 23, before: 'Thiên Bình', after: 'Bọ Cạp' },
  { month: 11, cutoffDay: 22, before: 'Bọ Cạp', after: 'Nhân Mã' },
  { month: 12, cutoffDay: 22, before: 'Nhân Mã', after: 'Ma Kết' },
];

const ZODIAC_TRAITS: Record<ZodiacSign, string> = {
  'Bạch Dương': 'năng động, thẳng thắn — hợp món quà thiết thực, gọn gàng, có điểm nhấn hiện đại.',
  'Kim Ngưu': 'yêu sự bền bỉ, chỉn chu — hợp chất liệu tự nhiên, gốm sứ, trà ngon hoặc nến thơm.',
  'Song Tử': 'tò mò, linh hoạt — hợp quà sáng tạo, trải nghiệm mới mẻ hoặc phụ kiện đa năng.',
  'Cự Giải': 'ấm áp, trọng gia đình — hợp món quà gợi cảm giác chăm sóc, bình an và kỷ niệm.',
  'Sư Tử': 'tự tin, thích sự trân trọng — hợp hộp quà thiết kế sang trọng, đóng gói chỉn chu.',
  'Xử Nữ': 'tinh tế, để ý tiểu tiết — hợp đồ dùng chất lượng cao, tối giản và hữu ích hằng ngày.',
  'Thiên Bình': 'yêu cái đẹp và sự hài hòa — hợp mỹ phẩm nhẹ, khăn lụa, trang sức thanh lịch.',
  'Bọ Cạp': 'sâu sắc, kín đáo — hợp món quà có chiều sâu ý nghĩa và dấu ấn cá nhân riêng.',
  'Nhân Mã': 'phóng khoáng, yêu khám phá — hợp phụ kiện du lịch, đồ tiện ích năng động.',
  'Ma Kết': 'thực tế, đề cao giá trị lâu dài — hợp đồ công sở, đồ da, trà thượng hạng.',
  'Bảo Bình': 'độc đáo, có gu riêng — hợp đồ thủ công mỹ nghệ, sản phẩm thiết kế khác biệt.',
  'Song Ngư': 'nhạy cảm, trọng tinh thần — hợp quà tinh tế, giàu tính nghệ thuật và thư giãn.',
};

const CAN_LIST = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
const CHI_LIST = [
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
];

// Ngũ hành Lục thập Hoa Giáp (theo chu kỳ 60 năm, gốc năm 1924 = Giáp Tý = Hải Trung Kim)
const ELEMENTS_CYCLE: ElementKey[] = [
  'Kim',
  'Hỏa',
  'Mộc',
  'Thổ',
  'Kim',
  'Hỏa',
  'Thủy',
  'Thổ',
  'Kim',
  'Mộc',
  'Thủy',
  'Thổ',
  'Hỏa',
  'Mộc',
  'Thủy',
  'Kim',
  'Hỏa',
  'Mộc',
  'Thổ',
  'Kim',
  'Hỏa',
  'Thủy',
  'Thổ',
  'Kim',
  'Mộc',
  'Thủy',
  'Thổ',
  'Hỏa',
  'Mộc',
  'Thủy',
];

const ELEMENT_COLOR_ADVICE: Record<ElementKey, string> = {
  Kim: 'Mệnh Kim: hợp sắc trắng, ánh kim, be hoặc vàng nhạt.',
  Mộc: 'Mệnh Mộc: hợp tông xanh lá, xanh rêu, chất liệu gỗ và thảo mộc.',
  Thủy: 'Mệnh Thủy: hợp tông xanh dương, đen, chất liệu thủy tinh và tinh dầu.',
  Hỏa: 'Mệnh Hỏa: hợp tông đỏ trầm, cam đất, hồng san hô, nến thơm ấm áp.',
  Thổ: 'Mệnh Thổ: hợp tông vàng đất, nâu trầm, gốm sứ thủ công.',
};

const RELATIONSHIP_GIFT_ADVICE: Record<string, string> = {
  boss: 'Biếu sếp: ưu tiên sự trang trọng, hộp quà chỉn chu và hữu ích ở không gian làm việc.',
  partner: 'Tặng đối tác: chọn quà lịch thiệp, mang thông điệp thịnh vượng và gắn kết lâu dài.',
  colleague: 'Tặng đồng nghiệp: gọn nhẹ, tinh tế, dùng được hằng ngày tại văn phòng.',
  mother: 'Tặng mẹ: ưu tiên quà chăm sóc sức khỏe, thư giãn và gợi cảm giác ấm áp.',
  father: 'Tặng bố: chuộng sự điềm đạm, thiết thực như trà ngon, đồ da hoặc phụ kiện bền bỉ.',
  lover: 'Tặng người yêu: đề cao sự lãng mạn, trải nghiệm cảm xúc và dấu ấn cá nhân.',
  friend: 'Tặng bạn bè: thoải mái, gần gũi và đúng gu sở thích thường ngày.',
  teacher: 'Tặng thầy cô: ưu tiên sự trang trọng, tinh tế và giàu thông điệp tri ân.',
  child: 'Tặng bé: an toàn, giàu tính khám phá và mang lại niềm vui ngay khi mở quà.',
};

type ParsedBirthDate = { year: number; month: number; day: number };

const parseBirthDate = (raw?: string): ParsedBirthDate | null => {
  if (!raw?.trim()) {
    return null;
  }
  const isoMatch = raw.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/u);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  const dmyMatch = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/u);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { year, month, day };
    }
  }
  return null;
};

const getZodiacSign = (month: number, day: number): ZodiacSign => {
  const entry = ZODIAC_BOUNDARIES.find((item) => item.month === month);
  if (!entry) {
    return 'Bạch Dương';
  }
  return day < entry.cutoffDay ? entry.before : entry.after;
};

const getCanChiAndElement = (year: number): { canChi: string; element: ElementKey } => {
  const can = CAN_LIST[((year % 10) + 10) % 10] ?? 'Giáp';
  const chi = CHI_LIST[((year % 12) + 12) % 12] ?? 'Tý';
  const sexagenaryIndex = (((year - 1924) % 60) + 60) % 60;
  const element = ELEMENTS_CYCLE[Math.floor(sexagenaryIndex / 2)] ?? 'Thổ';
  return { canChi: `${can} ${chi}`, element };
};

const reduceLifePath = (digitsText: string): string => {
  let sum = 0;
  for (const ch of digitsText) {
    sum += Number(ch) || 0;
  }
  while (sum > 9 && sum !== 11 && sum !== 22) {
    let next = 0;
    for (const ch of String(sum)) {
      next += Number(ch) || 0;
    }
    sum = next;
  }
  if (sum === 11) {
    return 'Số chủ đạo 11/2';
  }
  if (sum === 22) {
    return 'Số chủ đạo 22/4';
  }
  return `Số chủ đạo ${Math.max(1, sum)}`;
};

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Tính phân tích chiêm tinh, ngũ hành và lời khuyên tâm lý chọn quà từ ngày sinh và ngữ cảnh thực tế.
 *
 * @param criteria - Tiêu chí người nhận quà.
 * @returns Dữ liệu phân tích chiêm tinh/ngũ hành cá nhân hóa.
 */
export const computeAstrologyInsight = (criteria: MatchingCriteria): AstrologyInsight => {
  const parsedDate = parseBirthDate(criteria.birthDate);
  const relAdvice =
    RELATIONSHIP_GIFT_ADVICE[criteria.relationship] ??
    'Chọn món quà vừa vặn ngân sách, có hộp hoặc thiệp chỉn chu sẽ luôn ghi điểm.';
  const ageSuffix =
    criteria.estimatedAge && criteria.estimatedAge > 0 ? ` (~${criteria.estimatedAge} tuổi)` : '';

  if (!parsedDate) {
    return {
      zodiac: 'Thiên Bình',
      numerology: 'Phân tích hành vi & ngữ cảnh',
      element: 'Ngũ hành hài hòa',
      personalitySummary: `Dựa trên hồ sơ${ageSuffix} và dịp ${criteria.occasion || 'tặng quà'}, GiGi ưu tiên sự tinh tế, dễ đón nhận và đúng gu sử dụng.`,
      colorSuggestion: 'Gợi ý tông màu trung tính ấm áp, dễ phối hợp và sang trọng.',
      suitableGiftsAdvice: relAdvice,
    };
  }

  const zodiac = getZodiacSign(parsedDate.month, parsedDate.day);
  const { canChi, element } = getCanChiAndElement(parsedDate.year);
  const numerology = reduceLifePath(
    `${pad2(parsedDate.day)}${pad2(parsedDate.month)}${parsedDate.year}`,
  );

  return {
    zodiac,
    numerology,
    element: `Mệnh ${element} · ${canChi}`,
    personalitySummary: `${zodiac} (${numerology}): ${ZODIAC_TRAITS[zodiac]}`,
    colorSuggestion: ELEMENT_COLOR_ADVICE[element],
    suitableGiftsAdvice: `${relAdvice}${ageSuffix ? ` Độ tuổi${ageSuffix}.` : ''}`,
  };
};
