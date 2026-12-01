/**
 * Định nghĩa kiểu dữ liệu & hợp đồng DTO cho 2 mô-đun Giới thiệu Bạn bè (`Referral`)
 * và Kho Đổi Quà Voucher + Túi Voucher Đã Đổi (`Voucher`) thuộc `SVC-5`.
 */

import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';

type ReferralVoucherAsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/**
 * Shared pagination metadata returned by `SVC-5` referral and voucher list endpoints.
 *
 * @public
 */
export type ReferralVoucherPaginationMetaDto = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

/**
 * Policy stage determining when referral coin rewards become eligible.
 *
 * @public
 */
export type ReferralEligibleStage = 'REGISTERED' | 'FIRST_QUALIFIED_ACTION' | 'BOTH';

/**
 * Active referral policy configuration nested inside `MyReferralOverviewResponseDto`.
 *
 * @public
 */
export type ReferralPolicyDto = {
  configVersion: number;
  enabled: boolean;
  policyBlocked: boolean;
  eligibleStage: ReferralEligibleStage;
  referrerRewardCoin: number;
  refereeRewardCoin: number;
};

/**
 * Current user's referral code, applied referral status, stats, and policy (`GET /referrals/me`).
 *
 * @public
 */
export type MyReferralOverviewResponseDto = {
  userId: number;
  referralCode: string;
  isActive: boolean;
  appliedReferralCode: string | null;
  appliedByReferrerUserId: number | null;
  totalInvitedCount: number;
  rewardedInvitedCount: number;
  pendingInvitedCount: number;
  totalCoinsEarnedFromReferrals: number;
  policy: ReferralPolicyDto;
};

/**
 * Strict anti-cheat request body for `POST /referrals/apply`.
 * Never send `eligible`, `coinsEarned`, or `grantNow`.
 *
 * @public
 */
export type ApplyReferralRequestDto = {
  referralCode: string;
};

/**
 * Lifecycle status of a referral record in `SVC-5`.
 *
 * @public
 */
export type ReferralRecordStatus =
  | 'PENDING_ELIGIBILITY'
  | 'REWARDED'
  | 'POLICY_BLOCKED'
  | 'REJECTED';

/**
 * Response returned when applying a friend's referral code (`POST /referrals/apply`).
 *
 * @public
 */
export type ApplyReferralResponseDto = {
  recordId: number | string;
  referredUserId: number;
  referrerUserId: number;
  referralCode: string;
  rewardStage: string;
  status: ReferralRecordStatus;
  coinsGrantedNow: number;
  message: string;
  createdAt: string;
};

/**
 * User's role in a referral history record (`REFERRER` inviter or `REFEREE` invitee).
 *
 * @public
 */
export type ReferralRole = 'REFERRER' | 'REFEREE';

/**
 * Snapshot of policy reward amounts stored on a referral history record.
 *
 * @public
 */
export type ReferralRewardSnapshotDto = Record<string, unknown> | null;

/**
 * Single referral record item returned inside `GET /referrals/history`.
 *
 * @public
 */
export type ReferralHistoryItemDto = {
  recordId: number | string;
  role: ReferralRole;
  referrerUserId: number;
  referredUserId: number;
  referralCode: string;
  rewardStage: string;
  status: ReferralRecordStatus;
  coinsEarned: number;
  referrerCoinsRewarded: number;
  refereeCoinsRewarded: number;
  configVersion: number;
  rewardSnapshot: ReferralRewardSnapshotDto;
  qualifiedAt: string | null;
  rewardedAt: string | null;
  createdAt: string;
};

/**
 * Query parameters accepted by `GET /referrals/history`.
 *
 * @public
 */
export type ReferralHistoryQueryParams = {
  page?: number;
  limit?: number;
  status?: ReferralRecordStatus;
};

/**
 * Paginated referral history response (`GET /referrals/history`).
 *
 * @public
 */
export type ReferralHistoryResponseDto = {
  items: ReferralHistoryItemDto[];
  meta: ReferralVoucherPaginationMetaDto;
};

/**
 * Domain error codes returned by `POST /referrals/apply` (`SVC-5`).
 *
 * @public
 */
