/**
 * Redux Slice quản lý trạng thái phân hệ Billing & Subscription (SVC-5 qua cổng Tingee).
 *
 * Bao gồm:
 * - Tải danh sách gói thành viên FREE / PLUS / PRO (`fetchSubscriptionPlans`)
 * - Tải trạng thái gói, quyền lợi entitlement và đơn chờ thanh toán (`fetchMySubscription`)
 * - Kích hoạt gói dùng thử miễn phí kèm mã lỗi nghiệp vụ (`startSubscriptionTrial`)
 * - Ngân hàng & Ủy quyền Direct Debit Tingee (`fetchDirectDebitBanks`, `authorizeDirectDebitMandate`, `fetchDirectDebitMandateStatus`, `unlinkDirectDebitMandate`)
 * - Tạo đơn Checkout VietQR / Direct Debit Tingee & Đối soát trạng thái (`createSubscriptionCheckout`, `reconcileCheckoutOrder`, `reconcilePaymentStatus`)
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { billingApi } from '@/features/billing/services/billingApi';
import type {
  AuthorizeDirectDebitMandateRequestDto,
  AuthorizeDirectDebitMandateResponseDto,
  BillingState,
  BillingTransaction,
  CheckoutOrderDetailResponseDto,
  CheckoutOrderStatus,
  CheckoutPaymentMethod,
  CheckoutSubscriptionRequestDto,
  CheckoutSubscriptionResponseDto,
  DirectDebitMandateStatusQueryDto,
  DirectDebitMandateStatusResponseDto,
  DirectDebitSupportedBanksResponseDto,
  PaidBillingPlanId,
  PaymentStatus,
  PaymentStatusResponseDto,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionTrialResponseDto,
  UnlinkDirectDebitMandateRequestDto,
  UnlinkDirectDebitMandateResponseDto,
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
  directDebitBanks: null,
  directDebitMandate: null,
  directDebitAuthResult: null,
  directDebitStatus: 'idle',
  directDebitErrorMessage: null,
  directDebitErrorCode: null,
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
          provider: trial.mandate?.provider ?? 'TINGEE',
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
  paymentMethod: CheckoutPaymentMethod;
  amount: number;
  status: CheckoutOrderStatus;
  isVerifiedPaid: boolean;
  createdAt: string;
}): BillingTransaction => ({
  id: options.orderId,
  transactionCode: options.orderCode,
  planId: options.billingCycleDays >= 365 ? 'yearly' : 'monthly',
  method: options.paymentMethod === 'DIRECT_DEBIT' ? 'ewallet' : 'vietqr',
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

/** Thunk tải danh sách ngân hàng hỗ trợ Direct Debit Tingee (`GET /subscriptions/direct-debit/banks`) */
export const fetchDirectDebitBanks = createAsyncThunk<
  DirectDebitSupportedBanksResponseDto,
  undefined,
  { rejectValue: BillingApiErrorInfo }
>('billing/fetchDirectDebitBanks', async (_arg, { rejectWithValue }) => {
  try {
    return await billingApi.getDirectDebitBanks();
  } catch (error) {
    return rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách ngân hàng hỗ trợ Direct Debit'),
    );
  }
});

/** Thunk truy vấn trạng thái ủy quyền Direct Debit Mandate (`GET /subscriptions/direct-debit/status`) */
export const fetchDirectDebitMandateStatus = createAsyncThunk<
  DirectDebitMandateStatusResponseDto,
  DirectDebitMandateStatusQueryDto | undefined,
  { rejectValue: BillingApiErrorInfo }
>('billing/fetchDirectDebitMandateStatus', async (query, { rejectWithValue }) => {
  try {
    return await billingApi.getDirectDebitMandateStatus(query);
  } catch (error) {
    return rejectWithValue(
      extractBillingError(error, 'Không thể kiểm tra trạng thái liên kết ngân hàng'),
    );
  }
});

/** Thunk khởi tạo ủy quyền trích nợ tự động Direct Debit Tingee (`POST /subscriptions/direct-debit/authorize`) */
export const authorizeDirectDebitMandate = createAsyncThunk<
  AuthorizeDirectDebitMandateResponseDto,
  AuthorizeDirectDebitMandateRequestDto,
  { rejectValue: BillingApiErrorInfo }
>('billing/authorizeDirectDebitMandate', async (payload, { rejectWithValue }) => {
  try {
    return await billingApi.authorizeDirectDebitMandate(payload);
  } catch (error) {
    return rejectWithValue(
      extractBillingError(error, 'Không thể khởi tạo ủy quyền trích nợ tự động'),
    );
  }
});

/** Thunk hủy liên kết ủy quyền Direct Debit hiện tại (`POST /subscriptions/direct-debit/unlink`) */
export const unlinkDirectDebitMandate = createAsyncThunk<
  UnlinkDirectDebitMandateResponseDto,
  UnlinkDirectDebitMandateRequestDto | undefined,
  { rejectValue: BillingApiErrorInfo }
>('billing/unlinkDirectDebitMandate', async (payload, { rejectWithValue }) => {
  try {
    return await billingApi.unlinkDirectDebitMandate(payload ?? {});
  } catch (error) {
    return rejectWithValue(
      extractBillingError(error, 'Không thể hủy liên kết ngân hàng Direct Debit'),
    );
  }
});

