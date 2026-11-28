/**
 * Redux Slice quản lý trạng thái phân hệ Billing & Subscription (SVC-5 qua cổng payOS).
 *
 * Bao gồm:
 * - Tải danh sách gói thành viên FREE / PLUS / PRO (`fetchSubscriptionPlans`)
 * - Tải trạng thái gói, quyền lợi entitlement và đơn chờ thanh toán (`fetchMySubscription`)
 * - Kích hoạt gói dùng thử miễn phí kèm mã lỗi nghiệp vụ (`startSubscriptionTrial`)
 * - Tạo đơn Checkout QR payOS (nâng cấp hoặc gia hạn chủ động) & Đối soát trạng thái
 *   (`createSubscriptionCheckout`, `reconcileCheckoutOrder`, `reconcilePaymentStatus`)
 * - Hủy gói thành viên hiện tại (`cancelUserSubscription`)
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { billingApi } from '@/features/billing/services/billingApi';
import type {
  BillingState,
  BillingTransaction,
  CancelSubscriptionResponseDto,
  CheckoutOrderDetailResponseDto,
  CheckoutOrderStatus,
  CheckoutSubscriptionRequestDto,
  CheckoutSubscriptionResponseDto,
  PaidBillingPlanId,
  PaymentStatus,
  PaymentStatusResponseDto,
  PreviewCheckoutVoucherRequestDto,
  PreviewCheckoutVoucherResponseDto,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionTrialResponseDto,
  UserSubscription,
} from '@/features/billing/types';
import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';
import { extractBillingError, formatDateTimeVi } from '@/features/billing/utils/billingHttp';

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
  checkoutOrderDetail: null,
  paymentStatusDetail: null,
  reconcileStatus: 'idle',
  voucherPreview: null,
  voucherPreviewStatus: 'idle',
  voucherPreviewErrorMessage: null,
  voucherPreviewErrorCode: null,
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
    planCode: me.planCode,
    planName: me.planName,
    status,
    expiresAt: me.expiresAt,
    paymentMethod: 'vietqr',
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
  preferredProvider: previousMe?.preferredProvider ?? 'PAYOS',
  renewalMode: 'MANUAL_QR_EMAIL_REMINDER',
  renewalReminderDaysBefore: 3,
  renewalReminderSentAt: null,
  daysUntilExpiry: trial.trialDays,
  paymentMethod: {
    provider: 'NONE',
    type: 'NONE',
    bankCode: null,
    maskedAccount: null,
    accountHolder: null,
  },
  entitlement: trial.entitlement,
  pendingPayment: previousMe?.pendingPayment ?? null,
});

/**
 * Ánh xạ trạng thái đơn Checkout `SVC-5` sang trạng thái bảng lịch sử `PaymentStatus`.
 *
 * @param status - Trạng thái đơn hàng trên `SVC-5`.
 * @param isVerifiedPaid - Cờ xác thực đã thanh toán thành công từ backend.
 * @returns Trạng thái rút gọn hiển thị ở bảng lịch sử giao dịch.
 */
const mapCheckoutStatusToHistoryStatus = (
  status: CheckoutOrderStatus,
  isVerifiedPaid: boolean,
): PaymentStatus => {
  if (isVerifiedPaid || status === 'PAID' || status === 'PAID_PENDING_SYNC') {
    return 'completed';
  }
  if (status === 'EXPIRED') {
    return 'expired';
  }
  if (status === 'FAILED' || status === 'CANCELLED') {
    return 'rejected';
  }
  return 'pending';
};

/**
 * Chuyển đổi đơn Checkout sang bản ghi `BillingTransaction` đồng bộ lịch sử giao dịch.
 *
 * @param options - Thông tin đơn hàng từ phản hồi khởi tạo hoặc đối soát.
 * @returns Bản ghi `BillingTransaction` tương ứng.
 */
const buildHistoryTransaction = (options: {
  orderId: string;
  orderCode: string;
  billingCycleDays: number;
  amount: number;
  status: CheckoutOrderStatus;
  isVerifiedPaid: boolean;
  createdAt: string;
}): BillingTransaction => ({
  id: options.orderId,
  transactionCode: options.orderCode,
  planId: options.billingCycleDays >= 365 ? 'yearly' : 'monthly',
  method: 'vietqr',
  amountVnd: options.amount,
  transferContent: options.orderCode,
  status: mapCheckoutStatusToHistoryStatus(options.status, options.isVerifiedPaid),
  createdAt: formatDateTimeVi(options.createdAt),
});

/**
 * Chèn mới hoặc cập nhật bản ghi giao dịch theo `id` trong mảng lịch sử.
 *
 * @param list - Danh sách giao dịch hiện có trong state.
 * @param nextTx - Giao dịch mới hoặc vừa cập nhật trạng thái đối soát.
 * @returns Mảng giao dịch đã đồng bộ không trùng lặp.
 */
