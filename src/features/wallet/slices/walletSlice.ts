import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { updateCoinBalance } from '@/features/auth/slices/authSlice';
import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';
import { extractBillingError } from '@/features/billing/utils/billingHttp';
import { walletService } from '@/features/wallet/services/walletService';
import type {
  CheckinStatusQueryParams,
  CheckinStatusResponseDto,
  CheckinSubmitResponseDto,
  WalletLedgerFiltersState,
  WalletLedgerQueryParams,
  WalletLedgerResponseDto,
  WalletLuckySpinSyncPayload,
  WalletResponseDto,
  WalletState,
} from '@/features/wallet/types/wallet.types';
import { getCurrentHoChiMinhMonth, isValidWalletMonth } from '@/validations/WalletValidation';

const MAX_RECENT_LEDGERS = 5;

/**
 * Creates a clean initial state for the Wallet Redux slice.
 *
 * @returns Default `WalletState` snapshot.
 */
const createInitialWalletState = (): WalletState => ({
  wallet: null,
  overviewStatus: 'idle',
  overviewError: null,

  checkinStatus: null,
  checkinFetchStatus: 'idle',
  checkinFetchError: null,
  checkinSelectedMonth: getCurrentHoChiMinhMonth(),

  checkinSubmitStatus: 'idle',
  checkinSubmitError: null,
  lastCheckinCoinsEarned: null,
  alreadyCheckedInNotice: false,

  ledgerItems: [],
  ledgerPage: 1,
  ledgerPageSize: 10,
  ledgerTotal: 0,
  ledgerTotalPages: 1,
  ledgerHasNextPage: false,
  ledgerStatus: 'idle',
  ledgerError: null,
  ledgerFilters: {
    page: 1,
    pageSize: 10,
    type: 'ALL',
    month: '',
    sort: 'createdAt:desc',
    source: '',
  },
});

const initialState: WalletState = createInitialWalletState();

/**
 * Resolves the next ledger month filter string, keeping the existing value if invalid.
 *
 * @param currentMonth - Existing month filter in state.
 * @param candidate - Incoming optional month filter update.
 * @returns Validated `YYYY-MM` string or empty string for all months.
 */
const resolveNextFilterMonth = (currentMonth: string, candidate: string | undefined): string => {
  if (candidate === undefined) {
    return currentMonth;
  }

  const trimmed = candidate.trim();
  if (trimmed.length === 0 || isValidWalletMonth(trimmed)) {
    return trimmed;
  }

  return currentMonth;
};

/**
 * Checks whether a rejected check-in error indicates the user already checked in today (`409`).
 *
 * @param errorInfo - Structured error payload from `extractBillingError`.
 * @returns `true` when HTTP status is `409` or code is `ALREADY_CHECKED_IN_TODAY`.
 */
export const isAlreadyCheckedInError = (errorInfo: BillingApiErrorInfo | undefined): boolean => {
  if (!errorInfo) {
    return false;
  }

  return (
    errorInfo.status === 409 ||
    errorInfo.errorCode.toUpperCase() === 'ALREADY_CHECKED_IN_TODAY' ||
    errorInfo.message.toUpperCase().includes('ALREADY_CHECKED_IN_TODAY')
  );
};

/**
 * Fetches wallet overview balances, streak info, and 5 most recent ledger entries (`GET /wallet`).
 */
export const fetchWalletOverview = createAsyncThunk<
  WalletResponseDto,
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('wallet/fetchWalletOverview', async (_arg, thunkApi) => {
  try {
    const data = await walletService.getWallet();
    thunkApi.dispatch(updateCoinBalance(data.availableCoin));
    return data;
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải thông tin Ví Gift Coin'),
    );
  }
});

/**
 * Fetches daily check-in status, reward schedule, and monthly calendar (`GET /wallet/checkin/status`).
 */
export const fetchCheckinStatus = createAsyncThunk<
  CheckinStatusResponseDto,
  CheckinStatusQueryParams | undefined,
  { rejectValue: BillingApiErrorInfo }
