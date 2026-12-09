/**
 * Redux slice quản lý trạng thái Quy đổi Gift Coin sang VNĐ (`Quote`), Tài khoản Ngân hàng
 * Thụ hưởng (`Bank Accounts`) và Yêu cầu Rút Tiền + Timeline (`Withdrawals`),
 * tự động đồng bộ tức thì `availableCoin` & `lockedCoin` sang `walletSlice` và `authSlice`,
 * đồng thời tự động lấy lại báo giá mới khi gặp lỗi `409 CONVERSION_QUOTE_OUTDATED` / `ALREADY_USED`.
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { updateCoinBalance } from '@/features/auth/slices/authSlice';
import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';
import { extractBillingError } from '@/features/billing/utils/billingHttp';
import { withdrawalService } from '@/features/wallet/services/withdrawalService';
import type {
  BankAccountItemDto,
  BankAccountListQueryParams,
  BankAccountListResponseDto,
  ConversionQuoteResponseDto,
  ConversionRateResponseDto,
  CreateBankAccountInput,
  CreateConversionQuoteInput,
  DeleteBankAccountInput,
  DeleteBankAccountResponseDto,
  LookupBankAccountInput,
  LookupBankAccountResponseDto,
  SubmitWithdrawalInput,
  SupportedUserBankDto,
  VerifyBankAccountInput,
  VerifyBankAccountResponseDto,
  WithdrawalHistoryFiltersState,
  WithdrawalItemDto,
  WithdrawalListQueryParams,
  WithdrawalListResponseDto,
  WithdrawalModalTab,
  WithdrawalPaginationMetaDto,
  WithdrawalState,
} from '@/features/wallet/types/withdrawal.types';
import { resolveWithdrawalErrorCode } from '@/features/wallet/types/withdrawal.types';
import { POPULAR_VIETNAM_BANKS } from '@/validations/WithdrawalValidation';
import { syncWalletBalances } from './walletSlice';

/**
 * Creates a default pagination metadata object for withdrawal history.
 *
 * @param limit - Default page size limit.
 * @returns Initialized `WithdrawalPaginationMetaDto`.
 */
const createInitialMeta = (limit = 8): WithdrawalPaginationMetaDto => ({
  page: 1,
  limit,
  total: 0,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
});

/**
 * Picks the best active beneficiary bank account ID when the current selection is empty or inactive.
 *
 * @param items - Available bank account records.
 * @param currentId - Currently selected bank account ID.
 * @returns Active bank account ID, or empty string when no active account exists.
 */
const resolveActiveBankSelection = (items: BankAccountItemDto[], currentId: string): string => {
  const activeItems = items.filter((item) => item.status === 'ACTIVE');
  if (activeItems.length === 0) {
    return '';
  }

  const keepExisting = activeItems.some((item) => item.id === currentId);
  if (keepExisting) {
    return currentId;
  }

  const verifiedItem = activeItems.find(
    (item) => item.isVerified || item.verificationStatus === 'VERIFIED',
  );
  return verifiedItem?.id ?? activeItems[0]?.id ?? '';
};

/**
 * Updates or removes a disabled beneficiary bank account from state depending on `includeDisabled`.
 *
 * @param options - Current bank list, target bank ID, `includeDisabled` flag, and optional `disabledAt`.
 * @returns Next bank account array.
 */
const updateBankAccountsAfterRemove = (options: {
  items: BankAccountItemDto[];
  targetId: string;
  includeDisabled: boolean;
  disabledAt?: string | null;
  isPermanentDelete?: boolean;
}): BankAccountItemDto[] => {
  if (options.isPermanentDelete || !options.includeDisabled) {
    return options.items.filter((item) => item.id !== options.targetId);
  }

  const effectiveDisabledAt = options.disabledAt ?? new Date().toISOString();
  return options.items.map((item) =>
    item.id === options.targetId
      ? {
          ...item,
          status: 'DISABLED',
          disabledAt: effectiveDisabledAt,
        }
      : item,
  );
};

