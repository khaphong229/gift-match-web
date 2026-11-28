/**
 * Dịch vụ HTTP API cho feature Billing & Subscription (SVC-5 qua API Gateway :8080/api/v1).
 *
 * Toàn bộ cuộc gọi đi qua axiosClient tập trung, tự động đính kèm Bearer JWT,
 * kết nối 100% cổng payOS (`PAYOS`) cho thanh toán QR nâng cấp & gia hạn chủ động,
 * và hỗ trợ header Idempotency-Key cho các thao tác ghi trạng thái.
 */

import type {
  CancelSubscriptionResponseDto,
  CheckoutOrderDetailResponseDto,
  CheckoutSubscriptionRequestDto,
  CheckoutSubscriptionResponseDto,
  PaymentStatusResponseDto,
  PreviewCheckoutVoucherRequestDto,
  PreviewCheckoutVoucherResponseDto,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionTrialResponseDto,
} from '@/features/billing/types';
import { buildIdempotentConfig } from '@/features/billing/utils/billingHttp';
import { axiosClient } from '@/libs/AxiosClient';

/** Tập hợp các phương thức gọi API quản lý gói thành viên, dùng thử và thanh toán QR payOS */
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
   * @param payload - Tùy chọn mã gói dùng thử và khóa idempotency.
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
   * Kiểm tra tính hợp lệ và tính trước mức giảm giá của mã voucher thuộc Kho voucher người dùng.
   *
   * @param payload - Mã gói `planCode` và mã giảm giá `couponCode` / `voucherCode`.
   * @returns Giá gốc, mức giảm, tổng thanh toán sau giảm và thông tin voucher đã áp dụng.
   */
  async previewCheckoutVoucher(
    payload: PreviewCheckoutVoucherRequestDto,
  ): Promise<PreviewCheckoutVoucherResponseDto> {
    const trimmedCode = (payload.voucherCode ?? payload.couponCode ?? '').trim().toUpperCase();
    const response = await axiosClient.post<PreviewCheckoutVoucherResponseDto>(
      '/subscriptions/checkout/voucher-preview',
      {
        planCode: payload.planCode,
        couponCode: trimmedCode,
      },
    );
    return response.data;
  },

  /**
   * Tạo đơn thanh toán nâng cấp hoặc gia hạn gói cao cấp qua mã QR payOS (`BANK_TRANSFER`).
   *
   * @param payload - Mã gói `planCode`, cờ `isRenewal`, `couponCode` tùy chọn và các URL điều hướng.
   * @returns Chi tiết đơn Checkout kèm `qrCodeUrl` / `qrCodeImage` / `checkoutUrl` từ payOS.
   */
  async checkoutSubscription(
    payload: CheckoutSubscriptionRequestDto,
  ): Promise<CheckoutSubscriptionResponseDto> {
    const trimmedCoupon = (payload.voucherCode ?? payload.couponCode ?? '').trim().toUpperCase();
    const normalizedPayload: CheckoutSubscriptionRequestDto = {
      ...payload,
      provider: 'PAYOS',
      paymentMethod: 'BANK_TRANSFER',
      ...(payload.isRenewal ? { isRenewal: true } : {}),
      ...(trimmedCoupon.length > 0 ? { couponCode: trimmedCoupon } : {}),
    };
    if (trimmedCoupon.length === 0) {
      delete normalizedPayload.couponCode;
      delete normalizedPayload.voucherCode;
    }
    const config = buildIdempotentConfig(payload.idempotencyKey);
    const response = await axiosClient.post<CheckoutSubscriptionResponseDto>(
      '/subscriptions/checkout',
      normalizedPayload,
      config,
    );
    return response.data;
  },

  /**
   * Lấy chi tiết đơn hàng Checkout và đối soát trạng thái thanh toán thực tế với payOS.
   *
   * @param orderId - Định danh đơn hàng (`orderId` hoặc `orderCode`) cần kiểm tra.
   * @param options - Cờ `reconcile` yêu cầu backend chủ động đối soát với cổng thanh toán.
   * @returns Chi tiết đơn hàng kèm cờ xác thực bảo mật `isVerifiedPaid`.
   */
  async getCheckoutOrder(
    orderId: string,
    options?: { reconcile?: boolean },
  ): Promise<CheckoutOrderDetailResponseDto> {
    const response = await axiosClient.get<CheckoutOrderDetailResponseDto>(
      `/subscriptions/checkout/${encodeURIComponent(orderId)}`,
      options?.reconcile === undefined ? undefined : { params: { reconcile: options.reconcile } },
    );
    return response.data;
  },

  /**
   * Kiểm tra và đối soát trạng thái giao dịch thanh toán theo `paymentId`.
   *
   * @param paymentId - Mã giao dịch thanh toán cần đối soát.
   * @param options - Cờ `reconcile` yêu cầu backend đối soát trực tiếp với payOS.
   * @returns Trạng thái giao dịch kèm cờ `isVerifiedPaid` và `entitlementGranted`.
   */
  async getPaymentStatus(
    paymentId: string,
    options?: { reconcile?: boolean },
  ): Promise<PaymentStatusResponseDto> {
    const response = await axiosClient.get<PaymentStatusResponseDto>(
      `/payments/${encodeURIComponent(paymentId)}/status`,
      options?.reconcile === undefined ? undefined : { params: { reconcile: options.reconcile } },
    );
    return response.data;
  },

  /**
   * Hủy gói trả phí hiện tại (vẫn giữ nguyên quyền lợi đã thanh toán đến hết chu kỳ,
   * sau đó tự động chuyển về gói FREE khi hết hạn).
   *
   * @param reason - Lý do hủy gói tùy chọn.
   * @returns Kết quả đánh dấu hủy gói trên SVC-5.
   */
  async cancelSubscription(reason?: string): Promise<CancelSubscriptionResponseDto> {
    const body = reason && reason.trim().length > 0 ? { reason: reason.trim() } : {};
    const response = await axiosClient.post<CancelSubscriptionResponseDto>(
      '/subscriptions/cancel',
      body,
    );
    return response.data;
  },
};
