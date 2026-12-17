/**
 * Redux Slice cho feature Matching (Gợi Ý Quà Tặng).
 *
 * Quản lý toàn bộ trạng thái:
 * - Bước luồng hiện tại: wizard -> waiting -> results -> no-results
 * - Tiêu chí người nhận quà và thông tin tính toán của GiGi
 * - Danh sách sản phẩm gợi ý và lọc động theo bộ lọc
 * - Toggle trạng thái Wishlist
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '@/stores/store';
import { defaultMockAstrology, defaultMockProducts, matchingApi } from '../services/matchingApi';
import type {
  AstrologyInsight,
  GiftProduct,
  MatchingCriteria,
  MatchingFilter,
  MatchingState,
  MatchingStep,
  WizardChatMessage,
  WizardStep,
} from '../types';

const defaultChatMessages: WizardChatMessage[] = [
  {
    id: 'msg-init',
    sender: 'gigi',
    text: 'Chào bạn! 👋 Hôm nay GiGi có thể giúp bạn tìm món quà ý nghĩa cho ai nè?',
    step: 'recipient',
  },
];

export const defaultCriteria: MatchingCriteria = {
  recipientName: '',
  relationship: '',
  occasion: '',
  occasionDate: '',
  understandingLevel: 'new',
  jobTitle: '',
  estimatedAge: undefined,
  birthDate: '',
  interests: [],
  avoidNotes: '',
  meanings: [],
  budgetMin: 0,
  budgetMax: 0,
};

export const defaultFilter: MatchingFilter = {
  sortBy: 'match',
  budgetMin: 0,
  budgetMax: 5_000_000,
  minScore: 0,
  categories: [],
  meanings: [],
  merchants: [],
  delivery: [],
};

const initialState: MatchingState = {
  activeStep: 'wizard',
  chatMessages: defaultChatMessages,
  wizardStep: 'recipient',
  criteria: defaultCriteria,
  understandingScore: 0,
  understandingPercent: 0,
  astrologyInsight: defaultMockAstrology,
  products: defaultMockProducts,
  filteredProducts: defaultMockProducts,
  filter: defaultFilter,
  status: 'idle',
  errorMessage: null,
  waitingProgress: 0,
  sessionId: null,
  selectedProduct: null,
};

/**
 * Lọc và sắp xếp sản phẩm dựa theo MatchingFilter.
 *
 * @param products - Danh sách sản phẩm gốc.
 * @param filter - Cấu hình bộ lọc.
 * @returns Danh sách sản phẩm sau lọc.
 */