/**
 * Creates a clean initial state for the Withdrawal Redux slice.
 *
 * @returns Default `WithdrawalState` snapshot.
 */
const createInitialWithdrawalState = (): WithdrawalState => ({
  activeTab: 'convert',
  step: { mode: 'tabs' },

  coinAmountDraft: '',

  conversionRate: null,
  rateStatus: 'idle',
  rateError: null,

  activeQuote: null,
  quoteStatus: 'idle',
  quoteError: null,
  quoteErrorCode: null,
  quoteAutoRefreshedCode: null,

  bankAccounts: [],
  bankActiveCount: 0,
  bankMaxAllowed: 3,
  includeDisabledBanks: false,
  selectedBankAccountId: '',
  banksStatus: 'idle',
  banksError: null,

  supportedBanks: [...POPULAR_VIETNAM_BANKS],
  supportedBanksStatus: 'idle',

  bankMutationStatus: 'idle',
  bankMutationError: null,
  bankMutationErrorCode: null,
  deletingBankAccountId: null,
  verifyingBankAccountId: null,
  bankVerifyResult: null,

  bankLookupStatus: 'idle',
  bankLookupResult: null,
  bankLookupError: null,

  submitStatus: 'idle',
  submitError: null,
  submitErrorCode: null,

  withdrawalItems: [],
  withdrawalMeta: createInitialMeta(8),
  withdrawalFilters: {
    page: 1,
    limit: 8,
    status: 'ALL',
  },
  withdrawalsStatus: 'idle',
  withdrawalsError: null,

  selectedWithdrawalDetail: null,
  detailStatus: 'idle',
  detailError: null,
});

const initialState: WithdrawalState = createInitialWithdrawalState();

/**
 * Fetches conversion rate, fee policy, and withdrawable coin balance (`GET /wallet/conversion-rate`).
 */
export const fetchConversionRate = createAsyncThunk<
  ConversionRateResponseDto,
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/fetchConversionRate', async (_arg, thunkApi) => {
  try {
    const data = await withdrawalService.getConversionRate();
    thunkApi.dispatch(
      syncWalletBalances({
        availableCoin: data.availableCoin,
        lockedCoin: data.lockedCoin,
        totalCoin: data.totalCoin,
      }),
    );
    thunkApi.dispatch(updateCoinBalance(data.availableCoin));
    return data;
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải tỷ giá quy đổi và hạn mức rút xu'),
    );
  }
});

/**
 * Requests a server-calculated conversion quote (`POST /wallet/conversion/quote`).
 * Note: Does not lock user coins (`coinLocked: false`).
 */
export const requestConversionQuote = createAsyncThunk<
  ConversionQuoteResponseDto,
  CreateConversionQuoteInput,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/requestConversionQuote', async (input, thunkApi) => {
  try {
    return await withdrawalService.createConversionQuote(input);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tính báo giá quy đổi lúc này'),
    );
  }
});

/**
 * Fetches beneficiary bank accounts and quota (`GET /wallet/bank-accounts`).
 */
export const fetchBankAccounts = createAsyncThunk<
  BankAccountListResponseDto,
  BankAccountListQueryParams | undefined,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/fetchBankAccounts', async (query, thunkApi) => {
  try {
    return await withdrawalService.getBankAccounts(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách ngân hàng nhận tiền'),
    );
  }
});

/**
 * Fetches Admin-supported beneficiary banks (`GET /wallet/bank-accounts/supported-banks`)
 * with safe fallback to `POPULAR_VIETNAM_BANKS`.
 */
export const fetchSupportedUserBanks = createAsyncThunk<
  SupportedUserBankDto[],
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/fetchSupportedUserBanks', async (_arg, thunkApi) => {
  try {
    return await withdrawalService.getSupportedBanks();
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách ngân hàng được hỗ trợ'),
    );
  }
});

/**
 * Registers a new beneficiary bank account (`POST /wallet/bank-accounts`).
 */
