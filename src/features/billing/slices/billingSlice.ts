/**
 * Redux Slice quản lý trạng thái phân hệ Billing & Subscription (SVC-5).
 *
 * Bao gồm:
 * - Tải danh sách gói thành viên FREE / PLUS / PRO (fetchSubscriptionPlans)
 * - Tải trạng thái gói, quyền lợi entitlement và đơn chờ thanh toán (fetchMySubscription)
 * - Kích hoạt gói dùng thử miễn phí kèm mã lỗi nghiệp vụ (startSubscriptionTrial)
 * - Các tác vụ thanh toán VietQR và quản lý gia hạn hiện hữu
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { billingApi } from '@/features/billing/services/billingApi';
import type {
  BillingState,
  BillingTransaction,
  CheckoutSession,
  CreateCheckoutPayload,
  PaidBillingPlanId,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionTrialResponseDto,
  UserSubscription,
} from '@/features/billing/types';
import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';
import { extractBillingError } from '@/features/billing/utils/billingHttp';

const initialState: BillingState = {
  plans: [],
  mySubscription: null,
  trialResult: null,
  selectedPlanCode: null,
  status: 'idle',
  errorMessage: null,
  errorCode: null,
  trialStatus: 'idle',
  trialErrorMessage: null,
  trialErrorCode: null,
  subscription: null,
  activeCheckout: null,
  transactions: [],
  selectedPlanId: 'monthly',
};

/**
 * Chuẩn hóa thông điệp lỗi từ ApiError hoặc Error thông thường.
 *
 * @param error - Đối tượng lỗi phát sinh từ lời gọi API.
 * @param fallback - Chuỗi thông báo mặc định nếu không đọc được message.
 * @returns Chuỗi thông báo lỗi an toàn lưu vào Redux state.
 */
const extractErrorMessage = (error: unknown, fallback: string): string =>
  extractBillingError(error, fallback).message;

/**
 * Ánh xạ dữ liệu `SubscriptionMeResponseDto` sang `UserSubscription` rút gọn cho màn Quản lý gói.
 *
 * @param me - Dữ liệu gói hiện tại từ `GET /subscriptions/me`.
 * @returns Cấu trúc gói đăng ký rút gọn.
 */
const mapMeToLegacySubscription = (me: SubscriptionMeResponseDto): UserSubscription => {
  let planId: UserSubscription['planId'] = 'monthly';
  if (me.tier === 'FREE') {
    planId = 'free';
  } else if (me.period.billingCycleDays >= 365) {
    planId = 'yearly';
  }

  let status: UserSubscription['status'] = 'active';
  if (me.status === 'CANCELLED') {
    status = 'canceled';
  } else if (me.status === 'EXPIRED') {
    status = 'expired';
  }

  return {
    planId,
    status,
    expiresAt: me.expiresAt,
    autoRenew: me.autoRenew,
    paymentMethod: me.paymentMethod?.type === 'DIRECT_DEBIT' ? 'ewallet' : 'vietqr',
  };
};

/**
 * Đồng bộ kết quả kích hoạt dùng thử `SubscriptionTrialResponseDto` sang `SubscriptionMeResponseDto`.
 *
 * @param trial - Dữ liệu phản hồi từ `POST /subscriptions/trial`.
 * @param previousMe - Trạng thái gói trước đó trong Redux store (nếu có).
 * @returns Bản ghi `SubscriptionMeResponseDto` đã cập nhật quyền lợi dùng thử.
 */
const mapTrialResponseToMe = (
  trial: SubscriptionTrialResponseDto,
  previousMe: SubscriptionMeResponseDto | null,
): SubscriptionMeResponseDto => ({
  userId: trial.userId,
  subscriptionId: trial.subscriptionId,
  planCode: trial.planCode,
  planName: trial.entitlement.planName,
  tier: trial.tier,
  status: trial.status,
  isDefaultFree: false,
  hasActiveEntitlement: trial.entitlement.isActive,
  isPaidEntitlement: trial.entitlement.isPaid,
  syncStatus: trial.tierSyncStatus,
  period: {
    startedAt: trial.startedAt,
    expiresAt: trial.expiresAt,
    billingCycleDays: trial.trialDays,
  },
  startedAt: trial.startedAt,
  expiresAt: trial.expiresAt,
  nextBillingAt: trial.nextBillingAt,
  cancelledAt: null,
  autoRenew: trial.autoRenew,
  preferredProvider: trial.mandate?.provider ?? previousMe?.preferredProvider ?? null,
  paymentMethod:
    trial.paymentMethod === 'DIRECT_DEBIT'
      ? {
          provider: trial.mandate?.provider ?? 'DIRECT_DEBIT',
          type: 'DIRECT_DEBIT',
          bankCode: null,
          maskedAccount: trial.mandate?.mandateIdMasked ?? null,
          accountHolder: null,
        }
      : {
          provider: 'NONE',
          type: 'NONE',
          bankCode: null,
          maskedAccount: null,
          accountHolder: null,
        },
  mandate: trial.mandate,
  entitlement: trial.entitlement,
  pendingPayment: previousMe?.pendingPayment ?? null,
});