>('wallet/fetchCheckinStatus', async (query, thunkApi) => {
  try {
    return await walletService.getCheckinStatus(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải lịch điểm danh tháng'),
    );
  }
});

/**
 * Submits today's daily streak check-in (`POST /wallet/checkin`) with an empty `{}` body.
 */
export const submitDailyCheckin = createAsyncThunk<
  CheckinSubmitResponseDto,
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('wallet/submitDailyCheckin', async (_arg, thunkApi) => {
  try {
    const result = await walletService.submitCheckin();
    thunkApi.dispatch(updateCoinBalance(result.coinBalance));
    return result;
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể thực hiện điểm danh hôm nay'),
    );
  }
});

/**
 * Fetches paginated balance ledger entries (`GET /wallet/ledger`).
 */
export const fetchWalletLedger = createAsyncThunk<
  WalletLedgerResponseDto,
  WalletLedgerQueryParams | undefined,
  { rejectValue: BillingApiErrorInfo }
>('wallet/fetchWalletLedger', async (query, thunkApi) => {
  try {
    return await walletService.getLedger(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải sổ cái biến động số dư'),
    );
  }
});

const walletSlice = createSlice({
  name: 'wallet',
  initialState,
  reducers: {
    /**
     * Clears transient error and check-in toast banners in the wallet view.
     *
     * @param state - Current wallet Redux state.
     */
    clearWalletFeedback: (state) => {
      state.overviewError = null;
      state.checkinFetchError = null;
      state.checkinSubmitError = null;
      state.ledgerError = null;
      state.lastCheckinCoinsEarned = null;
      state.alreadyCheckedInNotice = false;
    },

    /**
     * Updates the selected `YYYY-MM` month for the check-in calendar modal.
     *
     * @param state - Current wallet Redux state.
     * @param action - Validated `YYYY-MM` month string.
     */
    setCheckinSelectedMonth: (state, action: PayloadAction<string>) => {
      if (isValidWalletMonth(action.payload)) {
        state.checkinSelectedMonth = action.payload.trim();
      }
    },

    /**
     * Updates ledger filter criteria and resets pagination to page 1 when non-page filters change.
     *
     * @param state - Current wallet Redux state.
     * @param action - Partial ledger filter updates.
     */
    setLedgerFilters: (state, action: PayloadAction<Partial<WalletLedgerFiltersState>>) => {
      const updates = action.payload;
      const nextMonth = resolveNextFilterMonth(state.ledgerFilters.month, updates.month);

      const filterChanged =
        (updates.type !== undefined && updates.type !== state.ledgerFilters.type) ||
        nextMonth !== state.ledgerFilters.month ||
        (updates.sort !== undefined && updates.sort !== state.ledgerFilters.sort) ||
        (updates.source !== undefined && updates.source !== state.ledgerFilters.source);

      state.ledgerFilters = {
        page: updates.page ?? (filterChanged ? 1 : state.ledgerFilters.page),
        pageSize: updates.pageSize ?? state.ledgerFilters.pageSize,
        type: updates.type ?? state.ledgerFilters.type,
        month: nextMonth,
        sort: updates.sort ?? state.ledgerFilters.sort,
        source: updates.source ?? state.ledgerFilters.source,
      };
    },

    /**
     * Synchronizes wallet balances and daily free spin quota after a Lucky Spin completes.
     *
     * @param state - Current wallet Redux state.
     * @param action - Updated coin balances and remaining free spins from `POST /wallet/lucky-spin`.
     */
    syncWalletFromLuckySpin: (state, action: PayloadAction<WalletLuckySpinSyncPayload>) => {
      if (!state.wallet) {
        return;
      }

      const next = action.payload;
      state.wallet.coinBalance = next.coinBalance;
      state.wallet.availableCoin = next.availableCoin;
      state.wallet.lockedCoin = next.lockedCoin;
      state.wallet.totalCoin = next.availableCoin + next.lockedCoin;
      state.wallet.todaySpinsLeft = next.remainingFreeSpinsToday;
    },

    /**
     * Synchronizes wallet balances after a swipe or video reward credits Gift Coin.
     *
     * @param state - Current wallet Redux state.
     * @param action - New total coin balance returned by the reward endpoint.
     */
    syncWalletCoinBalance: (state, action: PayloadAction<number>) => {
      if (!state.wallet || !Number.isFinite(action.payload)) {
        return;
      }

      const { lockedCoin } = state.wallet;
      state.wallet.coinBalance = action.payload;
      state.wallet.availableCoin = Math.max(0, action.payload - lockedCoin);
      state.wallet.totalCoin = action.payload;
    },

    /**
     * Synchronizes available, locked, and total Gift Coin balances after a voucher redemption.
     *
     * @param state - Current wallet Redux state.
     * @param action - Real-time `walletBalance` snapshot returned by `POST /vouchers/:id/redeem`.
     */
    syncWalletBalances: (
      state,
      action: PayloadAction<{ availableCoin: number; lockedCoin: number; totalCoin: number }>,
    ) => {
      if (!state.wallet) {
        return;
      }

      const next = action.payload;
      state.wallet.availableCoin = next.availableCoin;
      state.wallet.lockedCoin = next.lockedCoin;
      state.wallet.totalCoin = next.totalCoin;
      state.wallet.coinBalance = next.totalCoin;
    },

    /**
     * Resets the wallet slice back to its initial unauthenticated state.
     *
     * @returns Fresh initial `WalletState`.
     */
    resetWalletState: () => createInitialWalletState(),
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWalletOverview.pending, (state) => {
        state.overviewStatus = 'loading';
        state.overviewError = null;
      })
      .addCase(fetchWalletOverview.fulfilled, (state, action) => {
        state.overviewStatus = 'succeeded';
        state.overviewError = null;
        state.wallet = action.payload;
      })
      .addCase(fetchWalletOverview.rejected, (state, action) => {
        state.overviewStatus = 'failed';
        state.overviewError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải thông tin Ví Gift Coin';
      })
      .addCase(fetchCheckinStatus.pending, (state, action) => {
        state.checkinFetchStatus = 'loading';
        state.checkinFetchError = null;
        const requestedMonth = action.meta.arg?.month;
        if (isValidWalletMonth(requestedMonth)) {
          state.checkinSelectedMonth = requestedMonth.trim();
        }
      })
      .addCase(fetchCheckinStatus.fulfilled, (state, action) => {
        state.checkinFetchStatus = 'succeeded';
        state.checkinFetchError = null;
        state.checkinStatus = action.payload;
        if (isValidWalletMonth(action.payload.month)) {
          state.checkinSelectedMonth = action.payload.month;
        }
      })
      .addCase(fetchCheckinStatus.rejected, (state, action) => {
        state.checkinFetchStatus = 'failed';
        state.checkinFetchError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải lịch điểm danh tháng';
      })
      .addCase(submitDailyCheckin.pending, (state) => {
        state.checkinSubmitStatus = 'loading';
        state.checkinSubmitError = null;
        state.lastCheckinCoinsEarned = null;
        state.alreadyCheckedInNotice = false;
      })
      .addCase(submitDailyCheckin.fulfilled, (state, action) => {
        const result = action.payload;
        state.checkinSubmitStatus = 'succeeded';
        state.checkinSubmitError = null;
        state.lastCheckinCoinsEarned = result.coinsEarned;
        state.alreadyCheckedInNotice = false;

        if (state.wallet) {
          const { lockedCoin } = state.wallet;
          const nextAvailableCoin = Math.max(0, result.coinBalance - lockedCoin);
          const resolvedAvailable =
            result.coinBalance >= state.wallet.availableCoin
              ? result.coinBalance
              : nextAvailableCoin;

          state.wallet.coinBalance = result.coinBalance;
          state.wallet.availableCoin = resolvedAvailable;
          state.wallet.totalCoin = resolvedAvailable + lockedCoin;
          state.wallet.currentStreak = result.currentStreak;
          state.wallet.todayCheckedIn = true;
          state.wallet.lastCheckinDate =
            state.checkinStatus?.today ?? result.ledger.createdAt.slice(0, 10);

          const filteredExisting = state.wallet.ledgers.filter(
            (entry) => String(entry.id) !== String(result.ledger.id),
          );
          state.wallet.ledgers = [result.ledger, ...filteredExisting].slice(0, MAX_RECENT_LEDGERS);
        }

        if (state.checkinStatus) {
          const todayStr = state.checkinStatus.today;
          state.checkinStatus.todayCheckedIn = true;
          state.checkinStatus.currentStreak = result.currentStreak;
          state.checkinStatus.storedStreak = result.currentStreak;
          state.checkinStatus.streakBroken = false;
          state.checkinStatus.lastCheckinDate = todayStr;

          if (!state.checkinStatus.checkedInDates.includes(todayStr)) {
            state.checkinStatus.checkedInDates = [...state.checkinStatus.checkedInDates, todayStr];
          }

          state.checkinStatus.calendar = state.checkinStatus.calendar.map((cell) =>
            cell.date === todayStr
              ? {
                  ...cell,
                  checkedIn: true,
                  streakDay: result.currentStreak,
                  coinsEarned: result.coinsEarned,
                }
              : cell,
          );
        }
      })
      .addCase(submitDailyCheckin.rejected, (state, action) => {
        if (isAlreadyCheckedInError(action.payload)) {
          state.checkinSubmitStatus = 'succeeded';
          state.checkinSubmitError = null;
          state.lastCheckinCoinsEarned = null;
          state.alreadyCheckedInNotice = true;

          if (state.wallet) {
            state.wallet.todayCheckedIn = true;
          }

          if (state.checkinStatus) {
            const todayStr = state.checkinStatus.today;
            state.checkinStatus.todayCheckedIn = true;
            state.checkinStatus.calendar = state.checkinStatus.calendar.map((cell) =>
              cell.date === todayStr ? { ...cell, checkedIn: true } : cell,
            );
          }

          return;
        }

        state.checkinSubmitStatus = 'failed';
        state.alreadyCheckedInNotice = false;
        state.checkinSubmitError =
          action.payload?.message ??
          action.error.message ??
          'Không thể thực hiện điểm danh hôm nay';
      })
      .addCase(fetchWalletLedger.pending, (state) => {
        state.ledgerStatus = 'loading';
        state.ledgerError = null;
      })
      .addCase(fetchWalletLedger.fulfilled, (state, action) => {
        const { payload } = action;
        const { meta } = payload;
        const items = payload.items ?? payload.data ?? [];

        state.ledgerStatus = 'succeeded';
        state.ledgerError = null;
        state.ledgerItems = items;
        state.ledgerPage = meta?.page ?? payload.page ?? 1;
        state.ledgerPageSize = meta?.pageSize ?? payload.pageSize ?? 10;
        state.ledgerTotal = meta?.total ?? payload.total ?? items.length;
        state.ledgerTotalPages = Math.max(1, meta?.totalPages ?? payload.totalPages ?? 1);
        state.ledgerHasNextPage = meta?.hasNextPage ?? payload.hasNextPage;
      })
      .addCase(fetchWalletLedger.rejected, (state, action) => {
        state.ledgerStatus = 'failed';
        state.ledgerError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải sổ cái biến động số dư';
      });
  },
});

export const {
  clearWalletFeedback,
  setCheckinSelectedMonth,
  setLedgerFilters,
  syncWalletFromLuckySpin,
  syncWalletCoinBalance,
  syncWalletBalances,
  resetWalletState,
} = walletSlice.actions;

export const walletReducer = walletSlice.reducer;
