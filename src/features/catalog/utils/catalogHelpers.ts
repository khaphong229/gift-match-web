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
  DUPLICATE_TAG_SLUG: 'Tag phân loại này (hoặc slug tương ứng) đã tồn tại trong hệ thống.',
  DUPLICATE_MEANING_SLUG: 'Ý nghĩa món quà này (hoặc slug tương ứng) đã tồn tại trong hệ thống.',
  INVALID_CSV_FORMAT:
    'Định dạng CSV chưa hợp lệ. Vui lòng kiểm tra cột bắt buộc và dữ liệu từng dòng.',
  FORBIDDEN_ADMIN_ONLY:
    'Tài khoản hiện tại không có quyền Quản trị viên (ADMIN) để thực hiện thao tác này.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng tài khoản Admin.',
  PRODUCT_NOT_FOUND: 'Không tìm thấy sản phẩm trong kho quà tặng.',
  WISHLIST_ITEM_ALREADY_EXISTS: 'Món quà này đã có sẵn trong Danh sách ước của bạn.',
};

const SHOPEE_LEGACY_CDN_PATTERN = /^https?:\/\/cf\.shopee\.vn\/file\/(.+)$/iu;
const MARKETPLACE_HTTP_IMAGE_PATTERN =
  /^http:\/\/((?:[^/]+\.)?(?:susercontent\.com|slatic\.net|lazcdn\.com|lazada\.com\.my|tikicdn\.com|shopee\.vn|lazada\.vn|hstatic\.net|dktcdn\.net|shopify\.com)\/.+)$/iu;
const SHOPEE_LEGACY_PRODUCT_URL_PATTERN =
  /^https?:\/\/(?:www\.)?shopee\.vn\/product\/(\d+)\/(\d+)\/?(\?.*)?$/iu;
const LAZADA_LEGACY_PRODUCT_URL_PATTERN =
  /^https?:\/\/(?:www\.)?lazada\.vn\/products\/pdp-i(\d+)\.html(\?.*)?$/iu;
const TIKTOK_PRODUCT_URL_PATTERN =
  /^https?:\/\/(?:www\.|shop\.)?tiktok\.com\/(?:view\/product|vn\/pdp\/[^/]+)\/(\d{10,25})\/?(\?.*)?$/iu;
const ANDROID_UA_PATTERN = /Android/iu;
const IOS_UA_PATTERN = /iPhone|iPad|iPod/iu;

const VALIDATION_FIELD_VI_MAP: Record<string, string> = {
  sku: 'Mã SKU',
  name: 'Tên',
  price: 'Giá bán',
  originalPrice: 'Giá gốc',
  affiliateUrl: 'Đường dẫn mua hàng (Affiliate URL)',
  thumbnailUrl: 'Ảnh đại diện',
  customMeaningText: 'Thông điệp ý nghĩa món quà',
  description: 'Mô tả',
  category: 'Nhóm phân loại',
  defaultQuote: 'Câu chúc mẫu',
  slug: 'Đường dẫn (slug)',
  merchantSource: 'Sàn TMĐT',
  status: 'Trạng thái',
};

const toUrlSlug = (text?: string | null): string => {
  const normalized = (text ?? '')
    .replaceAll('đ', 'd')
    .replaceAll('Đ', 'd')
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/gu, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '')
    .slice(0, 80);
  return normalized || 'san-pham-giftmatch';
};

/**
 * Chuẩn hóa URL ảnh sản phẩm TMĐT: đổi host Shopee CDN cũ `cf.shopee.vn/file/...` sang `down-vn.img.susercontent.com/file/...`
 * và nâng cấp `http://` sang `https://` cho các CDN TMĐT quen thuộc.
 *
 * @param rawUrl - Đường dẫn ảnh gốc.
 * @returns Đường dẫn ảnh đã chuẩn hóa hoặc chuỗi rỗng.
 */
export const normalizeProductImageSrc = (rawUrl?: string | null): string => {
  const trimmed = rawUrl?.trim() ?? '';
  if (trimmed.length === 0) {
    return '';
  }
  const shopeeMatch = SHOPEE_LEGACY_CDN_PATTERN.exec(trimmed);
  if (shopeeMatch?.[1]) {
    return `https://down-vn.img.susercontent.com/file/${shopeeMatch[1]}`;
  }
  const httpMarketplaceMatch = MARKETPLACE_HTTP_IMAGE_PATTERN.exec(trimmed);
  if (httpMarketplaceMatch?.[1]) {
    return `https://${httpMarketplaceMatch[1]}`;
  }
  return trimmed;
};

