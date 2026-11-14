/**
 * Dịch vụ HTTP API cho feature Billing (Gói thành viên & Thanh toán — M09).
 *
 * Toàn bộ các cuộc gọi đều đi qua axiosClient tập trung (:8080/api/v1).
 * TODO: [Team] Đồng bộ lại đường dẫn endpoint cụ thể khi Backend hoàn tất Swagger M09.
 */

import type {
  BillingOverviewResponse,
  BillingTransaction,
  CheckoutSession,
  CreateCheckoutPayload,
  UserSubscription,
} from '@/features/billing/types';
import { axiosClient } from '@/libs/AxiosClient';

/** Tập hợp các phương thức gọi API quản lý gói thành viên và giao dịch thanh toán */
export const billingApi = {
  /**
   * Lấy tổng quan gói cước, gói hiện tại và lịch sử thanh toán của người dùng.
   *
   * @returns Dữ liệu tổng hợp gồm danh sách gói, gói đang dùng và danh sách giao dịch.
   */
  async getOverview(): Promise<{ data: BillingOverviewResponse }> {
    const response = await axiosClient.get<{ data: BillingOverviewResponse }>('/billing/overview');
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
