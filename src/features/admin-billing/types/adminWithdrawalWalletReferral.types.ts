/**
 * Kiểu dữ liệu cho cụm Quy đổi Xu, Duyệt Rút tiền, Ví & Sổ cái User, Mời bạn & Cấu hình Xu (`M10`):
 * - Mục 7: Cấu hình tỉ lệ đổi Xu → VND & Hạn mức rút tiền (`/admin/coin-conversion-rules` & `/admin/withdrawal-settings`)
 * - Mục 8: Duyệt yêu cầu rút tiền User (`/admin/withdrawals`)
 * - Mục 9: Theo dõi Ví xu & Sổ cái biến động xu User (`/admin/wallets` & `/admin/wallet/ledger`)
 * - Mục 10: Theo dõi giới thiệu bạn bè (`/admin/referrals`)
 * - Mục 11: Cấu hình thưởng xu khi mời bạn (`/admin/coin-settings`)
 */

import type {
  ConversionFeeType,
  ConversionRoundingMode,
  ConversionRuleDto,
  WithdrawalBankAccountSnapshotDto,
  WithdrawalPayoutMethod,
  WithdrawalStatus,
  WithdrawalTimelineEntryDto,
} from '@/features/wallet/types/withdrawal.types';
import type { AdminPaginationMetaDto } from './adminCommon.types';

/**
 * Extended Admin conversion rule record including `enabled`, `withdrawablePolicyEnabled`, and `changeReason`.
 *
 * @public
 */
export type AdminCoinConversionRuleItemDto = ConversionRuleDto & {
  enabled: boolean;
  withdrawablePolicyEnabled: boolean;
  allowPromoCashout: boolean;
  allowedWithdrawableSources: string[];
  changeReason: string | null;
  createdAt: string | null;
};

/**
 * Response returned by `GET /admin/coin-conversion-rules`.
 *
 * @public
 */
export type AdminCoinConversionRulesResponseDto = {
  activeRule: AdminCoinConversionRuleItemDto | null;
  latestVersion: number;
  history: AdminCoinConversionRuleItemDto[];
};

/**
 * Request payload for `POST /admin/coin-conversion-rules` (creates a new versioned conversion rule).
 *
 * @public
 */
export type AdminCreateCoinConversionRuleInput = {
  expectedVersion: number;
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
  withdrawablePolicyEnabled?: boolean;
  allowPromoCashout?: boolean;
  allowedWithdrawableSources?: string[];
  effectiveAt?: string | null;
  expiresAt?: string | null;
  supersedeOpenEndedActive?: boolean;
  changeReason?: string;
};

/**
 * Withdrawal quota, cooldown, and pending auto-reject settings record (`GET /admin/withdrawal-settings`).
 *
 * @public
 */
export type AdminWithdrawalSettingsDto = {
  version: number;
  enabled: boolean;
  minCoinAmount: number;
  maxCoinAmount: number;
  dailyMaxCoin: number;
  dailyMaxCount: number;
  cooldownSeconds: number;
  autoRejectEnabled: boolean;
  pendingAutoRejectAfterHours: number | null;
  withdrawablePolicyEnabled: boolean;
  allowPromoCashout: boolean;
  allowedWithdrawableSources: string[];
  changeReason: string | null;
  updatedAt: string | null;
};

/**
 * Response returned by `GET /admin/withdrawal-settings`.
 *
 * @public
 */
export type AdminWithdrawalSettingsResponseDto = {
  activeSettings: AdminWithdrawalSettingsDto | null;
  latestVersion: number;
  history: AdminWithdrawalSettingsDto[];
};

/**
 * Request payload for `PUT /admin/withdrawal-settings`.
 *
 * @public
 */
export type AdminUpdateWithdrawalSettingsInput = {
  expectedVersion: number;
  enabled: boolean;
  minCoinAmount: number;
  maxCoinAmount: number;
  dailyMaxCoin?: number;
  dailyMaxCount?: number;
  cooldownSeconds: number;
  autoRejectEnabled: boolean;
  pendingAutoRejectAfterHours?: number | null;
  withdrawablePolicyEnabled?: boolean;
  allowPromoCashout?: boolean;
  allowedWithdrawableSources?: string[];
  changeReason?: string;
};

/**
 * payOS automated payout transaction metadata attached to an Admin withdrawal order.
 *
 * @public
 */
export type AdminPayoutTransactionDto = {
  provider: string;
  providerTxId: string | null;
  status: string;
  bankTransferReference: string | null;
  errorMessage: string | null;
  updatedAt: string | null;
};

/**
 * Query parameters for `GET /admin/withdrawals`.
 *
 * @public
 */
export type AdminWithdrawalsQueryParams = {
  page?: number;
  limit?: number;
  status?: WithdrawalStatus;
  userId?: number;
  search?: string;
};

/**
 * Admin withdrawal review order DTO returned by `GET /admin/withdrawals` and `GET /admin/withdrawals/:id`.
 *
 * @public
 */