export type ReferralErrorCode =
  | 'REFERRAL_CODE_NOT_FOUND'
  | 'REFERRAL_ALREADY_APPLIED'
  | 'DUPLICATE_REFERRER_FORBIDDEN'
  | 'SELF_REFERRAL_FORBIDDEN'
  | 'REFERRAL_LOOP_DETECTED'
  | 'FE_FORGED_REFERRAL_ELIGIBILITY_FORBIDDEN'
  | 'UNKNOWN';

/**
 * Filter state for the Referral History sub-screen.
 *
 * @public
 */
export type ReferralHistoryFiltersState = {
  page: number;
  limit: number;
  status: 'ALL' | ReferralRecordStatus;
};

/**
 * Active internal screen inside `ReferralModal` (`overview` or `history`).
 *
 * @public
 */
export type ReferralModalScreen = 'overview' | 'history';

/**
 * Source origin of a catalog voucher (`INTERNAL` GiftMatch or `THIRD_PARTY` partner brand).
 *
 * @public
 */
export type VoucherSourceType = 'INTERNAL' | 'THIRD_PARTY';

/**
 * Public catalog voucher DTO returned inside `GET /vouchers`.
 *
 * @public
 */
export type PublicVoucherItemDto = {
  id: string;
  voucherId: string;
  codePrefix: string;
  title: string;
  description: string | null;
  sourceType: VoucherSourceType;
  partnerName: string | null;
  costCoin: number;
  availableQuantity: number;
  totalQuantity: number;
  maxPerUser: number;
  validFrom: string | null;
  validUntil: string | null;
  benefit: string | null;
  conditions: string | null;
  status: string;
  inStock: boolean;
  isRedeemable: boolean;
  myRedeemedCount?: number;
  remainingQuotaForMe?: number;
};

/**
 * Query parameters accepted by `GET /vouchers`.
 *
 * @public
 */
export type PublicVouchersQueryParams = {
  page?: number;
  limit?: number;
  sourceType?: VoucherSourceType;
  maxCostCoin?: number;
  search?: string;
  includeOutOfStock?: boolean;
};

/**
 * Paginated public voucher catalog response (`GET /vouchers`).
 *
 * @public
 */
export type PublicVouchersResponseDto = {
  items: PublicVoucherItemDto[];
  meta: ReferralVoucherPaginationMetaDto;
};

/**
 * Lifecycle status of a user-owned voucher in `GET /vouchers/me`.
 *
 * @public
 */
export type OwnedVoucherStatus = 'ISSUED' | 'REDEEMED' | 'EXPIRED' | 'REVOKED';

/**
 * Acquisition channel of a user-owned voucher (`WALLET_EXCHANGE` redeemed with coins or `LUCKY_SPIN` won as a prize).
 *
 * @public
 */
export type OwnedVoucherChannel = 'WALLET_EXCHANGE' | 'LUCKY_SPIN';

/**
 * Aggregated counts of the user's voucher vault returned by `GET /vouchers/me`.
 *
 * @public
 */
export type MyVouchersSummaryDto = {
  totalAll: number;
  exchangedCount: number;
  rewardWonCount: number;
  usableCount: number;
  usedCount: number;
  expiredCount: number;
};

/**
 * User-owned voucher DTO returned inside `GET /vouchers/me` and `POST /vouchers/:id/redeem`.
 *
 * @public
 */
export type UserOwnedVoucherItemDto = {
  id: string;
  userVoucherId: string;
  redemptionId: string | null;
  voucherId: string;
  voucherCodeId: string;
  userId: number;
  codePrefix: string;
  title: string;
  description?: string | null;
  sourceType?: VoucherSourceType;
  partnerName?: string | null;
  costCoinPaid: number;
  debitLedgerId: number | string | null;
  maskedCode: string;
  code: string | null;
  codeRevealed: boolean;
  benefit: string | null;
  conditions: string | null;
  validFrom: string | null;
  validUntil: string | null;
  status: OwnedVoucherStatus;
  channel: string;
  orderOrUsageRef?: string | null;
  issuedAt: string;
  redeemedAt: string | null;
  idempotentReplay: boolean;
};

