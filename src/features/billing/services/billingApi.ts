/**
 * Dịch vụ HTTP API cho feature Billing & Subscription (SVC-5 qua API Gateway :8080/api/v1).
 *
 * Toàn bộ cuộc gọi đi qua axiosClient tập trung, tự động đính kèm Bearer JWT,
 * kết nối 100% cổng Tingee (TINGEE) cho VietQR & Direct Debit,
 * và hỗ trợ header Idempotency-Key cho các thao tác ghi trạng thái.
 */

import type {
  AuthorizeDirectDebitMandateRequestDto,
  AuthorizeDirectDebitMandateResponseDto,
  CheckoutOrderDetailResponseDto,
  CheckoutSubscriptionRequestDto,
  CheckoutSubscriptionResponseDto,
  DirectDebitMandateStatusQueryDto,
  DirectDebitMandateStatusResponseDto,
  DirectDebitSupportedBanksResponseDto,
  PaymentStatusResponseDto,
  StartSubscriptionTrialRequestDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionTrialResponseDto,
  UnlinkDirectDebitMandateRequestDto,
  UnlinkDirectDebitMandateResponseDto,
  UserSubscription,
} from '@/features/billing/types';
import { buildIdempotentConfig } from '@/features/billing/utils/billingHttp';
import { axiosClient } from '@/libs/AxiosClient';

/** Tập hợp các phương thức gọi API quản lý gói thành viên, dùng thử, Direct Debit và thanh toán */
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
   * Lấy danh sách ngân hàng chứng thực hỗ trợ trích nợ tự động Direct Debit trên Tingee (`Public`).
   * Lưu ý: `bankBin` giữ nguyên kiểu chuỗi chữ số (có thể bắt đầu bằng `'0'`).
   *
   * @returns Danh sách ngân hàng hỗ trợ kèm trạng thái môi trường và whitelist của Tingee.
   */
  async getDirectDebitBanks(): Promise<DirectDebitSupportedBanksResponseDto> {
    const response = await axiosClient.get<DirectDebitSupportedBanksResponseDto>(
      '/subscriptions/direct-debit/banks',
    );
    return response.data;
  },

  /**
   * Khởi tạo yêu cầu ủy quyền trích nợ tự động Direct Debit Tingee kèm header `Idempotency-Key`.
   *
   * @param payload - Chuỗi `bankBin`, số điện thoại VN, `returnUrl` và tên chủ tài khoản tùy chọn.
   * @returns Thông tin Mandate vừa tạo kèm `authorizationUrl` (nếu cần xác nhận phía ngân hàng).
   */
  async authorizeDirectDebitMandate(
    payload: AuthorizeDirectDebitMandateRequestDto,
  ): Promise<AuthorizeDirectDebitMandateResponseDto> {
    const config = buildIdempotentConfig(payload.idempotencyKey);
    const response = await axiosClient.post<AuthorizeDirectDebitMandateResponseDto>(
      '/subscriptions/direct-debit/authorize',
      payload,
      config,
    );
    return response.data;
  },

  /**
   * Truy vấn trạng thái ủy quyền Direct Debit Mandate hiện tại của người dùng.
   *
   * @param query - Tùy chọn `mandateId`, `providerRequestId` hoặc cờ `refreshFromProvider`.
   * @returns Chi tiết trạng thái Mandate và yêu cầu xác nhận chu kỳ thanh toán.
   */
  async getDirectDebitMandateStatus(
    query?: DirectDebitMandateStatusQueryDto,
  ): Promise<DirectDebitMandateStatusResponseDto> {
    const response = await axiosClient.get<DirectDebitMandateStatusResponseDto>(
      '/subscriptions/direct-debit/status',
      query ? { params: query } : undefined,
    );
    return response.data;
  },

  /**
   * Hủy liên kết ủy quyền trích nợ tự động Direct Debit hiện tại (vẫn bảo lưu gói đã thanh toán tới hết hạn).
   *
   * @param payload - Tùy chọn `mandateId` cụ thể và lý do hủy liên kết.
   * @returns Trạng thái Mandate sau khi hủy liên kết và thời hạn gói được bảo lưu.
   */
  async unlinkDirectDebitMandate(
    payload: UnlinkDirectDebitMandateRequestDto = {},
  ): Promise<UnlinkDirectDebitMandateResponseDto> {
    const response = await axiosClient.post<UnlinkDirectDebitMandateResponseDto>(
      '/subscriptions/direct-debit/unlink',
      payload,
    );
    return response.data;
  },

  /**
   * Tạo đơn thanh toán nâng cấp gói cao cấp qua Tingee (`BANK_TRANSFER` VietQR hoặc `DIRECT_DEBIT`).
   * Đảm bảo `autoRenewConsent` chỉ được `true` khi `paymentMethod === 'DIRECT_DEBIT'`.
   *
   * @param payload - Mã gói `planCode`, phương thức thanh toán, `mandateId` và các URL điều hướng.
   * @returns Chi tiết đơn Checkout kèm `qrCodeUrl` / `paymentLink` hoặc `directDebitAttempt`.
   */
  async checkoutSubscription(
    payload: CheckoutSubscriptionRequestDto,
  ): Promise<CheckoutSubscriptionResponseDto> {
    const resolvedMethod = payload.paymentMethod ?? 'BANK_TRANSFER';
    const normalizedPayload: CheckoutSubscriptionRequestDto = {
      ...payload,
      provider: payload.provider ?? 'TINGEE',
      paymentMethod: resolvedMethod,
      autoRenewConsent:
        resolvedMethod === 'DIRECT_DEBIT' ? Boolean(payload.autoRenewConsent) : false,
    };
    const config = buildIdempotentConfig(payload.idempotencyKey);
    const response = await axiosClient.post<CheckoutSubscriptionResponseDto>(
      '/subscriptions/checkout',
      normalizedPayload,
      config,
    );
    return response.data;
  },

  /**
   * Lấy chi tiết đơn hàng Checkout và đối soát trạng thái thanh toán thực tế với Tingee.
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
   * @param options - Cờ `reconcile` yêu cầu backend đối soát trực tiếp với Tingee.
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
