/**
 * API Service tập trung cho phân hệ Catalog & Daily Discovery (M03, M07, ADM04).
 *
 * Giao tiếp qua API Gateway (/api/v1/*) tới:
 * - SVC-2 (catalog-service): Public Catalog, Discovery Home, Admin CRUD, CSV Import, Affiliate Stats.
 * - SVC-1 (user-service): Danh sách Người nhận (M02) & Wishlist (M08).
 * - SVC-3 (matching-service): Đồng bộ sản phẩm đã lưu theo người nhận.
 */

import { ApiError, axiosClient } from '@/libs/AxiosClient';
import type {
  AffiliateClickResult,
  AffiliateStatsPeriod,
  AffiliateStatsResponse,
  AffiliateSyncPayload,
  AffiliateSyncResponse,
  CatalogFilterParams,
  CatalogMeaningSummary,
  CatalogProductItem,
  CatalogTagSummary,
  CreateCollectionPayload,
  CreateMeaningPayload,
  CreateProductPayload,
  CreateTagPayload,
  CsvImportResponse,
  DiscoveryCollectionSummary,
  DiscoveryHomeResponse,
  ProductStatus,
  UpdateCollectionPayload,
  UpdateMeaningPayload,
  UpdateProductPayload,
  UpdateTagPayload,
  WishlistRecipientOption,
} from '../types';
import type {
  BackendAffiliateStatsResponse,
  BackendCatalogProductItem,
  BackendDiscoveryCollection,
  BackendDiscoveryHomeResponse,
} from '../utils/catalogHelpers';
import {
  normalizeAffiliateStats,
  normalizeCatalogProduct,
  normalizeDiscoveryCollection,
  normalizeDiscoveryHome,
} from '../utils/catalogHelpers';

type BackendWishlistListResponse = {
  userId?: number;
  items?: { productId?: number }[];
};

type BackendRecipientItem = {
  id: number;
  name: string;
  relationship: string;
};

const CATALOG_MAX_LIST_LIMIT = 100;
const CATALOG_ADMIN_MAX_LIST_LIMIT = 2000;

const clampCatalogLimit = (limit: number): number =>
  Math.min(CATALOG_MAX_LIST_LIMIT, Math.max(1, Math.trunc(limit)));

const clampAdminCatalogLimit = (limit: number): number =>
  Math.min(CATALOG_ADMIN_MAX_LIST_LIMIT, Math.max(1, Math.trunc(limit)));

const sanitizeUpdateProductPayload = (payload: UpdateProductPayload): UpdateProductPayload => ({
  ...(payload.name === undefined ? {} : { name: payload.name }),
  ...(payload.price === undefined ? {} : { price: payload.price }),
  ...(payload.originalPrice === undefined ? {} : { originalPrice: payload.originalPrice }),
  ...(payload.thumbnailUrl === undefined ? {} : { thumbnailUrl: payload.thumbnailUrl }),
  ...(payload.affiliateUrl === undefined ? {} : { affiliateUrl: payload.affiliateUrl }),
  ...(payload.merchantSource === undefined ? {} : { merchantSource: payload.merchantSource }),
  ...(payload.customMeaningText === undefined
    ? {}
    : { customMeaningText: payload.customMeaningText }),
  ...(payload.description === undefined ? {} : { description: payload.description }),
  ...(payload.tagSlugs === undefined ? {} : { tagSlugs: payload.tagSlugs }),
  ...(payload.meaningSlugs === undefined ? {} : { meaningSlugs: payload.meaningSlugs }),
  ...(payload.status === undefined ? {} : { status: payload.status }),
});

const addTextParam = (
  query: Record<string, string | number>,
  key: string,
  value?: string,
  uppercase = false,
) => {
  const trimmed = value?.trim();
  if (trimmed) {
    query[key] = uppercase ? trimmed.toUpperCase() : trimmed;
  }
};