/**
 * Query parameters accepted by `GET /vouchers/me`.
 *
 * @public
 */
export type MyVouchersQueryParams = {
  page?: number;
  limit?: number;
  status?: OwnedVoucherStatus;
  channel?: OwnedVoucherChannel;
  search?: string;
  voucherId?: string;
  revealCode?: boolean;
};

/**
 * Paginated owned vouchers response (`GET /vouchers/me`).
 *
 * @public
 */
export type MyVouchersResponseDto = {
  userId: number;
  items: UserOwnedVoucherItemDto[];
  meta: ReferralVoucherPaginationMetaDto;
  summary?: MyVouchersSummaryDto;
};

/**
 * Real-time wallet coin balances returned after redeeming a voucher (`POST /vouchers/:id/redeem`).
 *
 * @public
 */
export type VoucherWalletBalanceDto = {
  availableCoin: number;
  lockedCoin: number;
  totalCoin: number;
};

/**
 * Request input for `POST /vouchers/:id/redeem`.
 *
 * @public
 */
export type RedeemVoucherInput = {
  voucherId: string;
  idempotencyKey?: string;
};

/**
 * Response returned when redeeming Gift Coins for a voucher (`POST /vouchers/:id/redeem`).
 *
 * @public
 */
export type RedeemVoucherResponseDto = UserOwnedVoucherItemDto & {
  walletBalance: VoucherWalletBalanceDto;
  remainingAvailableQuantity: number;
  userRedeemedCountForVoucher: number;
  remainingUserQuota: number;
};

/**
 * Parameters required to reveal the real unmasked code of an owned voucher
 * via `GET /vouchers/:voucherId?userVoucherId=<id>&revealCode=true`.
 *
 * @public
 */
export type RevealOwnedVoucherParams = {
  voucherId: string;
  userVoucherId: string;
};

/**
 * Normalized result returned after revealing an owned voucher's real code.
 *
 * @public
 */
export type RevealOwnedVoucherResult = {
  voucherId: string;
  userVoucherId: string;
  code: string | null;
  maskedCode: string | null;
  codeRevealed: boolean;
};

/**
 * Domain error codes returned by `POST /vouchers/:id/redeem` (`SVC-5`).
 *
 * @public
 */
export type VoucherErrorCode =
  | 'INSUFFICIENT_COIN_BALANCE'
  | 'VOUCHER_NOT_ACTIVE'
  | 'VOUCHER_EXPIRED'
  | 'VOUCHER_OUT_OF_STOCK'
  | 'VOUCHER_USER_QUOTA_EXCEEDED'
  | 'UNKNOWN';

/**
 * Main tab selection inside `VoucherExchangeModal`.
 *
 * @public
 */
export type VoucherModalTab = 'catalog' | 'my-vouchers';

/**
 * Filter state for the public Voucher Catalog tab (`GET /vouchers`).
 *
 * @public
 */
export type VoucherCatalogFiltersState = {
  page: number;
  limit: number;
  sourceType: 'ALL' | VoucherSourceType;
  search: string;
  affordableOnly: boolean;
  includeOutOfStock: boolean;
};

/**
 * Filter state for the My Vouchers tab and Voucher Vault page (`GET /vouchers/me`).
 *
 * @public
 */
export type MyVouchersFiltersState = {
  page: number;
  limit: number;
  status: 'ALL' | OwnedVoucherStatus;
  channel: 'ALL' | OwnedVoucherChannel;
  search: string;
};

/**
 * Internal step state inside `VoucherExchangeModal` supporting inline `onBack` navigation
 * without stacking nested modals.
 *
 * @public
 */
export type VoucherModalStepState =
  | { mode: 'list' }
  | { mode: 'catalog-detail'; voucherId: string }
  | { mode: 'owned-detail'; userVoucherId: string };

/**
 * Complete Redux slice state for Referral and Voucher Exchange modals.
 *
 * @public
 */
