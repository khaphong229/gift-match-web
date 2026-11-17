/**
 * Dịch vụ HTTP API cho feature Billing & Subscription (SVC-5 qua API Gateway :8080/api/v1).
 *
 * Toàn bộ cuộc gọi đi qua axiosClient tập trung, tự động đính kèm Bearer JWT
 * và hỗ trợ header Idempotency-Key cho các thao tác ghi trạng thái.
 */

import type {
  BillingTransaction,
  CheckoutSession,
  CreateCheckoutPayload,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionTrialResponseDto,
  UserSubscription,
} from '@/features/billing/types';
import { buildIdempotentConfig } from '@/features/billing/utils/billingHttp';
import { axiosClient } from '@/libs/AxiosClient';

/** Tập hợp các phương thức gọi API quản lý gói thành viên, dùng thử và thanh toán */
export const billingApi = {
  /**
   * Lấy danh sách tất cả gói thành viên công khai (`FREE` / `PLUS` / `PRO`).
   *
   * @returns Mảng các gói thành viên đang mở trên hệ thống.
   */
  async getPlans(): Promise<SubscriptionPlanDto[]> {
    const response = await axiosClient.get<SubscriptionPlanDto[]>('/subscriptions/plans');
    return response.data;
  },

  /**
   * Lấy thông tin gói đăng ký, trạng thái đồng bộ, quyền lợi và đơn chờ thanh toán của người dùng hiện tại.
   *
   * @returns Chi tiết trạng thái gói và quyền lợi `entitlement` của người dùng.
   */
  async getMySubscription(): Promise<SubscriptionMeResponseDto> {
    const response = await axiosClient.get<SubscriptionMeResponseDto>('/subscriptions/me');
    return response.data;
  },

  /**
   * Kích hoạt gói dùng thử miễn phí cho người dùng đủ điều kiện kèm khóa chống gửi trùng `Idempotency-Key`.
   *
   * @param payload - Tùy chọn mã gói dùng thử, cấu hình gia hạn tự động, sự đồng thuận và mã Mandate.
   * @returns Thông tin gói dùng thử vừa kích hoạt kèm quyền lợi mới.
   */
  async startTrial(
    payload: StartSubscriptionTrialRequestDto = {},
  ): Promise<SubscriptionTrialResponseDto> {
    const config = buildIdempotentConfig(payload.idempotencyKey);
    const response = await axiosClient.post<SubscriptionTrialResponseDto>(
      '/subscriptions/trial',
      payload,
      config,
    );
    return response.data;
  },

  /**
   * Khởi tạo phiên thanh toán mới (VietQR / Ví điện tử / Thẻ) cho gói trả phí.
   *
   * @param payload - Thông tin gói, phương thức thanh toán, mã giảm giá và gia hạn tự động.
   * @returns Thông tin giao dịch vừa tạo kèm cấu hình mã VietQR (nếu có).
   */
  async createCheckout(payload: CreateCheckoutPayload): Promise<{ data: CheckoutSession }> {
    const response = await axiosClient.post<{ data: CheckoutSession }>(
      '/billing/checkout',
      payload,
    );
    return response.data;
  },

  /**
   * Báo xác nhận người dùng đã thực hiện chuyển khoản ngân hàng để chờ đối soát.
   *
   * @param transactionId - Định danh giao dịch cần báo đã chuyển khoản.
   * @returns Bản ghi giao dịch đã cập nhật trạng thái chờ đối soát.
   */
  async confirmTransfer(transactionId: string): Promise<{ data: BillingTransaction }> {
    const response = await axiosClient.post<{ data: BillingTransaction }>(
      `/billing/transactions/${transactionId}/confirm-transfer`,
    );
    return response.data;
  },

  /**
   * Cập nhật cấu hình tự động gia hạn cho gói đăng ký hiện tại.
   *
   * @param autoRenew - Cờ bật hoặc tắt chế độ tự động gia hạn.
   * @returns Trạng thái gói đăng ký sau khi cập nhật.
   */
  async updateAutoRenew(autoRenew: boolean): Promise<{ data: UserSubscription }> {
    const response = await axiosClient.patch<{ data: UserSubscription }>(
      '/billing/subscription/auto-renew',
      { autoRenew },
    );
    return response.data;
  },

  /**
   * Hủy gia hạn gói trả phí hiện tại (vẫn giữ quyền lợi đến hết chu kỳ đã thanh toán).
   *
   * @returns Trạng thái gói đăng ký sau khi đánh dấu hủy gia hạn.
   */
  async cancelSubscription(): Promise<{ data: UserSubscription }> {
    const response = await axiosClient.post<{ data: UserSubscription }>(
      '/billing/subscription/cancel',
    );
    return response.data;
  },
};