export const addBankAccount = createAsyncThunk<
  BankAccountItemDto,
  CreateBankAccountInput,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/addBankAccount', async (input, thunkApi) => {
  try {
    return await withdrawalService.createBankAccount(input);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể thêm tài khoản ngân hàng thụ hưởng'),
    );
  }
});

/**
 * Disables or deletes a beneficiary bank account (`DELETE /wallet/bank-accounts/:id`).
 */
export const removeBankAccount = createAsyncThunk<
  { id: string; response: DeleteBankAccountResponseDto },
  DeleteBankAccountInput,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/removeBankAccount', async (input, thunkApi) => {
  try {
    const response = await withdrawalService.deleteBankAccount(input);
    return { id: input.id.trim(), response };
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể gỡ tài khoản ngân hàng này'),
    );
  }
});

/**
 * Looks up a beneficiary bank account holder name via VietQR (`POST /wallet/bank-accounts/lookup`).
 */
export const lookupBankAccount = createAsyncThunk<
  LookupBankAccountResponseDto,
  LookupBankAccountInput,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/lookupBankAccount', async (input, thunkApi) => {
  try {
    return await withdrawalService.lookupBankAccount(input);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tra cứu tên chủ tài khoản qua VietQR lúc này'),
    );
  }
});

/**
 * Verifies a beneficiary bank account holder name via provider account inquiry
 * (`POST /wallet/bank-accounts/:id/verify`).
 */
export const verifyBankAccount = createAsyncThunk<
  VerifyBankAccountResponseDto,
  VerifyBankAccountInput,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/verifyBankAccount', async (input, thunkApi) => {
  try {
    return await withdrawalService.verifyBankAccount(input);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể xác minh tài khoản ngân hàng lúc này'),
    );
  }
});

/**
 * Submits a withdrawal order (`POST /wallet/withdrawals`), immediately syncs `availableCoin` & `lockedCoin`
 * into `walletSlice` and `authSlice`, and automatically requests a fresh quote on `409` quote conflicts.
 */
export const submitWithdrawal = createAsyncThunk<
  WithdrawalItemDto,
  SubmitWithdrawalInput,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/submitWithdrawal', async (input, thunkApi) => {
  try {
    const result = await withdrawalService.createWithdrawal({
      quoteId: input.quoteId,
      bankAccountId: input.bankAccountId,
      idempotencyKey: input.idempotencyKey,
    });
    thunkApi.dispatch(syncWalletBalances(result.walletBalance));
    thunkApi.dispatch(updateCoinBalance(result.walletBalance.availableCoin));
    return result;
  } catch (error) {
    const errorInfo = extractBillingError(error, 'Không thể gửi yêu cầu rút tiền lúc này');
    const resolvedCode = resolveWithdrawalErrorCode(errorInfo);

    if (
      (resolvedCode === 'CONVERSION_QUOTE_OUTDATED' ||
        resolvedCode === 'CONVERSION_QUOTE_ALREADY_USED') &&
      input.coinAmount > 0
    ) {
      void thunkApi.dispatch(
        requestConversionQuote({
          coinAmount: input.coinAmount,
          isAutoRefresh: true,
        }),
      );
      void thunkApi.dispatch(fetchConversionRate());
    }

    return thunkApi.rejectWithValue(errorInfo);
  }
});

/**
 * Fetches paginated withdrawal history records (`GET /wallet/withdrawals`).
 */
export const fetchWithdrawals = createAsyncThunk<
  WithdrawalListResponseDto,
  WithdrawalListQueryParams | undefined,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/fetchWithdrawals', async (query, thunkApi) => {
  try {
    return await withdrawalService.getWithdrawals(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải lịch sử đơn rút tiền'),
    );
  }
});

/**
 * Fetches full details and chronological timeline for a single withdrawal (`GET /wallet/withdrawals/:id`).
 */
export const fetchWithdrawalDetail = createAsyncThunk<
  WithdrawalItemDto,
  string,
  { rejectValue: BillingApiErrorInfo }