/** Thunk tải danh sách gói thành viên công khai (`GET /subscriptions/plans`) */
export const fetchSubscriptionPlans = createAsyncThunk<
  SubscriptionPlanDto[],
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('billing/fetchSubscriptionPlans', async (_arg, { rejectWithValue }) => {
  try {
    return await billingApi.getPlans();
  } catch (error) {
    return rejectWithValue(extractBillingError(error, 'Không thể tải danh sách gói thành viên'));
  }
});

/** Thunk tải quyền lợi gói hiện tại và đơn chờ thanh toán (`GET /subscriptions/me`) */
export const fetchMySubscription = createAsyncThunk<
  SubscriptionMeResponseDto,
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('billing/fetchMySubscription', async (_arg, { rejectWithValue }) => {
  try {
    return await billingApi.getMySubscription();
  } catch (error) {
    return rejectWithValue(
      extractBillingError(error, 'Không thể tải thông tin gói hiện tại của bạn'),
    );
  }
});

/** Thunk kích hoạt gói dùng thử miễn phí (`POST /subscriptions/trial`) */
export const startSubscriptionTrial = createAsyncThunk<
  SubscriptionTrialResponseDto,
  StartSubscriptionTrialRequestDto | undefined,
  { rejectValue: BillingApiErrorInfo }
>('billing/startSubscriptionTrial', async (payload, { rejectWithValue }) => {
  try {
    return await billingApi.startTrial(payload ?? {});
  } catch (error) {
    return rejectWithValue(extractBillingError(error, 'Không thể kích hoạt gói dùng thử'));
  }
});

/** Thunk tạo phiên thanh toán mới cho gói trả phí đã chọn */
export const createBillingCheckout = createAsyncThunk<
  CheckoutSession,
  CreateCheckoutPayload,
  { rejectValue: string }
>('billing/createBillingCheckout', async (payload, { rejectWithValue }) => {
  try {
    const response = await billingApi.createCheckout(payload);
    return response.data;
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, 'Không thể khởi tạo đơn thanh toán'));
  }
});

/** Thunk xác nhận người dùng đã chuyển khoản ngân hàng để chờ đối soát */
export const confirmBankTransfer = createAsyncThunk<
  BillingTransaction,
  string,
  { rejectValue: string }
>('billing/confirmBankTransfer', async (transactionId, { rejectWithValue }) => {
  try {
    const response = await billingApi.confirmTransfer(transactionId);
    return response.data;
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, 'Không thể gửi xác nhận chuyển khoản'));
  }
});

/** Thunk bật/tắt chế độ tự động gia hạn gói hiện tại */
export const toggleSubscriptionAutoRenew = createAsyncThunk<
  UserSubscription,
  boolean,
  { rejectValue: string }
>('billing/toggleSubscriptionAutoRenew', async (autoRenew, { rejectWithValue }) => {
  try {
    const response = await billingApi.updateAutoRenew(autoRenew);
    return response.data;
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, 'Không thể cập nhật tự động gia hạn'));
  }
});

/** Thunk hủy gia hạn gói trả phí hiện tại */
export const cancelUserSubscription = createAsyncThunk<
  UserSubscription,
  undefined,
  { rejectValue: string }
>('billing/cancelUserSubscription', async (_arg, { rejectWithValue }) => {
  try {
    const response = await billingApi.cancelSubscription();
    return response.data;
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, 'Không thể hủy gói thành viên'));
  }
});

