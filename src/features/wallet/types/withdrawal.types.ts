/**
 * Định nghĩa kiểu dữ liệu, hợp đồng DTO, hàm tính nhẩm quy đổi và chuẩn hóa mã lỗi nghiệp vụ
 * cho mô-đun Quy đổi Gift Coin sang VNĐ (`Quote`), Tài khoản Ngân hàng Thụ hưởng & Rút Tiền (`SVC-5`).
 */

import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';

type WithdrawalAsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/**
 * Rounding strategy applied when converting Gift Coins into VND (`SVC-5`).
 *
 * @public
 */
export type ConversionRoundingMode = 'FLOOR' | 'HALF_UP' | 'CEIL';

/**
 * Fee model applied to Gift Coin cashout conversions (`SVC-5`).
 *
 * @public
 */
export type ConversionFeeType = 'FLAT' | 'BPS' | 'FLAT_PLUS_BPS';

/**
 * Nested rule configuration returned inside `ConversionRateResponseDto`.
 *
 * @public
 */
export type ConversionRuleDto = {
  version: number;
  coinUnit: number;
  vndUnit: number;
  roundingMode: ConversionRoundingMode;
  minCoinAmount: number;
  maxCoinAmount: number;
  feeType: ConversionFeeType;
  flatFeeVnd: number;
  feeBps: number;
  minNetVnd: number;
  quoteTtlSeconds: number;
  effectiveAt: string;
  expiresAt: string | null;
};

/**
 * Active conversion rate, fee structure, and user withdrawable balance (`GET /wallet/conversion-rate`).
 *
 * @public
 */
export type ConversionRateResponseDto = {
  userId: number;
  version: number;
  rateVersion: number;
  effectiveAt: string;
  expiresAt: string | null;
  enabled: boolean;
  coinUnit: number;
  vndUnit: number;
  roundingMode: ConversionRoundingMode;
  minCoinAmount: number;
  maxCoinAmount: number;
  feeType: ConversionFeeType;
  flatFeeVnd: number;
  feeBps: number;
  minNetVnd: number;
  quoteTtlSeconds: number;
  withdrawablePolicyEnabled: boolean;
  allowPromoCashout?: boolean;
  allowedWithdrawableSources: string[];
  nonCashoutPromoSources: string[];
  availableCoin: number;
  lockedCoin: number;
  totalCoin: number;
  withdrawableCoinBalance: number;
  withdrawalEligible: boolean;
  withdrawalBlockedReason: string | null;
  rule: ConversionRuleDto;
};

/**
 * Lifecycle status of a conversion quote (`POST /wallet/conversion/quote`).
 *
 * @public
 */
export type ConversionQuoteStatus = 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED';

/**
 * Request payload for creating or refreshing a conversion quote (`POST /wallet/conversion/quote`).
 *
 * @public
 */
export type CreateConversionQuoteInput = {
  coinAmount: number;
  quoteId?: string;
  idempotencyKey?: string;
  isAutoRefresh?: boolean;
};

/**
 * Locked-in rate quote returned by `POST /wallet/conversion/quote`.
 * Note: Coins remain unlocked (`coinLocked: false`) until `POST /wallet/withdrawals`.
 *
 * @public
 */
export type ConversionQuoteResponseDto = {
  quoteId: string;
  ownerUserId: number;
  userId: number;
  coinAmount: number;
  grossVnd: number;
  feeVnd: number;
  netVnd: number;
  coinUnit: number;
  vndUnit: number;
  roundingMode: ConversionRoundingMode;
  rateVersion: number;
  version: number;
  ruleEffectiveAt: string;
  expiresAt: string;
  status: ConversionQuoteStatus;
  coinLocked: boolean;
  lockedCoinDelta: number;
  withdrawablePolicyEnabled: boolean;
  withdrawableCoinBalance: number;
  withdrawalEligible: boolean;
  withdrawalBlockedReason: string | null;
  ruleSnapshot: Record<string, unknown> | null;
  idempotentReplay: boolean;
  createdAt: string;
};

/**
 * Provider verification status for a user beneficiary bank account.
 *
 * @public
 */
export type BankVerificationStatus = 'UNVERIFIED' | 'PENDING_PROVIDER' | 'VERIFIED' | 'FAILED';

/**
 * Operational status of a beneficiary bank account (`ACTIVE` or `DISABLED`).
 *
 * @public
 */
export type BankAccountStatus = 'ACTIVE' | 'DISABLED';

