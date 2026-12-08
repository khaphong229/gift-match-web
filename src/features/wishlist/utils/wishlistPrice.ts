import type { WishlistItem } from '../types';

/**
 * Phần trăm giảm giá so với lúc lưu, làm tròn xuống; 0 khi giá không giảm.
 *
 * @param item - Món quà trong wishlist.
 * @returns Phần trăm giảm (0–100).
 */
const getPriceDropPercent = (item: Pick<WishlistItem, 'savedPrice' | 'priceDrop'>) => {
  if (item.savedPrice <= 0 || item.priceDrop <= 0) {
    return 0;
  }
  return Math.floor((item.priceDrop / item.savedPrice) * 100);
};

/**
 * Xác định giá gốc, phần trăm giảm giá và nhãn ưu đãi hiển thị trên thẻ wishlist.
 * Ưu tiên giảm giá thực tế so với lúc lưu; nếu không có thì hiển thị mức giảm từ catalog.
 *
 * @param options - Giá hiện tại, giá lúc lưu, mức giảm và giá niêm yết từ catalog.
 * @returns Bộ thông số hiển thị giảm giá cho `ProductCard`.
 */
export const resolveWishlistCardDiscount = (options: {
  currentPrice: number;
  savedPrice?: number;
  priceDrop?: number;
  catalogOriginalPrice?: number | null;
}): {
  originalPrice?: number;
  discountPercent?: number;
  badgeLabel?: string;
} => {
  const savedPrice = options.savedPrice ?? 0;
  const priceDrop = options.priceDrop ?? 0;
  if (savedPrice > options.currentPrice && priceDrop > 0) {
    const dropPercent = getPriceDropPercent({ savedPrice, priceDrop });
    return {
      originalPrice: savedPrice,
      discountPercent: dropPercent > 0 ? dropPercent : undefined,
      badgeLabel: 'Giảm so với lúc lưu',
    };
  }

  const catalogOriginal = options.catalogOriginalPrice ?? 0;
  if (catalogOriginal > options.currentPrice) {
    const percent = Math.round(((catalogOriginal - options.currentPrice) / catalogOriginal) * 100);
    return {
      originalPrice: catalogOriginal,
      discountPercent: percent > 0 ? percent : undefined,
      badgeLabel: undefined,
    };
  }

  return {};
};

/**
 * Tên sàn hiển thị đồng bộ với Kho quà từ mã nguồn bán.
 *
 * @param merchantSource - Mã sàn từ backend (vd. `SHOPEE`).
 * @returns Tên sàn hiển thị, hoặc `undefined`.
 */
export const formatMerchantName = (merchantSource: string | null): string | undefined => {
  if (!merchantSource) {
    return undefined;
  }
  const names: Record<string, string> = {
    SHOPEE: 'Shopee Mall',
    TIKTOK: 'TikTok Shop',
    TIKTOK_SHOP: 'TikTok Shop',
    LAZADA: 'Lazada Mall',
    TIKI: 'Tiki Trading',
  };
  return names[merchantSource.toUpperCase()] ?? merchantSource;
};

/**
 * Tạo chữ viết tắt 1–2 ký tự cho Avatar chủ sở hữu wishlist công khai.
 *
 * @param ownerName - Tên hiển thị chủ wishlist.
 * @returns Ký tự viết tắt viết hoa (ví dụ `"Minh Đỗ"` -> `"MĐ"`).
 */
export const extractOwnerInitials = (ownerName: string): string => {
  const parts = ownerName
    .trim()
    .split(/\s+/u)
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    return 'GM';
  }
  if (parts.length === 1) {
    return (parts[0] ?? 'GM').slice(0, 2).toUpperCase();
  }
  const first = parts[0]?.[0] ?? '';
  const last = parts.at(-1)?.[0] ?? '';
  return `${first}${last}`.toUpperCase() || 'GM';
};

/**
 * Kiểm tra đường dẫn affiliate có dùng giao thức HTTPS an toàn hay không.
 *
 * @param rawUrl - Đường dẫn affiliate từ API.
 * @returns `true` khi đường dẫn bắt đầu bằng `https://`.
 */
export const isSafeAffiliateUrl = (rawUrl: string | null | undefined): rawUrl is string =>
  typeof rawUrl === 'string' && /^https:\/\//iu.test(rawUrl.trim());