const upsertTransaction = (
  list: BillingTransaction[],
  nextTx: BillingTransaction,
): BillingTransaction[] => {
  const exists = list.some(
    (item) => item.id === nextTx.id || item.transactionCode === nextTx.transactionCode,
  );
  if (!exists) {
    return [nextTx, ...list];
  }
  return list.map((item) =>
    item.id === nextTx.id || item.transactionCode === nextTx.transactionCode ? nextTx : item,
  );
};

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

/** Thunk kiểm tra và tính trước mức giảm giá mã voucher (`POST /subscriptions/checkout/voucher-preview`) */
export const previewCheckoutVoucher = createAsyncThunk<
  PreviewCheckoutVoucherResponseDto,
  PreviewCheckoutVoucherRequestDto,
  { rejectValue: BillingApiErrorInfo }
>('billing/previewCheckoutVoucher', async (payload, { rejectWithValue }) => {
  try {
    return await billingApi.previewCheckoutVoucher(payload);
  } catch (error) {
    return rejectWithValue(
      extractBillingError(error, 'Mã giảm giá không hợp lệ hoặc không thể áp dụng'),
    );
  }
});

/** Thunk khởi tạo đơn thanh toán gói cao cấp qua mã QR payOS (`POST /subscriptions/checkout`) */
export const createSubscriptionCheckout = createAsyncThunk<
  CheckoutSubscriptionResponseDto,
  CheckoutSubscriptionRequestDto,
  { rejectValue: BillingApiErrorInfo }
>('billing/createSubscriptionCheckout', async (payload, { rejectWithValue }) => {
  try {
    return await billingApi.checkoutSubscription(payload);
  } catch (error) {
    return rejectWithValue(extractBillingError(error, 'Không thể khởi tạo đơn thanh toán'));
  }
});

/** Thunk đối soát chi tiết đơn thanh toán theo `orderId` (`GET /subscriptions/checkout/:orderId`) */
export const reconcileCheckoutOrder = createAsyncThunk<
  CheckoutOrderDetailResponseDto,
  { orderId: string; reconcile?: boolean },
  { rejectValue: BillingApiErrorInfo }
>('billing/reconcileCheckoutOrder', async (params, { rejectWithValue }) => {
  try {
    return await billingApi.getCheckoutOrder(params.orderId, {
      reconcile: params.reconcile ?? true,
    });
  } catch (error) {
    return rejectWithValue(
      extractBillingError(error, 'Không thể đối soát trạng thái đơn thanh toán'),
    );
  }
});

/** Thunk đối soát trạng thái giao dịch theo `paymentId` (`GET /payments/:paymentId/status`) */
export const reconcilePaymentStatus = createAsyncThunk<
  PaymentStatusResponseDto,
  { paymentId: string; reconcile?: boolean },
  { rejectValue: BillingApiErrorInfo }
>('billing/reconcilePaymentStatus', async (params, { rejectWithValue }) => {
  try {
    return await billingApi.getPaymentStatus(params.paymentId, {
      reconcile: params.reconcile ?? true,
    });
  } catch (error) {
    return rejectWithValue(
      extractBillingError(error, 'Không thể kiểm tra trạng thái giao dịch thanh toán'),
    );
  }
});

/** Thunk hủy gói trả phí hiện tại (`POST /subscriptions/cancel`) */
export const cancelUserSubscription = createAsyncThunk<
  CancelSubscriptionResponseDto,
  string | undefined,
  { rejectValue: string }
>('billing/cancelUserSubscription', async (reason, { rejectWithValue }) => {
  try {
    return await billingApi.cancelSubscription(reason);
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, 'Không thể hủy gói thành viên'));
  }
});

