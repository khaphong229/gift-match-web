/**
 * Redux Slice quản lý trạng thái Vòng Quay May Mắn (`LuckySpinModal`) & Lịch sử lượt quay.
 *
 * Giữ kết quả quay trong `pendingSpinResult` suốt 4 giây bánh xe xoay giảm tốc;
 * chỉ công bố giải thưởng và đồng bộ `availableCoin` lên Header khi hiệu ứng kết thúc.
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { updateCoinBalance } from '@/features/auth/slices/authSlice';
import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';
import { extractBillingError } from '@/features/billing/utils/billingHttp';
import { luckySpinService } from '@/features/wallet/services/luckySpinService';
import { syncWalletFromLuckySpin } from '@/features/wallet/slices/walletSlice';
import type {
  ExecuteLuckySpinRequestDto,
  ExecuteLuckySpinResponseDto,
  LuckySpinConfigResponseDto,
  LuckySpinHistoryFiltersState,
  LuckySpinHistoryItemDto,
  LuckySpinHistoryQueryParams,
  LuckySpinHistoryResponseDto,
  LuckySpinModalView,
  LuckySpinState,
  LuckySpinTodayQuotaDto,
} from '@/features/wallet/types/luckySpin.types';
import {
  calculateWheelTargetRotation,
  resolveLuckySpinErrorCode,
} from '@/features/wallet/types/luckySpin.types';

const DEFAULT_HISTORY_LIMIT = 10;

/**
 * Creates a clean initial Redux state for the Lucky Spin slice.
 *
 * @returns Fresh `LuckySpinState` snapshot.
 */
const createInitialLuckySpinState = (): LuckySpinState => ({
  activeView: 'wheel',

  config: null,
  configStatus: 'idle',
  configError: null,
  configErrorCode: null,

  spinStatus: 'idle',
  isWheelAnimating: false,
  wheelRotationDeg: 0,
  pendingSpinResult: null,
  lastSpinResult: null,
  isRewardModalOpen: false,
  spinError: null,
  spinErrorCode: null,

  todayQuota: null,
  historyItems: [],
  historyPage: 1,
  historyLimit: DEFAULT_HISTORY_LIMIT,
  historyTotal: 0,
  historyTotalPages: 1,
  historyStatus: 'idle',
  historyError: null,
  historyFilters: {
    page: 1,
    limit: DEFAULT_HISTORY_LIMIT,
    mode: 'ALL',
    rewardType: 'ALL',
    fromDate: '',
    toDate: '',
  },
});

const initialState: LuckySpinState = createInitialLuckySpinState();

/**
 * Builds an updated `LuckySpinTodayQuotaDto` after revealing a completed spin result.
 *
 * @param currentQuota - Existing quota snapshot or `null`.
 * @param result - Completed spin response payload from `POST /wallet/lucky-spin`.
 * @returns Updated `LuckySpinTodayQuotaDto` snapshot.
 */
const buildUpdatedTodayQuota = (
  currentQuota: LuckySpinTodayQuotaDto | null,
  result: ExecuteLuckySpinResponseDto,
): LuckySpinTodayQuotaDto => {
  const paidIncrement = result.mode === 'PAID' && !result.idempotentReplay ? 1 : 0;

  if (!currentQuota) {
    return {
      todayDate: result.spinDate,
      baseDailyFreeSpins: Math.max(0, result.dailyFreeSpinsTotal - result.extraSpinsWon),
      extraFreeSpinsWonToday: result.extraSpinsWon,
      totalDailyFreeSpins: result.dailyFreeSpinsTotal,
      usedFreeSpinsToday: result.usedFreeSpinsToday,
      remainingFreeSpinsToday: result.remainingFreeSpinsToday,
      usedPaidSpinsToday: paidIncrement,
    };
  }

  const extraIncrement = result.idempotentReplay ? 0 : result.extraSpinsWon;

  return {
    ...currentQuota,
    todayDate: result.spinDate,
    extraFreeSpinsWonToday: currentQuota.extraFreeSpinsWonToday + extraIncrement,
    totalDailyFreeSpins: result.dailyFreeSpinsTotal,
    usedFreeSpinsToday: result.usedFreeSpinsToday,
    remainingFreeSpinsToday: result.remainingFreeSpinsToday,
    usedPaidSpinsToday: currentQuota.usedPaidSpinsToday + paidIncrement,
  };
};