const billingSlice = createSlice({
  name: 'billing',
  initialState,
  reducers: {
    /**
     * Lưu mã gói `planCode` (ví dụ `PLUS_MONTHLY`, `PRO_MONTHLY`) người dùng chọn nâng cấp.
     *
     * @param state - Trạng thái billing hiện tại.
     * @param action - Payload chứa mã `planCode`.
     */
    selectSubscriptionPlanCode: (state, action: PayloadAction<string>) => {
      state.selectedPlanCode = action.payload;
    },

    /**
     * Chọn gói trả phí mục tiêu trước khi bước vào màn Checkout hiện hữu.
     *
     * @param state - Trạng thái billing hiện tại.
     * @param action - Payload chứa mã gói trả phí ('monthly' hoặc 'yearly').
     */
    selectBillingPlan: (state, action: PayloadAction<PaidBillingPlanId>) => {
      state.selectedPlanId = action.payload;
    },

    /**
     * Xóa thông báo lỗi và mã lỗi hiện tại trong state.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    clearBillingError: (state) => {
      state.errorMessage = null;
      state.errorCode = null;
      if (state.status === 'failed') {
        state.status = 'idle';
      }
    },

    /**
     * Đặt lại trạng thái kích hoạt dùng thử khi đóng hoặc mở lại Modal dùng thử.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    resetTrialState: (state) => {
      state.trialStatus = 'idle';
      state.trialErrorMessage = null;
      state.trialErrorCode = null;
      state.trialResult = null;
    },

    /**
     * Đặt lại phiên thanh toán đang mở để chọn lại gói hoặc phương thức khác.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    resetActiveCheckout: (state) => {
      state.activeCheckout = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // ── fetchSubscriptionPlans ──
      .addCase(fetchSubscriptionPlans.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(fetchSubscriptionPlans.fulfilled, (state, action) => {
        state.status = 'idle';
        state.plans = action.payload;
      })
      .addCase(fetchSubscriptionPlans.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload?.message ?? 'Không thể tải danh sách gói thành viên';
        state.errorCode = action.payload?.errorCode ?? 'UNKNOWN_ERROR';
      })
      // ── fetchMySubscription ──
      .addCase(fetchMySubscription.pending, (state) => {
        if (state.plans.length === 0) {
          state.status = 'loading';
        }
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(fetchMySubscription.fulfilled, (state, action) => {
        if (state.status === 'loading') {
          state.status = 'idle';
        }
        state.mySubscription = action.payload;
        state.subscription = mapMeToLegacySubscription(action.payload);
      })
      .addCase(fetchMySubscription.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage =
          action.payload?.message ?? 'Không thể tải thông tin gói hiện tại của bạn';
        state.errorCode = action.payload?.errorCode ?? 'UNKNOWN_ERROR';
      })
      // ── startSubscriptionTrial ──
      .addCase(startSubscriptionTrial.pending, (state) => {
        state.trialStatus = 'loading';
        state.trialErrorMessage = null;
        state.trialErrorCode = null;
      })
      .addCase(startSubscriptionTrial.fulfilled, (state, action) => {
        state.trialStatus = 'succeeded';
        state.trialResult = action.payload;
        const nextMe = mapTrialResponseToMe(action.payload, state.mySubscription);
        state.mySubscription = nextMe;
        state.subscription = mapMeToLegacySubscription(nextMe);
      })
      .addCase(startSubscriptionTrial.rejected, (state, action) => {
        const resolvedCode = action.payload?.errorCode ?? 'UNKNOWN_ERROR';
        state.trialStatus = 'failed';
        state.trialErrorMessage = action.payload?.message ?? 'Không thể kích hoạt gói dùng thử';
        state.trialErrorCode = resolvedCode;
        state.errorCode = resolvedCode;
      })
      // ── createBillingCheckout ──
      .addCase(createBillingCheckout.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(createBillingCheckout.fulfilled, (state, action) => {
        state.status = 'idle';
        state.activeCheckout = action.payload;
        state.transactions.unshift(action.payload.transaction);
      })
      .addCase(createBillingCheckout.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể khởi tạo đơn thanh toán';
        state.errorCode = 'CHECKOUT_ERROR';
      })
      // ── confirmBankTransfer ──
      .addCase(confirmBankTransfer.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(confirmBankTransfer.fulfilled, (state, action) => {
        state.status = 'idle';
        if (state.activeCheckout?.transaction.id === action.payload.id) {
          state.activeCheckout.transaction = action.payload;
        }
        state.transactions = state.transactions.map((tx) =>
          tx.id === action.payload.id ? action.payload : tx,
        );
      })
      .addCase(confirmBankTransfer.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể gửi xác nhận chuyển khoản';
        state.errorCode = 'CONFIRM_TRANSFER_ERROR';
      })
      // ── toggleSubscriptionAutoRenew ──
      .addCase(toggleSubscriptionAutoRenew.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(toggleSubscriptionAutoRenew.fulfilled, (state, action) => {
        state.status = 'idle';
        state.subscription = action.payload;
      })
      .addCase(toggleSubscriptionAutoRenew.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể cập nhật tự động gia hạn';
        state.errorCode = 'AUTO_RENEW_ERROR';
      })
      // ── cancelUserSubscription ──
      .addCase(cancelUserSubscription.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(cancelUserSubscription.fulfilled, (state, action) => {
        state.status = 'idle';
        state.subscription = action.payload;
      })
      .addCase(cancelUserSubscription.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể hủy gói thành viên';
        state.errorCode = 'CANCEL_SUBSCRIPTION_ERROR';
      });
  },
});

export const {
  selectSubscriptionPlanCode,
  selectBillingPlan,
  clearBillingError,
  resetTrialState,
  resetActiveCheckout,
} = billingSlice.actions;
export const billingReducer = billingSlice.reducer;
