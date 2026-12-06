import type { WishlistItem } from '../types';

/**
 * Phần trăm giảm giá so với lúc lưu, làm tròn xuống; 0 khi giá không giảm.
 *
 * @param item - Món quà trong wishlist.
 * @returns Phần trăm giảm (0–100).
 */
export const getPriceDropPercent = (item: Pick<WishlistItem, 'savedPrice' | 'priceDrop'>) => {
  if (item.savedPrice <= 0 || item.priceDrop <= 0) {
    return 0;
  }
  return Math.floor((item.priceDrop / item.savedPrice) * 100);
};

/**
 * Tên sàn hiển thị từ mã nguồn bán.
 *
 * @param merchantSource - Mã sàn từ backend (vd. `SHOPEE`).
 * @returns Tên sàn để hiển thị, hoặc `undefined`.
 */
export const formatMerchantName = (merchantSource: string | null): string | undefined => {
  if (!merchantSource) {
    return undefined;
  }
  const names: Record<string, string> = {
    SHOPEE: 'Shopee',
    TIKTOK: 'TikTok Shop',
    LAZADA: 'Lazada',
  };
  return names[merchantSource.toUpperCase()] ?? merchantSource;
};
