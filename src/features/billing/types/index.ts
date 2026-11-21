/**
 * Kiểu dữ liệu cho module Billing & Subscription (SVC-5 qua API Gateway :8080/api/v1).
 *
 * Khai báo đầy đủ hợp đồng DTO cho danh sách gói thành viên (FREE / PLUS / PRO),
 * quyền lợi gói hiện tại của người dùng, luồng kích hoạt dùng thử (Trial),
 * thanh toán VietQR & Ủy quyền Trích nợ Tự động Direct Debit qua Tingee (TINGEE),
 * đối soát trạng thái đơn hàng, cũng như trạng thái Redux toàn cục của phân hệ Billing.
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
// Hợp đồng Direct Debit Tingee (`GET/POST /subscriptions/direct-debit/*`)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Nguồn chứng thực ngân hàng hỗ trợ trích nợ tự động trên Tingee.
 *
 * @public
 */
export type DirectDebitBankSource =
  | 'TINGEE_DIRECT_DEBIT_CERTIFIED'
  | 'MERCHANT_WHITELIST_CERTIFIED'
  | 'TEST_ONLY';

/**
 * Thông tin một ngân hàng hỗ trợ Direct Debit từ `GET /subscriptions/direct-debit/banks`.
 * Lưu ý: `bankBin` là chuỗi chữ số có thể bắt đầu bằng `'0'` (ví dụ `'01202001'`).
 *
 * @public
 */
export type DirectDebitBankItemDto = {
  bankBin: string;
  bankCode: string;
  bankName: string;
  shortName: string;
  logoUrl: string | null;
  provider: 'TINGEE';
  providerSupported: true;
  verifiedAt: string;
  source: DirectDebitBankSource;
  enabled: true;
  displayOrder: number;
  version: number;
  isTestFixture: boolean;
  audit: {
    verifiedBy: string | null;
    updatedBy: string | null;
    updatedAt: string;
  };
};

/**
 * Danh sách ngân hàng hỗ trợ Direct Debit từ `GET /subscriptions/direct-debit/banks`.
 *
 * @public
 */
export type DirectDebitSupportedBanksResponseDto = {
  banks: DirectDebitBankItemDto[];
  total: number;
  provider: 'TINGEE';
  environment: 'uat' | 'production';
  whitelistReady: boolean;
  providerBlocker: string | null;
};

/**
 * Payload khởi tạo ủy quyền trích nợ tự động gửi lên `POST /subscriptions/direct-debit/authorize`.
 *
 * @public
 */
export type AuthorizeDirectDebitMandateRequestDto = {
  bankBin: string;
  phone: string;
  returnUrl: string;
  accountHolderName?: string;
  idempotencyKey?: string;
};

/**
 * Trạng thái ủy quyền trích nợ tự động (Mandate) trên Tingee.
 *
 * @public
 */
export type DirectDebitMandateStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'REVOKED'
  | 'EXPIRED'
  | 'FAILED'
  | 'UNLINK_UNKNOWN';

/**
 * Trạng thái xác nhận trừ tiền theo từng chu kỳ của Mandate.
 *
 * @public
 */
export type ChargeConfirmationState =
  | 'AWAITING_ACCOUNT_CONFIRMATION'
  | 'PROVIDER_MANAGED'
  | 'CONFIRMED_FOR_CURRENT_CYCLE'
  | 'NOT_APPLICABLE';

/**
 * Phản hồi khởi tạo ủy quyền Direct Debit từ `POST /subscriptions/direct-debit/authorize`.
 *
 * @public
 */
export type AuthorizeDirectDebitMandateResponseDto = {
  mandateId: string;
  provider: 'TINGEE';
  providerRequestId: string;
  status: DirectDebitMandateStatus;
  bankBin: string;
  bankCode: string;
  bankName: string;
  maskedPhone: string;
  maskedAccount: string | null;
  authorizationUrl: string | null;
  requiresAccountConfirmationPerCharge: boolean;
  chargeConfirmationState: ChargeConfirmationState;
  requiresReconciliation: boolean;
  createdAt: string;
  expiresAt: string;
  replayed: boolean;
};

/**
 * Tham số truy vấn kiểm tra trạng thái Mandate qua `GET /subscriptions/direct-debit/status`.
 *
 * @public
 */
