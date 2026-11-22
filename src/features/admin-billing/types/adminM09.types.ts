/**
 * Kiểu dữ liệu cho cụm `M09` (Admin Billing & Subscription):
 * - Mục 1: Quản lý Ngân hàng hỗ trợ Rút tiền + Tự động gia hạn (`/admin/banks`)
 * - Mục 2: Quản lý Gói đăng ký Pro (`/admin/subscription-plans`)
 * - Mục 3: Quản lý Thanh toán gói của User — Read-Only (`/admin/payments`)
 */

import type { AdminDeletionMode, AdminPaginationMetaDto } from './adminCommon.types';

/**
 * Policy governing existing active Direct Debit mandates when disabling auto-renew on a bank.
 *
 * @public
 */
export type AdminBankExistingMandatePolicy =
  | 'PAUSE_RENEWAL_NOTIFY_USER'
  | 'ALLOW_EXISTING_ACTIVE_MANDATES';

/**
 * Certified verification source values accepted when `enabled && supportsAutoRenew` is active.
 *
 * @public
 */
export type AdminBankCertificationSource =
  | 'TINGEE_DIRECT_DEBIT_CERTIFIED'
  | 'MERCHANT_WHITELIST_CERTIFIED'
  | 'MANUAL_ADMIN_ENTRY'
  | 'NAPAS_DIRECTORY';

/**
 * Query parameters for `GET /admin/banks`.
 *
 * @public
 */
export type AdminBankListQueryParams = {
  search?: string;
  enabled?: boolean;
  supportsWithdrawal?: boolean;
  supportsAutoRenew?: boolean;
};

/**
 * Bank whitelist record returned by `GET /admin/banks`, `POST /admin/banks`, and `PATCH /admin/banks/:id`.
 * Always preserves `bankBin` as a `string` (never cast to `number`).
 *
 * @public
 */
export type AdminBankItemDto = {
  id: number;
  bankBin: string;
  bankCode: string;
  bankName: string;
  shortName: string | null;
  logoUrl: string | null;
  provider: string;
  enabled: boolean;
  supportsWithdrawal: boolean;
  supportsAutoRenew: boolean;
  providerSupported: boolean;
  verifiedAt: string | null;
  source: string;
  existingMandatePolicy: AdminBankExistingMandatePolicy;
  activeMandateCount: number;
  displayOrder: number;
  note: string | null;
  version: number;
  deletedAt: string | null;
  updatedAt: string;
};

/**
 * Request payload for `POST /admin/banks`.
 *
 * @public
 */
export type AdminCreateBankInput = {
  bankBin: string;
  bankCode: string;
  bankName: string;
  shortName?: string | null;
  logoUrl?: string | null;
  enabled: boolean;
  supportsWithdrawal: boolean;
  supportsAutoRenew: boolean;
  providerSupported: boolean;
  verifiedAt?: string | null;
  source: string;
  existingMandatePolicy: AdminBankExistingMandatePolicy;
  displayOrder: number;
  note?: string | null;
  reason?: string;
};

/**
 * Request payload for `PATCH /admin/banks/:id` (`bankBin` is immutable; `expectedVersion` required).
 *
 * @public
 */
export type AdminUpdateBankInput = {
  id: number;
  expectedVersion: number;
  bankCode?: string;
  bankName?: string;
  shortName?: string | null;
  logoUrl?: string | null;
  enabled?: boolean;
  supportsWithdrawal?: boolean;
  supportsAutoRenew?: boolean;
  providerSupported?: boolean;
  verifiedAt?: string | null;
  source?: string;
  existingMandatePolicy?: AdminBankExistingMandatePolicy;
  displayOrder?: number;
  note?: string | null;
  reason?: string;
};

/**
 * Single bank row inside `POST /admin/banks/bulk`.
 *
 * @public
 */
export type AdminBulkBankRowInput = {
  bankBin: string;
  bankCode: string;
  bankName: string;
  shortName?: string | null;
  enabled: boolean;
  supportsWithdrawal: boolean;
  supportsAutoRenew: boolean;
  providerSupported?: boolean;
  verifiedAt?: string | null;
  source?: string;
  displayOrder?: number;
  note?: string | null;
};

/**
 * Request payload for `POST /admin/banks/bulk`.
 *
 * @public
 */
export type AdminBulkBanksInput = {
  banks: AdminBulkBankRowInput[];
  reason?: string;
};

/**
 * Normalized response returned by `POST /admin/banks/bulk`.
 *
 * @public
 */
export type AdminBulkBanksResponseDto = {
  items: AdminBankItemDto[];
  upsertedCount: number;
};

/**
 * Normalized response returned by `DELETE /admin/banks/:id`.
 *
 * @public
 */
export type AdminDeleteBankResponseDto = {
  id: number;
  deletionMode: AdminDeletionMode;
  message: string | null;
};

/**
 * Entitlement benefits inside a subscription plan (`features` & `benefits` kept synchronized).
 *
 * @public
 */
export type AdminSubscriptionPlanBenefitsDto = {
  maxRecipients: number;
  dailyFreeSpins: number;
  bonusCoins: number;
  [key: string]: unknown;
};

/**
 * Audit trail entry attached to an Admin subscription plan record.
 *
 * @public
 */