/** Thunk khởi tạo đơn thanh toán gói cao cấp qua Tingee (`POST /subscriptions/checkout`) */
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
     * Xóa thông báo lỗi của luồng ủy quyền Direct Debit.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    clearDirectDebitError: (state) => {
      state.directDebitErrorMessage = null;
      state.directDebitErrorCode = null;
      if (state.directDebitStatus === 'failed') {
        state.directDebitStatus = 'idle';
      }
    },

    /**
     * Đặt lại kết quả phiên khởi tạo ủy quyền Direct Debit khi mở mới hộp thoại.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    resetDirectDebitAuthResult: (state) => {
      state.directDebitAuthResult = null;
      state.directDebitStatus = 'idle';
      state.directDebitErrorMessage = null;
      state.directDebitErrorCode = null;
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
     * Đặt lại phiên thanh toán và đối soát đang mở để người dùng đổi phương thức hoặc chọn lại gói.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    resetActiveCheckout: (state) => {
      state.activeCheckout = null;
      state.checkoutOrderDetail = null;
      state.paymentStatusDetail = null;
      state.reconcileStatus = 'idle';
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
      // ── fetchDirectDebitBanks ──
      .addCase(fetchDirectDebitBanks.fulfilled, (state, action) => {
        state.directDebitBanks = action.payload;
      })
      .addCase(fetchDirectDebitBanks.rejected, (state, action) => {
        state.directDebitErrorMessage =
          action.payload?.message ?? 'Không thể tải danh sách ngân hàng hỗ trợ Direct Debit';
        state.directDebitErrorCode = action.payload?.errorCode ?? 'UNKNOWN_ERROR';
      })
      // ── fetchDirectDebitMandateStatus ──
      .addCase(fetchDirectDebitMandateStatus.fulfilled, (state, action) => {
        state.directDebitMandate = action.payload;
        if (action.payload.status === 'ACTIVE' && state.directDebitStatus === 'loading') {
          state.directDebitStatus = 'succeeded';
        }
      })
      .addCase(fetchDirectDebitMandateStatus.rejected, (state, action) => {
        state.directDebitErrorMessage =
          action.payload?.message ?? 'Không thể kiểm tra trạng thái liên kết ngân hàng';
        state.directDebitErrorCode = action.payload?.errorCode ?? 'UNKNOWN_ERROR';
      })
      // ── authorizeDirectDebitMandate ──
      .addCase(authorizeDirectDebitMandate.pending, (state) => {
        state.directDebitStatus = 'loading';
        state.directDebitErrorMessage = null;
        state.directDebitErrorCode = null;
      })
      .addCase(authorizeDirectDebitMandate.fulfilled, (state, action) => {
        state.directDebitStatus = 'succeeded';
        state.directDebitAuthResult = action.payload;
        state.directDebitMandate = {
          hasMandate: true,
          mandateId: action.payload.mandateId,
          provider: action.payload.provider,
          providerRequestId: action.payload.providerRequestId,
          status: action.payload.status,
          activationSource: null,
          bankBin: action.payload.bankBin,
          bankCode: action.payload.bankCode,
          bankName: action.payload.bankName,
          maskedPhone: action.payload.maskedPhone,
          maskedAccount: action.payload.maskedAccount,
          authorizationUrl: action.payload.authorizationUrl,
          requiresAccountConfirmationPerCharge: action.payload.requiresAccountConfirmationPerCharge,
          chargeConfirmationState: action.payload.chargeConfirmationState,
          requiresReconciliation: action.payload.requiresReconciliation,
          lastReconciliationError: null,
          activatedAt: action.payload.status === 'ACTIVE' ? action.payload.createdAt : null,
          revokedAt: null,
          expiresAt: action.payload.expiresAt,
          updatedAt: action.payload.createdAt,
        };
      })
      .addCase(authorizeDirectDebitMandate.rejected, (state, action) => {
        const resolvedCode = action.payload?.errorCode ?? 'UNKNOWN_ERROR';
        state.directDebitStatus = 'failed';
        state.directDebitErrorMessage =
          action.payload?.message ?? 'Không thể khởi tạo ủy quyền trích nợ tự động';
        state.directDebitErrorCode = resolvedCode;
      })
      // ── unlinkDirectDebitMandate ──
      .addCase(unlinkDirectDebitMandate.pending, (state) => {
        state.directDebitStatus = 'loading';
        state.directDebitErrorMessage = null;
        state.directDebitErrorCode = null;
      })
      .addCase(unlinkDirectDebitMandate.fulfilled, (state, action) => {
        state.directDebitStatus = 'idle';
        state.directDebitAuthResult = null;
        if (state.directDebitMandate) {
          state.directDebitMandate = {
            ...state.directDebitMandate,
            hasMandate: false,
            status: action.payload.status,
            requiresReconciliation: action.payload.requiresReconciliation,
            revokedAt: action.payload.revokedAt,
          };
        }
        if (state.mySubscription && action.payload.autoRenewDisabled) {
          state.mySubscription.autoRenew = false;
        }
      })
      .addCase(unlinkDirectDebitMandate.rejected, (state, action) => {
        state.directDebitStatus = 'failed';
        state.directDebitErrorMessage =
          action.payload?.message ?? 'Không thể hủy liên kết ngân hàng Direct Debit';
        state.directDebitErrorCode = action.payload?.errorCode ?? 'UNKNOWN_ERROR';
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
        const nextTx = buildHistoryTransaction({
          orderId: action.payload.orderId,
          orderCode: action.payload.orderCode,
          billingCycleDays: action.payload.planSnapshot.billingCycleDays,
          paymentMethod: action.payload.paymentMethod,
          amount: action.payload.amount,
          status: action.payload.status,
          isVerifiedPaid: false,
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
          paymentMethod: action.payload.paymentMethod,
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
  clearDirectDebitError,
  resetDirectDebitAuthResult,
  resetTrialState,
  resetActiveCheckout,
} = billingSlice.actions;
export const billingReducer = billingSlice.reducer;