export type DirectDebitMandateStatusQueryDto = {
  mandateId?: string;
  providerRequestId?: string;
  refreshFromProvider?: 'true' | 'false';
};

/**
 * Phản hồi trạng thái ủy quyền Direct Debit hiện tại từ `GET /subscriptions/direct-debit/status`.
 *
 * @public
 */
export type DirectDebitMandateStatusResponseDto = {
  hasMandate: boolean;
  mandateId: string | null;
  provider: 'TINGEE' | null;
  providerRequestId: string | null;
  status: DirectDebitMandateStatus | 'NONE';
  activationSource:
    | 'SIGNED_REGISTER_WEBHOOK'
    | 'PROVIDER_STATUS_API'
    | 'SIGNED_WEBHOOK_AND_STATUS_API'
    | null;
  bankBin: string | null;
  bankCode: string | null;
  bankName: string | null;
  maskedPhone: string | null;
  maskedAccount: string | null;
  authorizationUrl: string | null;
  requiresAccountConfirmationPerCharge: boolean;
  chargeConfirmationState: ChargeConfirmationState;
  requiresReconciliation: boolean;
  lastReconciliationError: string | null;
  activatedAt: string | null;
  revokedAt: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
};

/**
 * Payload hủy liên kết ủy quyền Direct Debit gửi lên `POST /subscriptions/direct-debit/unlink`.
 *
 * @public
 */
export type UnlinkDirectDebitMandateRequestDto = {
  mandateId?: string;
  reason?: string;
};

/**
 * Phản hồi sau khi hủy liên kết Mandate từ `POST /subscriptions/direct-debit/unlink`.
 *
 * @public
 */
