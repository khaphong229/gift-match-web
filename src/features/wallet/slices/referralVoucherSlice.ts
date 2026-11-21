/**
 * Redux slice quản lý trạng thái Giới thiệu Bạn bè (`ReferralModal`) và
 * Kho Đổi Quà Voucher + Túi Voucher Của Tôi (`VoucherExchangeModal`),
 * tự động đồng bộ số dư `availableCoin` sang `walletSlice` và `authSlice` khi đổi quà.
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { updateCoinBalance } from '@/features/auth/slices/authSlice';
import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';
import { extractBillingError } from '@/features/billing/utils/billingHttp';
import { referralVoucherService } from '@/features/wallet/services/referralVoucherService';
import type {
  ApplyReferralResponseDto,
  MyReferralOverviewResponseDto,
  MyVouchersFiltersState,
  MyVouchersQueryParams,
  MyVouchersResponseDto,
  PublicVouchersQueryParams,
  PublicVouchersResponseDto,
  RedeemVoucherInput,
  RedeemVoucherResponseDto,
  ReferralHistoryFiltersState,
  ReferralHistoryQueryParams,
  ReferralHistoryResponseDto,
  ReferralModalScreen,
  ReferralVoucherPaginationMetaDto,
  ReferralVoucherState,
  RevealOwnedVoucherParams,
  RevealOwnedVoucherResult,
  UserOwnedVoucherItemDto,
  VoucherCatalogFiltersState,
  VoucherModalTab,
} from '@/features/wallet/types/referralVoucher.types';
import {
  resolveReferralErrorCode,
  resolveVoucherErrorCode,
} from '@/features/wallet/types/referralVoucher.types';
import { fetchWalletOverview, syncWalletBalances } from './walletSlice';

/**
 * Creates a default empty pagination metadata object.
 *
 * @param limit - Default page limit.
 * @returns Initialized `ReferralVoucherPaginationMetaDto`.
 */
const createInitialMeta = (limit = 8): ReferralVoucherPaginationMetaDto => ({
  page: 1,
  limit,
  total: 0,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
});

/**
 * Creates a clean initial state for the Referral & Voucher Redux slice.
 *
 * @returns Default `ReferralVoucherState` snapshot.
 */
const createInitialReferralVoucherState = (): ReferralVoucherState => ({
  referralScreen: 'overview',
  referralOverview: null,
  referralOverviewStatus: 'idle',
  referralOverviewError: null,

  applyStatus: 'idle',
  applyError: null,
  applyErrorCode: null,
  lastApplyResult: null,

  referralHistoryItems: [],
  referralHistoryMeta: createInitialMeta(10),
  referralHistoryFilters: {
    page: 1,
    limit: 10,
    status: 'ALL',
  },
  referralHistoryStatus: 'idle',
  referralHistoryError: null,

  voucherTab: 'catalog',
  voucherStep: { mode: 'list' },

  catalogItems: [],
  catalogMeta: createInitialMeta(8),
  catalogFilters: {
    page: 1,
    limit: 8,
    sourceType: 'ALL',
    search: '',
    affordableOnly: false,
    includeOutOfStock: true,
  },
  catalogStatus: 'idle',
  catalogError: null,

  myVoucherItems: [],
  myVouchersMeta: createInitialMeta(8),
  myVouchersSummary: null,
  myVouchersFilters: {
    page: 1,
    limit: 8,
    status: 'ALL',
    channel: 'ALL',
    search: '',
  },
  myVouchersStatus: 'idle',
  myVouchersError: null,

  redeemStatus: 'idle',
  redeemError: null,
  redeemErrorCode: null,
  lastRedeemedVoucher: null,

  revealingUserVoucherId: null,
  revealError: null,
  revealedCodesByUserVoucherId: {},
});

const initialState: ReferralVoucherState = createInitialReferralVoucherState();