/**
 * Checks whether a revealed spin matches the active history filter criteria on page 1.
 *
 * @param filters - Active history filter state.
 * @param result - Completed spin response payload.
 * @returns `true` when the item should be prepended into `historyItems`.
 */
const matchesFirstPageHistoryFilter = (
  filters: LuckySpinHistoryFiltersState,
  result: ExecuteLuckySpinResponseDto,
): boolean => {
  if (filters.page !== 1) {
    return false;
  }
  if (filters.mode !== 'ALL' && filters.mode !== result.mode) {
    return false;
  }
  if (filters.rewardType !== 'ALL' && filters.rewardType !== result.rewardType) {
    return false;
  }
  if (filters.fromDate.length > 0 && result.spinDate < filters.fromDate) {
    return false;
  }
  if (filters.toDate.length > 0 && result.spinDate > filters.toDate) {
    return false;
  }
  return true;
};

/**
 * Maps an `ExecuteLuckySpinResponseDto` into a `LuckySpinHistoryItemDto` for optimistic history display.
 *
 * @param result - Completed spin response payload.
 * @returns History log item DTO.
 */
const mapSpinResultToHistoryItem = (
  result: ExecuteLuckySpinResponseDto,
): LuckySpinHistoryItemDto => ({
  spinLogId: result.spinLogId,
  spinDate: result.spinDate,
  mode: result.mode,
  configVersion: result.configVersion,
  rewardId: result.rewardId,
  rewardName: result.rewardName,
  rewardType: result.rewardType,
  paidCostCoin: result.paidCostCoin,
  coinsWon: result.coinsWon,
  extraSpinsWon: result.extraSpinsWon,
  debitLedgerId: result.debitLedgerId,
  rewardLedgerId: result.rewardLedgerId,
  createdAt: new Date().toISOString(),
});

/**
 * Fetches active wheel slots and free/paid spin policy (`GET /wallet/lucky-spin/config`).
 */
export const fetchLuckySpinConfig = createAsyncThunk<
  LuckySpinConfigResponseDto,
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('luckySpin/fetchConfig', async (_arg, thunkApi) => {
  try {
    return await luckySpinService.getConfig();
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải cấu hình Vòng quay may mắn'),
    );
  }
});

/**
 * Executes a Lucky Spin (`POST /wallet/lucky-spin`).
 * Stores the server outcome in `pendingSpinResult` so balances only update after the 4s wheel spin.
 */
export const executeLuckySpin = createAsyncThunk<
  ExecuteLuckySpinResponseDto,
  ExecuteLuckySpinRequestDto,
  { rejectValue: BillingApiErrorInfo }
>('luckySpin/executeSpin', async (payload, thunkApi) => {
  try {
    return await luckySpinService.executeSpin(payload);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể thực hiện lượt quay lúc này'),
    );
  }
});

/**
 * Fetches paginated spin history and today's free/paid spin quota (`GET /wallet/lucky-spin/history`).
 */
export const fetchLuckySpinHistory = createAsyncThunk<
  LuckySpinHistoryResponseDto,
  LuckySpinHistoryQueryParams,
  { rejectValue: BillingApiErrorInfo }
>('luckySpin/fetchHistory', async (query, thunkApi) => {
  try {
    return await luckySpinService.getHistory(query);
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể tải lịch sử lượt quay'));
  }
});