const buildProductListQuery = (params?: CatalogFilterParams): Record<string, string | number> => {
  const query: Record<string, string | number> = {};
  if (!params) {
    return query;
  }
  addTextParam(query, 'q', params.q);
  addTextParam(query, 'tag', params.tag);
  addTextParam(query, 'recipient', params.recipient);
  addTextParam(query, 'ageGroup', params.ageGroup);
  addTextParam(query, 'occasion', params.occasion);
  addTextParam(query, 'productType', params.productType);
  addTextParam(query, 'location', params.location);
  addTextParam(query, 'meaning', params.meaning);
  addTextParam(query, 'merchantSource', params.merchantSource, true);
  if (typeof params.minPrice === 'number' && params.minPrice >= 0) {
    query.minPrice = params.minPrice;
  }
  if (typeof params.maxPrice === 'number' && params.maxPrice > 0) {
    query.maxPrice = params.maxPrice;
  }
  if (params.sort) {
    query.sort = params.sort;
  }
  if (typeof params.limit === 'number' && params.limit > 0) {
    query.limit = clampCatalogLimit(params.limit);
  }
  return query;
};

/**
 * Tập hợp các hàm gọi API của phân hệ Catalog, Discovery và Admin Portal.
 */
export const catalogApi = {
  /**
   * Lấy danh sách sản phẩm công khai có lọc đa chiều từ SVC-2.
   *
   * @param params - Bộ lọc từ khóa, giá, tag, ý nghĩa, sàn và sắp xếp.
   * @returns Danh sách sản phẩm đang hoạt động.
   */
  async listProducts(params?: CatalogFilterParams): Promise<CatalogProductItem[]> {
    const query = buildProductListQuery(params);
    const response = await axiosClient.get<BackendCatalogProductItem[]>('/products', {
      params: query,
    });
    return Array.isArray(response.data)
      ? response.data.map((item) => normalizeCatalogProduct(item))
      : [];
  },

  /**
   * Lấy chi tiết 1 sản phẩm theo ID (hỗ trợ cả ACTIVE và OUT_OF_STOCK).
   *
   * @param id - Mã định danh sản phẩm.
   * @returns Thông tin chi tiết sản phẩm.
   */
  async getProductById(id: number): Promise<CatalogProductItem> {
    const response = await axiosClient.get<BackendCatalogProductItem>(`/products/${id}`);
    return normalizeCatalogProduct(response.data);
  },

  /**
   * Lấy danh sách Tag đang hoạt động để lọc sản phẩm.
   *
   * @returns Danh sách Tag công khai.
   */
  async listTags(): Promise<CatalogTagSummary[]> {
    const response = await axiosClient.get<CatalogTagSummary[]>('/products/tags');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Lấy danh sách Ý nghĩa món quà đang hoạt động.
   *
   * @returns Danh sách Ý nghĩa công khai.
   */
  async listMeanings(): Promise<CatalogMeaningSummary[]> {
    const response = await axiosClient.get<CatalogMeaningSummary[]>('/products/meanings');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Ghi nhận lượt click mở liên kết Affiliate và nhận URL đích an toàn từ SVC-2.
   *
   * @param id - Mã sản phẩm.
   * @param payload - Ngữ cảnh màn hình nguồn và người nhận (tùy chọn).
   * @returns Kết quả lượt click mới nhất kèm redirectUrl.
   */
  async recordAffiliateClick(
    id: number,
    payload?: { recipientId?: number; sourceScreen?: string },
  ): Promise<AffiliateClickResult> {
    const response = await axiosClient.post<AffiliateClickResult>(
      `/products/${id}/affiliate-click`,
      payload ?? { sourceScreen: 'PRODUCT_DETAIL' },
    );
    return response.data;
  },

  /**
   * Lấy toàn bộ dữ liệu trang chủ Daily Discovery (M07).
   *
   * @returns 5 phân khu Discovery Home từ SVC-2.
   */
  async getDiscoveryHome(): Promise<DiscoveryHomeResponse> {
    const response = await axiosClient.get<BackendDiscoveryHomeResponse>('/discovery/home');
    return normalizeDiscoveryHome(response.data);
  },

  /**
   * Trao đổi chéo với SVC-1: Lấy danh sách hồ sơ Người nhận để gợi ý lưu Wishlist 1 chạm.
   *
   * @param userId - ID người dùng hiện tại.
   * @returns Danh sách người nhận rút gọn.
   */
  async getUserRecipients(userId: number): Promise<WishlistRecipientOption[]> {
    try {
      const response = await axiosClient.get<BackendRecipientItem[]>('/recipients', {
        params: { userId },
      });
      if (!Array.isArray(response.data)) {
        return [];
      }
      return response.data.map((item) => ({
        id: item.id,
        name: item.name,
        relationship: item.relationship,
      }));
    } catch {
      return [];
    }
  },

  /**
   * Trao đổi chéo với SVC-1: Đọc danh sách productId đã lưu trong Wishlist của user.
   *
   * @param userId - ID người dùng hiện tại.
   * @returns Mảng productId đang có trong Wishlist.
   */
  async getUserWishedProductIds(userId: number): Promise<number[]> {
    try {
      const response = await axiosClient.get<BackendWishlistListResponse>('/wishlists', {
        params: { userId },
      });
      const { items } = response.data ?? {};
      if (!Array.isArray(items)) {
        return [];
      }
      return items
        .map((item) => Number(item.productId))
        .filter((id) => Number.isInteger(id) && id > 0);
    } catch {
      return [];
    }
  },

  /**
   * Trao đổi chéo với SVC-1 (POST /wishlists) và SVC-3 (POST /matching/saved-products).
   *
   * @param options - Thông tin user, sản phẩm và người nhận mục tiêu.
   * @returns Trạng thái đã tồn tại sẵn hay vừa lưu mới.
   */
  async saveProductToWishlist(options: {
    userId: number;
    productId: number;
    recipientId?: number;
    productName?: string;
    price?: number;
  }): Promise<{ alreadySaved: boolean }> {
    let alreadySaved = false;
    try {
      await axiosClient.post('/wishlists', {
        userId: options.userId,
        productId: options.productId,
        ...(options.recipientId ? { recipientId: options.recipientId } : {}),
      });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'WISHLIST_ITEM_ALREADY_EXISTS') {
        alreadySaved = true;
      } else {
        throw error;
      }
    }

    if (options.recipientId) {
      try {
        await axiosClient.post('/matching/saved-products', {
          userId: options.userId,
          recipientId: options.recipientId,
          productId: options.productId,
          productName: options.productName ?? `Sản phẩm #${options.productId}`,
          price: options.price ?? 200_000,
          matchScore: 9,
        });
      } catch {
        // Không làm gián đoạn thao tác lưu Wishlist thành công ở SVC-1
      }
    }

    return { alreadySaved };
  },

  /**
   * Admin: Lấy danh sách toàn bộ sản phẩm (ACTIVE, OUT_OF_STOCK, HIDDEN).
   *
   * @param params - Bộ lọc trạng thái, sàn TMĐT, từ khóa, offset và giới hạn bản ghi.
   * @returns Danh sách sản phẩm quản trị.
   */
  async listAdminProducts(params?: {
    status?: ProductStatus;
    merchantSource?: string;
    q?: string;
    offset?: number;
    limit?: number;
  }): Promise<CatalogProductItem[]> {
    const query: Record<string, string | number> = {};
    if (params?.status) {
      query.status = params.status;
    }
    addTextParam(query, 'merchantSource', params?.merchantSource, true);
    addTextParam(query, 'q', params?.q);
    if (typeof params?.offset === 'number' && params.offset > 0) {
      query.offset = Math.trunc(params.offset);
    }
    if (typeof params?.limit === 'number' && params.limit > 0) {
      query.limit = clampAdminCatalogLimit(params.limit);
    }
    const response = await axiosClient.get<BackendCatalogProductItem[]>('/admin/products', {
      params: query,
    });
    return Array.isArray(response.data)
      ? response.data.map((item) => normalizeCatalogProduct(item))
      : [];
  },

  /**
   * Admin: Tạo sản phẩm mới trong Transaction.
   *
   * @param payload - Dữ liệu sản phẩm mới.
   * @returns Sản phẩm vừa tạo.
   */
  async createProduct(payload: CreateProductPayload): Promise<CatalogProductItem> {
    const response = await axiosClient.post<BackendCatalogProductItem>('/admin/products', payload);
    return normalizeCatalogProduct(response.data);
  },

  /**
   * Admin: Cập nhật thông tin sản phẩm, Tag và Ý nghĩa.
   *
   * @param id - ID sản phẩm cần sửa.
   * @param payload - Các trường cập nhật.
   * @returns Sản phẩm sau cập nhật.
   */
  async updateProduct(id: number, payload: UpdateProductPayload): Promise<CatalogProductItem> {
    const response = await axiosClient.patch<BackendCatalogProductItem>(
      `/admin/products/${id}`,
      sanitizeUpdateProductPayload(payload),
    );
    return normalizeCatalogProduct(response.data);
  },

  /**
   * Admin: Đổi nhanh trạng thái hiển thị sản phẩm (ACTIVE, OUT_OF_STOCK, HIDDEN).
   *
   * @param id - ID sản phẩm.
   * @param status - Trạng thái mới.
   * @returns Sản phẩm sau khi đổi trạng thái.
   */
  async updateProductStatus(id: number, status: ProductStatus): Promise<CatalogProductItem> {
    const response = await axiosClient.patch<BackendCatalogProductItem>(
      `/admin/products/${id}/status`,
      { status },
    );
    return normalizeCatalogProduct(response.data);
  },

  /**
   * Admin: Xóa mềm sản phẩm và chuyển trạng thái sang HIDDEN.
   *
   * @param id - ID sản phẩm cần xóa.
   * @returns Kết quả xóa mềm.
   */
  async deleteProduct(
    id: number,
  ): Promise<{ deleted: boolean; id: number; sku: string; status: ProductStatus }> {
    const response = await axiosClient.delete<{
      deleted: boolean;
      id: number;
      sku: string;
      status: ProductStatus;
    }>(`/admin/products/${id}`);
    return response.data;
  },

  /**
   * Admin: Import CSV sản phẩm 2 bước (dryRun xem trước -> commit vào DB).
   *
   * @param payload - Nội dung CSV và cờ dryRun.
   * @returns Danh sách xem trước hoặc danh sách sản phẩm đã import.
   */
  async importProductsCsv(payload: {
    csvContent: string;
    dryRun?: boolean;
  }): Promise<CsvImportResponse> {
    const response = await axiosClient.post<
      Omit<CsvImportResponse, 'items'> & Partial<Pick<CsvImportResponse, 'items'>>
    >('/admin/products/import-csv', payload);
    return { ...response.data, items: response.data.items ?? [] };
  },

  /**
   * Admin: Lấy danh sách toàn bộ Tag.
   *
   * @returns Danh sách Tag quản trị.
   */
  async listAdminTags(): Promise<CatalogTagSummary[]> {
    const response = await axiosClient.get<CatalogTagSummary[]>('/admin/tags');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Admin: Tạo Tag mới.
   *
   * @param payload - Dữ liệu Tag mới.
   * @returns Tag vừa tạo.
   */
  async createTag(payload: CreateTagPayload): Promise<CatalogTagSummary> {
    const response = await axiosClient.post<CatalogTagSummary>('/admin/tags', payload);
    return response.data;
  },

  /**
   * Admin: Cập nhật Tag theo ID.
   *
   * @param id - ID Tag.
   * @param payload - Dữ liệu cập nhật.
   * @returns Tag sau cập nhật.
   */
  async updateTag(id: number, payload: UpdateTagPayload): Promise<CatalogTagSummary> {
    const response = await axiosClient.patch<CatalogTagSummary>(`/admin/tags/${id}`, payload);
    return response.data;
  },

  /**
   * Admin: Xóa Tag theo ID.
   *
   * @param id - ID Tag cần xóa.
   */
  async deleteTag(id: number): Promise<void> {
    await axiosClient.delete(`/admin/tags/${id}`);
  },

  /**
   * Admin: Lấy danh sách toàn bộ Ý nghĩa món quà.
   *
   * @returns Danh sách Ý nghĩa quản trị.
   */
  async listAdminMeanings(): Promise<CatalogMeaningSummary[]> {
    const response = await axiosClient.get<CatalogMeaningSummary[]>('/admin/meanings');
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Admin: Tạo Ý nghĩa món quà mới.
   *
   * @param payload - Dữ liệu Ý nghĩa mới.
   * @returns Ý nghĩa vừa tạo.
   */
  async createMeaning(payload: CreateMeaningPayload): Promise<CatalogMeaningSummary> {
    const response = await axiosClient.post<CatalogMeaningSummary>('/admin/meanings', payload);
    return response.data;
  },

  /**
   * Admin: Cập nhật Ý nghĩa món quà theo ID.
   *
   * @param id - ID Ý nghĩa.
   * @param payload - Dữ liệu cập nhật.
   * @returns Ý nghĩa sau cập nhật.
   */
  async updateMeaning(id: number, payload: UpdateMeaningPayload): Promise<CatalogMeaningSummary> {
    const response = await axiosClient.patch<CatalogMeaningSummary>(
      `/admin/meanings/${id}`,
      payload,
    );
    return response.data;
  },

  /**
   * Admin: Xóa Ý nghĩa món quà theo ID.
   *
   * @param id - ID Ý nghĩa cần xóa.
   */
  async deleteMeaning(id: number): Promise<void> {
    await axiosClient.delete(`/admin/meanings/${id}`);
  },

  /**
   * Admin: Lấy danh sách toàn bộ Bộ sưu tập Discovery Trang chủ (M07).
   *
   * @returns Danh sách Discovery Collection.
   */
  async listAdminCollections(): Promise<DiscoveryCollectionSummary[]> {
    const response = await axiosClient.get<BackendDiscoveryCollection[]>(
      '/admin/discovery/collections',
    );
    return Array.isArray(response.data)
      ? response.data.map((col) => normalizeDiscoveryCollection(col))
      : [];
  },

  /**
   * Admin: Tạo mới Bộ sưu tập Discovery.
   *
   * @param payload - Thông tin bộ sưu tập.
   * @returns Bộ sưu tập vừa tạo.
   */
  async createCollection(payload: CreateCollectionPayload): Promise<DiscoveryCollectionSummary> {
    const response = await axiosClient.post<BackendDiscoveryCollection>(
      '/admin/discovery/collections',
      payload,
    );
    return normalizeDiscoveryCollection(response.data);
  },

  /**
   * Admin: Cập nhật Bộ sưu tập Discovery (thứ tự hiển thị, trạng thái, danh sách sản phẩm).
   *
   * @param id - ID bộ sưu tập.
   * @param payload - Dữ liệu cập nhật.
   * @returns Bộ sưu tập sau cập nhật.
   */
  async updateCollection(
    id: number,
    payload: UpdateCollectionPayload,
  ): Promise<DiscoveryCollectionSummary> {
    const response = await axiosClient.patch<BackendDiscoveryCollection>(
      `/admin/discovery/collections/${id}`,
      payload,
    );
    return normalizeDiscoveryCollection(response.data);
  },

  /**
   * Admin: Xóa Bộ sưu tập Discovery theo ID.
   *
   * @param id - ID bộ sưu tập cần xóa.
   */
  async deleteCollection(id: number): Promise<void> {
    await axiosClient.delete(`/admin/discovery/collections/${id}`);
  },

  /**
   * Admin: Lấy thống kê lượt click Affiliate toàn hệ thống (ADM04).
   *
   * @param period - Khoảng thời gian thống kê chuỗi ngày (`7d`, `30d`, `month`).
   * @returns Thống kê theo sàn, màn hình nguồn, chuỗi ngày và top sản phẩm.
   */
  async getAffiliateStats(period?: AffiliateStatsPeriod): Promise<AffiliateStatsResponse> {
    const response = await axiosClient.get<BackendAffiliateStatsResponse>(
      '/admin/catalog/affiliate-stats',
      period ? { params: { period } } : undefined,
    );
    return normalizeAffiliateStats(response.data);
  },

  /**
   * Admin: Kết nối và đồng bộ dữ liệu sản phẩm Affiliate qua API theo sàn (R044).
   *
   * @param payload - Sàn TMĐT, URL nguồn feed tùy chọn và cờ dryRun.
   * @returns Kết quả xem trước hoặc số lượng sản phẩm đã tạo/cập nhật.
   */
  async syncAffiliateFeed(payload: AffiliateSyncPayload): Promise<AffiliateSyncResponse> {
    const response = await axiosClient.post<AffiliateSyncResponse>('/admin/affiliate/sync', {
      merchantSource: payload.merchantSource,
      ...(payload.feedUrl?.trim() ? { feedUrl: payload.feedUrl.trim() } : {}),
      dryRun: Boolean(payload.dryRun),
    });
    return response.data;
  },
};
