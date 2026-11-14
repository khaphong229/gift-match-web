/**
 * Redux Slice quản lý trạng thái phân hệ Billing (Gói thành viên & Thanh toán — M09).
 *
 * Bao gồm:
 * - Tải danh sách gói, trạng thái đăng ký và lịch sử giao dịch (fetchBillingOverview)
 * - Khởi tạo đơn thanh toán VietQR / Ví / Thẻ (createBillingCheckout)
 * - Báo đã chuyển khoản chờ đối soát (confirmBankTransfer)
 * - Bật/tắt tự động gia hạn & hủy gói (toggleSubscriptionAutoRenew, cancelUserSubscription)
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { DEFAULT_BILLING_PLANS } from '@/features/billing/constants/billingPlans';
import { billingApi } from '@/features/billing/services/billingApi';
import type {
  BillingOverviewResponse,
  BillingState,
  BillingTransaction,
  CheckoutSession,
  CreateCheckoutPayload,
  PaidBillingPlanId,
  UserSubscription,
} from '@/features/billing/types';
import { ApiError } from '@/libs/AxiosClient';

const initialState: BillingState = {
  plans: DEFAULT_BILLING_PLANS,
  subscription: null,
  activeCheckout: null,
  transactions: [],
  selectedPlanId: 'monthly',
  status: 'idle',
  errorMessage: null,
};

/**
 * Chuẩn hóa thông điệp lỗi từ ApiError hoặc Error thông thường.
 *
 * @param error - Đối tượng lỗi phát sinh từ lời gọi API.
 * @param fallback - Chuỗi thông báo mặc định nếu không đọc được message.
 * @returns Chuỗi thông báo lỗi an toàn lưu vào Redux state.
 */
const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return fallback;
};

/** Thunk tải thông tin tổng quan gói cước và giao dịch của người dùng */
export const fetchBillingOverview = createAsyncThunk<
  BillingOverviewResponse,
  undefined,
  { rejectValue: string }
>('billing/fetchBillingOverview', async (_arg, { rejectWithValue }) => {
  try {
    const response = await billingApi.getOverview();
    return response.data;
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error, 'Không thể tải thông tin gói thành viên'));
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
     * Chọn gói trả phí mục tiêu trước khi bước vào màn Checkout.
     *
     * @param state - Trạng thái billing hiện tại.
     * @param action - Payload chứa mã gói trả phí ('monthly' hoặc 'yearly').
     */
    selectBillingPlan: (state, action: PayloadAction<PaidBillingPlanId>) => {
      state.selectedPlanId = action.payload;
    },

    /**
     * Xóa thông báo lỗi hiện tại trong state.
     *
     * @param state - Trạng thái billing hiện tại.
     */
    clearBillingError: (state) => {
      state.errorMessage = null;
      if (state.status === 'failed') {
        state.status = 'idle';
      }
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
      // ── fetchBillingOverview ──
      .addCase(fetchBillingOverview.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(fetchBillingOverview.fulfilled, (state, action) => {
        state.status = 'idle';
        if (action.payload.plans.length > 0) {
          state.plans = action.payload.plans;
        }
        state.subscription = action.payload.subscription;
        state.transactions = action.payload.transactions;
      })
      .addCase(fetchBillingOverview.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể tải thông tin gói thành viên';
      })
      // ── createBillingCheckout ──
      .addCase(createBillingCheckout.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(createBillingCheckout.fulfilled, (state, action) => {
        state.status = 'idle';
        state.activeCheckout = action.payload;
        state.transactions.unshift(action.payload.transaction);
      })
      .addCase(createBillingCheckout.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể khởi tạo đơn thanh toán';
      })
      // ── confirmBankTransfer ──
      .addCase(confirmBankTransfer.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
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
      })
      // ── toggleSubscriptionAutoRenew ──
      .addCase(toggleSubscriptionAutoRenew.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(toggleSubscriptionAutoRenew.fulfilled, (state, action) => {
        state.status = 'idle';
        state.subscription = action.payload;
      })
      .addCase(toggleSubscriptionAutoRenew.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể cập nhật tự động gia hạn';
      })
      // ── cancelUserSubscription ──
      .addCase(cancelUserSubscription.pending, (state) => {
        state.status = 'loading';
        state.errorMessage = null;
      })
      .addCase(cancelUserSubscription.fulfilled, (state, action) => {
        state.status = 'idle';
        state.subscription = action.payload;
      })
      .addCase(cancelUserSubscription.rejected, (state, action) => {
        state.status = 'failed';
        state.errorMessage = action.payload ?? 'Không thể hủy gói thành viên';
      });
  },
});

export const { selectBillingPlan, clearBillingError, resetActiveCheckout } = billingSlice.actions;
export const billingReducer = billingSlice.reducer;