const luckySpinSlice = createSlice({
  name: 'luckySpin',
  initialState,
  reducers: {
    /**
     * Switches between the primary wheel view and the spin history view inside `LuckySpinModal`.
     *
     * @param state - Current Lucky Spin Redux state.
     * @param action - Target internal modal screen (`wheel` or `history`).
     */
    setLuckySpinModalView: (state, action: PayloadAction<LuckySpinModalView>) => {
      state.activeView = action.payload;
    },

    /**
     * Reveals `pendingSpinResult` once the 4-second wheel animation finishes (or when modal closes early).
     *
     * @param state - Current Lucky Spin Redux state.
     */
    revealLuckySpinResult: (state) => {
      const result = state.pendingSpinResult;
      if (!result) {
        state.isWheelAnimating = false;
        return;
      }

      state.pendingSpinResult = null;
      state.lastSpinResult = result;
      state.isRewardModalOpen = true;
      state.isWheelAnimating = false;
      state.todayQuota = buildUpdatedTodayQuota(state.todayQuota, result);

      const alreadyExists = state.historyItems.some((item) => item.spinLogId === result.spinLogId);
      if (!alreadyExists && matchesFirstPageHistoryFilter(state.historyFilters, result)) {
        const nextItem = mapSpinResultToHistoryItem(result);
        state.historyItems = [nextItem, ...state.historyItems].slice(0, state.historyLimit);
        state.historyTotal += 1;
        state.historyTotalPages = Math.max(
          1,
          Math.ceil(state.historyTotal / Math.max(1, state.historyLimit)),
        );
      }
    },

    /**
     * Updates history filter parameters and resets pagination to page 1 when filter criteria change.
     *
     * @param state - Current Lucky Spin Redux state.
     * @param action - Partial filter updates.
     */
    setLuckySpinHistoryFilters: (
      state,
      action: PayloadAction<Partial<LuckySpinHistoryFiltersState>>,
    ) => {
      const updates = action.payload;
      const nextMode = updates.mode ?? state.historyFilters.mode;
      const nextRewardType = updates.rewardType ?? state.historyFilters.rewardType;
      const nextFromDate =
        updates.fromDate === undefined ? state.historyFilters.fromDate : updates.fromDate.trim();
      const nextToDate =
        updates.toDate === undefined ? state.historyFilters.toDate : updates.toDate.trim();

      const criteriaChanged =
        nextMode !== state.historyFilters.mode ||
        nextRewardType !== state.historyFilters.rewardType ||
        nextFromDate !== state.historyFilters.fromDate ||
        nextToDate !== state.historyFilters.toDate;

      state.historyFilters = {
        page: updates.page ?? (criteriaChanged ? 1 : state.historyFilters.page),
        limit: updates.limit ?? state.historyFilters.limit,
        mode: nextMode,
        rewardType: nextRewardType,
        fromDate: nextFromDate,
        toDate: nextToDate,
      };
    },

    /**
     * Closes the standalone congratulations/result popup while preserving `lastSpinResult` on the wheel screen.
     *
     * @param state - Current Lucky Spin Redux state.
     */
    dismissLuckySpinRewardModal: (state) => {
      state.isRewardModalOpen = false;
    },

    /**
     * Clears transient spin and history error banners without dismissing the reward modal.
     *
     * @param state - Current Lucky Spin Redux state.
     */
    clearLuckySpinErrors: (state) => {
      state.spinError = null;
      state.spinErrorCode = null;
      state.historyError = null;
    },

    /**
     * Clears transient error banners and last-won celebration card inside `LuckySpinModal`.
     *
     * @param state - Current Lucky Spin Redux state.
     */
    clearLuckySpinFeedback: (state) => {
      state.spinError = null;
      state.spinErrorCode = null;
      state.historyError = null;
      state.lastSpinResult = null;
      state.isRewardModalOpen = false;
    },

    /**
     * Resets the Lucky Spin slice back to its clean initial state.
     *
     * @returns Fresh `LuckySpinState`.
     */
    resetLuckySpinState: () => createInitialLuckySpinState(),
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLuckySpinConfig.pending, (state) => {
        state.configStatus = 'loading';
        state.configError = null;
        state.configErrorCode = null;
      })
      .addCase(fetchLuckySpinConfig.fulfilled, (state, action) => {
        state.configStatus = 'succeeded';
        state.configError = null;
        state.configErrorCode = null;
        state.config = action.payload;
      })
      .addCase(fetchLuckySpinConfig.rejected, (state, action) => {
        state.configStatus = 'failed';
        state.configErrorCode = resolveLuckySpinErrorCode(action.payload);
        state.configError =
          action.payload?.message ??
          action.error.message ??
          'Không thể tải cấu hình Vòng quay may mắn';
      })
      .addCase(executeLuckySpin.pending, (state) => {
        state.spinStatus = 'loading';
        state.spinError = null;
        state.spinErrorCode = null;
        state.lastSpinResult = null;
        state.isRewardModalOpen = false;
      })
      .addCase(executeLuckySpin.fulfilled, (state, action) => {
        const result = action.payload;
        const slots = state.config?.slots ?? [];

        state.spinStatus = 'succeeded';
        state.spinError = null;
        state.spinErrorCode = null;
        state.pendingSpinResult = result;
        state.isRewardModalOpen = false;
        state.isWheelAnimating = true;
        state.wheelRotationDeg = calculateWheelTargetRotation(
          state.wheelRotationDeg,
          slots,
          result.rewardId,
        );
      })
      .addCase(executeLuckySpin.rejected, (state, action) => {
        const matchedCode = resolveLuckySpinErrorCode(action.payload);

        state.spinStatus = 'failed';
        state.isWheelAnimating = false;
        state.pendingSpinResult = null;
        state.isRewardModalOpen = false;
        state.spinErrorCode = matchedCode;
        state.spinError =
          action.payload?.message ??
          action.error.message ??
          'Không thể thực hiện lượt quay lúc này';

        if (matchedCode === 'DAILY_FREE_SPIN_QUOTA_EXCEEDED' && state.todayQuota) {
          state.todayQuota.remainingFreeSpinsToday = 0;
        }
      })
      .addCase(fetchLuckySpinHistory.pending, (state) => {
        state.historyStatus = 'loading';
        state.historyError = null;
      })
      .addCase(fetchLuckySpinHistory.fulfilled, (state, action) => {
        const { payload } = action;

        state.historyStatus = 'succeeded';
        state.historyError = null;
        state.todayQuota = payload.todayQuota;
        state.historyItems = payload.items;
        state.historyPage = payload.page;
        state.historyLimit = payload.limit;
        state.historyTotal = payload.total;
        state.historyTotalPages = Math.max(1, payload.totalPages);
      })
      .addCase(fetchLuckySpinHistory.rejected, (state, action) => {
        state.historyStatus = 'failed';
        state.historyError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải lịch sử lượt quay';
      });
  },
});