/**
 * Converts a `RedeemVoucherResponseDto` into a clean `UserOwnedVoucherItemDto` for the owned list.
 *
 * @param payload - Redemption response returned by `POST /vouchers/:id/redeem`.
 * @returns Owned voucher item suitable for `myVoucherItems`.
 */
const toOwnedVoucherItem = (payload: RedeemVoucherResponseDto): UserOwnedVoucherItemDto => ({
  id: payload.id,
  userVoucherId: payload.userVoucherId,
  redemptionId: payload.redemptionId,
  voucherId: payload.voucherId,
  voucherCodeId: payload.voucherCodeId,
  userId: payload.userId,
  codePrefix: payload.codePrefix,
  title: payload.title,
  description: payload.description,
  sourceType: payload.sourceType,
  partnerName: payload.partnerName,
  costCoinPaid: payload.costCoinPaid,
  debitLedgerId: payload.debitLedgerId,
  maskedCode: payload.maskedCode,
  code: payload.code,
  codeRevealed: payload.codeRevealed,
  benefit: payload.benefit,
  conditions: payload.conditions,
  validFrom: payload.validFrom,
  validUntil: payload.validUntil,
  status: payload.status,
  channel: payload.channel,
  orderOrUsageRef: payload.orderOrUsageRef,
  issuedAt: payload.issuedAt,
  redeemedAt: payload.redeemedAt,
  idempotentReplay: payload.idempotentReplay,
});

/**
 * Fetches the authenticated user's referral overview and reward policy (`GET /referrals/me`).
 */
export const fetchMyReferralOverview = createAsyncThunk<
  MyReferralOverviewResponseDto,
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('referralVoucher/fetchMyReferralOverview', async (_arg, thunkApi) => {
  try {
    return await referralVoucherService.getMyReferralOverview();
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải thông tin mã giới thiệu'),
    );
  }
});

/**
 * Submits a friend's referral code (`POST /referrals/apply`) and refreshes overview/wallet balances.
 */
export const submitReferralCode = createAsyncThunk<
  ApplyReferralResponseDto,
  string,
  { rejectValue: BillingApiErrorInfo }
>('referralVoucher/submitReferralCode', async (referralCode, thunkApi) => {
  try {
    const result = await referralVoucherService.applyReferralCode(referralCode);
    void thunkApi.dispatch(fetchMyReferralOverview());
    if (result.coinsGrantedNow > 0) {
      void thunkApi.dispatch(fetchWalletOverview());
    }
    return result;
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể áp dụng mã giới thiệu'));
  }
});

/**
 * Fetches paginated referral history records (`GET /referrals/history`).
 */
export const fetchReferralHistory = createAsyncThunk<
  ReferralHistoryResponseDto,
  ReferralHistoryQueryParams | undefined,
  { rejectValue: BillingApiErrorInfo }
>('referralVoucher/fetchReferralHistory', async (query, thunkApi) => {
  try {
    return await referralVoucherService.getReferralHistory(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải lịch sử giới thiệu bạn bè'),
    );
  }
});

/**
 * Fetches paginated catalog vouchers (`GET /vouchers`).
 */
export const fetchPublicVouchers = createAsyncThunk<
  PublicVouchersResponseDto,
  PublicVouchersQueryParams | undefined,
  { rejectValue: BillingApiErrorInfo }
>('referralVoucher/fetchPublicVouchers', async (query, thunkApi) => {
  try {
    return await referralVoucherService.getPublicVouchers(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách kho voucher'),
    );
  }
});

/**
 * Fetches the authenticated user's owned vouchers (`GET /vouchers/me`) with masked codes by default.
 */
export const fetchMyVouchers = createAsyncThunk<
  MyVouchersResponseDto,
  MyVouchersQueryParams | undefined,
  { rejectValue: BillingApiErrorInfo }
>('referralVoucher/fetchMyVouchers', async (query, thunkApi) => {
  try {
    return await referralVoucherService.getMyVouchers(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải túi voucher của bạn'),
    );
  }
});