export type AdminWithdrawalItemDto = {
  id: string;
  withdrawalId: string;
  userId: number;
  user?: AdminReferralEnrichedUserDto;
  userFullName?: string | null;
  userEmail?: string | null;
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
  statusLabel?: string | null;
  payoutMethod?: WithdrawalPayoutMethod | null;
  payoutMethodLabel?: string | null;
  version: number | null;
  coinLocked: boolean;
  lockedCoinDelta: number;
  walletBalance: {
    coinBalance: number;
    availableCoin: number;
    lockedCoin: number;
  };
  bankAccountSnapshot: WithdrawalBankAccountSnapshotDto;
  payoutTransaction: AdminPayoutTransactionDto | null;
  bankTransferReference: string | null;
  billImageUrl?: string | null;
  payoutEvidence?: Record<string, unknown> | null;
  rejectReason: string | null;
  reviewedByAdminId: number | string | null;
  reviewedAt: string | null;
  completedAt: string | null;
  paidAt?: string | null;
  pendingExpireAt: string | null;
  timeline: WithdrawalTimelineEntryDto[];
  createdAt: string;
  updatedAt: string;
};

/**
 * Paginated response returned by `GET /admin/withdrawals`.
 *
 * @public
 */
export type AdminWithdrawalsResponseDto = {
  items: AdminWithdrawalItemDto[];
  meta: AdminPaginationMetaDto;
};

/**
 * Request payload for `POST /admin/withdrawals/:id/approve`.
 * Note: Never defaults `skipAutoPayout: true` so payOS automated payout runs immediately.
 *
 * @public
 */
export type AdminApproveWithdrawalInput = {
  id: string;
  expectedStatus: 'PENDING';
  expectedVersion?: number;
  reason?: string;
  note?: string;
};

/**
 * Request payload for `POST /admin/withdrawals/:id/reject` (unlocks reserved coins back to user).
 *
 * @public
 */
export type AdminRejectWithdrawalInput = {
  id: string;
  expectedStatus: 'PENDING';
  expectedVersion?: number;
  reason: string;
  note?: string;
};

/**
 * Response returned by `GET /admin/withdrawals/:id/manual-transfer-info` with decrypted beneficiary
 * bank account and exact-amount VietQR QuickLink URL (Admin-only).
 *
 * @public
 */
export type AdminManualTransferInfoDto = {
  withdrawalId: string;
  userId: number;
  user: AdminReferralEnrichedUserDto;
  userFullName: string | null;
  userEmail: string | null;
  status: WithdrawalStatus;
  statusLabel: string;
  version: number;
  coinAmount: number;
  grossVnd: number;
  feeVnd: number;
  netVnd: number;
  bankBIN: string;
  bankCode: string | null;
  bankName: string;
  accountNumber: string;
  maskedAccount: string;
  accountName: string;
  transferContent: string;
  suggestedBankTransferReference: string;
  vietQrImageUrl: string;
  payoutMethod: 'MANUAL';
  payoutMethodLabel: string;
};

/**
 * Multipart request input for `POST /admin/withdrawals/:id/manual-transfer/confirm`.
 * Requires a bill/receipt image `file` before confirming payment.
 *
 * @public
 */
export type AdminConfirmManualTransferInput = {
  id: string;
  file: File;
  bankTransferReference?: string;
  note?: string;
  expectedVersion?: number;
};

/**
 * Sort options supported by `GET /admin/wallets`.
 *
 * @public
 */
export type AdminUserWalletsSortOption =
  | 'coinBalance:desc'
  | 'coinBalance:asc'
  | 'updatedAt:desc'
  | 'totalEarned:desc';

/**
 * Query parameters for `GET /admin/wallets`.
 *
 * @public
 */
export type AdminUserWalletsQueryParams = {
  page?: number;
  limit?: number;
  userId?: number;
  minBalance?: number;
  sort?: AdminUserWalletsSortOption;
};

/**
 * User wallet summary record returned by `GET /admin/wallets`.
 *
 * @public
 */
export type AdminUserWalletListItemDto = {
  userId: number;
  user?: AdminReferralEnrichedUserDto;
  userFullName?: string | null;
  userEmail?: string | null;
  coinBalance: number;
  availableCoin: number;
  lockedCoin: number;
  totalEarned: number;
  totalSpent: number;
  updatedAt: string;
};

/**
 * Paginated response returned by `GET /admin/wallets`.
 *
 * @public
 */
export type AdminUserWalletsResponseDto = {
  items: AdminUserWalletListItemDto[];
  meta: AdminPaginationMetaDto;
};

/**
 * Query parameters for `GET /admin/wallet/ledger` (100% immutable read-only ledger).
 *
 * @public
 */
export type AdminWalletLedgerQueryParams = {
  page?: number;
  limit?: number;
  userId?: number;
  type?: 'CREDIT' | 'DEBIT';
  reasonCode?: string;
  refType?: string;
  refId?: string;
  from?: string;
  to?: string;
  sort?: 'createdAt:desc' | 'createdAt:asc' | 'amount:desc' | 'amount:asc';
};

/**
 * Immutable ledger entry returned by `GET /admin/wallet/ledger`.
 *
 * @public
 */
