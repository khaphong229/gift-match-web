/**
 * Hàm tiện ích dùng chung cho phân hệ Catalog & Daily Discovery (M03, M07, ADM04).
 */

import { ApiError } from '@/libs/AxiosClient';
import type {
  AffiliateStatsResponse,
  CatalogProductItem,
  DiscoveryCollectionSummary,
  DiscoveryHomeResponse,
} from '../types';

/** Sản phẩm thô từ backend: các trường rỗng/null có thể bị lược khỏi JSON. */
export type BackendCatalogProductItem = Pick<
  CatalogProductItem,
  'id' | 'name' | 'price' | 'status'
> &
  Partial<CatalogProductItem>;

/** Bộ sưu tập Discovery thô từ backend: các trường rỗng/null có thể bị lược khỏi JSON. */
export type BackendDiscoveryCollection = Pick<
  DiscoveryCollectionSummary,
  'id' | 'sectionType' | 'title' | 'sortOrder' | 'isActive'
> &
  Partial<Omit<DiscoveryCollectionSummary, 'items'>> & { items?: BackendCatalogProductItem[] };

/** Dữ liệu Discovery Home thô từ backend: các trường rỗng/null có thể bị lược khỏi JSON. */
export type BackendDiscoveryHomeResponse = {
  todaysMeaning?: Partial<Omit<DiscoveryHomeResponse['todaysMeaning'], 'featuredProducts'>> & {
    featuredProducts?: BackendCatalogProductItem[];
  };
  featuredDeals?: BackendCatalogProductItem[];
  dailyGiftIdeas?: BackendCatalogProductItem[];
  trendingProducts?: BackendCatalogProductItem[];
  under100kCollection?: BackendCatalogProductItem[];
  under500kCollection?: BackendCatalogProductItem[];
  collections?: BackendDiscoveryCollection[];
};

/** Thống kê Affiliate thô từ backend: các mảng rỗng có thể bị lược khỏi JSON. */
export type BackendAffiliateStatsResponse = Partial<
  Omit<AffiliateStatsResponse, 'topTrendingProducts'>
> & { topTrendingProducts?: BackendCatalogProductItem[] };

const ERROR_CODE_VI_MAP: Record<string, string> = {
  INVALID_PRODUCT_PRICE: 'Giá bán hoặc giá gốc phải là số nguyên dương hợp lệ.',
  MISSING_PRODUCT_MEANING: 'Thông điệp ý nghĩa món quà là trường bắt buộc (tối đa 300 ký tự).',
  INVALID_PRODUCT_URL: 'Đường dẫn sản phẩm và ảnh đại diện bắt buộc sử dụng giao thức https://.',
  DUPLICATE_SKU: 'Mã SKU hoặc đường dẫn sản phẩm đã tồn tại trong kho (kể cả bản đã xóa mềm).',
  INVALID_CSV_FORMAT:
    'Định dạng CSV chưa hợp lệ. Vui lòng kiểm tra cột bắt buộc và dữ liệu từng dòng.',
  FORBIDDEN_ADMIN_ONLY:
    'Tài khoản hiện tại không có quyền Quản trị viên (ADMIN) để thực hiện thao tác này.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng tài khoản Admin.',
  PRODUCT_NOT_FOUND: 'Không tìm thấy sản phẩm trong kho quà tặng.',
  WISHLIST_ITEM_ALREADY_EXISTS: 'Món quà này đã có sẵn trong Danh sách ước của bạn.',
};

/**
 * Kiểm tra đường dẫn URL có hợp lệ và sử dụng đúng giao thức https:// hay không.
 *
 * @param rawUrl - Chuỗi URL cần xác minh.
 * @returns `true` nếu URL dùng giao thức https:// an toàn.
 */