/**
 * Redeems Gift Coins for a catalog voucher (`POST /vouchers/:id/redeem`) and immediately syncs
 * `availableCoin` across `walletSlice` and `authSlice`.
 */
export const executeRedeemVoucher = createAsyncThunk<
  RedeemVoucherResponseDto,
  RedeemVoucherInput,
  { rejectValue: BillingApiErrorInfo }
>('referralVoucher/executeRedeemVoucher', async (input, thunkApi) => {
  try {
    const result = await referralVoucherService.redeemVoucher(input);
    thunkApi.dispatch(syncWalletBalances(result.walletBalance));
    thunkApi.dispatch(updateCoinBalance(result.walletBalance.availableCoin));
    return result;
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể đổi voucher lúc này'));
  }
});

/**
 * Reveals the real voucher code on explicit user action (`GET /vouchers/:voucherId?userVoucherId=<id>&revealCode=true`).
 */
export const fetchRevealedVoucherCode = createAsyncThunk<
  RevealOwnedVoucherResult,
  RevealOwnedVoucherParams,
  { rejectValue: BillingApiErrorInfo }
>('referralVoucher/fetchRevealedVoucherCode', async (params, thunkApi) => {
  try {
    return await referralVoucherService.revealOwnedVoucherCode(params);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể hiển thị mã voucher thật'),
    );
  }
});