const applyFilterToProducts = (products: GiftProduct[], filter: MatchingFilter): GiftProduct[] => {
  const filtered = products.filter((item) => {
    // 1. Khoảng giá
    if (filter.budgetMin > 0 && item.price < filter.budgetMin) {
      return false;
    }
    if (filter.budgetMax > 0 && filter.budgetMax < 5_000_000 && item.price > filter.budgetMax) {
      return false;
    }

    // Tầng khớp (Tier 1 hoặc Tier 2)
    if (filter.tier && item.tier !== filter.tier) {
      return false;
    }

    // 2. Điểm phù hợp tối thiểu
    if (filter.minScore > 0 && item.matchScore < filter.minScore) {
      return false;
    }

    // 3. Phân loại quà
    if (filter.categories.length > 0 && !filter.categories.includes(item.category)) {
      return false;
    }

    // 4. Sàn TMĐT
    if (filter.merchants.length > 0 && !filter.merchants.includes(item.merchantName)) {
      return false;
    }

    // 5. Giao hàng
    if (filter.delivery.length > 0) {
      const hasDelivery = filter.delivery.some((d) =>
        item.deliveryBadge?.toLowerCase().includes(d.toLowerCase()),
      );
      if (!hasDelivery) {
        return false;
      }
    }

    return true;
  });

  // Sắp xếp
  switch (filter.sortBy) {
    case 'match': {
      return filtered.toSorted((a, b) => b.matchScore - a.matchScore);
    }
    case 'price_asc': {
      return filtered.toSorted((a, b) => a.price - b.price);
    }
    case 'price_desc': {
      return filtered.toSorted((a, b) => b.price - a.price);
    }
    case 'rating': {
      return filtered.toSorted((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }
    case 'bestseller': {
      return filtered.toSorted((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    }
    default: {
      return filtered.toSorted((a, b) => b.matchScore - a.matchScore);
    }
  }
};

/**
 * Async Thunk: Gửi tiêu chí gợi ý quà tặng tới GiGi
 */
export const fetchRecommendations = createAsyncThunk<
  {
    criteria: MatchingCriteria;
    understandingScore: number;
    astrologyInsight: AstrologyInsight;
    products: GiftProduct[];
    sessionId?: string;
  },
  MatchingCriteria | undefined,
  { state: RootState; rejectValue: string }
>('matching/fetchRecommendations', async (customCriteria, { getState, rejectWithValue }) => {
  try {
    const state = getState();
    const criteriaToUse = customCriteria ?? state.matching.criteria;
    const res = await matchingApi.getRecommendations(criteriaToUse);
    return {
      criteria: res.data.criteria,
      understandingScore: res.data.understandingScore,
      astrologyInsight: res.data.astrologyInsight,
      products: res.data.products,
      sessionId: res.data.sessionId,
    };
  } catch (error) {
    if (error instanceof Error) {
      return rejectWithValue(error.message);
    }
    return rejectWithValue('Không thể tải gợi ý quà tặng');
  }
});

/**
 * Async Thunk: Lọc và sắp xếp kết quả phiên hiện tại qua API Backend (fallback lọc local nếu chưa có sessionId)
 */
export const applySessionFilter = createAsyncThunk<
  { filter: MatchingFilter; products: GiftProduct[] },
  Partial<MatchingFilter>,
  { state: RootState }
>('matching/applySessionFilter', async (partialFilter, { getState }) => {
  const state = getState();
  const nextFilter: MatchingFilter = { ...state.matching.filter, ...partialFilter };
  const { sessionId, products } = state.matching;
  if (sessionId) {
    const remoteProducts = await matchingApi.filterRecommendations(sessionId, nextFilter);
    return { filter: nextFilter, products: remoteProducts };
  }
  return { filter: nextFilter, products: applyFilterToProducts(products, nextFilter) };
});

const matchingSlice = createSlice({
  name: 'matching',
  initialState,
  reducers: {
    setActiveStep: (state, action: PayloadAction<MatchingStep>) => {
      state.activeStep = action.payload;
    },

    setChatMessages: (state, action: PayloadAction<WizardChatMessage[]>) => {
      state.chatMessages = action.payload;
    },

    setWizardStep: (state, action: PayloadAction<WizardStep>) => {
      state.wizardStep = action.payload;
    },

    resetChatSession: (state) => {
      state.criteria = defaultCriteria;
      state.understandingScore = 0;
      state.understandingPercent = 0;
      state.chatMessages = defaultChatMessages;
      state.wizardStep = 'recipient';
    },

    setCriteria: (state, action: PayloadAction<Partial<MatchingCriteria>>) => {
      state.criteria = { ...state.criteria, ...action.payload };

      // Tính lại điểm thấu hiểu động (từ 0 đến 10)
      let points = 0;
      if (state.criteria.relationship) {
        points += 3;
      }
      if (
        state.criteria.recipientName &&
        state.criteria.recipientName.trim().toLowerCase() !==
          state.criteria.relationship.trim().toLowerCase()
      ) {
        points += 1;
      }
      if (state.criteria.occasion) {
        points += 2;
      }
      if (state.criteria.budgetMax > 0) {
        points += 2;
      }
      if (state.criteria.interests && state.criteria.interests.length > 0) {
        points += Math.min(1.5, state.criteria.interests.length * 0.5);
      }
      if (state.criteria.meanings && state.criteria.meanings.length > 0) {
        points += 0.5;
      }

      state.understandingScore = Number(Math.min(10, points).toFixed(1));
      state.understandingPercent = Math.min(100, Math.round(state.understandingScore * 10));
    },

    resetCriteria: (state) => {
      state.criteria = defaultCriteria;
      state.understandingScore = 0;
      state.understandingPercent = 0;
    },

    toggleInterest: (state, action: PayloadAction<string>) => {
      const item = action.payload;
      const index = state.criteria.interests.indexOf(item);
      if (index === -1) {
        state.criteria.interests.push(item);
      } else {
        state.criteria.interests.splice(index, 1);
      }
    },

    toggleMeaning: (state, action: PayloadAction<string>) => {
      const item = action.payload;
      const index = state.criteria.meanings.indexOf(item);
      if (index === -1) {
        state.criteria.meanings.push(item);
      } else {
        state.criteria.meanings.splice(index, 1);
      }
    },

    setBudgetRange: (state, action: PayloadAction<{ min: number; max: number }>) => {
      state.criteria.budgetMin = action.payload.min;
      state.criteria.budgetMax = action.payload.max;
    },

    setFilter: (state, action: PayloadAction<Partial<MatchingFilter>>) => {
      state.filter = { ...state.filter, ...action.payload };
      state.filteredProducts = applyFilterToProducts(state.products, state.filter);

      if (state.filteredProducts.length === 0 && state.activeStep === 'results') {
        state.activeStep = 'no-results';
      } else if (state.filteredProducts.length > 0 && state.activeStep === 'no-results') {
        state.activeStep = 'results';
      }
    },

    resetFilter: (state) => {
      state.filter = defaultFilter;
      state.filteredProducts = applyFilterToProducts(state.products, defaultFilter);
      if (state.activeStep === 'no-results') {
        state.activeStep = 'results';
      }
    },

    toggleWishlistProduct: (state, action: PayloadAction<string>) => {
      const id = action.payload;
      const product = state.products.find((p) => p.id === id);
      if (product) {
        product.isWishlisted = !product.isWishlisted;
      }
      const filtered = state.filteredProducts.find((p) => p.id === id);
      if (filtered) {
        filtered.isWishlisted = !filtered.isWishlisted;
      }
    },

    setWaitingProgress: (state, action: PayloadAction<number>) => {
      state.waitingProgress = action.payload;
    },

    setSelectedProduct: (state, action: PayloadAction<GiftProduct | null>) => {
      state.selectedProduct = action.payload;
    },

    hydrateSessionResults: (
      state,
      action: PayloadAction<{
        sessionId: string;
        products: GiftProduct[];
        budgetMin?: number;
        budgetMax?: number;
      }>,
    ) => {
      state.sessionId = action.payload.sessionId;
      state.products = action.payload.products;
      state.filter = defaultFilter;
      state.filteredProducts = action.payload.products;
      if (typeof action.payload.budgetMin === 'number') {
        state.criteria.budgetMin = action.payload.budgetMin;
      }
      if (typeof action.payload.budgetMax === 'number') {
        state.criteria.budgetMax = action.payload.budgetMax;
      }
      state.activeStep = 'results';
      state.status = 'succeeded';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRecommendations.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(fetchRecommendations.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.criteria = action.payload.criteria;
        state.understandingScore = action.payload.understandingScore;
        state.understandingPercent = Math.round(action.payload.understandingScore * 10);
        state.astrologyInsight = action.payload.astrologyInsight;
        state.products = action.payload.products;
        state.filteredProducts = applyFilterToProducts(action.payload.products, state.filter);
        state.sessionId = action.payload.sessionId ?? null;
      })
      .addCase(fetchRecommendations.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Lỗi không xác định';
      })
      .addCase(applySessionFilter.fulfilled, (state, action) => {
        state.filter = action.payload.filter;
        state.filteredProducts = action.payload.products;
        state.activeStep = 'results';
      });
  },
});

export const {
  setActiveStep,
  setChatMessages,
  setWizardStep,
  resetChatSession,
  setCriteria,
  toggleInterest,
  toggleMeaning,
  setBudgetRange,
  setFilter,
  resetFilter,
  toggleWishlistProduct,
  setWaitingProgress,
  setSelectedProduct,
  hydrateSessionResults,
} = matchingSlice.actions;

export const matchingReducer = matchingSlice.reducer;
