/**
 * Kiểu dữ liệu Redux State tổng thể (`AdminBillingState`) cho toàn bộ 11 màn hình
 * quản trị Billing, Subscription & Gift Coin (`M09` & `M10`).
 */

import type {
  AdminAsyncStatus,
  AdminDeleteConfirmTarget,
  AdminDeletionFeedbackDto,
  AdminPaginationMetaDto,
  AdminVersionConflictNoticeDto,
} from './adminCommon.types';
import type {
  AdminLuckySpinConfigDto,
  AdminLuckySpinRewardItemDto,
  AdminLuckySpinStatisticsDto,
  AdminLuckySpinWheelsOverviewDto,
  AdminVideoRewardSettingsDto,
  AdminVoucherItemDto,
  AdminVoucherRedemptionItemDto,
  CloudinaryUploadRewardThumbnailResponseDto,
  CloudinaryUploadRewardVideoResponseDto,
  RewardVideoItemDto,
} from './adminEarnSpinVoucher.types';
import type {
  AdminBankItemDto,
  AdminPaymentListItemDto,
  AdminSubscriptionPlanItemDto,
} from './adminM09.types';
import type {
  AdminCoinConversionRuleItemDto,
  AdminCoinSettingsVersionItemDto,
  AdminManualTransferInfoDto,
  AdminReferralListItemDto,
  AdminReferralSummaryDto,
  AdminUserWalletListItemDto,
  AdminWalletLedgerItemDto,
  AdminWithdrawalItemDto,
  AdminWithdrawalSettingsDto,
} from './adminWithdrawalWalletReferral.types';

/**
 * Complete Redux slice state for `adminBillingSlice`.
 *
 * @public
 */
export type AdminBillingState = {
  forbiddenAccess: boolean;

  deleteConfirmModal: {
    target: AdminDeleteConfirmTarget | null;
    status: AdminAsyncStatus;
    error: string | null;
  };
  lastDeletionFeedback: AdminDeletionFeedbackDto | null;
  versionConflictNotice: AdminVersionConflictNoticeDto | null;

  banks: {
    items: AdminBankItemDto[];
    status: AdminAsyncStatus;
    error: string | null;
    mutationStatus: AdminAsyncStatus;
    mutationError: string | null;
    lastBulkUpsertedCount: number | null;
  };

  plans: {
    items: AdminSubscriptionPlanItemDto[];
    status: AdminAsyncStatus;
    error: string | null;
    mutationStatus: AdminAsyncStatus;
    mutationError: string | null;
  };

  payments: {
    items: AdminPaymentListItemDto[];
    meta: AdminPaginationMetaDto;
    status: AdminAsyncStatus;
    error: string | null;
    selectedDetail: AdminPaymentListItemDto | null;
    detailStatus: AdminAsyncStatus;
    detailError: string | null;
  };

  rewardVideos: {
    items: RewardVideoItemDto[];
    meta: AdminPaginationMetaDto;
    status: AdminAsyncStatus;
    error: string | null;
    uploadStatus: AdminAsyncStatus;
    uploadError: string | null;
    uploadErrorCode: string | null;
    lastUploadResult: CloudinaryUploadRewardVideoResponseDto | null;
    thumbnailUploadStatus: AdminAsyncStatus;
    thumbnailUploadError: string | null;
    thumbnailUploadErrorCode: string | null;
    lastThumbnailUploadResult: CloudinaryUploadRewardThumbnailResponseDto | null;
    mutationStatus: AdminAsyncStatus;
    mutationError: string | null;
    settings: AdminVideoRewardSettingsDto | null;
    settingsStatus: AdminAsyncStatus;
    settingsMutationStatus: AdminAsyncStatus;
    settingsError: string | null;
  };

  luckySpin: {
    config: AdminLuckySpinConfigDto | null;
    configStatus: AdminAsyncStatus;
    configError: string | null;
    rewards: AdminLuckySpinRewardItemDto[];
    rewardsStatus: AdminAsyncStatus;
    rewardsError: string | null;
    statistics: AdminLuckySpinStatisticsDto | null;
    statisticsStatus: AdminAsyncStatus;
    mutationStatus: AdminAsyncStatus;
    mutationError: string | null;
    publishStatus: AdminAsyncStatus;
    publishError: string | null;
    wheels: AdminLuckySpinWheelsOverviewDto | null;
    wheelMutationStatus: AdminAsyncStatus;
    wheelMutationError: string | null;
  };

  vouchers: {
    items: AdminVoucherItemDto[];
    meta: AdminPaginationMetaDto;
    status: AdminAsyncStatus;
    error: string | null;
    selectedDetail: AdminVoucherItemDto | null;
    detailStatus: AdminAsyncStatus;
    mutationStatus: AdminAsyncStatus;
    mutationError: string | null;
    lastImportedCount: number | null;
    redemptions: AdminVoucherRedemptionItemDto[];
    redemptionsMeta: AdminPaginationMetaDto;
    redemptionsStatus: AdminAsyncStatus;
    redemptionsError: string | null;
  };

  conversionAndWithdrawalSettings: {
    activeRule: AdminCoinConversionRuleItemDto | null;
    ruleLatestVersion: number;
    ruleHistory: AdminCoinConversionRuleItemDto[];
    rulesStatus: AdminAsyncStatus;
    rulesError: string | null;
    ruleMutationStatus: AdminAsyncStatus;
    ruleMutationError: string | null;

    activeSettings: AdminWithdrawalSettingsDto | null;
    settingsLatestVersion: number;
    settingsHistory: AdminWithdrawalSettingsDto[];
    settingsStatus: AdminAsyncStatus;
    settingsError: string | null;
    settingsMutationStatus: AdminAsyncStatus;
    settingsMutationError: string | null;
  };

  withdrawals: {
    items: AdminWithdrawalItemDto[];
    meta: AdminPaginationMetaDto;
    status: AdminAsyncStatus;
    error: string | null;
    selectedDetail: AdminWithdrawalItemDto | null;
    detailStatus: AdminAsyncStatus;
    detailError: string | null;
    manualTransferInfo: AdminManualTransferInfoDto | null;
    manualTransferInfoStatus: AdminAsyncStatus;
    manualTransferInfoError: string | null;
    reviewStatus: AdminAsyncStatus;
    reviewError: string | null;
    reviewErrorCode: string | null;
    lastReviewedOrder: AdminWithdrawalItemDto | null;
  };

  walletsAndLedger: {
    wallets: AdminUserWalletListItemDto[];
    walletsMeta: AdminPaginationMetaDto;
    walletsStatus: AdminAsyncStatus;
    walletsError: string | null;
    ledger: AdminWalletLedgerItemDto[];
    ledgerMeta: AdminPaginationMetaDto;
    ledgerStatus: AdminAsyncStatus;
    ledgerError: string | null;
  };

  referrals: {
    summary: AdminReferralSummaryDto;
    items: AdminReferralListItemDto[];
    meta: AdminPaginationMetaDto;
    status: AdminAsyncStatus;
    error: string | null;
  };

  coinSettings: {
    latestVersion: number;
    activeSettings: AdminCoinSettingsVersionItemDto | null;
    scheduledSettings: AdminCoinSettingsVersionItemDto[];
    history: AdminCoinSettingsVersionItemDto[];
    status: AdminAsyncStatus;
    error: string | null;
    mutationStatus: AdminAsyncStatus;
    mutationError: string | null;
  };
};