const buildMarketplaceSearchFallbackUrl = (
  merchantName?: string | null,
  productTitle?: string | null,
): string => {
  const keyword = encodeURIComponent((productTitle ?? '').trim() || 'qua tang');
  const merchant = (merchantName ?? '').trim().toUpperCase();
  if (merchant.includes('TIKTOK')) {
    return `https://www.tiktok.com/search?q=${keyword}`;
  }
  if (merchant.includes('LAZADA')) {
    return `https://www.lazada.vn/catalog/?q=${keyword}`;
  }
  if (merchant.includes('TIKI')) {
    return `https://tiki.vn/search?q=${keyword}`;
  }
  return `https://shopee.vn/search?keyword=${keyword}`;
};

/**
 * Kiểm tra xem URL có phải chỉ trỏ về trang chủ sàn (không có đường dẫn sản phẩm hay query tìm kiếm) hay không.
 *
 * @param rawUrl - Chuỗi URL cần kiểm tra.
 * @returns `true` nếu là đường dẫn trang chủ trống.
 */
export const isBareMarketplaceHomepageUrl = (rawUrl?: string | null): boolean => {
  const trimmed = rawUrl?.trim() ?? '';
  if (trimmed.length === 0) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    const normalizedPath = parsed.pathname.replaceAll(/\/+$/gu, '');
    return normalizedPath.length === 0 && parsed.search.length === 0;
  } catch {
    return true;
  }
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
 * Chuẩn hóa URL mua hàng sản phẩm sang định dạng PDP chuẩn của Shopee/Lazada và
 * tránh mở trang chủ trống của sàn bằng liên kết tìm kiếm theo đúng tên sản phẩm.
 *
 * @param options - URL affiliate gốc, tên sàn TMĐT và tên sản phẩm.
 * @returns URL https:// an toàn trỏ thẳng tới sản phẩm hoặc kết quả sản phẩm trên sàn.
 */
export const resolveMarketplaceProductUrl = (options: {
  affiliateUrl?: string | null;
  merchantName?: string | null;
  productTitle?: string | null;
}): string => {
  const trimmed = options.affiliateUrl?.trim() ?? '';
  if (!isSafeHttpsUrl(trimmed) || isBareMarketplaceHomepageUrl(trimmed)) {
    return buildMarketplaceSearchFallbackUrl(options.merchantName, options.productTitle);
  }

  const safeSlug = toUrlSlug(options.productTitle);
  const shopeeMatch = SHOPEE_LEGACY_PRODUCT_URL_PATTERN.exec(trimmed);
  if (shopeeMatch?.[1] && shopeeMatch[2]) {
    return `https://shopee.vn/${safeSlug}-i.${shopeeMatch[1]}.${shopeeMatch[2]}${shopeeMatch[3] ?? ''}`;
  }

  const lazadaMatch = LAZADA_LEGACY_PRODUCT_URL_PATTERN.exec(trimmed);
  if (lazadaMatch?.[1]) {
    return `https://www.lazada.vn/products/${safeSlug}-i${lazadaMatch[1]}.html${lazadaMatch[2] ?? ''}`;
  }

  const tiktokMatch = TIKTOK_PRODUCT_URL_PATTERN.exec(trimmed);
  if (tiktokMatch?.[1]) {
    const [, productId] = tiktokMatch;
    try {
      const parsed = new URL(trimmed);
      parsed.protocol = 'https:';
      parsed.hostname = 'shop.tiktok.com';
      parsed.pathname = `/view/product/${productId}`;
      if (!parsed.searchParams.get('region')) {
        parsed.searchParams.set('region', 'VN');
      }
      if (!parsed.searchParams.get('locale')) {
        parsed.searchParams.set('locale', 'vi-VN');
      }
      return parsed.toString();
    } catch {
      return `https://shop.tiktok.com/view/product/${productId}?region=VN&locale=vi-VN`;
    }
  }

  return trimmed;
};

/**
 * Tạo đường dẫn deep link mở thẳng trang chi tiết sản phẩm (`ec/pdp`) trong ứng dụng TikTok trên điện thoại.
 *
 * @param options - URL sản phẩm HTTPS chuẩn và chuỗi User-Agent của trình duyệt hiện tại.
 * @returns Deep link (`intent://` trên Android, `snssdk1180://` trên iOS) hoặc `null` nếu không phải mobile TikTok.
 */
export const buildTikTokMobileDeepLink = (options: {
  targetUrl: string;
  userAgent: string;
}): { deepLinkUrl: string; platform: 'android' | 'ios' } | null => {
  const match = TIKTOK_PRODUCT_URL_PATTERN.exec(options.targetUrl.trim());
  const productId = match?.[1];
  if (!productId) {
    return null;
  }

  const isAndroid = ANDROID_UA_PATTERN.test(options.userAgent);
  const isIos = !isAndroid && IOS_UA_PATTERN.test(options.userAgent);
  if (!isAndroid && !isIos) {
    return null;
  }

  const requestParams = encodeURIComponent(
    JSON.stringify({ product_id: [productId], region: 'VN' }),
  );
  const ecPdpQuery = `gd_label=click_wap_pdp&needlaunchlog=1&page_name=reflow_pdp&refer=web&requestParams=${requestParams}`;

  if (isAndroid) {
    const fallbackEncoded = encodeURIComponent(options.targetUrl);
    return {
      platform: 'android',
      deepLinkUrl: `intent://ec/pdp?${ecPdpQuery}#Intent;scheme=snssdk1180;package=com.ss.android.ugc.trill;S.browser_fallback_url=${fallbackEncoded};end`,
    };
  }

  return {
    platform: 'ios',
    deepLinkUrl: `snssdk1180://ec/pdp?${ecPdpQuery}`,
  };
};

