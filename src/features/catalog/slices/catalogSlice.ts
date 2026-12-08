/**
 * Redux Toolkit Slice quản lý trạng thái Catalog, Discovery & Wishlist Sync (M03 & M07).
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { wishlistApi } from '@/features/wishlist/services/wishlistApi';
import { catalogApi } from '../services/catalogApi';
import type {
  AffiliateClickResult,
  CatalogFilterParams,
  CatalogMeaningSummary,
  CatalogProductItem,
  CatalogState,
  CatalogTagSummary,
  DiscoveryHomeResponse,
  WishlistRecipientOption,
} from '../types';
import { resolveCatalogErrorMessage } from '../utils/catalogHelpers';

type RejectPayload = {
  message: string;
  code?: string;
};

const initialState: CatalogState = {
  products: [],
  selectedProduct: null,
  relatedProducts: [],
  tags: [],
  meanings: [],
  discoveryHome: null,
  wishedProductIds: [],
  recipients: [],
  filters: {
    sort: 'popular',
    limit: 60,
  },
  status: 'idle',
  detailStatus: 'idle',
  discoveryStatus: 'idle',
  errorMessage: null,
  errorCode: null,
};

/**
 * Nạp danh sách sản phẩm công khai theo bộ lọc hiện tại từ SVC-2.
 */
export const fetchCatalogProducts = createAsyncThunk<
  CatalogProductItem[],
  CatalogFilterParams | undefined,
  { rejectValue: RejectPayload }
>('catalog/fetchCatalogProducts', async (params, { rejectWithValue }) => {
  try {
    return await catalogApi.listProducts(params);
  } catch (error) {
    return rejectWithValue(
      resolveCatalogErrorMessage(error, 'Không thể tải danh sách sản phẩm lúc này.'),
    );
  }
});

/**
 * Nạp danh sách Tag & Ý nghĩa công khai để dựng bộ lọc Kho quà.
 */
export const fetchCatalogTaxonomy = createAsyncThunk<
  { tags: CatalogTagSummary[]; meanings: CatalogMeaningSummary[] },
  undefined,
  { rejectValue: RejectPayload }
>('catalog/fetchCatalogTaxonomy', async (_arg, { rejectWithValue }) => {
  try {
    const [tags, meanings] = await Promise.all([catalogApi.listTags(), catalogApi.listMeanings()]);
    return { tags, meanings };
  } catch (error) {
    return rejectWithValue(
      resolveCatalogErrorMessage(error, 'Không thể tải danh mục bộ lọc sản phẩm.'),
    );
  }
});

/**
 * Nạp chi tiết 1 sản phẩm và tối đa 4 sản phẩm thay thế/liên quan còn hàng.
 */
export const fetchCatalogProductDetail = createAsyncThunk<
  { product: CatalogProductItem; related: CatalogProductItem[] },
  number,
  { rejectValue: RejectPayload }
>('catalog/fetchCatalogProductDetail', async (productId, { rejectWithValue }) => {
  try {
    const product = await catalogApi.getProductById(productId);
    const [primaryMeaning] = product.meaningSlugs;
    const candidates = await catalogApi.listProducts({
      meaning: primaryMeaning,
      sort: 'popular',
      limit: 8,
    });
    const related = candidates.filter((item) => item.id !== product.id && item.status === 'ACTIVE');
    if (related.length < 4) {
      const fallback = await catalogApi.listProducts({ sort: 'popular', limit: 8 });
      const seen = new Set<number>([product.id, ...related.map((item) => item.id)]);
      for (const item of fallback) {
        if (!seen.has(item.id) && item.status === 'ACTIVE') {
          related.push(item);
          seen.add(item.id);
        }
      }
    }
    return { product, related: related.slice(0, 4) };
  } catch (error) {
    return rejectWithValue(
      resolveCatalogErrorMessage(error, 'Không tìm thấy sản phẩm trong kho quà tặng.'),
    );
  }
});

/**
 * Nạp toàn bộ 5 phân khu Daily Discovery (M07).
 */
export const fetchDiscoveryHome = createAsyncThunk<
  DiscoveryHomeResponse,
  undefined,
  { rejectValue: RejectPayload }
>('catalog/fetchDiscoveryHome', async (_arg, { rejectWithValue }) => {
  try {
    return await catalogApi.getDiscoveryHome();
  } catch (error) {
    return rejectWithValue(
      resolveCatalogErrorMessage(error, 'Không thể tải bảng tin Khám phá hằng ngày.'),
    );
  }
});

/**
 * Đồng bộ trạng thái Wishlist và danh sách Người nhận từ SVC-1.
 */
export const fetchUserCatalogContext = createAsyncThunk<
  { wishedProductIds: number[]; recipients: WishlistRecipientOption[] },
  number,
  { rejectValue: RejectPayload }
>('catalog/fetchUserCatalogContext', async (userId, { rejectWithValue }) => {
  try {
    const [wishedProductIds, recipients] = await Promise.all([
      catalogApi.getUserWishedProductIds(userId),
      catalogApi.getUserRecipients(userId),
    ]);
    return { wishedProductIds, recipients };
  } catch (error) {
    return rejectWithValue(
      resolveCatalogErrorMessage(error, 'Không thể đồng bộ Wishlist người dùng.'),
    );
  }
});

/**
 * Lưu sản phẩm vào Wishlist (SVC-1) kèm tùy chọn gắn Người nhận (SVC-3).
 */