export type AdminWalletLedgerItemDto = {
  id: string;
  userId: number;
  user?: AdminReferralEnrichedUserDto;
  userFullName?: string | null;
  userEmail?: string | null;
  type: 'CREDIT' | 'DEBIT';
  amount: number;
  balanceAfter: number;
  reasonCode: string;
  source: string | null;
  refType: string | null;
  refId: string | null;
  description: string | null;
  createdAt: string;
};

/**
 * Paginated response returned by `GET /admin/wallet/ledger`.
 *
 * @public
 */
export type AdminWalletLedgerResponseDto = {
  items: AdminWalletLedgerItemDto[];
  meta: AdminPaginationMetaDto;
};

/**
 * Enriched user identity snippet from `SVC-1` inside `GET /admin/referrals`.
 *
 * @public
 */
export type AdminReferralEnrichedUserDto = {
  fullName?: string | null;
  email?: string | null;
} | null;

/**
 * Summary KPI metrics returned inside `GET /admin/referrals`.
 *
 * @public
 */
export type AdminReferralSummaryDto = {
  totalRecords: number;
  rewardedCount: number;
  pendingEligibilityCount: number;
  policyBlockedCount: number;
  totalReferrerCoinsRewarded: number;
  totalRefereeCoinsRewarded: number;
};

/**
 * Referral tracking record returned by `GET /admin/referrals` (Read-Only).
 *
 * @public
 */
export type AdminReferralListItemDto = {
  id: string;
  referrerUserId: number;
  referrerUser: AdminReferralEnrichedUserDto;
  referredUserId: number;
  referredUser: AdminReferralEnrichedUserDto;
  referralCode: string;
  rewardStage: string;
  status: 'PENDING_ELIGIBILITY' | 'REWARDED' | 'POLICY_BLOCKED' | 'EXPIRED';
  configVersion: number | null;
  referrerCoinsRewarded: number;
  refereeCoinsRewarded: number;
  qualifiedAt: string | null;
  rewardedAt: string | null;
  createdAt: string;
};

/**
 * Query parameters for `GET /admin/referrals`.
 *
 * @public
 */
export type AdminReferralsQueryParams = {
  page?: number;
  limit?: number;
  status?: 'PENDING_ELIGIBILITY' | 'REWARDED' | 'POLICY_BLOCKED' | 'EXPIRED';
  referrerUserId?: number;
  referredUserId?: number;
  referralCode?: string;
  search?: string;
};

/**
 * Paginated response + summary returned by `GET /admin/referrals`.
 *
 * @public
 */
export type AdminReferralsResponseDto = {
  summary: AdminReferralSummaryDto;
  items: AdminReferralListItemDto[];
  meta: AdminPaginationMetaDto;
};

/**
 * Eligible stage options triggering referral coin rewards (`PUT /admin/coin-settings`).
 *
 * @public
 */
export type AdminReferralEligibleStage = 'REGISTERED' | 'FIRST_QUALIFIED_ACTION' | 'BOTH';

/**
 * Referral reward sub-configuration inside `GET/PUT /admin/coin-settings`.
 *
 * @public
 */
export type AdminCoinSettingsReferralDto = {
  enabled: boolean;
  eligibleStage: AdminReferralEligibleStage;
  referrerRewardCoin: number;
  refereeRewardCoin: number;
};

/**
 * Daily check-in sub-configuration preserved inside `GET/PUT /admin/coin-settings`.
 *
 * @public
 */
export type AdminCoinSettingsCheckinDto = {
  enabled: boolean;
  baseDailyCoin: number;
  day7BonusCoin: number;
};

/**
 * Optional Lucky Spin summary preserved inside `GET/PUT /admin/coin-settings` so existing fields are not wiped.
 *
 * @public
 */
export type AdminCoinSettingsLuckySpinDto = Record<string, unknown> | null;

/**
 * Versioned coin-settings snapshot returned in `activeSettings`, `scheduledSettings`, and `history`.
 *
 * @public
 */
export type AdminCoinSettingsVersionItemDto = {
  version: number;
  referral: AdminCoinSettingsReferralDto;
  checkin: AdminCoinSettingsCheckinDto | null;
  luckySpin: AdminCoinSettingsLuckySpinDto;
  effectiveAt: string | null;
  changeReason: string | null;
  updatedAt: string | null;
};

/**
 * Response returned by `GET /admin/coin-settings`.
 *
 * @public
 */
export type AdminCoinSettingsResponseDto = {
  latestVersion: number;
  activeSettings: AdminCoinSettingsVersionItemDto | null;
  scheduledSettings: AdminCoinSettingsVersionItemDto[];
  history: AdminCoinSettingsVersionItemDto[];
};

/**
 * Request payload for `PUT /admin/coin-settings` (`expectedVersion` taken from `latestVersion`).
 *
 * @public
 */
export type AdminUpdateCoinSettingsInput = {
  expectedVersion: number;
  referral: AdminCoinSettingsReferralDto;
  checkin?: AdminCoinSettingsCheckinDto;
  luckySpin?: Record<string, unknown>;
  effectiveAt?: string | null;
  changeReason?: string;
};