export type AdminPlanAuditEntryDto = {
  version: number;
  action: string;
  reason: string | null;
  changedAt: string;
  changedBy: string | null;
};

/**
 * Query parameters for `GET /admin/subscription-plans`.
 *
 * @public
 */
export type AdminSubscriptionPlanQueryParams = {
  includeInactive?: boolean;
  isActive?: boolean;
  tier?: 'FREE' | 'PRO';
  search?: string;
};

/**
 * Subscription plan DTO returned by `GET /admin/subscription-plans`.
 * Includes `FREE` (default non-disablable), `PLUS` (legacy historic record), and `PRO` (`30 | 365` days).
 *
 * @public
 */
export type AdminSubscriptionPlanItemDto = {
  id: number;
  code: string;
  tier: 'FREE' | 'PLUS' | 'PRO';
  name: string;
  description: string | null;
  priceVnd: number;
  price: number;
  currency: 'VND';
  billingCycleDays: number;
  trialDays: number;
  isActive: boolean;
  effectiveAt: string | null;
  version: number;
  features: AdminSubscriptionPlanBenefitsDto;
  benefits: AdminSubscriptionPlanBenefitsDto;
  auditTrail: AdminPlanAuditEntryDto[];
  updatedAt: string;
};

/**
 * Request payload for creating (`POST /admin/subscription-plans`) a Pro subscription plan
 * (`tier` strictly `'PRO'`, `billingCycleDays` strictly `30 | 365`).
 *
 * @public
 */
export type AdminUpsertProPlanInput = {
  id?: number;
  expectedVersion?: number;
  code: 'PRO_MONTHLY' | 'PRO_YEARLY';
  tier: 'PRO';
  name: string;
  description?: string | null;
  priceVnd: number;
  billingCycleDays: 30 | 365;
  trialDays: number;
  isActive: boolean;
  benefits: {
    maxRecipients: number;
    dailyFreeSpins: number;
    bonusCoins: number;
  };
  effectiveAt?: string | null;
  reason?: string;
};

/**
 * Request payload for updating (`PATCH /admin/subscription-plans/:id`) an existing `FREE` or `PRO` plan.
 * For `FREE`, `priceVnd` is `0`, `trialDays` is `0`, and `isActive` remains locked to `true`.
 *
 * @public
 */
export type AdminUpdateSubscriptionPlanInput = {
  id: number;
  expectedVersion: number;
  code: string;
  tier: 'FREE' | 'PRO';
  name: string;
  description?: string | null;
  priceVnd: number;
  billingCycle?: 'MONTHLY' | 'YEARLY' | null;
  billingCycleDays: number;
  trialDays: number;
  isActive: boolean;
  benefits: {
    maxRecipients: number;
    dailyFreeSpins: number;
    bonusCoins: number;
  };
  effectiveAt?: string | null;
  reason?: string;
};

/**
 * Request payload to deactivate a legacy `PLUS_MONTHLY` plan if still active (`PATCH /admin/subscription-plans/:id`).
 *
 * @public
 */
export type AdminDeactivateLegacyPlanInput = {
  id: number;
  expectedVersion: number;
  reason?: string;
};

/**
 * Payment reconciliation status filter values for `GET /admin/payments`.
 *
 * @public
 */
export type AdminPaymentStatusFilter = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'CANCELLED';

/**
 * Sort options supported by `GET /admin/payments`.
 *
 * @public
 */
export type AdminPaymentSortOption =
  | 'createdAt:desc'
  | 'createdAt:asc'
  | 'paidAt:desc'
  | 'paidAt:asc'
  | 'amount:desc'
  | 'amount:asc';

/**
 * Query parameters for `GET /admin/payments` (100% Read-Only).
 *
 * @public
 */
export type AdminPaymentsQueryParams = {
  page?: number;
  limit?: number;
  search?: string;
  userId?: number;
  status?: AdminPaymentStatusFilter;
  planCode?: string;
  transactionType?: 'INITIAL' | 'RENEWAL';
  paymentMethod?: 'BANK_TRANSFER' | 'DIRECT_DEBIT';
  provider?: string;
  from?: string;
  to?: string;
  sort?: AdminPaymentSortOption;
};

/**
 * Read-only subscription payment record returned by `GET /admin/payments` and `GET /admin/payments/:paymentId`.
 *
 * @public
 */
export type AdminPaymentListItemDto = {
  paymentId: string;
  orderCode: string;
  userId: number;
  subscriptionId: number | null;
  planId: number | null;
  planCode: string;
  planName: string | null;
  transactionType: 'INITIAL' | 'RENEWAL';
  paymentMethod: 'BANK_TRANSFER' | 'DIRECT_DEBIT';
  provider: string;
  providerTxId: string | null;
  status: string;
  isVerifiedPaid: boolean;
  amount: number;
  amountPaid: number;
  currency: 'VND';
  planSnapshot: Record<string, unknown> | null;
  paymentMetadataMasked: Record<string, unknown> | null;
  createdAt: string;
  paidAt: string | null;
  expiresAt: string | null;
  updatedAt: string;
};

/**
 * Paginated response returned by `GET /admin/payments`.
 *
 * @public
 */
export type AdminPaymentsResponseDto = {
  items: AdminPaymentListItemDto[];
  meta: AdminPaginationMetaDto;
};
