/**
 * Kiểu dữ liệu cho module Billing (Gói thành viên & Thanh toán — M09).
 *
 * Bao gồm thực thể gói cước, phiên thanh toán VietQR/Ví/Thẻ, giao dịch đối soát
 * và trạng thái Redux toàn cục của tính năng.
 */

/** Định danh các gói thành viên trong hệ thống GiftMatch */
export type BillingPlanId = 'free' | 'monthly' | 'yearly';

/** Định danh các gói trả phí được phép tạo đơn thanh toán */
export type PaidBillingPlanId = Exclude<BillingPlanId, 'free'>;

/** Phương thức thanh toán hỗ trợ trong luồng Checkout M09 */
export type PaymentMethod = 'vietqr' | 'ewallet' | 'card';

/** Trạng thái xử lý giao dịch thanh toán gói */
export type PaymentStatus =
  | 'pending'
  | 'reconciling'
  | 'completed'
  | 'invalid_content'
  | 'expired'
  | 'rejected';

/** Cấu hình thông tin một gói thành viên */
export type BillingPlan = {
  id: BillingPlanId;
  code: 'FREE' | 'PREMIUM_MONTHLY' | 'PREMIUM_YEARLY';
  priceVnd: number;
  savingsPercent?: number;
  hasTrial?: boolean;
  isHighlighted?: boolean;
};

/** Thông tin chuyển khoản ngân hàng qua mã VietQR */
export type VietQrTransferInfo = {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  amountVnd: number;
  transferContent: string;
  qrExpiresInMinutes: number;
};

/** Bản ghi giao dịch thanh toán gói thành viên */
export type BillingTransaction = {
  id: string;
  transactionCode: string;
  planId: PaidBillingPlanId;
  method: PaymentMethod;
  amountVnd: number;
  transferContent?: string;
  status: PaymentStatus;
  invoiceUrl?: string;
  createdAt: string;
};

/** Thông tin gói đăng ký hiện tại của người dùng */
export type UserSubscription = {
  planId: BillingPlanId;
  status: 'active' | 'canceled' | 'expired';
  expiresAt: string | null;
  autoRenew: boolean;
  paymentMethod: PaymentMethod;
};

/** Phiên thanh toán đang mở sau khi khởi tạo đơn Checkout */
export type CheckoutSession = {
  transaction: BillingTransaction;
  qrInfo?: VietQrTransferInfo;
};

/** Payload gửi lên API Gateway khi khởi tạo đơn thanh toán */
export type CreateCheckoutPayload = {
  planId: PaidBillingPlanId;
  method: PaymentMethod;
  couponCode?: string;
  autoRenew: boolean;
};

/** Phản hồi tổng hợp dữ liệu Billing của người dùng từ API */
export type BillingOverviewResponse = {
  plans: BillingPlan[];
  subscription: UserSubscription | null;
  transactions: BillingTransaction[];
};

/** Trạng thái Redux của feature Billing */
export type BillingState = {
  plans: BillingPlan[];
  subscription: UserSubscription | null;
  activeCheckout: CheckoutSession | null;
  transactions: BillingTransaction[];
  selectedPlanId: PaidBillingPlanId;
  status: 'idle' | 'loading' | 'failed';
  errorMessage: string | null;
};
