/**
 * Kiểu dữ liệu cho module Billing & Subscription (SVC-5 qua API Gateway :8080/api/v1).
 *
 * Khai báo đầy đủ hợp đồng DTO cho danh sách gói thành viên (FREE / PLUS / PRO),
 * quyền lợi gói hiện tại của người dùng, luồng kích hoạt dùng thử (Trial),
 * thanh toán QR & gia hạn chủ động qua cổng payOS (`PAYOS`), cơ chế gửi email nhắc
 * trước 3 ngày khi sắp hết hạn, đối soát trạng thái đơn hàng và Redux state của phân hệ Billing.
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
  vatRate?: number;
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
 * Tóm tắt phương thức thanh toán gắn với gói đăng ký hiện tại
 * (vẫn hỗ trợ đọc giá trị lịch sử `'DIRECT_DEBIT'` từ bản ghi cũ).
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
 * Tóm tắt đơn thanh toán nâng cấp/gia hạn gói đang chờ người dùng hoàn tất.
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
  preferredProvider: string | null;
  renewalMode?: 'MANUAL_QR_EMAIL_REMINDER';
  renewalReminderDaysBefore?: number;
  renewalReminderSentAt?: string | null;
  daysUntilExpiry?: number | null;
  canRenew?: boolean;
  lastExpiredPlanCode?: string | null;
  paymentMethod: SubscriptionPaymentMethodSummaryDto | null;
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
  nextBillingAt: string | null;
  paymentMethod: 'NONE';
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
  | 'INVALID_SUBSCRIPTION_PLAN';

// ─────────────────────────────────────────────────────────────────────────────
// Hợp đồng Tạo đơn Checkout QR & Đối soát trạng thái (`SVC-5` qua `PAYOS`)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Phương thức thanh toán chuẩn hóa trên `SVC-5` (chuyển khoản QR payOS).
 *
 * @public
 */
export type CheckoutPaymentMethod = 'BANK_TRANSFER';

/**
 * Nhà cung cấp cổng thanh toán chuẩn hóa cho toàn bộ luồng Checkout & Gia hạn QR.
 *
 * @public
 */
export type CheckoutProvider = 'PAYOS';

/**
 * Thông tin mã voucher đã được xác thực và gắn vào đơn thanh toán Subscription.
 *
 * @public
 */
export type AppliedCheckoutVoucherDto = {
  userVoucherId: string;
  voucherId: string;
  voucherCodeId: string;
  code: string;
  maskedCode: string;
  title: string;
  discountType: 'PERCENT' | 'FIXED_VND';
  discountValue: number;
  maxDiscountVnd: number | null;
  minOrderVnd: number | null;
  originalAmount: number;
  discountAmount: number;
  subtotalAmount?: number;
  vatRate?: number;
  vatAmount?: number;
  finalAmount: number;
  validUntil: string;
};

/**
 * Payload kiểm tra trước mã giảm giá gửi lên `POST /subscriptions/checkout/voucher-preview`.
 *
 * @public
 */
export type PreviewCheckoutVoucherRequestDto = {
  planCode: string;
  couponCode?: string;
  voucherCode?: string;
};

/**
 * Phản hồi xác thực và tính trước chiết khấu từ `POST /subscriptions/checkout/voucher-preview`.
 *
 * @public
 */
export type PreviewCheckoutVoucherResponseDto = {
  valid: true;
  planCode: string;
  planName: string;
  originalAmount: number;
  discountAmount: number;
  subtotalAmount?: number;
  vatRate?: number;
  vatAmount?: number;
  finalAmount: number;
  currency: 'VND';
  isFreeAfterDiscount: boolean;
  voucher: AppliedCheckoutVoucherDto;
};

/**
 * Payload tạo đơn thanh toán nâng cấp hoặc gia hạn gói cao cấp gửi lên `POST /subscriptions/checkout`.
 *
 * @public
 */
export type CheckoutSubscriptionRequestDto = {
  planCode: string;
  provider?: CheckoutProvider;
  paymentMethod?: CheckoutPaymentMethod;
  isRenewal?: boolean;
  returnUrl?: string;
  cancelUrl?: string;
  idempotencyKey?: string;
  couponCode?: string;
  voucherCode?: string;
};

/**
 * Ảnh chụp thông tin gói thành viên tại thời điểm tạo đơn Checkout.
 *
 * @public
 */
export type CheckoutPlanSnapshotDto = {
  planId: number;
  planCode: string;
  planName: string;
  tier: SubscriptionTier;
  price: number;
  currency: 'VND';
  billingCycleDays: number;
  version: number;
  features: SubscriptionPlanFeaturesDto;
};

