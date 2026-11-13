/**
 * Kiểu dữ liệu cho module Billing & Subscription (SVC-5 qua API Gateway :8080/api/v1).
 *
 * Khai báo đầy đủ hợp đồng DTO cho danh sách gói thành viên (FREE / PLUS / PRO),
 * quyền lợi gói hiện tại của người dùng, luồng kích hoạt dùng thử (Trial),
 * cũng như trạng thái Redux toàn cục của phân hệ Billing.
 */

/**
 * Phân hạng gói thành viên trên hệ thống GiftMatch.
 *
 * @public
 */
export type SubscriptionTier = 'FREE' | 'PLUS' | 'PRO';

/**
 * Tập quyền lợi định lượng và cờ tính năng mở rộng của từng gói thành viên.
 *
 * @public
 */
export type SubscriptionPlanFeaturesDto = {
  maxRecipients: number;
  dailyFreeSpins: number;
  bonusCoins: number;
  [key: string]: unknown;
};

/**
 * Thông tin chi tiết một gói thành viên trả về từ `GET /subscriptions/plans`.
 *
 * @public
 */
export type SubscriptionPlanDto = {
  id: number;
  code: string;
  tier: SubscriptionTier;
  name: string;
  description: string | null;
  price: number;
  currency: 'VND';
  billingCycleDays: number;
  features: SubscriptionPlanFeaturesDto;
};

/**
 * Trạng thái tổng quan gói đăng ký hiện tại của người dùng.
 *
 * @public
 */
export type SubscriptionStatusView =
  | 'FREE'
  | 'ACTIVE'
  | 'PENDING_PAYMENT'
  | 'PAID_PENDING_SYNC'
  | 'CANCELLED'
  | 'EXPIRED';

/**
 * Trạng thái đồng bộ phân hạng gói giữa Billing Service (SVC-5) và User Service.
 *
 * @public
 */
export type SubscriptionSyncStatus = 'SYNCED' | 'PENDING_SYNC' | 'NOT_APPLICABLE';

/**
 * Tóm tắt phương thức thanh toán gắn với gói đăng ký hiện tại.
 *
 * @public
 */
export type SubscriptionPaymentMethodSummaryDto = {
  provider: string;
  type: 'BANK_TRANSFER' | 'DIRECT_DEBIT' | 'NONE';
  bankCode: string | null;
  maskedAccount: string | null;
  accountHolder: string | null;
};

/**
 * Tóm tắt ủy quyền trích nợ tự động (Direct Debit Mandate) của người dùng.
 *
 * @public
 */
export type SubscriptionMandateSummaryDto = {
  mandateIdMasked: string;
  provider: string;
  status: string;
  authorizedAt: string | null;
};

/**
 * Quyền lợi thực tế đang có hiệu lực của người dùng.
 *
 * @public
 */
export type SubscriptionEntitlementDto = {
  tier: SubscriptionTier;
  planCode: string;
  planName: string;
  maxRecipients: number;
  dailyFreeSpins: number;
  bonusCoins: number;
  features: SubscriptionPlanFeaturesDto;
  isActive: boolean;
  isPaid: boolean;
  source: 'DEFAULT_FREE' | 'SUBSCRIPTION_DB' | 'PAYMENT_SNAPSHOT';
};

/**
 * Tóm tắt đơn thanh toán nâng cấp gói đang chờ người dùng hoàn tất.
 *
 * @public
 */
export type SubscriptionPendingPaymentSummaryDto = {
  orderCode: string;
  planCode: string;
  tier: SubscriptionTier;
  amount: number;
  provider: string;
  status: 'PENDING';
  createdAt: string;
  expiresAt: string | null;
};

/**
 * Phản hồi thông tin gói đăng ký và quyền lợi hiện tại từ `GET /subscriptions/me`.
 *
 * @public
 */
