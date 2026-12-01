'use client';

/**
 * Hook ánh xạ tập trung toàn bộ các mã trạng thái, phân loại và hằng số nghiệp vụ của Admin Billing
 * sang nhãn đa ngôn ngữ (`next-intl`) để không hiển thị chuỗi enum tiếng Anh thô trên giao diện.
 */

import { useTranslations } from 'next-intl';

/**
 * Provides localized label formatters for all Admin Billing status and enum codes.
 *
 * @returns Formatter functions for Admin Billing enums and statuses.
 */
export const useAdminBillingLabels = () => {
  const t = useTranslations('AdminBilling');

  const formatPaymentStatus = (status: string): string => {
    switch (status.toUpperCase()) {
      case 'PAID': {
        return t('status_paid');
      }
      case 'PAID_PENDING_SYNC': {
        return t('status_paid_pending_sync');
      }
      case 'PENDING': {
        return t('status_pending');
      }
      case 'FAILED': {
        return t('status_failed');
      }
      case 'EXPIRED': {
        return t('status_expired');
      }
      case 'CANCELLED': {
        return t('status_cancelled');
      }
      default: {
        return status;
      }
    }
  };

  const formatPaymentTxType = (txType: string): string => {
    switch (txType.toUpperCase()) {
      case 'INITIAL': {
        return t('payments_tx_initial');
      }
      case 'RENEWAL': {
        return t('payments_tx_renewal');
      }
      default: {
        return txType;
      }
    }
  };

  const formatPaymentMethod = (method: string): string => {
    switch (method.toUpperCase()) {
      case 'BANK_TRANSFER': {
        return t('payments_method_bank_transfer');
      }
      case 'DIRECT_DEBIT': {
        return t('payments_method_direct_debit');
      }
      default: {
        return method;
      }
    }
  };

  const formatVideoStatus = (status: string): string => {
    switch (status.toUpperCase()) {
      case 'DRAFT': {
        return t('status_draft');
      }
      case 'PUBLISHED': {
        return t('status_published');
      }
      case 'PAUSED': {
        return t('status_paused');
      }
      case 'UNPUBLISHED': {
        return t('status_unpublished');
      }
      case 'ARCHIVED': {
        return t('status_archived');
      }
      default: {
        return status;
      }
    }
  };

  const formatSpinRewardType = (rewardType: string): string => {
    switch (rewardType.toUpperCase()) {
      case 'COIN': {
        return t('spin_reward_type_coin');
      }
      case 'VOUCHER': {
        return t('spin_reward_type_voucher');
      }
      case 'EXTRA_SPIN': {
        return t('spin_reward_type_extra_spin');
      }
      case 'NONE': {
        return t('spin_reward_type_none');
      }
      default: {
        return rewardType;
      }
    }
  };

  const formatVoucherStatus = (status: string): string => {
    switch (status.toUpperCase()) {
      case 'ACTIVE': {
        return t('status_active');
      }
      case 'DRAFT': {
        return t('status_draft');
      }
      case 'PAUSED': {
        return t('status_paused');
      }
      case 'EXPIRED': {
        return t('status_expired');
      }
      case 'DEPLETED': {
        return t('status_depleted');
      }
      case 'ARCHIVED': {
        return t('status_archived');
      }
      default: {
        return status;
      }
    }
  };

  const formatVoucherSourceType = (sourceType: string): string => {
    switch (sourceType.toUpperCase()) {
      case 'INTERNAL': {
        return t('vouchers_source_internal');
      }
      case 'THIRD_PARTY': {
        return t('vouchers_source_third_party');
      }
      default: {
        return sourceType;
      }
    }
  };

  const formatVoucherDiscountType = (discountType: string): string => {
    switch (discountType.toUpperCase()) {
      case 'PERCENT': {
        return t('vouchers_discount_percent');
      }
      case 'FIXED_VND': {
        return t('vouchers_discount_fixed_vnd');
      }
      case 'GIFT_ITEM': {
        return t('vouchers_discount_gift_item');
      }
      default: {
        return discountType;
      }
    }
  };

  const formatRedemptionStatus = (status: string): string => {
    switch (status.toUpperCase()) {
      case 'ISSUED': {
        return t('vouchers_red_status_issued');
      }
      case 'USED': {
        return t('vouchers_red_status_used');
      }
      case 'EXPIRED': {
        return t('status_expired');
      }
      case 'REVOKED': {
        return t('vouchers_red_status_revoked');
      }
      default: {
        return status;
      }
    }
  };

  const formatFeeType = (feeType: string): string => {
    switch (feeType.toUpperCase()) {
      case 'FLAT': {
        return t('conv_fee_type_flat');
      }
      case 'BPS': {
        return t('conv_fee_type_bps');
      }
      case 'FLAT_PLUS_BPS': {
        return t('conv_fee_type_flat_plus_bps');
      }
      default: {
        return feeType;
      }
    }
  };

  const formatWithdrawalStatus = (status: string): string => {
    switch (status.toUpperCase()) {
      case 'PENDING': {
        return t('wd_status_pending');
      }
      case 'APPROVED': {
        return t('wd_status_approved');
      }
      case 'PROCESSING_PAYOUT': {
        return t('wd_status_processing_payout');
      }
      case 'PAID': {
        return t('wd_status_paid');
      }
      case 'REJECTED': {
        return t('wd_status_rejected');
      }
      case 'AUTO_REJECTED': {
        return t('wd_status_auto_rejected');
      }
      case 'FAILED': {
        return t('status_failed');
      }
      case 'CANCELLED': {
        return t('status_cancelled');
      }
      default: {
        return status;
      }
    }
  };

  const formatLedgerType = (type: string): string => {
    switch (type.toUpperCase()) {
      case 'CREDIT': {
        return t('ledger_type_credit');
      }
      case 'DEBIT': {
        return t('ledger_type_debit');
      }
      default: {
        return type;
      }
    }
  };

  const formatReferralStatus = (status: string): string => {
    switch (status.toUpperCase()) {
      case 'REWARDED': {
        return t('referrals_status_rewarded');
      }
      case 'PENDING_ELIGIBILITY': {
        return t('referrals_status_pending');
      }
      case 'POLICY_BLOCKED': {
        return t('referrals_status_blocked');
      }
      case 'EXPIRED': {
        return t('status_expired');
      }
      default: {
        return status;
      }
    }
  };

  const formatReferralStage = (stage: string): string => {
    switch (stage.toUpperCase()) {
      case 'REGISTERED': {
        return t('coin_settings_stage_registered');
      }
      case 'FIRST_QUALIFIED_ACTION': {
        return t('coin_settings_stage_qualified');
      }
      case 'BOTH': {
        return t('coin_settings_stage_both');
      }
      default: {
        return stage;
      }
    }
  };

  const formatDeletionMode = (mode: string): string => {
    switch (mode.toUpperCase()) {
      case 'HARD_DELETED': {
        return t('del_mode_hard');
      }
      case 'ARCHIVED': {
        return t('del_mode_archived');
      }
      case 'SOFT_DELETED': {
        return t('del_mode_soft');
      }
      default: {
        return mode;
      }
    }
  };

  return {
    formatPaymentStatus,
    formatPaymentTxType,
    formatPaymentMethod,
    formatVideoStatus,
    formatSpinRewardType,
    formatVoucherStatus,
    formatVoucherSourceType,
    formatVoucherDiscountType,
    formatRedemptionStatus,
    formatFeeType,
    formatWithdrawalStatus,
    formatLedgerType,
    formatReferralStatus,
    formatReferralStage,
    formatDeletionMode,
  };
};