/**
 * Thông tin liên kết thanh toán và mã QR động trả về từ cổng payOS.
 *
 * @public
 */
export type CheckoutPaymentLinkDto = {
  provider: string;
  payosOrderCode?: number | null;
  providerOrderRef: string;
  checkoutUrl: string | null;
  qrCodeUrl: string;
  qrCode?: string | null;
  qrCodeImage?: string | null;
  qrAccount?: string | null;
  accountName?: string | null;
  bankName?: string | null;
  bankBin?: string | null;
  referenceLabelCode?: string | null;
  transferContent?: string | null;
  expiresAt: string;
  mode: 'LIVE' | 'UAT_FIXTURE';
};

/**
 * Phản hồi khởi tạo đơn thanh toán từ `POST /subscriptions/checkout`.
 *
 * @public
 */
export type CheckoutSubscriptionResponseDto = {
  orderId: string;
  orderCode: string;
  payosOrderCode?: number | null;
  userId: number;
  planCode: string;
  amount: number;
  originalAmount?: number;
  discountAmount?: number;
  subtotalAmount?: number;
  vatRate?: number;
  vatAmount?: number;
  appliedVoucher?: AppliedCheckoutVoucherDto | null;
  currency: 'VND';
  provider: string;
  paymentMethod: CheckoutPaymentMethod;
  status: 'PENDING' | 'PAID' | 'PAID_PENDING_SYNC';
  qrCodeUrl: string | null;
  qrCode?: string | null;
  qrCodeImage?: string | null;
  qrAccount?: string | null;
  accountName?: string | null;
  bankName?: string | null;
  bankBin?: string | null;
  transferContent?: string | null;
  checkoutUrl: string | null;
  createdAt: string;
  expiresAt: string | null;
  idempotencyKey: string;
  requestFingerprint: string;
  idempotentReplay: boolean;
  returnUrl: string | null;
  cancelUrl: string | null;
  planSnapshot: CheckoutPlanSnapshotDto;
  paymentLink: CheckoutPaymentLinkDto | null;
};

/**
 * Trạng thái vòng đời của đơn hàng thanh toán gói trên `SVC-5`.
 *
 * @public
 */
export type CheckoutOrderStatus =
  | 'PENDING'
  | 'PAID'
  | 'PAID_PENDING_SYNC'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED';

/**
 * Kết quả kiểm tra đối soát trạng thái giao dịch với cổng thanh toán payOS.
 *
 * @public
 */
export type CheckoutReconciliationInfoDto = {
  checked: boolean;
  providerStatus: string | null;
  verified: boolean;
};

/**
 * Chi tiết đơn hàng và trạng thái xác thực thanh toán từ `GET /subscriptions/checkout/:orderId`.
 *
 * @public
 */
export type CheckoutOrderDetailResponseDto = {
  orderId: string;
  orderCode: string;
  payosOrderCode?: number | null;
  userId: number;
  subscriptionId: number | null;
  planId: number;
  planCode: string;
  planName: string;
  tier: SubscriptionTier;
  paymentMethod: CheckoutPaymentMethod;
  provider: string;
  transactionType: 'INITIAL' | 'RENEWAL';
  amount: number;
  originalAmount?: number;
  discountAmount?: number;
  subtotalAmount?: number;
  vatRate?: number;
  vatAmount?: number;
  appliedVoucher?: AppliedCheckoutVoucherDto | null;
  amountPaid: number;
  currency: 'VND';
  status: CheckoutOrderStatus;
  isVerifiedPaid: boolean;
  subscriptionActivated: boolean;
  qrCodeUrl: string | null;
  qrCode?: string | null;
  qrCodeImage?: string | null;
  qrAccount?: string | null;
  accountName?: string | null;
  bankName?: string | null;
  bankBin?: string | null;
  transferContent?: string | null;
  checkoutUrl: string | null;
  returnUrl: string | null;
  cancelUrl: string | null;
  idempotencyKey: string;
  requestFingerprint: string;
  planSnapshot: CheckoutPlanSnapshotDto;
  paymentLink: CheckoutPaymentLinkDto | null;
  reconciliation: CheckoutReconciliationInfoDto | null;
  createdAt: string;
  expiresAt: string | null;
  paidAt: string | null;
};

/**
 * Chi tiết đối soát giao dịch từ `GET /payments/:paymentId/status`.
 *
 * @public
 */