/**
 * Beneficiary bank account record returned inside `GET /wallet/bank-accounts` and `POST /wallet/bank-accounts`.
 *
 * @public
 */
export type BankAccountItemDto = {
  id: string;
  userId: number;
  bankBIN: string;
  bankBin: string;
  bankName: string;
  shortName?: string | null;
  logoUrl?: string | null;
  accountName: string;
  accountNumber?: string;
  maskedAccount: string;
  last4: string;
  accountLast4: string;
  isVerified: boolean;
  verificationStatus: BankVerificationStatus;
  verifiedAt: string | null;
  status: BankAccountStatus;
  disabledAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Query parameters accepted by `GET /wallet/bank-accounts`.
 *
 * @public
 */
export type BankAccountListQueryParams = {
  includeDisabled?: boolean;
};

/**
 * Beneficiary bank account list and quota response (`GET /wallet/bank-accounts`).
 *
 * @public
 */
export type BankAccountListResponseDto = {
  userId: number;
  activeCount: number;
  maxAllowedActiveAccounts: number;
  items: BankAccountItemDto[];
};

/**
 * Request input for registering a new beneficiary bank account (`POST /wallet/bank-accounts`).
 * Always keeps `bankBin` and `accountNumber` as strings to preserve leading zeros.
 *
 * @public
 */
export type CreateBankAccountInput = {
  bankBin: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  idempotencyKey?: string;
};

type BankAccountDeletionMode = 'SOFT_DISABLED' | 'HARD_DELETED';

/**
 * Request input for disabling or permanently deleting a beneficiary bank account (`DELETE /wallet/bank-accounts/:id`).
 *
 * @public
 */
export type DeleteBankAccountInput = {
  id: string;
  reason?: string;
  permanent?: boolean;
};

/**
 * Normalized response returned after deleting/disabling a beneficiary bank account.
 *
 * @public
 */
export type DeleteBankAccountResponseDto = {
  id: string;
  status?: BankAccountStatus;
  disabledAt?: string | null;
  deletionMode?: BankAccountDeletionMode;
  deleted?: boolean;
  message?: string;
};

/**
 * Reason code returned by `POST /wallet/bank-accounts/:id/verify` after provider account inquiry.
 *
 * @public
 */
export type BankAccountVerificationReasonCode =
  | 'MATCHED'
  | 'ALREADY_VERIFIED'
  | 'ACCOUNT_NAME_MISMATCH'
  | 'BANK_ACCOUNT_NOT_FOUND'
  | 'PROVIDER_ACCOUNT_INVALID';

/**
 * Reason code returned by `POST /wallet/bank-accounts/lookup` after VietQR verification.
 *
 * @public
 */
export type LookupBankAccountReasonCode =
  | 'FOUND'
  | 'BANK_ACCOUNT_NOT_FOUND'
  | 'ACCOUNT_NAME_MISMATCH';

/**
 * Request input for looking up and matching a beneficiary bank account via VietQR
 * (`POST /wallet/bank-accounts/lookup`).
 *
 * @public
 */
export type LookupBankAccountInput = {
  bankBin: string;
  accountNumber: string;
  accountName: string;
};

/**
 * Response returned by `POST /wallet/bank-accounts/lookup` via VietQR.
 *
 * @public
 */
export type LookupBankAccountResponseDto = {
  found: boolean;
  matched?: boolean;
  bankBin: string;
  accountNumber?: string;
  accountName: string | null;
  provider: string;
  reasonCode?: LookupBankAccountReasonCode;
  message?: string | null;
};

/**
 * Request input for verifying a beneficiary bank account via provider inquiry (`POST /wallet/bank-accounts/:id/verify`).
 *
 * @public
 */
export type VerifyBankAccountInput = {
  id: string;
  forceRecheck?: boolean;
};

/**
 * Response returned by `POST /wallet/bank-accounts/:id/verify` containing the updated bank account item and verification outcome.
 *
 * @public
 */
export type VerifyBankAccountResponseDto = BankAccountItemDto & {
  verified: boolean;
  verificationProvider: string | null;
  verificationReasonCode: BankAccountVerificationReasonCode;
  verificationMessage: string;
  checkedAt: string;
};

/**
 * Lifecycle status of a cashout withdrawal order (`SVC-5`).
 *
 * @public
 */
export type WithdrawalStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'AUTO_REJECTED'
  | 'PROCESSING_PAYOUT'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED';

/**
 * Transfer execution method for a withdrawal payout (`AUTO` = payOS, `MANUAL` = Admin VietQR transfer).
 *
 * @public
 */
export type WithdrawalPayoutMethod = 'AUTO' | 'MANUAL';

/**
 * Chronological audit entry inside a withdrawal order's `timeline`.
 *
 * @public
 */
export type WithdrawalTimelineEntryDto = {
  status: string;
  statusLabel?: string;
  action: string;
  actionCode?: string;
  actionLabel?: string;
  note: string | null;
  at: string;
};

/**
 * Real-time wallet coin balances returned after creating a withdrawal (`POST /wallet/withdrawals`).
 *
 * @public
 */
export type WithdrawalWalletBalanceDto = {
  availableCoin: number;
  lockedCoin: number;
  totalCoin: number;
};

/**
 * Immutable snapshot of the beneficiary bank account stored on a withdrawal order.
 *
 * @public
 */
export type WithdrawalBankAccountSnapshotDto = {
  id?: string;
  bankBIN?: string;
  bankBin?: string;
  bankName?: string;
  accountName?: string;
  maskedAccount?: string;
  last4?: string;
  accountLast4?: string;
} | null;

/**
 * Single withdrawal order DTO returned by `POST /wallet/withdrawals`, `GET /wallet/withdrawals`,
 * and `GET /wallet/withdrawals/:id`.
 *
 * @public
 */
export type WithdrawalItemDto = {
  id: string;
  withdrawalId: string;
  userId: number;
  quoteId: string;
  bankAccountId: string;
  reservationId: string | null;
  coinAmount: number;
  rateVersion: number;
  coinUnit: number;
  vndUnit: number;
  grossVnd: number;
  feeVnd: number;
  netVnd: number;
  status: WithdrawalStatus;
  statusLabel?: string;
  payoutMethod?: WithdrawalPayoutMethod | null;
  payoutMethodLabel?: string | null;
  coinLocked: boolean;
  lockedCoinDelta: number;
  walletBalance: WithdrawalWalletBalanceDto;
  bankAccountSnapshot: WithdrawalBankAccountSnapshotDto;
  timeline: WithdrawalTimelineEntryDto[];
  rejectReason: string | null;
  reviewedAt: string | null;
  completedAt: string | null;
  paidAt?: string | null;
  pendingExpireAt: string | null;
  payoutExecuted: boolean;
  idempotentReplay: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * Pagination metadata for `GET /wallet/withdrawals`.
 *
 * @public
 */
export type WithdrawalPaginationMetaDto = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

/**
 * Query parameters accepted by `GET /wallet/withdrawals`.
 *
 * @public
 */
export type WithdrawalListQueryParams = {
  page?: number;
  limit?: number;
  status?: WithdrawalStatus;
};

/**
 * Paginated withdrawal history response (`GET /wallet/withdrawals`).
 *
 * @public
 */
export type WithdrawalListResponseDto = {
  items: WithdrawalItemDto[];
  meta: WithdrawalPaginationMetaDto;
};

/**
 * Request input for submitting a cashout withdrawal (`POST /wallet/withdrawals`).
 * `coinAmount` is used client-side to auto-refresh the quote on `409 CONVERSION_QUOTE_OUTDATED`.
 *
 * @public
 */
export type SubmitWithdrawalInput = {
  quoteId: string;
  bankAccountId: string;
  coinAmount: number;
  idempotencyKey?: string;
};

/**
 * Supported beneficiary bank option returned by `GET /wallet/bank-accounts/supported-banks`.
 * Always preserves `bankBin` as a string (including leading `'0'`).
 *
 * @public
 */
export type SupportedUserBankDto = {
  bankBin: string;
  bankCode?: string;
  bankName: string;
  shortName: string;
  logoUrl?: string | null;
};

/**
 * Domain error codes returned by `SVC-5` conversion, bank-account, and withdrawal endpoints.
 *
 * @public
 */
export type WithdrawalErrorCode =
  | 'CONVERSION_QUOTE_OUTDATED'
  | 'CONVERSION_QUOTE_ALREADY_USED'
  | 'CONVERSION_NET_AMOUNT_BELOW_MIN'
  | 'INSUFFICIENT_WITHDRAWABLE_COIN'
  | 'WITHDRAWAL_COOLDOWN_ACTIVE'
  | 'DAILY_WITHDRAWAL_QUOTA_EXCEEDED'
  | 'WITHDRAWAL_NOT_ALLOWED'
  | 'BANK_ACCOUNT_LIMIT_EXCEEDED'
  | 'MAX_ACTIVE_BANK_ACCOUNTS_EXCEEDED'
  | 'DUPLICATE_BANK_ACCOUNT'
  | 'INVALID_BANK_BIN'
  | 'INVALID_BANK_ACCOUNT_NAME'
  | 'UNSUPPORTED_USER_BANK_BIN'
  | 'BANK_ACCOUNT_NOT_FOUND'
  | 'ACCOUNT_NAME_MISMATCH'
  | 'BANK_ACCOUNT_DISABLED'
  | 'BANK_ACCOUNT_HAS_ACTIVE_WITHDRAWAL'
  | 'BANK_VERIFICATION_PROVIDER_NOT_CONFIGURED'
  | 'BANK_VERIFICATION_PROVIDER_UNAVAILABLE'
  | 'UNKNOWN';

/**
 * Root 3-tab selector inside `CoinWithdrawalModal`.
 *
 * @public
 */
export type WithdrawalModalTab = 'convert' | 'banks' | 'history';

/**
 * Multi-step navigation state inside `CoinWithdrawalModal` supporting inline `onBack` transitions.
 *
 * @public
 */
export type WithdrawalModalStepState =
  | { mode: 'tabs' }
  | { mode: 'quote-confirm' }
  | { mode: 'bank-add'; returnTo: 'banks' | 'quote-confirm' }
  | { mode: 'timeline-detail'; withdrawalId: string; justCreated?: boolean };

/**
 * Filter state for Tab 3 (`Lịch sử rút tiền`).
 *
 * @public
 */
export type WithdrawalHistoryFiltersState = {
  page: number;
  limit: number;
  status: 'ALL' | WithdrawalStatus;
};

/**
 * Estimated client-side conversion breakdown displayed while typing coin amount in Tab 1.
 *
 * @public
 */
export type EstimatedConversionBreakdown = {
  grossVnd: number;
  feeVnd: number;
  netVnd: number;
};

/**
 * Complete Redux slice state for `CoinWithdrawalModal`.
 *
 * @public
 */
export type WithdrawalState = {
  activeTab: WithdrawalModalTab;
  step: WithdrawalModalStepState;

  coinAmountDraft: string;

  conversionRate: ConversionRateResponseDto | null;
  rateStatus: WithdrawalAsyncStatus;
  rateError: string | null;

  activeQuote: ConversionQuoteResponseDto | null;
  quoteStatus: WithdrawalAsyncStatus;
  quoteError: string | null;
  quoteErrorCode: WithdrawalErrorCode | null;
  quoteAutoRefreshedCode: 'CONVERSION_QUOTE_OUTDATED' | 'CONVERSION_QUOTE_ALREADY_USED' | null;

  bankAccounts: BankAccountItemDto[];
  bankActiveCount: number;
  bankMaxAllowed: number;
  includeDisabledBanks: boolean;
  selectedBankAccountId: string;
  banksStatus: WithdrawalAsyncStatus;
  banksError: string | null;

  supportedBanks: SupportedUserBankDto[];
  supportedBanksStatus: WithdrawalAsyncStatus;

  bankMutationStatus: WithdrawalAsyncStatus;
  bankMutationError: string | null;
  bankMutationErrorCode: WithdrawalErrorCode | null;
  deletingBankAccountId: string | null;
  verifyingBankAccountId: string | null;
  bankVerifyResult: VerifyBankAccountResponseDto | null;

  bankLookupStatus: WithdrawalAsyncStatus;
  bankLookupResult: LookupBankAccountResponseDto | null;
  bankLookupError: string | null;

  submitStatus: WithdrawalAsyncStatus;
  submitError: string | null;
  submitErrorCode: WithdrawalErrorCode | null;

  withdrawalItems: WithdrawalItemDto[];
  withdrawalMeta: WithdrawalPaginationMetaDto;
  withdrawalFilters: WithdrawalHistoryFiltersState;
  withdrawalsStatus: WithdrawalAsyncStatus;
  withdrawalsError: string | null;

  selectedWithdrawalDetail: WithdrawalItemDto | null;
  detailStatus: WithdrawalAsyncStatus;
  detailError: string | null;
};

const KNOWN_WITHDRAWAL_ERROR_CODES: readonly Exclude<WithdrawalErrorCode, 'UNKNOWN'>[] = [
  'CONVERSION_QUOTE_OUTDATED',
  'CONVERSION_QUOTE_ALREADY_USED',
  'CONVERSION_NET_AMOUNT_BELOW_MIN',
  'INSUFFICIENT_WITHDRAWABLE_COIN',
  'WITHDRAWAL_COOLDOWN_ACTIVE',
  'DAILY_WITHDRAWAL_QUOTA_EXCEEDED',
  'WITHDRAWAL_NOT_ALLOWED',
  'BANK_ACCOUNT_LIMIT_EXCEEDED',
  'MAX_ACTIVE_BANK_ACCOUNTS_EXCEEDED',
  'DUPLICATE_BANK_ACCOUNT',
  'INVALID_BANK_BIN',
  'INVALID_BANK_ACCOUNT_NAME',
  'UNSUPPORTED_USER_BANK_BIN',
  'BANK_ACCOUNT_NOT_FOUND',
  'ACCOUNT_NAME_MISMATCH',
  'BANK_ACCOUNT_DISABLED',
  'BANK_ACCOUNT_HAS_ACTIVE_WITHDRAWAL',
  'BANK_VERIFICATION_PROVIDER_NOT_CONFIGURED',
  'BANK_VERIFICATION_PROVIDER_UNAVAILABLE',
];

/**
 * Resolves a strongly typed `WithdrawalErrorCode` from a `BillingApiErrorInfo` payload.
 *
 * @param errorInfo - Structured error object extracted from Axios failure.
 * @returns Matched `WithdrawalErrorCode` or `'UNKNOWN'`.
 */
export const resolveWithdrawalErrorCode = (
  errorInfo: BillingApiErrorInfo | undefined,
): WithdrawalErrorCode => {
  if (!errorInfo) {
    return 'UNKNOWN';
  }

  const combined = `${errorInfo.errorCode} ${errorInfo.message}`.toUpperCase();
  for (const candidate of KNOWN_WITHDRAWAL_ERROR_CODES) {
    if (combined.includes(candidate)) {
      return candidate;
    }
  }

  return 'UNKNOWN';
};

/**
 * Applies `SVC-5` conversion rounding (`FLOOR`, `HALF_UP`, or `CEIL`) to a raw non-negative VND figure.
 *
 * @param rawAmount - Unrounded non-negative monetary amount.
 * @param mode - Active `ConversionRoundingMode`.
 * @returns Rounded non-negative integer VND amount.
 */
export const applyConversionRounding = (
  rawAmount: number,
  mode: ConversionRoundingMode,
): number => {
  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return 0;
  }

  if (mode === 'CEIL') {
    return Math.ceil(rawAmount);
  }
  if (mode === 'HALF_UP') {
    return Math.floor(rawAmount + 0.5);
  }
  return Math.floor(rawAmount);
};

/**
 * Estimates `grossVnd`, `feeVnd`, and `netVnd` client-side from `ConversionRateResponseDto`
 * for real-time preview in Tab 1 before requesting an authoritative server quote.
 *
 * @param coinAmount - Positive integer Gift Coin quantity entered by the user.
 * @param rate - Active conversion rate and fee policy from `GET /wallet/conversion-rate`.
 * @returns Estimated gross, fee, and net VND amounts.
 */
export const estimateConversionBreakdown = (
  coinAmount: number,
  rate: Pick<
    ConversionRateResponseDto,
    'coinUnit' | 'vndUnit' | 'roundingMode' | 'feeType' | 'flatFeeVnd' | 'feeBps'
  >,
): EstimatedConversionBreakdown => {
  if (!Number.isFinite(coinAmount) || coinAmount <= 0 || rate.coinUnit <= 0) {
    return { grossVnd: 0, feeVnd: 0, netVnd: 0 };
  }

  const safeCoins = Math.trunc(coinAmount);
  const rawGross = (safeCoins * rate.vndUnit) / rate.coinUnit;
  const grossVnd = applyConversionRounding(rawGross, rate.roundingMode);

  let feeVnd = 0;
  if (rate.feeType === 'FLAT') {
    feeVnd = Math.max(0, Math.round(rate.flatFeeVnd));
  } else if (rate.feeType === 'BPS') {
    feeVnd = applyConversionRounding((grossVnd * rate.feeBps) / 10_000, rate.roundingMode);
  } else {
    const bpsPart = applyConversionRounding((grossVnd * rate.feeBps) / 10_000, rate.roundingMode);
    feeVnd = Math.max(0, Math.round(rate.flatFeeVnd)) + bpsPart;
  }

  const netVnd = Math.max(0, grossVnd - feeVnd);

  return {
    grossVnd,
    feeVnd,
    netVnd,
  };
};