export const isSafeHttpsUrl = (rawUrl?: string | null): boolean => {
  if (!rawUrl || rawUrl.trim().length === 0) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Chuyển mã sàn thương mại điện tử thành tên hiển thị thân thiện.
 *
 * @param merchantSource - Mã sàn từ backend (SHOPEE, TIKTOK, LAZADA).
 * @returns Nhãn hiển thị trên giao diện.
 */
export const formatMerchantDisplayName = (merchantSource?: string | null): string => {
  const normalized = (merchantSource ?? '').trim().toUpperCase();
  if (normalized === 'SHOPEE') {
    return 'Shopee Mall';
  }
  if (normalized === 'TIKTOK') {
    return 'TikTok Shop';
  }
  if (normalized === 'LAZADA') {
    return 'Lazada Mall';
  }
  if (normalized === 'TIKI') {
    return 'Tiki Trading';
  }
  return normalized || 'Đối tác';
};

/**
 * Tính phần trăm giảm giá làm tròn giữa giá gốc và giá bán hiện tại.
 *
 * @param price - Giá bán hiện tại (VND).
 * @param originalPrice - Giá gốc trước giảm (VND).
 * @returns Phần trăm giảm giá hoặc undefined nếu không giảm.
 */
export const computeDiscountPercent = (
  price: number,
  originalPrice?: number | null,
): number | undefined => {
  if (typeof originalPrice !== 'number' || originalPrice <= price || price <= 0) {
    return undefined;
  }
  const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
  return pct > 0 ? pct : undefined;
};

/**
 * Điền giá trị mặc định cho các trường sản phẩm bị backend lược bỏ khi rỗng hoặc null.
 *
 * @param raw - Sản phẩm thô từ backend.
 * @returns Sản phẩm đầy đủ trường, mảng rỗng thay cho danh sách bị thiếu.
 */
export const normalizeCatalogProduct = (raw: BackendCatalogProductItem): CatalogProductItem => ({
  ...raw,
  sku: raw.sku ?? '',
  slug: raw.slug ?? '',
  description: raw.description ?? null,
  originalPrice: raw.originalPrice ?? null,
  thumbnailUrl: raw.thumbnailUrl ?? '',
  images: raw.images ?? [],
  affiliateUrl: raw.affiliateUrl ?? '',
  merchantSource: raw.merchantSource ?? '',
  externalItemId: raw.externalItemId ?? null,
  customMeaningText: raw.customMeaningText ?? '',
  rating: raw.rating ?? 0,
  reviewCount: raw.reviewCount ?? 0,
  clickCount: raw.clickCount ?? 0,
  tagSlugs: raw.tagSlugs ?? [],
  meaningSlugs: raw.meaningSlugs ?? [],
  tags: raw.tags ?? [],
  meanings: raw.meanings ?? [],
});

const normalizeProducts = (items?: BackendCatalogProductItem[]): CatalogProductItem[] =>
  (items ?? []).map((item) => normalizeCatalogProduct(item));

/**
 * Điền giá trị mặc định cho các trường bộ sưu tập Discovery bị backend lược bỏ khi rỗng hoặc null.
 *
 * @param raw - Bộ sưu tập thô từ backend.
 * @returns Bộ sưu tập đầy đủ trường, mảng rỗng thay cho danh sách bị thiếu.
 */
export const normalizeDiscoveryCollection = (
  raw: BackendDiscoveryCollection,
): DiscoveryCollectionSummary => ({
  ...raw,
  subtitle: raw.subtitle ?? null,
  meaningId: raw.meaningId ?? null,
  meaningSlug: raw.meaningSlug ?? null,
  meaningName: raw.meaningName ?? null,
  maxPriceFilter: raw.maxPriceFilter ?? null,
  displayDate: raw.displayDate ?? null,
  productIds: raw.productIds ?? [],
  items: normalizeProducts(raw.items),
});

/**
 * Điền giá trị mặc định cho các trường Discovery Home bị backend lược bỏ khi rỗng hoặc null.
 *
 * @param raw - Dữ liệu Discovery Home thô từ backend.
 * @returns Dữ liệu Discovery Home đầy đủ trường, mảng rỗng thay cho trường bị thiếu.
 */
export const normalizeDiscoveryHome = (
  raw: BackendDiscoveryHomeResponse,
): DiscoveryHomeResponse => ({
  todaysMeaning: {
    slug: raw.todaysMeaning?.slug ?? '',
    title: raw.todaysMeaning?.title ?? '',
    description: raw.todaysMeaning?.description ?? '',
    quote: raw.todaysMeaning?.quote ?? '',
    featuredProducts: normalizeProducts(raw.todaysMeaning?.featuredProducts),
  },
  featuredDeals: normalizeProducts(raw.featuredDeals),
  dailyGiftIdeas: normalizeProducts(raw.dailyGiftIdeas),
  trendingProducts: normalizeProducts(raw.trendingProducts),
  under100kCollection: normalizeProducts(raw.under100kCollection),
  under500kCollection: normalizeProducts(raw.under500kCollection),
  collections: (raw.collections ?? []).map((col) => normalizeDiscoveryCollection(col)),
});

/**
 * Điền giá trị mặc định cho các trường thống kê Affiliate bị backend lược bỏ khi rỗng.
 *
 * @param raw - Thống kê Affiliate thô từ backend.
 * @returns Thống kê đầy đủ trường, mảng rỗng và số 0 thay cho trường bị thiếu.
 */
export const normalizeAffiliateStats = (
  raw: BackendAffiliateStatsResponse,
): AffiliateStatsResponse => ({
  totalProducts: raw.totalProducts ?? 0,
  activeProducts: raw.activeProducts ?? 0,
  totalClicks: raw.totalClicks ?? 0,
  clicksLast7Days: raw.clicksLast7Days ?? 0,
  byMerchant: raw.byMerchant ?? [],
  bySourceScreen: raw.bySourceScreen ?? [],
  topTrendingProducts: normalizeProducts(raw.topTrendingProducts),
});

/**
 * Chuẩn hóa lỗi API từ Backend sang thông điệp tiếng Việt rõ ràng kèm mã errorCode.
 *
 * @param error - Đối tượng lỗi bắt được từ Axios / Thunk.
 * @param fallback - Thông điệp dự phòng khi không xác định nguyên nhân.
 * @returns Thông điệp hiển thị và mã errorCode nếu có.
 */
export const resolveCatalogErrorMessage = (
  error: unknown,
  fallback: string,
): { message: string; code?: string } => {
  if (error instanceof ApiError) {
    const mappedMessage = error.code ? ERROR_CODE_VI_MAP[error.code] : undefined;
    const message = error.message.trim().length > 0 ? error.message : (mappedMessage ?? fallback);
    return {
      message:
        mappedMessage && error.message.startsWith('Request failed') ? mappedMessage : message,
      code: error.code,
    };
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return { message: error.message };
  }
  return { message: fallback };
};

/**
 * Tạo nội dung CSV mẫu hợp lệ có SKU không trùng để kiểm thử tính năng Import CSV 2 bước.
 *
 * @param batchSuffix - Hậu tố phân biệt giữa các lần nạp mẫu.
 * @returns Chuỗi CSV đạt chuẩn SVC-2.
 */
export const buildSampleImportCsv = (batchSuffix: string): string =>
  [
    'sku,name,price,originalPrice,thumbnailUrl,affiliateUrl,merchantSource,customMeaningText,tagSlugs,meaningSlugs',
    `GM-CSV-${batchSuffix}-A,Set dầu gió ông già Sianpure Thái Lan làm quà tặng,99000,120000,https://cf.shopee.vn/file/vn-11134207-7ra0g-m9phquc8xli2a7,https://shopee.vn/product/13560045/41900708696,SHOPEE,Món quà thay lời quan tâm chân thành chúc người thân dồi dào sức khỏe,cham-soc-suc-khoe|me,suc-khoe|biet-on`,
    `GM-CSV-${batchSuffix}-B,Mô hình Godzilla 2024 có đèn LED điều khiển làm quà tặng,1999000,2190000,https://cf.shopee.vn/file/vn-11134207-7r98o-lwbfpkkr80yj85,https://shopee.vn/product/89965307/29002244380,SHOPEE,Món quà vui nhộn mang theo tiếng cười và khơi dậy trí tưởng tượng,tre-em|sinh-nhat,chuc-mung|yeu-thuong`,
  ].join('\n');