const billingSlice = createSlice({
  name: 'billing',
  initialState,
  reducers: {
    /**
     * Lưu mã gói `planCode` (ví dụ `PRO_MONTHLY`, `PRO_YEARLY`) người dùng chọn nâng cấp hoặc gia hạn.
     *
     * @param state - Trạng thái billing hiện tại.
     * @param action - Payload chứa mã `planCode`.
     */
    selectSubscriptionPlanCode: (state, action: PayloadAction<string>) => {
      state.selectedPlanCode = action.payload;
    },

    /**
     * Chọn gói trả phí mục tiêu theo chu kỳ.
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
      if (state.reconcileStatus === 'failed') {
        state.reconcileStatus = 'idle';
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
     * Xóa thông báo lỗi kích hoạt dùng thử mà không xóa kết quả thành công hiện có.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    clearTrialError: (state) => {
      state.trialErrorMessage = null;
      state.trialErrorCode = null;
      if (state.trialStatus === 'failed') {
        state.trialStatus = 'idle';
      }
    },

    /**
     * Đặt lại phiên thanh toán và đối soát đang mở để người dùng chọn lại gói hoặc tạo đơn mới.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    resetActiveCheckout: (state) => {
      state.activeCheckout = null;
      state.checkoutOrderDetail = null;
      state.paymentStatusDetail = null;
      state.reconcileStatus = 'idle';
    },

    /**
     * Xóa mã giảm giá đang áp dụng và trạng thái lỗi xem trước voucher trên màn Thanh toán.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    clearCheckoutVoucher: (state) => {
      state.voucherPreview = null;
      state.voucherPreviewStatus = 'idle';
      state.voucherPreviewErrorMessage = null;
      state.voucherPreviewErrorCode = null;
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
      // ── previewCheckoutVoucher ──
      .addCase(previewCheckoutVoucher.pending, (state) => {
        state.voucherPreviewStatus = 'loading';
        state.voucherPreviewErrorMessage = null;
        state.voucherPreviewErrorCode = null;
      })
      .addCase(previewCheckoutVoucher.fulfilled, (state, action) => {
        state.voucherPreviewStatus = 'succeeded';
        state.voucherPreview = action.payload;
        state.voucherPreviewErrorMessage = null;
        state.voucherPreviewErrorCode = null;
      })
      .addCase(previewCheckoutVoucher.rejected, (state, action) => {
        state.voucherPreviewStatus = 'failed';
        state.voucherPreview = null;
        state.voucherPreviewErrorMessage =
          action.payload?.message ?? 'Mã giảm giá không hợp lệ hoặc không thể áp dụng';
        state.voucherPreviewErrorCode = action.payload?.errorCode ?? 'VOUCHER_INVALID';
      })
      // ── createSubscriptionCheckout ──
      .addCase(createSubscriptionCheckout.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(createSubscriptionCheckout.fulfilled, (state, action) => {
        state.status = 'idle';
        state.activeCheckout = action.payload;
        state.checkoutOrderDetail = null;
        state.paymentStatusDetail = null;
        const isPaidImmediately =
          action.payload.status === 'PAID' || action.payload.status === 'PAID_PENDING_SYNC';
        if (isPaidImmediately) {
          state.voucherPreview = null;
          state.voucherPreviewStatus = 'idle';
          state.voucherPreviewErrorMessage = null;
          state.voucherPreviewErrorCode = null;
        }
        const nextTx = buildHistoryTransaction({
          orderId: action.payload.orderId,
          orderCode: action.payload.orderCode,
          billingCycleDays: action.payload.planSnapshot.billingCycleDays,
          amount: action.payload.amount,
          status: action.payload.status,
          isVerifiedPaid: isPaidImmediately,
          createdAt: action.payload.createdAt,
        });
        state.transactions = upsertTransaction(state.transactions, nextTx);
      })
      .addCase(createSubscriptionCheckout.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload?.message ?? 'Không thể khởi tạo đơn thanh toán';
        state.errorCode = action.payload?.errorCode ?? 'CHECKOUT_ERROR';
      })
      // ── reconcileCheckoutOrder ──
      .addCase(reconcileCheckoutOrder.pending, (state) => {
        state.reconcileStatus = 'loading';
      })
      .addCase(reconcileCheckoutOrder.fulfilled, (state, action) => {
        state.reconcileStatus = 'idle';
        state.checkoutOrderDetail = action.payload;
        const nextTx = buildHistoryTransaction({
          orderId: action.payload.orderId,
          orderCode: action.payload.orderCode,
          billingCycleDays: action.payload.planSnapshot.billingCycleDays,
          amount: action.payload.amount,
          status: action.payload.status,
          isVerifiedPaid: action.payload.isVerifiedPaid,
          createdAt: action.payload.createdAt,
        });
        state.transactions = upsertTransaction(state.transactions, nextTx);
      })
      .addCase(reconcileCheckoutOrder.rejected, (state, action) => {
        state.reconcileStatus = 'failed';
        state.errorMessage =
          action.payload?.message ?? 'Không thể đối soát trạng thái đơn thanh toán';
        state.errorCode = action.payload?.errorCode ?? 'RECONCILE_ERROR';
      })
      // ── reconcilePaymentStatus ──
      .addCase(reconcilePaymentStatus.pending, (state) => {
        state.reconcileStatus = 'loading';
      })
      .addCase(reconcilePaymentStatus.fulfilled, (state, action) => {
        state.reconcileStatus = 'idle';
        state.paymentStatusDetail = action.payload;
      })
      .addCase(reconcilePaymentStatus.rejected, (state, action) => {
        state.reconcileStatus = 'failed';
        state.errorMessage =
          action.payload?.message ?? 'Không thể kiểm tra trạng thái giao dịch thanh toán';
        state.errorCode = action.payload?.errorCode ?? 'PAYMENT_STATUS_ERROR';
      })
      // ── cancelUserSubscription ──
      .addCase(cancelUserSubscription.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
        state.errorCode = null;
      })
      .addCase(cancelUserSubscription.fulfilled, (state, action) => {
        state.status = 'idle';
        if (state.mySubscription) {
          state.mySubscription = {
            ...state.mySubscription,
            status: 'CANCELLED',
            cancelledAt: action.payload.cancelledAt ?? new Date().toISOString(),
            expiresAt: action.payload.expiresAt ?? state.mySubscription.expiresAt,
          };
        }
        if (state.subscription) {
          state.subscription = {
            ...state.subscription,
            status: 'canceled',
            expiresAt: action.payload.expiresAt ?? state.subscription.expiresAt,
          };
        }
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
  clearTrialError,
  resetActiveCheckout,
  clearCheckoutVoucher,
} = billingSlice.actions;
export const billingReducer = billingSlice.reducer;