export const saveCatalogWishlistItem = createAsyncThunk<
  { productId: number; alreadySaved: boolean },
  {
    userId: number;
    productId: number;
    recipientId?: number;
    productName?: string;
    price?: number;
  },
  { rejectValue: RejectPayload }
>('catalog/saveCatalogWishlistItem', async (payload, { rejectWithValue }) => {
  try {
    const res = await catalogApi.saveProductToWishlist(payload);
    return { productId: payload.productId, alreadySaved: res.alreadySaved };
  } catch (error) {
    return rejectWithValue(
      resolveCatalogErrorMessage(error, 'Không thể lưu món quà vào Danh sách ước.'),
    );
  }
});

/**
 * Bỏ một sản phẩm khỏi Danh sách ước của người dùng.
 */
export const removeCatalogWishlistItem = createAsyncThunk<
  number,
  number,
  { rejectValue: RejectPayload }
>('catalog/removeCatalogWishlistItem', async (productId, { rejectWithValue }) => {
  try {
    await wishlistApi.removeItem(productId);
    return productId;
  } catch (error) {
    return rejectWithValue(
      resolveCatalogErrorMessage(error, 'Không thể bỏ món quà khỏi Danh sách ước.'),
    );
  }
});

/**
 * Ghi nhận lượt click Affiliate và cập nhật clickCount ngay trên Redux state.
 */
export const triggerAffiliateClick = createAsyncThunk<
  AffiliateClickResult,
  { productId: number; recipientId?: number; sourceScreen?: string },
  { rejectValue: RejectPayload }
>('catalog/triggerAffiliateClick', async (payload, { rejectWithValue }) => {
  try {
    return await catalogApi.recordAffiliateClick(payload.productId, {
      recipientId: payload.recipientId,
      sourceScreen: payload.sourceScreen,
    });
  } catch (error) {
    return rejectWithValue(
      resolveCatalogErrorMessage(error, 'Không thể mở liên kết mua hàng lúc này.'),
    );
  }
});

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    /**
     * Cập nhật từng phần bộ lọc Kho quà tặng.
     *
     * @param state - Trạng thái Catalog hiện tại.
     * @param action - Các tiêu chí lọc cần cập nhật.
     */
    setCatalogFilters: (state, action: PayloadAction<Partial<CatalogFilterParams>>) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
      };
    },
    /**
     * Đặt lại toàn bộ bộ lọc Kho quà tặng về mặc định.
     *
     * @param state - Trạng thái Catalog hiện tại.
     */
    resetCatalogFilters: (state) => {
      state.filters = {
        sort: 'popular',
        limit: 60,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCatalogProducts.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(fetchCatalogProducts.fulfilled, (state, action) => {
        state.status = 'idle';
        state.products = action.payload;
      })
      .addCase(fetchCatalogProducts.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload?.message ?? 'Không thể tải danh sách sản phẩm.';
        state.errorCode = action.payload?.code ?? null;
      })
      .addCase(fetchCatalogTaxonomy.fulfilled, (state, action) => {
        state.tags = action.payload.tags;
        state.meanings = action.payload.meanings;
      })
      .addCase(fetchCatalogProductDetail.pending, (state) => {
        state.detailStatus = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(fetchCatalogProductDetail.fulfilled, (state, action) => {
        state.detailStatus = 'idle';
        state.selectedProduct = action.payload.product;
        state.relatedProducts = action.payload.related;
      })
      .addCase(fetchCatalogProductDetail.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.selectedProduct = null;
        state.relatedProducts = [];
        state.errorMessage = action.payload?.message ?? 'Không tìm thấy sản phẩm.';
        state.errorCode = action.payload?.code ?? null;
      })
      .addCase(fetchDiscoveryHome.pending, (state) => {
        state.discoveryStatus = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(fetchDiscoveryHome.fulfilled, (state, action) => {
        state.discoveryStatus = 'idle';
        state.discoveryHome = action.payload;
      })
      .addCase(fetchDiscoveryHome.rejected, (state, action) => {
        state.discoveryStatus = 'failed';
        state.errorMessage = action.payload?.message ?? 'Không thể tải Khám phá hằng ngày.';
        state.errorCode = action.payload?.code ?? null;
      })
      .addCase(fetchUserCatalogContext.fulfilled, (state, action) => {
        state.wishedProductIds = action.payload.wishedProductIds;
        state.recipients = action.payload.recipients;
      })
      .addCase(saveCatalogWishlistItem.fulfilled, (state, action) => {
        if (!state.wishedProductIds.includes(action.payload.productId)) {
          state.wishedProductIds.push(action.payload.productId);
        }
      })
      .addCase(removeCatalogWishlistItem.fulfilled, (state, action) => {
        state.wishedProductIds = state.wishedProductIds.filter((id) => id !== action.payload);
      })
      .addCase(triggerAffiliateClick.fulfilled, (state, action) => {
        const { productId, clickCount } = action.payload;
        if (state.selectedProduct && state.selectedProduct.id === productId) {
          state.selectedProduct.clickCount = clickCount;
        }
        for (const item of state.products) {
          if (item.id === productId) {
            item.clickCount = clickCount;
          }
        }
      });
  },
});

export const { setCatalogFilters, resetCatalogFilters } = catalogSlice.actions;

export const catalogReducer = catalogSlice.reducer;