export type PaymentStatusResponseDto = {
  paymentId: string | number;
  orderCode: string;
  userId: number;
  subscriptionId: number | null;
  planCode: string;
  planName: string;
  tier: SubscriptionTier;
  transactionType: 'INITIAL' | 'RENEWAL';
  paymentMethod: CheckoutPaymentMethod | 'DIRECT_DEBIT';
  provider: string;
  providerTxId: string | null;
  amount: number;
  originalAmount?: number;
  discountAmount?: number;
  subtotalAmount?: number;
  vatRate?: number;
  vatAmount?: number;
  amountPaid: number;
  currency: 'VND';
  status: CheckoutOrderStatus;
  isVerifiedPaid: boolean;
  entitlementGranted: boolean;
  returnUrlGrantsEntitlement: false;
  tierSyncStatus: SubscriptionSyncStatus;
  reconciliation: CheckoutReconciliationInfoDto | null;
  planSnapshot: CheckoutPlanSnapshotDto | null;
  createdAt: string;
  paidAt: string | null;
  expiresAt: string | null;
};

/**
 * Các mã lỗi nghiệp vụ trả về từ luồng Checkout của `SVC-5`.
 *
 * @public
 */
export type BillingCheckoutErrorCode =
  | 'PLAN_ALREADY_ACTIVE'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'PAYMENT_PROVIDER_NOT_CONFIGURED'
  | 'PAYOS_SERVICE_UNAVAILABLE'
  | 'VOUCHER_NOT_FOUND'
  | 'VOUCHER_NOT_ACTIVE'
  | 'VOUCHER_NOT_OWNED'
  | 'VOUCHER_EXPIRED'
  | 'VOUCHER_NOT_YET_VALID'
  | 'VOUCHER_ALREADY_USED'
  | 'VOUCHER_REVOKED'
  | 'VOUCHER_MIN_ORDER_NOT_MET'
  | 'VOUCHER_NOT_APPLICABLE_FOR_SUBSCRIPTION'
  | 'INVALID_VOUCHER_CODE_FORMAT';

/**
 * Dữ liệu tóm tắt đơn thanh toán đã xác thực thành công (`isVerifiedPaid === true`) cho `PaymentSuccessModal`.
 *
 * @public
 */
export type VerifiedPaymentSummary = {
  orderCode: string;
  planCode: string;
  planName: string;
  tier: SubscriptionTier;
  amount: number;
  billingCycleDays: number;
  isPendingSync: boolean;
  paidAt: string | null;
  expiresAt: string | null;
  features: SubscriptionPlanFeaturesDto;
};

// ─────────────────────────────────────────────────────────────────────────────
// Kiểu dữ liệu phục vụ màn Quản lý gói (`/quan-ly-goi`)
// ─────────────────────────────────────────────────────────────────────────────

/** Định danh chu kỳ gói trong màn Quản lý gói hiện hữu */
export type BillingPlanId = 'free' | 'monthly' | 'yearly';

/** Định danh các gói trả phí theo chu kỳ */
export type PaidBillingPlanId = Exclude<BillingPlanId, 'free'>;

/** Phương thức thanh toán rút gọn trên bảng lịch sử giao dịch */
export type PaymentMethod = 'vietqr' | 'ewallet' | 'card';

/** Trạng thái xử lý giao dịch thanh toán gói trên bảng lịch sử */
export type PaymentStatus =
  | 'pending'
  | 'reconciling'
  | 'completed'
  | 'invalid_content'
  | 'expired'
  | 'rejected';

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
  planCode?: string;
  planName?: string;
  status: 'active' | 'canceled' | 'expired';
  expiresAt: string | null;
  paymentMethod: PaymentMethod;
};

/** Phản hồi hủy gói từ `POST /subscriptions/cancel` */
export type CancelSubscriptionResponseDto = {
  subscriptionId: number;
  status: 'CANCELLED';
  expiresAt: string | null;
  cancelledAt: string | null;
  message?: string;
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
  activeCheckout: CheckoutSubscriptionResponseDto | null;
  checkoutOrderDetail: CheckoutOrderDetailResponseDto | null;
  paymentStatusDetail: PaymentStatusResponseDto | null;
  reconcileStatus: 'idle' | 'loading' | 'failed';
  voucherPreview: PreviewCheckoutVoucherResponseDto | null;
  voucherPreviewStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  voucherPreviewErrorMessage: string | null;
  voucherPreviewErrorCode: string | null;
  transactions: BillingTransaction[];
  selectedPlanId: PaidBillingPlanId;
};