/**
 * Mở liên kết mua hàng sang sàn TMĐT, tự động kích hoạt deep link `ec/pdp` cho TikTok Shop trên điện thoại.
 *
 * @param options - URL mua hàng đích và chuỗi User-Agent tùy chọn để kiểm thử.
 * @returns Không trả về giá trị.
 */
export const openMarketplaceProductUrl = (options: {
  targetUrl: string;
  userAgent?: string;
}): void => {
  if (typeof window === 'undefined') {
    return;
  }

  const ua = options.userAgent ?? window.navigator.userAgent;
  const mobileDeepLink = buildTikTokMobileDeepLink({
    targetUrl: options.targetUrl,
    userAgent: ua,
  });

  if (mobileDeepLink?.platform === 'android') {
    window.location.assign(mobileDeepLink.deepLinkUrl);
    return;
  }

  if (mobileDeepLink?.platform === 'ios') {
    window.location.assign(mobileDeepLink.deepLinkUrl);
    window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        window.location.assign(options.targetUrl);
      }
    }, 1400);
    return;
  }

  window.open(options.targetUrl, '_blank', 'noopener,noreferrer');
};

const translateValidationDetail = (detail: string): string => {
  const trimmed = detail.trim();
  if (trimmed.length === 0) {
    return '';
  }
  // Nếu backend đã trả sẵn thông điệp tiếng Việt có dấu thì giữ nguyên
  if (/[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/iu.test(trimmed)) {
    return trimmed;
  }
  const match = /^([a-zA-Z0-9_]+)\s+(.+)$/u.exec(trimmed);
  if (!match?.[1] || !match[2]) {
    return trimmed;
  }
  const fieldLabel = VALIDATION_FIELD_VI_MAP[match[1]] ?? match[1];
  const ruleText = match[2].toLowerCase();
  if (ruleText.includes('should not be empty')) {
    return `${fieldLabel} không được để trống.`;
  }
  if (ruleText.includes('must be a number')) {
    return `${fieldLabel} phải là số hợp lệ.`;
  }
  if (ruleText.includes('shorter than or equal to')) {
    return `${fieldLabel} vượt quá độ dài tối đa cho phép.`;
  }
  if (ruleText.includes('must be a string')) {
    return `${fieldLabel} phải là chuỗi ký tự hợp lệ.`;
  }
  return `${fieldLabel}: ${match[2]}`;
};

const extractValidationDetails = (details: unknown): string[] => {
  if (Array.isArray(details)) {
    return details
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => translateValidationDetail(item));
  }
  if (typeof details === 'object' && details !== null && 'details' in details) {
    return extractValidationDetails((details as { details?: unknown }).details);
  }
  return [];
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
  if (normalized === 'WEBSITE') {
    return 'Website Chính hãng';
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
export const normalizeCatalogProduct = (raw: BackendCatalogProductItem): CatalogProductItem => {
  const thumbnailUrl = normalizeProductImageSrc(raw.thumbnailUrl);
  const images = (raw.images ?? [])
    .map((img) => normalizeProductImageSrc(img))
    .filter((img) => img.length > 0);
  const fallbackImages = thumbnailUrl ? [thumbnailUrl] : [];
  return {
    ...raw,
    sku: raw.sku ?? '',
    slug: raw.slug ?? '',
    description: raw.description ?? null,
    originalPrice: raw.originalPrice ?? null,
    thumbnailUrl,
    images: images.length > 0 ? images : fallbackImages,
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
  };
};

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
  ...(raw.period ? { period: raw.period } : {}),
  ...(raw.periodClicks === undefined ? {} : { periodClicks: raw.periodClicks }),
  ...(raw.trackedClicksTotal === undefined ? {} : { trackedClicksTotal: raw.trackedClicksTotal }),
  byMerchant: raw.byMerchant ?? [],
  bySourceScreen: raw.bySourceScreen ?? [],
  ...(Array.isArray(raw.dailyClicks) ? { dailyClicks: raw.dailyClicks } : {}),
  ...(Array.isArray(raw.topProductTracking) ? { topProductTracking: raw.topProductTracking } : {}),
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
    const validationDetails = extractValidationDetails(error.details);
    if (validationDetails.length > 0) {
      return {
        message: validationDetails.slice(0, 3).join(' '),
        code: error.code,
      };
    }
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
