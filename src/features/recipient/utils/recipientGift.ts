import type { RecipientGift } from '../types';

/** Dịp chọn sẵn khi lưu hoặc đánh dấu đã tặng */
export const GIFT_OCCASION_OPTIONS = [
  'Sinh nhật',
  'Kỷ niệm',
  'Giáng sinh',
  'Tết',
  'Valentine',
  '8/3',
  '20/10',
  'Khác',
];

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Ngày hôm nay dạng `yyyy-MM-dd` theo giờ máy.
 *
 * @returns Chuỗi ngày.
 */
export const getTodayDateString = () => {
  const today = new Date();
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
};

/**
 * Đổi `yyyy-MM-dd` sang `dd/MM/yyyy` để hiển thị.
 *
 * @param value - Ngày dạng `yyyy-MM-dd`.
 * @returns Ngày dạng `dd/MM/yyyy`, hoặc chuỗi gốc nếu sai định dạng.
 */
export const formatGiftDate = (value: string) => {
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
};

/**
 * Nhóm các món đã tặng theo năm tặng, năm mới nhất trước.
 *
 * @param gifts - Các món đã tặng, đã sắp xếp theo ngày tặng giảm dần.
 * @returns Danh sách nhóm theo năm.
 */
export const groupGiftsByYear = (gifts: RecipientGift[]) => {
  const groups = new Map<string, RecipientGift[]>();
  for (const gift of gifts) {
    const year = gift.giftedDate?.slice(0, 4) ?? 'Khác';
    groups.set(year, [...(groups.get(year) ?? []), gift]);
  }
  return [...groups.entries()].map(([year, items]) => ({ year, items }));
};

/**
 * Số liệu tổng quan của các món đã tặng.
 *
 * @param gifts - Các món đã tặng.
 * @returns Tổng chi, trung bình mỗi món và dịp tặng nhiều nhất.
 */
export const summarizeGiftedGifts = (gifts: RecipientGift[]) => {
  const total = gifts.reduce((sum, gift) => sum + gift.price, 0);
  const occasionCounts = new Map<string, number>();
  for (const gift of gifts) {
    if (gift.occasion) {
      occasionCounts.set(gift.occasion, (occasionCounts.get(gift.occasion) ?? 0) + 1);
    }
  }
  const topOccasion = [...occasionCounts.entries()].toSorted((a, b) => b[1] - a[1])[0]?.[0];
  return {
    total,
    average: gifts.length > 0 ? Math.round(total / gifts.length) : 0,
    topOccasion: topOccasion ?? null,
  };
};

/**
 * Rút gọn số tiền lớn để hiện trong ô thống kê, vd `1,8tr`.
 *
 * @param amount - Số tiền VND.
 * @returns Chuỗi rút gọn.
 */
export const formatCompactVnd = (amount: number) => {
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`;
  }
  if (amount >= 1000) {
    return `${Math.round(amount / 1000)}K`;
  }
  return String(amount);
};