>('withdrawal/fetchWithdrawalDetail', async (withdrawalId, thunkApi) => {
  try {
    return await withdrawalService.getWithdrawalDetail(withdrawalId);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải chi tiết tiến trình đơn rút tiền'),
    );
  }
});

const withdrawalSlice = createSlice({
  name: 'withdrawal',
  initialState,
  reducers: {
    /**
     * Switches between the 3 root tabs (`convert`, `banks`, `history`) and returns to `'tabs'` step.
     *
     * @param state - Current withdrawal Redux state.
     * @param action - Target tab identifier.
     */
    setWithdrawalTab: (state, action: PayloadAction<WithdrawalModalTab>) => {
      state.activeTab = action.payload;
      state.step = { mode: 'tabs' };
      state.quoteError = null;
      state.quoteErrorCode = null;
      state.submitError = null;
      state.submitErrorCode = null;
      state.bankMutationError = null;
      state.bankMutationErrorCode = null;
      state.bankVerifyResult = null;
      state.bankLookupStatus = 'idle';
      state.bankLookupResult = null;
      state.bankLookupError = null;
    },

    /**
     * Clears the transient VietQR bank account holder lookup result and error.
     *
     * @param state - Current withdrawal Redux state.
     */
    clearBankLookupResult: (state) => {
      state.bankLookupStatus = 'idle';
      state.bankLookupResult = null;
      state.bankLookupError = null;
    },

    /**
     * Updates the typed Gift Coin amount draft in Tab 1.
     *
     * @param state - Current withdrawal Redux state.
     * @param action - Raw coin input string.
     */
    setCoinAmountDraft: (state, action: PayloadAction<string>) => {
      state.coinAmountDraft = action.payload;
      state.quoteError = null;
      state.quoteErrorCode = null;
    },

    /**
     * Selects an active beneficiary bank account ID for payout on the quote confirmation step.
     *
     * @param state - Current withdrawal Redux state.
     * @param action - Target bank account `id`.
     */
    selectBankAccountForWithdrawal: (state, action: PayloadAction<string>) => {
      state.selectedBankAccountId = action.payload;
      state.submitError = null;
      state.submitErrorCode = null;
    },

    /**
     * Opens the inline Add Bank Account form step (`onBack` enabled), recording the origin screen.
     *
     * @param state - Current withdrawal Redux state.
     * @param action - Origin step (`'banks'` or `'quote-confirm'`) to return to upon completion/back.
     */
    openAddBankStep: (state, action: PayloadAction<'banks' | 'quote-confirm'>) => {
      state.step = { mode: 'bank-add', returnTo: action.payload };
      state.bankMutationError = null;
      state.bankMutationErrorCode = null;
      state.bankVerifyResult = null;
      state.bankLookupStatus = 'idle';
      state.bankLookupResult = null;
      state.bankLookupError = null;
    },

    /**
     * Opens the inline Withdrawal Timeline detail step (`onBack` enabled) for a given `withdrawalId`.
     *
     * @param state - Current withdrawal Redux state.
     * @param action - Target `withdrawalId` string.
     */
    openWithdrawalTimelineStep: (state, action: PayloadAction<string>) => {
      const targetId = action.payload;
      const cached =
        state.withdrawalItems.find(
          (item) => item.withdrawalId === targetId || item.id === targetId,
        ) ?? null;

      state.selectedWithdrawalDetail = cached;
      state.detailError = null;
      state.step = { mode: 'timeline-detail', withdrawalId: targetId };
    },

    /**
     * Navigates back one step inside `CoinWithdrawalModal` when the header `onBack` button is pressed.
     *
     * @param state - Current withdrawal Redux state.
     */
    navigateWithdrawalBack: (state) => {
      if (state.step.mode === 'bank-add') {
        state.bankMutationError = null;
        state.bankMutationErrorCode = null;
        if (state.step.returnTo === 'quote-confirm' && state.activeQuote !== null) {
          state.step = { mode: 'quote-confirm' };
          return;
        }
        state.activeTab = 'banks';
        state.step = { mode: 'tabs' };
        return;
      }

      if (state.step.mode === 'quote-confirm') {
        state.activeTab = 'convert';
        state.step = { mode: 'tabs' };
        state.submitError = null;
        state.submitErrorCode = null;
        state.quoteAutoRefreshedCode = null;
        return;
      }

      if (state.step.mode === 'timeline-detail') {
        state.activeTab = 'history';
        state.step = { mode: 'tabs' };
        state.detailError = null;
      }
    },

    /**
     * Toggles whether disabled bank accounts are included in `GET /wallet/bank-accounts`.
     *
     * @param state - Current withdrawal Redux state.
     * @param action - Boolean `includeDisabled` flag.
     */
    setIncludeDisabledBanks: (state, action: PayloadAction<boolean>) => {
      state.includeDisabledBanks = action.payload;
    },

    /**
     * Updates withdrawal history filters and resets `page` to `1` when status filter changes.
     *
     * @param state - Current withdrawal Redux state.
     * @param action - Partial withdrawal filter updates.
     */
    setWithdrawalHistoryFilters: (
      state,
      action: PayloadAction<Partial<WithdrawalHistoryFiltersState>>,
    ) => {
      const updates = action.payload;
      const statusChanged =
        updates.status !== undefined && updates.status !== state.withdrawalFilters.status;

      state.withdrawalFilters = {
        page: updates.page ?? (statusChanged ? 1 : state.withdrawalFilters.page),
        limit: updates.limit ?? state.withdrawalFilters.limit,
        status: updates.status ?? state.withdrawalFilters.status,
      };
    },

    /**
     * Clears transient error and quote auto-refresh banners inside `CoinWithdrawalModal`.
     *
     * @param state - Current withdrawal Redux state.
     */
    clearWithdrawalFeedback: (state) => {
      state.rateError = null;
      state.quoteError = null;
      state.quoteErrorCode = null;
      state.quoteAutoRefreshedCode = null;
      state.banksError = null;
      state.bankMutationError = null;
      state.bankMutationErrorCode = null;
      state.bankVerifyResult = null;
      state.bankLookupStatus = 'idle';
      state.bankLookupResult = null;
      state.bankLookupError = null;
      state.submitError = null;
      state.submitErrorCode = null;
      state.withdrawalsError = null;
      state.detailError = null;
    },

    /**
     * Resets the withdrawal slice back to its clean initial state.
     *
     * @returns Fresh `WithdrawalState` snapshot.
     */
    resetWithdrawalState: () => createInitialWithdrawalState(),
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversionRate.pending, (state) => {
        state.rateStatus = 'loading';
        state.rateError = null;
      })
      .addCase(fetchConversionRate.fulfilled, (state, action) => {
        state.rateStatus = 'succeeded';
        state.rateError = null;
        state.conversionRate = action.payload;
      })
      .addCase(fetchConversionRate.rejected, (state, action) => {
        state.rateStatus = 'failed';
        state.rateError =
          action.payload?.message ??
          action.error.message ??
          'Không thể tải tỷ giá quy đổi và hạn mức rút xu';
      })
      .addCase(requestConversionQuote.pending, (state, action) => {
        state.quoteStatus = 'loading';
        state.quoteError = null;
        state.quoteErrorCode = null;
        if (!action.meta.arg.isAutoRefresh) {
          state.quoteAutoRefreshedCode = null;
          state.submitError = null;
          state.submitErrorCode = null;
        }
      })
      .addCase(requestConversionQuote.fulfilled, (state, action) => {
        state.quoteStatus = 'succeeded';
        state.quoteError = null;
        state.quoteErrorCode = null;
        state.activeQuote = action.payload;
        state.step = { mode: 'quote-confirm' };

        if (state.conversionRate) {
          state.conversionRate.withdrawableCoinBalance = action.payload.withdrawableCoinBalance;
          state.conversionRate.withdrawalEligible = action.payload.withdrawalEligible;
          state.conversionRate.withdrawalBlockedReason = action.payload.withdrawalBlockedReason;
        }
      })
      .addCase(requestConversionQuote.rejected, (state, action) => {
        state.quoteStatus = 'failed';
        state.quoteErrorCode = resolveWithdrawalErrorCode(action.payload);
        state.quoteError =
          action.payload?.message ??
          action.error.message ??
          'Không thể tính báo giá quy đổi lúc này';
      })
      .addCase(fetchBankAccounts.pending, (state) => {
        state.banksStatus = 'loading';
        state.banksError = null;
      })
      .addCase(fetchBankAccounts.fulfilled, (state, action) => {
        const items = action.payload.items ?? [];
        state.banksStatus = 'succeeded';
        state.banksError = null;
        state.bankAccounts = items;
        state.bankActiveCount = action.payload.activeCount;
        state.bankMaxAllowed = action.payload.maxAllowedActiveAccounts;
        state.selectedBankAccountId = resolveActiveBankSelection(
          items,
          state.selectedBankAccountId,
        );
      })
      .addCase(fetchBankAccounts.rejected, (state, action) => {
        state.banksStatus = 'failed';
        state.banksError =
          action.payload?.message ??
          action.error.message ??
          'Không thể tải danh sách ngân hàng nhận tiền';
      })
      .addCase(fetchSupportedUserBanks.pending, (state) => {
        state.supportedBanksStatus = 'loading';
      })
      .addCase(fetchSupportedUserBanks.fulfilled, (state, action) => {
        state.supportedBanksStatus = 'succeeded';
        state.supportedBanks =
          action.payload.length > 0 ? action.payload : [...POPULAR_VIETNAM_BANKS];
      })
      .addCase(fetchSupportedUserBanks.rejected, (state) => {
        state.supportedBanksStatus = 'failed';
        if (state.supportedBanks.length === 0) {
          state.supportedBanks = [...POPULAR_VIETNAM_BANKS];
        }
      })
      .addCase(addBankAccount.pending, (state) => {
        state.bankMutationStatus = 'loading';
        state.bankMutationError = null;
        state.bankMutationErrorCode = null;
      })
      .addCase(addBankAccount.fulfilled, (state, action) => {
        const created = action.payload;
        state.bankMutationStatus = 'succeeded';
        state.bankMutationError = null;
        state.bankMutationErrorCode = null;

        const existingIndex = state.bankAccounts.findIndex((item) => item.id === created.id);
        if (existingIndex === -1) {
          state.bankAccounts = [created, ...state.bankAccounts];
          if (created.status === 'ACTIVE') {
            state.bankActiveCount += 1;
          }
        } else {
          state.bankAccounts[existingIndex] = created;
        }

        if (created.status === 'ACTIVE') {
          state.selectedBankAccountId = created.id;
        }

        if (
          state.step.mode === 'bank-add' &&
          state.step.returnTo === 'quote-confirm' &&
          state.activeQuote !== null
        ) {
          state.step = { mode: 'quote-confirm' };
        } else {
          state.activeTab = 'banks';
          state.step = { mode: 'tabs' };
        }
      })
      .addCase(addBankAccount.rejected, (state, action) => {
        state.bankMutationStatus = 'failed';
        state.bankMutationErrorCode = resolveWithdrawalErrorCode(action.payload);
        state.bankMutationError =
          action.payload?.message ??
          action.error.message ??
          'Không thể thêm tài khoản ngân hàng thụ hưởng';
      })
      .addCase(removeBankAccount.pending, (state, action) => {
        state.deletingBankAccountId = action.meta.arg.id.trim();
        state.bankMutationError = null;
        state.bankMutationErrorCode = null;
      })
      .addCase(removeBankAccount.fulfilled, (state, action) => {
        const { id, response } = action.payload;
        state.deletingBankAccountId = null;

        const target = state.bankAccounts.find((item) => item.id === id);
        if (target?.status === 'ACTIVE') {
          state.bankActiveCount = Math.max(0, state.bankActiveCount - 1);
        }

        const isPermanentDelete =
          response.deleted === true ||
          response.deletionMode === 'HARD_DELETED' ||
          action.meta.arg.permanent === true;

        state.bankAccounts = updateBankAccountsAfterRemove({
          items: state.bankAccounts,
          targetId: id,
          includeDisabled: state.includeDisabledBanks,
          disabledAt: response.disabledAt,
          isPermanentDelete,
        });

        state.selectedBankAccountId = resolveActiveBankSelection(
          state.bankAccounts,
          state.selectedBankAccountId,
        );
      })
      .addCase(removeBankAccount.rejected, (state, action) => {
        state.deletingBankAccountId = null;
        state.bankMutationErrorCode = resolveWithdrawalErrorCode(action.payload);
        state.bankMutationError =
          action.payload?.message ?? action.error.message ?? 'Không thể gỡ tài khoản ngân hàng này';
      })
      .addCase(lookupBankAccount.pending, (state) => {
        state.bankLookupStatus = 'loading';
        state.bankLookupResult = null;
        state.bankLookupError = null;
      })
      .addCase(lookupBankAccount.fulfilled, (state, action) => {
        state.bankLookupStatus = 'succeeded';
        state.bankLookupResult = action.payload;
        state.bankLookupError = null;
      })
      .addCase(lookupBankAccount.rejected, (state, action) => {
        state.bankLookupStatus = 'failed';
        state.bankLookupResult = null;
        const rawMessage = action.payload?.message ?? action.error.message ?? '';
        const errorCode = resolveWithdrawalErrorCode(action.payload);
        const isUnconfiguredLookup =
          errorCode === 'BANK_VERIFICATION_PROVIDER_NOT_CONFIGURED' ||
          /VIETQR_CLIENT_ID|VIETQR_API_KEY|BANK_VERIFICATION_PROVIDER_NOT_CONFIGURED/iu.test(
            rawMessage,
          );
        state.bankLookupError = isUnconfiguredLookup
          ? 'Tính năng tra cứu tự động tên chủ tài khoản tạm thời chưa khả dụng. Vui lòng nhập trực tiếp tên chủ tài khoản in hoa không dấu ở ô bên dưới.'
          : rawMessage || 'Không thể tra cứu tên chủ tài khoản qua VietQR lúc này';
      })
      .addCase(verifyBankAccount.pending, (state, action) => {
        state.verifyingBankAccountId = action.meta.arg.id.trim();
        state.bankMutationError = null;
        state.bankMutationErrorCode = null;
        state.bankVerifyResult = null;
      })
      .addCase(verifyBankAccount.fulfilled, (state, action) => {
        const verifiedAccount = action.payload;
        state.verifyingBankAccountId = null;
        state.bankMutationError = null;
        state.bankMutationErrorCode = null;
        state.bankVerifyResult = verifiedAccount;

        const existingIndex = state.bankAccounts.findIndex(
          (item) => item.id === verifiedAccount.id,
        );
        if (existingIndex === -1) {
          state.bankAccounts = [verifiedAccount, ...state.bankAccounts];
        } else {
          state.bankAccounts[existingIndex] = verifiedAccount;
        }

        state.selectedBankAccountId = resolveActiveBankSelection(
          state.bankAccounts,
          state.selectedBankAccountId,
        );
      })
      .addCase(verifyBankAccount.rejected, (state, action) => {
        state.verifyingBankAccountId = null;
        state.bankVerifyResult = null;
        state.bankMutationErrorCode = resolveWithdrawalErrorCode(action.payload);
        state.bankMutationError =
          action.payload?.message ??
          action.error.message ??
          'Không thể xác minh tài khoản ngân hàng lúc này';
      })
      .addCase(submitWithdrawal.pending, (state) => {
        state.submitStatus = 'loading';
        state.submitError = null;
        state.submitErrorCode = null;
        state.quoteAutoRefreshedCode = null;
      })
      .addCase(submitWithdrawal.fulfilled, (state, action) => {
        const created = action.payload;
        const targetId = created.withdrawalId || created.id;

        state.submitStatus = 'succeeded';
        state.submitError = null;
        state.submitErrorCode = null;
        state.quoteAutoRefreshedCode = null;
        state.coinAmountDraft = '';

        if (state.activeQuote) {
          state.activeQuote.status = 'USED';
        }

        if (state.conversionRate) {
          state.conversionRate.availableCoin = created.walletBalance.availableCoin;
          state.conversionRate.lockedCoin = created.walletBalance.lockedCoin;
          state.conversionRate.totalCoin = created.walletBalance.totalCoin;
          if (!created.idempotentReplay) {
            state.conversionRate.withdrawableCoinBalance = Math.max(
              0,
              state.conversionRate.withdrawableCoinBalance - created.coinAmount,
            );
          }
        }

        const existingIndex = state.withdrawalItems.findIndex(
          (item) => (item.withdrawalId || item.id) === targetId,
        );
        if (existingIndex === -1) {
          state.withdrawalItems = [created, ...state.withdrawalItems];
          state.withdrawalMeta.total += 1;
        } else {
          state.withdrawalItems[existingIndex] = created;
        }

        state.selectedWithdrawalDetail = created;
        state.step = {
          mode: 'timeline-detail',
          withdrawalId: targetId,
          justCreated: true,
        };
      })
      .addCase(submitWithdrawal.rejected, (state, action) => {
        const resolvedCode = resolveWithdrawalErrorCode(action.payload);
        state.submitStatus = 'failed';
        state.submitErrorCode = resolvedCode;

        if (
          resolvedCode === 'CONVERSION_QUOTE_OUTDATED' ||
          resolvedCode === 'CONVERSION_QUOTE_ALREADY_USED'
        ) {
          state.quoteAutoRefreshedCode = resolvedCode;
          state.submitError = null;
          return;
        }

        state.submitError =
          action.payload?.message ??
          action.error.message ??
          'Không thể gửi yêu cầu rút tiền lúc này';
      })
      .addCase(fetchWithdrawals.pending, (state) => {
        state.withdrawalsStatus = 'loading';
        state.withdrawalsError = null;
      })
      .addCase(fetchWithdrawals.fulfilled, (state, action) => {
        state.withdrawalsStatus = 'succeeded';
        state.withdrawalsError = null;
        state.withdrawalItems = action.payload.items ?? [];
        state.withdrawalMeta = action.payload.meta ?? createInitialMeta(8);
      })
      .addCase(fetchWithdrawals.rejected, (state, action) => {
        state.withdrawalsStatus = 'failed';
        state.withdrawalsError =
          action.payload?.message ?? action.error.message ?? 'Không thể tải lịch sử đơn rút tiền';
      })
      .addCase(fetchWithdrawalDetail.pending, (state) => {
        state.detailStatus = 'loading';
        state.detailError = null;
      })
      .addCase(fetchWithdrawalDetail.fulfilled, (state, action) => {
        const detail = action.payload;
        const targetId = detail.withdrawalId || detail.id;

        state.detailStatus = 'succeeded';
        state.detailError = null;
        state.selectedWithdrawalDetail = detail;

        const existingIndex = state.withdrawalItems.findIndex(
          (item) => (item.withdrawalId || item.id) === targetId,
        );
        if (existingIndex !== -1) {
          state.withdrawalItems[existingIndex] = detail;
        }
      })
      .addCase(fetchWithdrawalDetail.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.detailError =
          action.payload?.message ??
          action.error.message ??
          'Không thể tải chi tiết tiến trình đơn rút tiền';
      });
  },
});

export const {
  setWithdrawalTab,
  clearBankLookupResult,
  setCoinAmountDraft,
  selectBankAccountForWithdrawal,
  openAddBankStep,
  openWithdrawalTimelineStep,
  navigateWithdrawalBack,
  setIncludeDisabledBanks,
  setWithdrawalHistoryFilters,
  clearWithdrawalFeedback,
  resetWithdrawalState,
} = withdrawalSlice.actions;

export const withdrawalReducer = withdrawalSlice.reducer;