const referralVoucherSlice = createSlice({
  name: 'referralVoucher',
  initialState,
  reducers: {
    /**
     * Switches between `'overview'` and `'history'` inside `ReferralModal`.
     *
     * @param state - Current Referral & Voucher state.
     * @param action - Target screen (`'overview'` or `'history'`).
     */
    setReferralScreen: (state, action: PayloadAction<ReferralModalScreen>) => {
      state.referralScreen = action.payload;
    },

    /**
     * Updates referral history filters and resets `page` to `1` when status filter changes.
     *
     * @param state - Current Referral & Voucher state.
     * @param action - Partial referral history filter updates.
     */
    setReferralHistoryFilters: (
      state,
      action: PayloadAction<Partial<ReferralHistoryFiltersState>>,
    ) => {
      const updates = action.payload;
      const statusChanged =
        updates.status !== undefined && updates.status !== state.referralHistoryFilters.status;

      state.referralHistoryFilters = {
        page: updates.page ?? (statusChanged ? 1 : state.referralHistoryFilters.page),
        limit: updates.limit ?? state.referralHistoryFilters.limit,
        status: updates.status ?? state.referralHistoryFilters.status,
      };
    },

    /**
     * Clears transient apply-code feedback and error banners inside `ReferralModal`.
     *
     * @param state - Current Referral & Voucher state.
     */
    clearReferralFeedback: (state) => {
      state.applyError = null;
      state.applyErrorCode = null;
      state.lastApplyResult = null;
      state.referralOverviewError = null;
      state.referralHistoryError = null;
    },

    /**
     * Switches the active main tab in `VoucherExchangeModal` and returns to the list step.
     *
     * @param state - Current Referral & Voucher state.
     * @param action - Target tab (`'catalog'` or `'my-vouchers'`).
     */
    setVoucherTab: (state, action: PayloadAction<VoucherModalTab>) => {
      state.voucherTab = action.payload;
      state.voucherStep = { mode: 'list' };
      state.redeemError = null;
      state.redeemErrorCode = null;
      state.lastRedeemedVoucher = null;
      state.revealError = null;
    },

    /**
     * Opens the inline detail & redeem confirmation step for a catalog voucher (`onBack` enabled).
     *
     * @param state - Current Referral & Voucher state.
     * @param action - Catalog `voucherId` to inspect.
     */
    openCatalogVoucherDetail: (state, action: PayloadAction<string>) => {
      state.voucherStep = { mode: 'catalog-detail', voucherId: action.payload };
      state.redeemError = null;
      state.redeemErrorCode = null;
      state.lastRedeemedVoucher = null;
      state.revealError = null;
    },

    /**
     * Opens the inline detail & code-reveal step for an owned voucher (`onBack` enabled).
     *
     * @param state - Current Referral & Voucher state.
     * @param action - Owned `userVoucherId` to inspect.
     */
    openOwnedVoucherDetail: (state, action: PayloadAction<string>) => {
      state.voucherStep = { mode: 'owned-detail', userVoucherId: action.payload };
      state.revealError = null;
    },

    /**
     * Returns from an inline voucher detail step back to the active list tab (`onBack`).
     *
     * @param state - Current Referral & Voucher state.
     */
    backToVoucherList: (state) => {
      state.voucherStep = { mode: 'list' };
      state.redeemError = null;
      state.redeemErrorCode = null;
      state.lastRedeemedVoucher = null;
      state.revealError = null;
    },

    /**
     * Updates public catalog filters and resets `page` to `1` when search/source/toggle criteria change.
     *
     * @param state - Current Referral & Voucher state.
     * @param action - Partial catalog filter updates.
     */
    setCatalogFilters: (state, action: PayloadAction<Partial<VoucherCatalogFiltersState>>) => {
      const updates = action.payload;
      const criteriaChanged =
        (updates.sourceType !== undefined &&
          updates.sourceType !== state.catalogFilters.sourceType) ||
        (updates.search !== undefined && updates.search !== state.catalogFilters.search) ||
        (updates.affordableOnly !== undefined &&
          updates.affordableOnly !== state.catalogFilters.affordableOnly) ||
        (updates.includeOutOfStock !== undefined &&
          updates.includeOutOfStock !== state.catalogFilters.includeOutOfStock);

      state.catalogFilters = {
        page: updates.page ?? (criteriaChanged ? 1 : state.catalogFilters.page),
        limit: updates.limit ?? state.catalogFilters.limit,
        sourceType: updates.sourceType ?? state.catalogFilters.sourceType,
        search: updates.search ?? state.catalogFilters.search,
        affordableOnly: updates.affordableOnly ?? state.catalogFilters.affordableOnly,
        includeOutOfStock: updates.includeOutOfStock ?? state.catalogFilters.includeOutOfStock,
      };
    },

    /**
     * Updates owned voucher filters and resets `page` to `1` when status, channel, or search criteria change.
     *
     * @param state - Current Referral & Voucher state.
     * @param action - Partial owned voucher filter updates.
     */
    setMyVouchersFilters: (state, action: PayloadAction<Partial<MyVouchersFiltersState>>) => {
      const updates = action.payload;
      const criteriaChanged =
        (updates.status !== undefined && updates.status !== state.myVouchersFilters.status) ||
        (updates.channel !== undefined && updates.channel !== state.myVouchersFilters.channel) ||
        (updates.search !== undefined && updates.search !== state.myVouchersFilters.search);

      state.myVouchersFilters = {
        page: updates.page ?? (criteriaChanged ? 1 : state.myVouchersFilters.page),
        limit: updates.limit ?? state.myVouchersFilters.limit,
        status: updates.status ?? state.myVouchersFilters.status,
        channel: updates.channel ?? state.myVouchersFilters.channel,
        search: updates.search ?? state.myVouchersFilters.search,
      };
    },

    /**
     * Clears transient voucher redeem and code-reveal errors.
     *
     * @param state - Current Referral & Voucher state.
     */
    clearVoucherFeedback: (state) => {
      state.redeemError = null;
      state.redeemErrorCode = null;
      state.revealError = null;
      state.catalogError = null;
      state.myVouchersError = null;
    },

    /**
     * Resets the Referral & Voucher slice back to its initial clean state.
     *
     * @returns Fresh `ReferralVoucherState` snapshot.
     */
    resetReferralVoucherState: () => createInitialReferralVoucherState(),
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyReferralOverview.pending, (state) => {
        state.referralOverviewStatus = 'loading';
        state.referralOverviewError = null;
      })
      .addCase(fetchMyReferralOverview.fulfilled, (state, action) => {
        state.referralOverviewStatus = 'succeeded';
        state.referralOverviewError = null;
        state.referralOverview = action.payload;
      })
      .addCase(fetchMyReferralOverview.rejected, (state, action) => {
        state.referralOverviewStatus = 'failed';
        state.referralOverviewError =
          action.payload?.message ??
          action.error.message ??
          'Không thể tải thông tin mã giới thiệu';
      })
      .addCase(submitReferralCode.pending, (state) => {
        state.applyStatus = 'loading';
        state.applyError = null;
        state.applyErrorCode = null;
      })
      .addCase(submitReferralCode.fulfilled, (state, action) => {
        state.applyStatus = 'succeeded';
        state.applyError = null;
        state.applyErrorCode = null;
        state.lastApplyResult = action.payload;
        if (state.referralOverview) {
          state.referralOverview.appliedReferralCode = action.payload.referralCode;
          state.referralOverview.appliedByReferrerUserId = action.payload.referrerUserId;
        }
      })
      .addCase(submitReferralCode.rejected, (state, action) => {
        state.applyStatus = 'failed';
        state.applyErrorCode = resolveReferralErrorCode(action.payload);
        state.applyError =
          action.payload?.message ?? action.error.message ?? 'Không thể áp dụng mã giới thiệu';
      })
      .addCase(fetchReferralHistory.pending, (state) => {
        state.referralHistoryStatus = 'loading';
        state.referralHistoryError = null;
      })
      .addCase(fetchReferralHistory.fulfilled, (state, action) => {
        state.referralHistoryStatus = 'succeeded';
        state.referralHistoryError = null;
        state.referralHistoryItems = action.payload.items ?? [];
        state.referralHistoryMeta = action.payload.meta ?? createInitialMeta(10);
      })
      .addCase(fetchReferralHistory.rejected, (state, action) => {
        state.referralHistoryStatus = 'failed';
        state.referralHistoryError =
          action.payload?.message ??
          action.error.message ??
          'Không thể tải lịch sử giới thiệu bạn bè';
      })
      .addCase(fetchPublicVouchers.pending, (state) => {
        state.catalogStatus = 'loading';
        state.catalogError = null;
      })
      .addCase(fetchPublicVouchers.fulfilled, (state, action) => {
        state.catalogStatus = 'succeeded';
        state.catalogError = null;
        state.catalogItems = action.payload.items ?? [];
        state.catalogMeta = action.payload.meta ?? createInitialMeta(8);
      })
      .addCase(fetchPublicVouchers.rejected, (state, action) => {
        state.catalogStatus = 'failed';
        state.catalogError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải danh sách kho voucher';
      })
      .addCase(fetchMyVouchers.pending, (state) => {
        state.myVouchersStatus = 'loading';
        state.myVouchersError = null;
      })
      .addCase(fetchMyVouchers.fulfilled, (state, action) => {
        state.myVouchersStatus = 'succeeded';
        state.myVouchersError = null;
        const incoming = action.payload.items ?? [];
        state.myVoucherItems = incoming.map((item) => {
          const cachedCode = state.revealedCodesByUserVoucherId[item.userVoucherId];
          if (cachedCode) {
            return {
              ...item,
              code: cachedCode,
              codeRevealed: true,
            };
          }
          return item;
        });
        state.myVouchersMeta = action.payload.meta ?? createInitialMeta(8);
        if (action.payload.summary) {
          state.myVouchersSummary = action.payload.summary;
        }
      })
      .addCase(fetchMyVouchers.rejected, (state, action) => {
        state.myVouchersStatus = 'failed';
        state.myVouchersError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải túi voucher của bạn';
      })
      .addCase(executeRedeemVoucher.pending, (state) => {
        state.redeemStatus = 'loading';
        state.redeemError = null;
        state.redeemErrorCode = null;
      })
      .addCase(executeRedeemVoucher.fulfilled, (state, action) => {
        const { payload } = action;
        state.redeemStatus = 'succeeded';
        state.redeemError = null;
        state.redeemErrorCode = null;
        state.lastRedeemedVoucher = payload;

        for (const catalogItem of state.catalogItems) {
          if (catalogItem.voucherId === payload.voucherId || catalogItem.id === payload.voucherId) {
            catalogItem.availableQuantity = payload.remainingAvailableQuantity;
            catalogItem.inStock = payload.remainingAvailableQuantity > 0;
            catalogItem.myRedeemedCount = payload.userRedeemedCountForVoucher;
            catalogItem.remainingQuotaForMe = payload.remainingUserQuota;
            catalogItem.isRedeemable =
              payload.remainingAvailableQuantity > 0 && payload.remainingUserQuota > 0;
          }
        }

        const ownedEntry = toOwnedVoucherItem(payload);
        const existingIndex = state.myVoucherItems.findIndex(
          (item) => item.userVoucherId === ownedEntry.userVoucherId,
        );
        if (existingIndex === -1) {
          state.myVoucherItems = [ownedEntry, ...state.myVoucherItems];
          state.myVouchersMeta.total += 1;
          if (state.myVouchersSummary) {
            state.myVouchersSummary.totalAll += 1;
            state.myVouchersSummary.exchangedCount += 1;
            state.myVouchersSummary.usableCount += 1;
          }
        } else {
          state.myVoucherItems[existingIndex] = ownedEntry;
        }
      })
      .addCase(executeRedeemVoucher.rejected, (state, action) => {
        state.redeemStatus = 'failed';
        state.redeemErrorCode = resolveVoucherErrorCode(action.payload);
        state.redeemError =
          action.payload?.message ?? action.error.message ?? 'Không thể đổi voucher lúc này';
      })
      .addCase(fetchRevealedVoucherCode.pending, (state, action) => {
        state.revealingUserVoucherId = action.meta.arg.userVoucherId;
        state.revealError = null;
      })
      .addCase(fetchRevealedVoucherCode.fulfilled, (state, action) => {
        const { userVoucherId, code, maskedCode, codeRevealed } = action.payload;
        state.revealingUserVoucherId = null;
        state.revealError = null;

        if (code) {
          state.revealedCodesByUserVoucherId[userVoucherId] = code;
        }

        for (const item of state.myVoucherItems) {
          if (item.userVoucherId === userVoucherId) {
            item.code = code ?? item.code;
            item.maskedCode = maskedCode ?? item.maskedCode;
            item.codeRevealed = codeRevealed;
          }
        }

        if (state.lastRedeemedVoucher?.userVoucherId === userVoucherId) {
          state.lastRedeemedVoucher.code = code ?? state.lastRedeemedVoucher.code;
          state.lastRedeemedVoucher.maskedCode = maskedCode ?? state.lastRedeemedVoucher.maskedCode;
          state.lastRedeemedVoucher.codeRevealed = codeRevealed;
        }
      })
      .addCase(fetchRevealedVoucherCode.rejected, (state, action) => {
        state.revealingUserVoucherId = null;
        state.revealError =
          action.payload?.message ?? action.error.message ?? 'Không thể hiển thị mã voucher thật';
      });
  },
});

export const {
  setReferralScreen,
  setReferralHistoryFilters,
  clearReferralFeedback,
  setVoucherTab,
  openCatalogVoucherDetail,
  openOwnedVoucherDetail,
  backToVoucherList,
  setCatalogFilters,
  setMyVouchersFilters,
  clearVoucherFeedback,
  resetReferralVoucherState,
} = referralVoucherSlice.actions;

export const referralVoucherReducer = referralVoucherSlice.reducer;
