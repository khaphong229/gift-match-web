/**
 * Khai báo kiểu dữ liệu cho phân hệ Catalog & Daily Discovery (M03, M07, ADM04).
 *
 * Khớp 1:1 với hợp đồng DTO của SVC-2 (catalog-service) và tích hợp chéo SVC-1 (Wishlists/Recipients).
 */

export type ProductStatus = 'ACTIVE' | 'HIDDEN' | 'OUT_OF_STOCK';

export type ProductSortOption = 'popular' | 'price_asc' | 'price_desc' | 'rating' | 'newest';

export type MerchantSource = 'SHOPEE' | 'TIKTOK' | 'LAZADA' | 'TIKI';

export type CatalogTagSummary = {
  id: number;
  name: string;
  slug: string;
  category: string;
  isActive?: boolean;
};

export type CatalogMeaningSummary = {
  id: number;
  name: string;
  slug: string;
  description: string;
  defaultQuote: string | null;
  isActive?: boolean;
};

export type CatalogProductItem = {
  id: number;
  sku: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  originalPrice: number | null;
  thumbnailUrl: string;
  images: string[];
  affiliateUrl: string;
  merchantSource: string;
  externalItemId: string | null;
  customMeaningText: string;
  rating: number;
  reviewCount: number;
  clickCount: number;
  status: ProductStatus;
  tagSlugs: string[];
  meaningSlugs: string[];
  tags: CatalogTagSummary[];
  meanings: CatalogMeaningSummary[];
  createdAt?: string;
  updatedAt?: string;
};

export type CatalogFilterParams = {
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  tag?: string;
  recipient?: string;
  ageGroup?: string;
  occasion?: string;
  productType?: string;
  location?: string;
  meaning?: string;
  merchantSource?: string;
  sort?: ProductSortOption;
  limit?: number;
};

export type AffiliateClickResult = {
  productId: number;
  sku: string;
  clickCount: number;
  redirectUrl: string;
  sourceScreen: string;
  clickedAt: string;
};

type DiscoveryTodaysMeaningSummary = {
  slug: string;
  title: string;
  description: string;
  quote: string;
  featuredProducts: CatalogProductItem[];
};

export type DiscoveryCollectionSummary = {
  id: number;
  sectionType: string;
  title: string;
  subtitle: string | null;
  meaningId: number | null;
  meaningSlug: string | null;
  meaningName: string | null;
  maxPriceFilter: number | null;
  displayDate: string | null;
  sortOrder: number;
  isActive: boolean;
  productIds: number[];
  items: CatalogProductItem[];
};

export type DiscoveryHomeResponse = {
  todaysMeaning: DiscoveryTodaysMeaningSummary;
  featuredDeals: CatalogProductItem[];
  dailyGiftIdeas: CatalogProductItem[];
  trendingProducts: CatalogProductItem[];
  under100kCollection: CatalogProductItem[];
  under500kCollection: CatalogProductItem[];
  collections: DiscoveryCollectionSummary[];
};

export type AffiliateStatsPeriod = '7d' | '30d' | 'month';

type AffiliateMerchantStat = {
  merchantSource: string;
  productCount: number;
  totalClicks: number;
};

type AffiliateSourceScreenStat = {
  sourceScreen: string;
  totalClicks: number;
};

export type AffiliateDailyClickStat = {
  date: string;
  totalClicks: number;
};

export type AffiliateProductTrackingStat = {
  productId: number;
  trackedClicks: number;
  matchingClicks: number;
};

export type AffiliateStatsResponse = {
  totalProducts: number;
  activeProducts: number;
  totalClicks: number;
  clicksLast7Days: number;
  period?: AffiliateStatsPeriod;
  periodClicks?: number;
  trackedClicksTotal?: number;
  byMerchant: AffiliateMerchantStat[];
  bySourceScreen: AffiliateSourceScreenStat[];
  dailyClicks?: AffiliateDailyClickStat[];
  topProductTracking?: AffiliateProductTrackingStat[];
  topTrendingProducts: CatalogProductItem[];
};

export type CreateProductPayload = {
  sku: string;
  name: string;
  price: number;
  originalPrice?: number;
  thumbnailUrl?: string;
  affiliateUrl: string;
  merchantSource?: string;
  customMeaningText: string;
  description?: string;
  tagSlugs?: string[];
  meaningSlugs?: string[];
};

export type UpdateProductPayload = {
  name?: string;
  price?: number;
  originalPrice?: number;
  thumbnailUrl?: string;
  affiliateUrl?: string;
  merchantSource?: string;
  customMeaningText?: string;
  description?: string;
  tagSlugs?: string[];
  meaningSlugs?: string[];
  status?: ProductStatus;
};

type CsvPreviewItem = {
  sku: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number;
  thumbnailUrl: string;
  affiliateUrl: string;
  merchantSource: string;
  customMeaningText: string;
  tagSlugs: string[];
  meaningSlugs: string[];
};

export type CsvImportResponse = {
  valid: boolean;
  dryRun: boolean;
  previewCount?: number;
  importedCount?: number;
  items: (CsvPreviewItem | CatalogProductItem)[];
};

export type CreateTagPayload = {
  name: string;
  slug?: string;
  category: string;
  isActive?: boolean;
};

export type UpdateTagPayload = Partial<CreateTagPayload>;

export type CreateMeaningPayload = {
  name: string;
  slug?: string;
  description: string;
  defaultQuote?: string;
  isActive?: boolean;
};

export type UpdateMeaningPayload = Partial<CreateMeaningPayload>;

export type CreateCollectionPayload = {
  sectionType: string;
  title: string;
  subtitle?: string;
  meaningId?: number;
  maxPriceFilter?: number;
  displayDate?: string;
  sortOrder?: number;
  isActive?: boolean;
  productIds?: number[];
};

export type UpdateCollectionPayload = {
  sectionType?: string;
  title?: string;
  subtitle?: string | null;
  meaningId?: number | null;
  maxPriceFilter?: number | null;
  displayDate?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  productIds?: number[];
};

export type AffiliateSyncPayload = {
  merchantSource: MerchantSource;
  feedUrl?: string;
  dryRun?: boolean;
};

export type AffiliateSyncResponse = {
  valid: boolean;
  dryRun: boolean;
  merchantSource: MerchantSource;
  sourceMode: 'INLINE_ITEMS' | 'REMOTE_FEED' | 'PARTNER_ADAPTER';
  createdCount: number;
  updatedCount: number;
};

export type WishlistRecipientOption = {
  id: number;
  name: string;
  relationship: string;
};

type CatalogAsyncStatus = 'idle' | 'loading' | 'failed';

export type CatalogState = {
  products: CatalogProductItem[];
  selectedProduct: CatalogProductItem | null;
  relatedProducts: CatalogProductItem[];
  tags: CatalogTagSummary[];
  meanings: CatalogMeaningSummary[];
  discoveryHome: DiscoveryHomeResponse | null;
  wishedProductIds: number[];
  recipients: WishlistRecipientOption[];
  filters: CatalogFilterParams;
  status: CatalogAsyncStatus;
  detailStatus: CatalogAsyncStatus;
  discoveryStatus: CatalogAsyncStatus;
  errorMessage: string | null;
  errorCode: string | null;
};