export const {
  setLuckySpinModalView,
  revealLuckySpinResult,
  setLuckySpinHistoryFilters,
  dismissLuckySpinRewardModal,
  clearLuckySpinErrors,
  clearLuckySpinFeedback,
  resetLuckySpinState,
} = luckySpinSlice.actions;

/**
 * Commits any pending spin result after the 4-second wheel animation (or early modal close)
 * and synchronizes `availableCoin` across both `walletSlice` and `authSlice` (`UserHeader`).
 */
export const finalizeLuckySpinReveal = createAsyncThunk<
  ExecuteLuckySpinResponseDto | null,
  undefined,
  { state: { luckySpin: LuckySpinState } }
>('luckySpin/finalizeReveal', (_arg, thunkApi) => {
  const pending = thunkApi.getState().luckySpin.pendingSpinResult;
  thunkApi.dispatch(revealLuckySpinResult());

  if (!pending) {
    return null;
  }

  thunkApi.dispatch(
    syncWalletFromLuckySpin({
      coinBalance: pending.coinBalance,
      availableCoin: pending.availableCoin,
      lockedCoin: pending.lockedCoin,
      remainingFreeSpinsToday: pending.remainingFreeSpinsToday,
    }),
  );
  thunkApi.dispatch(updateCoinBalance(pending.availableCoin));

  return pending;
});

export const luckySpinReducer = luckySpinSlice.reducer;
