/**
 * Kiểu dữ liệu feature Wishlist (M08): danh sách món quà người dùng muốn được tặng
 * và link chia sẻ công khai `/w/{token}`.
 */

/** Nguồn của giá hiện tại: catalog trực tiếp hoặc bản chụp khi catalog tạm tắt. */
type WishlistPriceSource = 'LIVE_CATALOG' | 'SNAPSHOT_FALLBACK';

type EnrichedCatalogFields = {
  originalPrice?: number | null;
  rating?: number | null;
  meaningQuote?: string | null;
};

export type WishlistItem = {
  id: number;
  productId: number;
  productName: string;
  thumbnailUrl: string | null;
  affiliateUrl: string | null;
  merchantSource: string | null;
  savedPrice: number;
  currentPrice: number;
  priceDrop: number;
  priceSource: WishlistPriceSource;
  createdAt: string;
} & EnrichedCatalogFields;

export type WishlistShareStatus = {
  isActive: boolean;
  shareToken: string | null;
  shareUrl: string | null;
  publicTitle: string | null;
  viewCount: number;
};

export type MyWishlist = {
  items: WishlistItem[];
  share: WishlistShareStatus;
};

type PublicWishlistItem = {
  productId: number;
  productName: string;
  thumbnailUrl: string | null;
  affiliateUrl: string | null;
  merchantSource: string | null;
  currentPrice: number;
  priceSource: WishlistPriceSource;
} & EnrichedCatalogFields;

export type PublicWishlist = {
  ownerName: string;
  publicTitle: string | null;
  items: PublicWishlistItem[];
};