export type SubscriptionMeResponseDto = {
  userId: number;
  subscriptionId: number | null;
  planCode: string;
  planName: string;
  tier: SubscriptionTier;
  status: SubscriptionStatusView;
  isDefaultFree: boolean;
  hasActiveEntitlement: boolean;
  isPaidEntitlement: boolean;
  syncStatus: SubscriptionSyncStatus;
  period: {
    startedAt: string | null;
    expiresAt: string | null;
    billingCycleDays: number;
  };
  startedAt: string | null;
  expiresAt: string | null;
  nextBillingAt: string | null;
  cancelledAt: string | null;
  autoRenew: boolean;
  preferredProvider: string | null;
  paymentMethod: SubscriptionPaymentMethodSummaryDto | null;
  mandate: SubscriptionMandateSummaryDto | null;
  entitlement: SubscriptionEntitlementDto;
  pendingPayment: SubscriptionPendingPaymentSummaryDto | null;
};

/**
 * Payload gửi lên `POST /subscriptions/trial` để kích hoạt dùng thử gói cao cấp.
 *
 * @public
 */
export type StartSubscriptionTrialRequestDto = {
  planCode?: string;
  autoRenewAfterTrial?: boolean;
  trialAutoRenewConsent?: boolean;
  mandateId?: string;
  idempotencyKey?: string;
};

/**
 * Phản hồi khi kích hoạt thành công gói dùng thử từ `POST /subscriptions/trial`.
 *
 * @public
 */
export type SubscriptionTrialResponseDto = {
  userId: number;
  subscriptionId: number;
  planCode: string;
  tier: SubscriptionTier;
  status: 'ACTIVE' | 'PAID_PENDING_SYNC';
  isTrial: boolean;
  trialDays: number;
  startedAt: string;
  expiresAt: string;
  autoRenew: boolean;
  trialAutoRenewConsent: boolean;
  nextBillingAt: string | null;
  paymentMethod: 'NONE' | 'DIRECT_DEBIT';
  mandate: SubscriptionMandateSummaryDto | null;
  entitlement: SubscriptionEntitlementDto;
  tierSyncStatus: 'SYNCED' | 'PENDING_SYNC';
  idempotentReplay: boolean;
};

/**
 * Các mã lỗi nghiệp vụ trả về từ endpoint `POST /subscriptions/trial`.
 *
 * @public
 */
export type SubscriptionTrialErrorCode =
  | 'TRIAL_POLICY_NOT_ENABLED'
  | 'TRIAL_NOT_ELIGIBLE'
  | 'TRIAL_AUTO_RENEW_REQUIRES_CONSENT_AND_MANDATE'
  | 'INVALID_SUBSCRIPTION_PLAN';

// ─────────────────────────────────────────────────────────────────────────────
// Kiểu dữ liệu phục vụ luồng Checkout & Quản lý gói hiện hữu
// ─────────────────────────────────────────────────────────────────────────────

/** Định danh chu kỳ gói trong luồng Checkout hiện hữu */
export type BillingPlanId = 'free' | 'monthly' | 'yearly';

/** Định danh các gói trả phí trong luồng Checkout hiện hữu */
export type PaidBillingPlanId = Exclude<BillingPlanId, 'free'>;

/** Phương thức thanh toán hỗ trợ trong luồng Checkout */
export type PaymentMethod = 'vietqr' | 'ewallet' | 'card';

/** Trạng thái xử lý giao dịch thanh toán gói */
export type PaymentStatus =
  | 'pending'
  | 'reconciling'
  | 'completed'
  | 'invalid_content'
  | 'expired'
  | 'rejected';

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

/** Thông tin gói đăng ký rút gọn dùng trên màn Quản lý gói */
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

/** Trạng thái Redux toàn cục của feature Billing */
export type BillingState = {
  plans: SubscriptionPlanDto[];
  mySubscription: SubscriptionMeResponseDto | null;
  trialResult: SubscriptionTrialResponseDto | null;
  selectedPlanCode: string | null;
  status: 'idle' | 'loading' | 'failed';
  errorMessage: string | null;
  errorCode: string | null;
  trialStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  trialErrorMessage: string | null;
  trialErrorCode: string | null;
  subscription: UserSubscription | null;
  activeCheckout: CheckoutSession | null;
  transactions: BillingTransaction[];
  selectedPlanId: PaidBillingPlanId;
};