export type ReferralVoucherState = {
  referralScreen: ReferralModalScreen;
  referralOverview: MyReferralOverviewResponseDto | null;
  referralOverviewStatus: ReferralVoucherAsyncStatus;
  referralOverviewError: string | null;

  applyStatus: ReferralVoucherAsyncStatus;
  applyError: string | null;
  applyErrorCode: ReferralErrorCode | null;
  lastApplyResult: ApplyReferralResponseDto | null;

  referralHistoryItems: ReferralHistoryItemDto[];
  referralHistoryMeta: ReferralVoucherPaginationMetaDto;
  referralHistoryFilters: ReferralHistoryFiltersState;
  referralHistoryStatus: ReferralVoucherAsyncStatus;
  referralHistoryError: string | null;

  voucherTab: VoucherModalTab;
  voucherStep: VoucherModalStepState;

  catalogItems: PublicVoucherItemDto[];
  catalogMeta: ReferralVoucherPaginationMetaDto;
  catalogFilters: VoucherCatalogFiltersState;
  catalogStatus: ReferralVoucherAsyncStatus;
  catalogError: string | null;

  myVoucherItems: UserOwnedVoucherItemDto[];
  myVouchersMeta: ReferralVoucherPaginationMetaDto;
  myVouchersSummary: MyVouchersSummaryDto | null;
  myVouchersFilters: MyVouchersFiltersState;
  myVouchersStatus: ReferralVoucherAsyncStatus;
  myVouchersError: string | null;

  redeemStatus: ReferralVoucherAsyncStatus;
  redeemError: string | null;
  redeemErrorCode: VoucherErrorCode | null;
  lastRedeemedVoucher: RedeemVoucherResponseDto | null;

  revealingUserVoucherId: string | null;
  revealError: string | null;
  revealedCodesByUserVoucherId: Record<string, string>;
};

const KNOWN_REFERRAL_ERRORS: readonly ReferralErrorCode[] = [
  'REFERRAL_CODE_NOT_FOUND',
  'REFERRAL_ALREADY_APPLIED',
  'DUPLICATE_REFERRER_FORBIDDEN',
  'SELF_REFERRAL_FORBIDDEN',
  'REFERRAL_LOOP_DETECTED',
  'FE_FORGED_REFERRAL_ELIGIBILITY_FORBIDDEN',
];

const KNOWN_VOUCHER_ERRORS: readonly VoucherErrorCode[] = [
  'INSUFFICIENT_COIN_BALANCE',
  'VOUCHER_NOT_ACTIVE',
  'VOUCHER_EXPIRED',
  'VOUCHER_OUT_OF_STOCK',
  'VOUCHER_USER_QUOTA_EXCEEDED',
];

/**
 * Resolves a strongly typed `ReferralErrorCode` from a `BillingApiErrorInfo` payload.
 *
 * @param errorInfo - Structured error object extracted from Axios failure.
 * @returns Matched `ReferralErrorCode` or `'UNKNOWN'`.
 */
export const resolveReferralErrorCode = (
  errorInfo: BillingApiErrorInfo | undefined,
): ReferralErrorCode => {
  if (!errorInfo) {
    return 'UNKNOWN';
  }

  const combined = `${errorInfo.errorCode} ${errorInfo.message}`.toUpperCase();
  for (const candidate of KNOWN_REFERRAL_ERRORS) {
    if (combined.includes(candidate)) {
      return candidate;
    }
  }

  return 'UNKNOWN';
};

/**
 * Resolves a strongly typed `VoucherErrorCode` from a `BillingApiErrorInfo` payload.
 *
 * @param errorInfo - Structured error object extracted from Axios failure.
 * @returns Matched `VoucherErrorCode` or `'UNKNOWN'`.
 */
export const resolveVoucherErrorCode = (
  errorInfo: BillingApiErrorInfo | undefined,
): VoucherErrorCode => {
  if (!errorInfo) {
    return 'UNKNOWN';
  }

  const combined = `${errorInfo.errorCode} ${errorInfo.message}`.toUpperCase();
  for (const candidate of KNOWN_VOUCHER_ERRORS) {
    if (combined.includes(candidate)) {
      return candidate;
    }
  }

  return 'UNKNOWN';
};