export type UnlinkDirectDebitMandateResponseDto = {
  mandateId: string;
  status: 'REVOKED' | 'UNLINK_UNKNOWN';
  requiresReconciliation: boolean;
  revokedAt: string | null;
  autoRenewDisabled: boolean;
  paidSubscriptionPreserved: boolean;
  subscriptionExpiresAt: string | null;
  message: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// Hợp đồng Tạo đơn Checkout & Đối soát trạng thái (`SVC-5` qua `TINGEE`)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Phương thức thanh toán chuẩn hóa trên `SVC-5`.
 *
 * @public
 */
export type CheckoutPaymentMethod = 'BANK_TRANSFER' | 'DIRECT_DEBIT';

/**
 * Nhà cung cấp cổng thanh toán chuẩn hóa cho toàn bộ luồng Checkout & Direct Debit.
 *
 * @public
 */
export type CheckoutProvider = 'TINGEE';

/**
 * Payload tạo đơn thanh toán gói cao cấp gửi lên `POST /subscriptions/checkout`.
 * Lưu ý: `autoRenewConsent` chỉ được `true` khi `paymentMethod === 'DIRECT_DEBIT'`.
 *
 * @public
 */
export type CheckoutSubscriptionRequestDto = {
  planCode: string;
  provider?: CheckoutProvider;
  paymentMethod?: CheckoutPaymentMethod;
  mandateId?: string;
  autoRenewConsent?: boolean;
  returnUrl?: string;
  cancelUrl?: string;
  idempotencyKey?: string;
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
 * Thông tin liên kết thanh toán và mã QR động trả về từ cổng Tingee.
 *
 * @public
 */
export type CheckoutPaymentLinkDto = {
  provider: string;
  providerOrderRef: string;
  checkoutUrl: string | null;
  qrCodeUrl: string;
  qrCode?: string | null;
  qrCodeImage?: string | null;
  qrAccount?: string | null;
  bankName?: string | null;
  referenceLabelCode?: string | null;
  transferContent?: string | null;
  expiresAt: string;
  mode: 'LIVE' | 'UAT_FIXTURE';
};

/**
 * Thông tin lượt trích nợ Direct Debit gắn với đơn thanh toán.
 *
 * @public
 */
export type CheckoutDirectDebitAttemptDto = {
  attemptId: number;
  mandateIdMasked: string;
  attemptNumber: number;
  status: 'PENDING' | 'PAID' | 'FAILED';
  autoRenew: boolean;
  mode: 'LIVE' | 'UAT_FIXTURE';
};

/**
 * Tóm tắt Mandate đính kèm trên đơn Checkout.
 *
 * @public
 */
export type CheckoutMandateSummaryDto = {
  mandateIdMasked: string;
  provider: string;
  bankCode: string | null;
  maskedAccount: string | null;
  status: string;
};

/**
 * Phản hồi khởi tạo đơn thanh toán từ `POST /subscriptions/checkout`.
 *
 * @public
 */
export type CheckoutSubscriptionResponseDto = {
  orderId: string;
  orderCode: string;
  userId: number;
  planCode: string;
  amount: number;
  currency: 'VND';
  provider: string;
  paymentMethod: CheckoutPaymentMethod;
  status: 'PENDING' | 'PAID' | 'PAID_PENDING_SYNC';
  qrCodeUrl: string | null;
  qrCode?: string | null;
  qrCodeImage?: string | null;
  qrAccount?: string | null;
  bankName?: string | null;
  transferContent?: string | null;
  checkoutUrl: string | null;
  createdAt: string;
  expiresAt: string | null;
  idempotencyKey: string;
  requestFingerprint: string;
  idempotentReplay: boolean;
  autoRenew: boolean;
  autoRenewConsent: boolean;
  returnUrl: string | null;
  cancelUrl: string | null;
  planSnapshot: CheckoutPlanSnapshotDto;
  paymentLink: CheckoutPaymentLinkDto | null;
  directDebitAttempt: CheckoutDirectDebitAttemptDto | null;
  mandate: CheckoutMandateSummaryDto | null;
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
 * Kết quả kiểm tra đối soát trạng thái giao dịch với nhà cung cấp Tingee.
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
  amountPaid: number;
  currency: 'VND';
  status: CheckoutOrderStatus;
  isVerifiedPaid: boolean;
  subscriptionActivated: boolean;
  autoRenew: boolean;
  autoRenewConsent: boolean;
  qrCodeUrl: string | null;
  qrCode?: string | null;
  qrCodeImage?: string | null;
  qrAccount?: string | null;
  bankName?: string | null;
  transferContent?: string | null;
  checkoutUrl: string | null;
  returnUrl: string | null;
  cancelUrl: string | null;
  idempotencyKey: string;
  requestFingerprint: string;
  planSnapshot: CheckoutPlanSnapshotDto;
  paymentLink: CheckoutPaymentLinkDto | null;
  directDebitAttempt: CheckoutDirectDebitAttemptDto | null;
  mandate: CheckoutMandateSummaryDto | null;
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
  paymentMethod: CheckoutPaymentMethod;
  provider: string;
  providerTxId: string | null;
  amount: number;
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
 * Các mã lỗi nghiệp vụ trả về từ luồng Checkout và Direct Debit của `SVC-5`.
 *
 * @public
 */
export type BillingCheckoutErrorCode =
  | 'PLAN_ALREADY_ACTIVE'
  | 'UNSUPPORTED_DIRECT_DEBIT_BANK'
  | 'INVALID_BANK_BIN'
  | 'INVALID_PHONE_NUMBER'
  | 'INACTIVE_MANDATE'
  | 'MANDATE_ALREADY_ACTIVE'
  | 'IDEMPOTENCY_KEY_REUSED';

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
  autoRenew: boolean;
  isPendingSync: boolean;
  paidAt: string | null;
  expiresAt: string | null;
  features: SubscriptionPlanFeaturesDto;
};

// ─────────────────────────────────────────────────────────────────────────────
// Kiểu dữ liệu phục vụ màn Quản lý gói (`/quan-ly-goi`) & hiển thị VietQR dự phòng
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
  status: 'active' | 'canceled' | 'expired';
  expiresAt: string | null;
  autoRenew: boolean;
  paymentMethod: PaymentMethod;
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
  directDebitBanks: DirectDebitSupportedBanksResponseDto | null;
  directDebitMandate: DirectDebitMandateStatusResponseDto | null;
  directDebitAuthResult: AuthorizeDirectDebitMandateResponseDto | null;
  directDebitStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  directDebitErrorMessage: string | null;
  directDebitErrorCode: string | null;
  transactions: BillingTransaction[];
  selectedPlanId: PaidBillingPlanId;
};
