/**
 * Redux slice quản lý trạng thái cho toàn bộ 11 màn hình Admin Billing & Gift Coin (`M09` & `M10`),
 * bao gồm cơ chế xác nhận xóa bắt buộc (`deleteConfirmModal`), kiểm soát xung đột phiên bản
 * Optimistic Locking (`409 *_VERSION_CONFLICT` tự động nạp lại bản mới nhất) và bảo toàn
 * các mã lỗi đặc thù (`PAYOS_PAYOUT_NOT_CONFIGURED`, `CLOUDINARY_NOT_CONFIGURED`).
 */

import type { PayloadAction } from '@reduxjs/toolkit';
import { createAction, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { adminBillingService } from '@/features/admin-billing/services/adminBillingService';
import type { AdminBillingState } from '@/features/admin-billing/types/adminBillingState.types';
import type {
  AdminDeleteConfirmTarget,
  AdminDeletionFeedbackDto,
  AdminPaginationMetaDto,
  AdminVersionConflictNoticeDto,
} from '@/features/admin-billing/types/adminCommon.types';
import type {
  AdminCreateLuckySpinWheelInput,
  AdminCreateRewardVideoInput,
  AdminCreateVoucherInput,
  AdminDeleteLuckySpinWheelResponseDto,
  AdminImportVoucherCodesInput,
  AdminImportVoucherCodesResponseDto,
  AdminLuckySpinConfigDto,
  AdminLuckySpinRewardItemDto,
  AdminLuckySpinStatisticsDto,
  AdminLuckySpinWheelDto,
  AdminLuckySpinWheelsOverviewDto,
  AdminPublishLuckySpinInput,
  AdminRewardVideosQueryParams,
  AdminRewardVideosResponseDto,
  AdminUpdateLuckySpinConfigInput,
  AdminUpdateRewardVideoInput,
  AdminUpdateVideoRewardSettingsInput,
  AdminUpdateVoucherInput,
  AdminUpsertLuckySpinRewardInput,
  AdminVideoRewardSettingsDto,
  AdminVoucherItemDto,
  AdminVoucherRedemptionsQueryParams,
  AdminVoucherRedemptionsResponseDto,
  AdminVouchersQueryParams,
  AdminVouchersResponseDto,
  CloudinaryUploadRewardThumbnailResponseDto,
  CloudinaryUploadRewardVideoResponseDto,
  RewardVideoItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import type {
  AdminBankItemDto,
  AdminBankListQueryParams,
  AdminBulkBanksInput,
  AdminBulkBanksResponseDto,
  AdminCreateBankInput,
  AdminDeactivateLegacyPlanInput,
  AdminPaymentListItemDto,
  AdminPaymentsQueryParams,
  AdminPaymentsResponseDto,
  AdminSubscriptionPlanItemDto,
  AdminSubscriptionPlanQueryParams,
  AdminUpdateBankInput,
  AdminUpdateSubscriptionPlanInput,
} from '@/features/admin-billing/types/adminM09.types';
import type {
  AdminApproveWithdrawalInput,
  AdminCoinConversionRuleItemDto,
  AdminCoinConversionRulesResponseDto,
  AdminCoinSettingsResponseDto,
  AdminCoinSettingsVersionItemDto,
  AdminConfirmManualTransferInput,
  AdminCreateCoinConversionRuleInput,
  AdminManualTransferInfoDto,
  AdminReferralsQueryParams,
  AdminReferralsResponseDto,
  AdminRejectWithdrawalInput,
  AdminUpdateCoinSettingsInput,
  AdminUpdateWithdrawalSettingsInput,
  AdminUserWalletsQueryParams,
  AdminUserWalletsResponseDto,
  AdminWalletLedgerQueryParams,
  AdminWalletLedgerResponseDto,
  AdminWithdrawalItemDto,
  AdminWithdrawalSettingsDto,
  AdminWithdrawalSettingsResponseDto,
  AdminWithdrawalsQueryParams,
  AdminWithdrawalsResponseDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import { localizeAdminLuckySpinError } from '@/features/admin-billing/utils/luckySpinErrorMessages';
import { localizeAdminRewardVideoError } from '@/features/admin-billing/utils/rewardVideoErrorMessages';
import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';
import { extractBillingError } from '@/features/billing/utils/billingHttp';

type AdminSliceThunkConfig = {
  state: { adminBilling: AdminBillingState };
  rejectValue: BillingApiErrorInfo;
};

/**
 * Creates a default pagination metadata object.
 *
 * @param limit - Default page limit.
 * @returns Initialized `AdminPaginationMetaDto`.
 */
const createDefaultMeta = (limit = 20): AdminPaginationMetaDto => ({
  page: 1,
  limit,
  total: 0,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
});

/**
 * Detects whether an API failure represents an optimistic-locking version conflict (`409` or `*_VERSION_CONFLICT`).
 *
 * @param errorInfo - Normalized Billing API error details.
 * @returns `true` when the error is a version conflict.
 */
export const isAdminVersionConflictError = (errorInfo: BillingApiErrorInfo): boolean =>
  errorInfo.status === 409 || errorInfo.errorCode.toUpperCase().includes('VERSION_CONFLICT');

/**
 * Merges a create/update voucher mutation response with any submitted/previously loaded `singleCode` and `poolCodes`.
 *
 * @param prev - Previous cached voucher item or detail, if any.
 * @param next - Updated voucher item returned by `POST / PATCH /admin/vouchers`.
 * @param rawSubmittedSingleCode - Optional `singleCode` submitted in the mutation form.
 * @returns Merged `AdminVoucherItemDto` preserving plain code visibility.
 */
const mergeMutatedVoucherItem = (
  prev: AdminVoucherItemDto | null,
  next: AdminVoucherItemDto,
  rawSubmittedSingleCode?: string | null,
): AdminVoucherItemDto => {
  const submitted =
    typeof rawSubmittedSingleCode === 'string' && rawSubmittedSingleCode.trim().length > 0
      ? rawSubmittedSingleCode.trim().toUpperCase()
      : null;
  const resolvedSingleCode =
    next.codeMode === 'SINGLE_CODE'
      ? (next.singleCode ?? submitted ?? prev?.singleCode ?? null)
      : null;

  return {
    ...next,
    singleCode: resolvedSingleCode,
    poolCodes: next.poolCodes.length > 0 ? next.poolCodes : (prev?.poolCodes ?? []),
  };
};

/**
 * Creates the clean initial state for `adminBillingSlice`.
 *
 * @returns Fresh `AdminBillingState`.
 */
export const createInitialAdminBillingState = (): AdminBillingState => ({
  forbiddenAccess: false,
  deleteConfirmModal: {
    target: null,
    status: 'idle',
    error: null,
  },
  lastDeletionFeedback: null,
  versionConflictNotice: null,

  banks: {
    items: [],
    status: 'idle',
    error: null,
    mutationStatus: 'idle',
    mutationError: null,
    lastBulkUpsertedCount: null,
  },

  plans: {
    items: [],
    status: 'idle',
    error: null,
    mutationStatus: 'idle',
    mutationError: null,
  },

  payments: {
    items: [],
    meta: createDefaultMeta(20),
    status: 'idle',
    error: null,
    selectedDetail: null,
    detailStatus: 'idle',
    detailError: null,
  },

  rewardVideos: {
    items: [],
    meta: createDefaultMeta(20),
    status: 'idle',
    error: null,
    uploadStatus: 'idle',
    uploadError: null,
    uploadErrorCode: null,
    lastUploadResult: null,
    thumbnailUploadStatus: 'idle',
    thumbnailUploadError: null,
    thumbnailUploadErrorCode: null,
    lastThumbnailUploadResult: null,
    mutationStatus: 'idle',
    mutationError: null,
    settings: null,
    settingsStatus: 'idle',
    settingsMutationStatus: 'idle',
    settingsError: null,
  },

  luckySpin: {
    config: null,
    configStatus: 'idle',
    configError: null,
    rewards: [],
    rewardsStatus: 'idle',
    rewardsError: null,
    statistics: null,
    statisticsStatus: 'idle',
    mutationStatus: 'idle',
    mutationError: null,
    publishStatus: 'idle',
    publishError: null,
    wheels: null,
    wheelMutationStatus: 'idle',
    wheelMutationError: null,
  },

  vouchers: {
    items: [],
    meta: createDefaultMeta(20),
    status: 'idle',
    error: null,
    selectedDetail: null,
    detailStatus: 'idle',
    mutationStatus: 'idle',
    mutationError: null,
    lastImportedCount: null,
    redemptions: [],
    redemptionsMeta: createDefaultMeta(20),
    redemptionsStatus: 'idle',
    redemptionsError: null,
  },

  conversionAndWithdrawalSettings: {
    activeRule: null,
    ruleLatestVersion: 0,
    ruleHistory: [],
    rulesStatus: 'idle',
    rulesError: null,
    ruleMutationStatus: 'idle',
    ruleMutationError: null,

    activeSettings: null,
    settingsLatestVersion: 0,
    settingsHistory: [],
    settingsStatus: 'idle',
    settingsError: null,
    settingsMutationStatus: 'idle',
    settingsMutationError: null,
  },

  withdrawals: {
    items: [],
    meta: createDefaultMeta(20),
    status: 'idle',
    error: null,
    selectedDetail: null,
    detailStatus: 'idle',
    detailError: null,
    manualTransferInfo: null,
    manualTransferInfoStatus: 'idle',
    manualTransferInfoError: null,
    reviewStatus: 'idle',
    reviewError: null,
    reviewErrorCode: null,
    lastReviewedOrder: null,
  },

  walletsAndLedger: {
    wallets: [],
    walletsMeta: createDefaultMeta(20),
    walletsStatus: 'idle',
    walletsError: null,
    ledger: [],
    ledgerMeta: createDefaultMeta(20),
    ledgerStatus: 'idle',
    ledgerError: null,
  },

  referrals: {
    summary: {
      totalRecords: 0,
      rewardedCount: 0,
      pendingEligibilityCount: 0,
      policyBlockedCount: 0,
      totalReferrerCoinsRewarded: 0,
      totalRefereeCoinsRewarded: 0,
    },
    items: [],
    meta: createDefaultMeta(20),
    status: 'idle',
    error: null,
  },

  coinSettings: {
    latestVersion: 0,
    activeSettings: null,
    scheduledSettings: [],
    history: [],
    status: 'idle',
    error: null,
    mutationStatus: 'idle',
    mutationError: null,
  },
});

/**
 * Records an optimistic-locking `409` version conflict banner before reloading fresh data.
 */
const recordAdminVersionConflict = createAction<AdminVersionConflictNoticeDto>(
  'adminBilling/recordAdminVersionConflict',
);

// =============================================================================
// MỤC 1 — Banks Thunks
// =============================================================================

/**
 * Fetches Admin supported banks (`GET /admin/banks`).
 */
export const fetchAdminBanks = createAsyncThunk<
  AdminBankItemDto[],
  AdminBankListQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminBanks', async (query, thunkApi) => {
  try {
    return await adminBillingService.getBanks(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách ngân hàng hỗ trợ'),
    );
  }
});

/**
 * Creates a single bank (`POST /admin/banks`).
 */
export const createAdminBank = createAsyncThunk<
  AdminBankItemDto,
  AdminCreateBankInput,
  AdminSliceThunkConfig
>('adminBilling/createAdminBank', async (input, thunkApi) => {
  try {
    return await adminBillingService.createBank(input);
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể thêm ngân hàng mới'));
  }
});

/**
 * Bulk creates or updates banks (`POST /admin/banks/bulk`).
 */
export const bulkUpsertAdminBanks = createAsyncThunk<
  AdminBulkBanksResponseDto,
  AdminBulkBanksInput,
  AdminSliceThunkConfig
>('adminBilling/bulkUpsertAdminBanks', async (input, thunkApi) => {
  try {
    const result = await adminBillingService.bulkUpsertBanks(input);
    void thunkApi.dispatch(fetchAdminBanks());
    return result;
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể nhập hàng loạt ngân hàng'),
    );
  }
});

/**
 * Updates a bank with `expectedVersion` (`PATCH /admin/banks/:id`), auto-reloading on `409`.
 */
export const updateAdminBank = createAsyncThunk<
  AdminBankItemDto,
  AdminUpdateBankInput,
  AdminSliceThunkConfig
>('adminBilling/updateAdminBank', async (input, thunkApi) => {
  try {
    return await adminBillingService.updateBank(input);
  } catch (error) {
    const err = extractBillingError(error, 'Không thể cập nhật thông tin ngân hàng');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'banks',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminBanks());
    }
    return thunkApi.rejectWithValue(err);
  }
});

// =============================================================================
// MỤC 2 — Subscription Plans Thunks
// =============================================================================

/**
 * Fetches subscription plans (`GET /admin/subscription-plans`).
 */
export const fetchAdminSubscriptionPlans = createAsyncThunk<
  AdminSubscriptionPlanItemDto[],
  AdminSubscriptionPlanQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminSubscriptionPlans', async (query, thunkApi) => {
  try {
    return await adminBillingService.getSubscriptionPlans(query);
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể tải danh sách gói cước'));
  }
});

/**
 * Updates an existing `FREE` or `PRO` subscription plan (`PATCH /admin/subscription-plans/:id`), auto-reloading on `409`.
 */
export const updateAdminProPlan = createAsyncThunk<
  AdminSubscriptionPlanItemDto,
  AdminUpdateSubscriptionPlanInput,
  AdminSliceThunkConfig
>('adminBilling/updateAdminProPlan', async (input, thunkApi) => {
  try {
    return await adminBillingService.updateSubscriptionPlan(input);
  } catch (error) {
    const err = extractBillingError(error, 'Không thể cập nhật gói đăng ký');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'plans',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminSubscriptionPlans({ includeInactive: true }));
    }
    return thunkApi.rejectWithValue(err);
  }
});

/**
 * Deactivates a legacy `PLUS_MONTHLY` plan (`PATCH /admin/subscription-plans/:id`).
 */
const deactivateAdminLegacyPlan = createAsyncThunk<
  AdminSubscriptionPlanItemDto,
  AdminDeactivateLegacyPlanInput,
  AdminSliceThunkConfig
>('adminBilling/deactivateAdminLegacyPlan', async (input, thunkApi) => {
  try {
    return await adminBillingService.deactivateLegacyPlan(input);
  } catch (error) {
    const err = extractBillingError(error, 'Không thể tắt gói lịch sử');
    if (isAdminVersionConflictError(err)) {
      void thunkApi.dispatch(fetchAdminSubscriptionPlans({ includeInactive: true }));
    }
    return thunkApi.rejectWithValue(err);
  }
});

// =============================================================================
// MỤC 3 — Payments Read-Only Thunks
// =============================================================================

/**
 * Fetches read-only subscription payments (`GET /admin/payments`).
 */
export const fetchAdminPayments = createAsyncThunk<
  AdminPaymentsResponseDto,
  AdminPaymentsQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminPayments', async (query, thunkApi) => {
  try {
    return await adminBillingService.getPayments(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách giao dịch thanh toán'),
    );
  }
});

/**
 * Fetches reconciliation details for a single payment (`GET /admin/payments/:paymentId`).
 */
export const fetchAdminPaymentDetail = createAsyncThunk<
  AdminPaymentListItemDto,
  string,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminPaymentDetail', async (paymentId, thunkApi) => {
  try {
    return await adminBillingService.getPaymentDetail(paymentId);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải chi tiết đối soát giao dịch'),
    );
  }
});

// =============================================================================
// MỤC 4 — Reward Videos & Video Settings Thunks
// =============================================================================

/**
 * Uploads a vertical video file to Cloudinary (`POST /admin/reward-videos/upload`).
 */
export const uploadAdminRewardVideo = createAsyncThunk<
  CloudinaryUploadRewardVideoResponseDto,
  File,
  AdminSliceThunkConfig
>('adminBilling/uploadAdminRewardVideo', async (file, thunkApi) => {
  try {
    return await adminBillingService.uploadRewardVideoFile(file);
  } catch (error) {
    return thunkApi.rejectWithValue(
      localizeAdminRewardVideoError(
        extractBillingError(error, 'Không thể tải tệp video lên hệ thống'),
      ),
    );
  }
});

/**
 * Uploads a custom thumbnail image (`POST /admin/reward-videos/upload-thumbnail`).
 */
export const uploadAdminRewardThumbnail = createAsyncThunk<
  CloudinaryUploadRewardThumbnailResponseDto,
  File,
  AdminSliceThunkConfig
>('adminBilling/uploadAdminRewardThumbnail', async (file, thunkApi) => {
  try {
    return await adminBillingService.uploadRewardThumbnailFile(file);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải ảnh bìa lên hệ thống'),
    );
  }
});

/**
 * Fetches reward videos (`GET /admin/reward-videos`).
 */
export const fetchAdminRewardVideos = createAsyncThunk<
  AdminRewardVideosResponseDto,
  AdminRewardVideosQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminRewardVideos', async (query, thunkApi) => {
  try {
    return await adminBillingService.getRewardVideos(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách video nhận xu'),
    );
  }
});

/**
 * Creates a reward video metadata record (`POST /admin/reward-videos`).
 */
export const createAdminRewardVideo = createAsyncThunk<
  RewardVideoItemDto,
  AdminCreateRewardVideoInput,
  AdminSliceThunkConfig
>('adminBilling/createAdminRewardVideo', async (input, thunkApi) => {
  try {
    return await adminBillingService.createRewardVideo(input);
  } catch (error) {
    return thunkApi.rejectWithValue(
      localizeAdminRewardVideoError(extractBillingError(error, 'Không thể lưu video nhận xu mới')),
    );
  }
});

/**
 * Updates a reward video (`PATCH /admin/reward-videos/:videoId`), auto-reloading on `409`.
 */
export const updateAdminRewardVideo = createAsyncThunk<
  RewardVideoItemDto,
  AdminUpdateRewardVideoInput,
  AdminSliceThunkConfig
>('adminBilling/updateAdminRewardVideo', async (input, thunkApi) => {
  try {
    return await adminBillingService.updateRewardVideo(input);
  } catch (error) {
    const err = localizeAdminRewardVideoError(
      extractBillingError(error, 'Không thể cập nhật video nhận xu'),
    );
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'rewardVideos',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminRewardVideos());
    }
    return thunkApi.rejectWithValue(err);
  }
});

/**
 * Fetches global reward video settings (`GET /admin/video-reward-settings`).
 */
export const fetchAdminVideoRewardSettings = createAsyncThunk<
  AdminVideoRewardSettingsDto,
  undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminVideoRewardSettings', async (_arg, thunkApi) => {
  try {
    return await adminBillingService.getVideoRewardSettings();
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải cấu hình chung xem video'),
    );
  }
});

/**
 * Updates global reward video settings (`PUT /admin/video-reward-settings`).
 */
export const updateAdminVideoRewardSettings = createAsyncThunk<
  AdminVideoRewardSettingsDto,
  AdminUpdateVideoRewardSettingsInput,
  AdminSliceThunkConfig
>('adminBilling/updateAdminVideoRewardSettings', async (input, thunkApi) => {
  try {
    return await adminBillingService.updateVideoRewardSettings(input);
  } catch (error) {
    const err = extractBillingError(error, 'Không thể cập nhật cấu hình xem video');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'videoRewardSettings',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminVideoRewardSettings());
    }
    return thunkApi.rejectWithValue(err);
  }
});

// =============================================================================
// MỤC 5 — Lucky Spin Thunks
// =============================================================================

/**
 * Fetches Lucky Spin wheel config (with multi-wheel overview), DRAFT rewards, and statistics in parallel.
 */
export const fetchAdminLuckySpinAll = createAsyncThunk<
  {
    config: AdminLuckySpinConfigDto;
    wheels: AdminLuckySpinWheelsOverviewDto;
    rewards: AdminLuckySpinRewardItemDto[];
    statistics: AdminLuckySpinStatisticsDto;
  },
  undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminLuckySpinAll', async (_arg, thunkApi) => {
  try {
    const [overview, rewards, statistics] = await Promise.all([
      adminBillingService.getLuckySpinConfigOverview(),
      adminBillingService.getLuckySpinRewards(),
      adminBillingService.getLuckySpinStatistics(),
    ]);
    return { config: overview.config, wheels: overview.wheels, rewards, statistics };
  } catch (error) {
    return thunkApi.rejectWithValue(
      localizeAdminLuckySpinError(
        extractBillingError(error, 'Không thể tải cấu hình và các ô quà vòng quay may mắn'),
      ),
    );
  }
});

/**
 * Updates Lucky Spin wheel config (`PUT /admin/lucky-spin/config`).
 */
export const updateAdminLuckySpinConfig = createAsyncThunk<
  AdminLuckySpinConfigDto,
  AdminUpdateLuckySpinConfigInput,
  AdminSliceThunkConfig
>('adminBilling/updateAdminLuckySpinConfig', async (input, thunkApi) => {
  try {
    const updated = await adminBillingService.updateLuckySpinConfig(input);
    void thunkApi.dispatch(fetchAdminLuckySpinAll());
    return updated;
  } catch (error) {
    const err = localizeAdminLuckySpinError(
      extractBillingError(error, 'Không thể cập nhật cấu hình vòng quay'),
    );
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'luckySpin',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminLuckySpinAll());
    }
    return thunkApi.rejectWithValue(err);
  }
});

/**
 * Adds a DRAFT reward slot (`POST /admin/lucky-spin/rewards`).
 */
export const createAdminLuckySpinReward = createAsyncThunk<
  AdminLuckySpinRewardItemDto,
  AdminUpsertLuckySpinRewardInput,
  AdminSliceThunkConfig
>('adminBilling/createAdminLuckySpinReward', async (input, thunkApi) => {
  try {
    const created = await adminBillingService.createLuckySpinReward(input);
    void thunkApi.dispatch(fetchAdminLuckySpinAll());
    return created;
  } catch (error) {
    return thunkApi.rejectWithValue(
      localizeAdminLuckySpinError(extractBillingError(error, 'Không thể thêm ô quà vòng quay')),
    );
  }
});

/**
 * Updates a DRAFT reward slot (`PATCH /admin/lucky-spin/rewards/:id`).
 */
export const updateAdminLuckySpinReward = createAsyncThunk<
  AdminLuckySpinRewardItemDto,
  AdminUpsertLuckySpinRewardInput & { id: number },
  AdminSliceThunkConfig
>('adminBilling/updateAdminLuckySpinReward', async (input, thunkApi) => {
  try {
    const updated = await adminBillingService.updateLuckySpinReward(input);
    void thunkApi.dispatch(fetchAdminLuckySpinAll());
    return updated;
  } catch (error) {
    const err = localizeAdminLuckySpinError(
      extractBillingError(error, 'Không thể cập nhật ô quà vòng quay'),
    );
    if (isAdminVersionConflictError(err)) {
      void thunkApi.dispatch(fetchAdminLuckySpinAll());
    }
    return thunkApi.rejectWithValue(err);
  }
});

/**
 * Publishes a DRAFT Lucky Spin wheel (`POST /admin/lucky-spin/publish`).
 */
export const publishAdminLuckySpin = createAsyncThunk<
  AdminLuckySpinConfigDto,
  AdminPublishLuckySpinInput,
  AdminSliceThunkConfig
>('adminBilling/publishAdminLuckySpin', async (input, thunkApi) => {
  try {
    const published = await adminBillingService.publishLuckySpin(input);
    void thunkApi.dispatch(fetchAdminLuckySpinAll());
    return published;
  } catch (error) {
    return thunkApi.rejectWithValue(
      localizeAdminLuckySpinError(
        extractBillingError(error, 'Không thể xuất bản cấu hình vòng quay'),
      ),
    );
  }
});

/**
 * Creates a whole new DRAFT wheel with all reward slots (`POST /admin/lucky-spin/wheels`).
 */
export const createAdminLuckySpinWheel = createAsyncThunk<
  AdminLuckySpinWheelDto,
  AdminCreateLuckySpinWheelInput,
  AdminSliceThunkConfig
>('adminBilling/createAdminLuckySpinWheel', async (input, thunkApi) => {
  try {
    const created = await adminBillingService.createLuckySpinWheel(input);
    void thunkApi.dispatch(fetchAdminLuckySpinAll());
    return created;
  } catch (error) {
    return thunkApi.rejectWithValue(
      localizeAdminLuckySpinError(extractBillingError(error, 'Không thể tạo vòng quay mới')),
    );
  }
});

/**
 * Deletes a DRAFT wheel and its slots (`DELETE /admin/lucky-spin/wheels/:configVersion`).
 */
export const deleteAdminLuckySpinWheel = createAsyncThunk<
  AdminDeleteLuckySpinWheelResponseDto,
  number,
  AdminSliceThunkConfig
>('adminBilling/deleteAdminLuckySpinWheel', async (configVersion, thunkApi) => {
  try {
    const deleted = await adminBillingService.deleteLuckySpinWheel(configVersion);
    void thunkApi.dispatch(fetchAdminLuckySpinAll());
    return deleted;
  } catch (error) {
    return thunkApi.rejectWithValue(
      localizeAdminLuckySpinError(extractBillingError(error, 'Không thể xóa vòng quay')),
    );
  }
});

// =============================================================================
// MỤC 6 — Vouchers & Redemptions Thunks
// =============================================================================

/**
 * Fetches voucher campaigns (`GET /admin/vouchers`).
 */
export const fetchAdminVouchers = createAsyncThunk<
  AdminVouchersResponseDto,
  AdminVouchersQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminVouchers', async (query, thunkApi) => {
  try {
    return await adminBillingService.getVouchers(query);
  } catch (error) {
    return thunkApi.rejectWithValue(extractBillingError(error, 'Không thể tải danh sách voucher'));
  }
});

/**
 * Fetches voucher details & code pool metrics (`GET /admin/vouchers/:id`).
 */
export const fetchAdminVoucherDetail = createAsyncThunk<
  AdminVoucherItemDto,
  string,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminVoucherDetail', async (voucherId, thunkApi) => {
  try {
    return await adminBillingService.getVoucherDetail(voucherId);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải chi tiết tồn kho mã voucher'),
    );
  }
});

/**
 * Creates a voucher campaign (`POST /admin/vouchers`).
 */
export const createAdminVoucher = createAsyncThunk<
  AdminVoucherItemDto,
  AdminCreateVoucherInput,
  AdminSliceThunkConfig
>('adminBilling/createAdminVoucher', async (input, thunkApi) => {
  try {
    return await adminBillingService.createVoucher(input);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tạo chương trình voucher'),
    );
  }
});

/**
 * Updates a voucher campaign (`PATCH /admin/vouchers/:id`).
 */
export const updateAdminVoucher = createAsyncThunk<
  AdminVoucherItemDto,
  AdminUpdateVoucherInput,
  AdminSliceThunkConfig
>('adminBilling/updateAdminVoucher', async (input, thunkApi) => {
  try {
    return await adminBillingService.updateVoucher(input);
  } catch (error) {
    const err = extractBillingError(error, 'Không thể cập nhật chương trình voucher');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'vouchers',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminVouchers());
    }
    return thunkApi.rejectWithValue(err);
  }
});

/**
 * Bulk imports voucher codes (`POST /admin/vouchers/:id/codes/import`).
 */
export const importAdminVoucherCodes = createAsyncThunk<
  AdminImportVoucherCodesResponseDto,
  AdminImportVoucherCodesInput,
  AdminSliceThunkConfig
>('adminBilling/importAdminVoucherCodes', async (input, thunkApi) => {
  try {
    const res = await adminBillingService.importVoucherCodes(input);
    void thunkApi.dispatch(fetchAdminVouchers());
    return res;
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể nhập hàng loạt mã voucher'),
    );
  }
});

/**
 * Fetches voucher redemption audit records (`GET /admin/voucher-redemptions`).
 */
export const fetchAdminVoucherRedemptions = createAsyncThunk<
  AdminVoucherRedemptionsResponseDto,
  AdminVoucherRedemptionsQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminVoucherRedemptions', async (query, thunkApi) => {
  try {
    return await adminBillingService.getVoucherRedemptions(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải lịch sử đổi và sử dụng voucher'),
    );
  }
});

// =============================================================================
// MỤC 7 — Coin Conversion Rules & Withdrawal Settings Thunks
// =============================================================================

/**
 * Fetches active Coin → VND conversion rule and history (`GET /admin/coin-conversion-rules`).
 */
export const fetchAdminCoinConversionRules = createAsyncThunk<
  AdminCoinConversionRulesResponseDto,
  undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminCoinConversionRules', async (_arg, thunkApi) => {
  try {
    return await adminBillingService.getCoinConversionRules();
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải cấu hình tỉ lệ quy đổi xu sang VND'),
    );
  }
});

/**
 * Creates a new Coin → VND conversion rule (`POST /admin/coin-conversion-rules`), auto-reloading on `409`.
 */
export const createAdminCoinConversionRule = createAsyncThunk<
  AdminCoinConversionRuleItemDto,
  AdminCreateCoinConversionRuleInput,
  AdminSliceThunkConfig
>('adminBilling/createAdminCoinConversionRule', async (input, thunkApi) => {
  try {
    const created = await adminBillingService.createCoinConversionRule(input);
    void thunkApi.dispatch(fetchAdminCoinConversionRules());
    return created;
  } catch (error) {
    const err = extractBillingError(error, 'Không thể lưu quy tắc quy đổi xu mới');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'coinConversionRules',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminCoinConversionRules());
    }
    return thunkApi.rejectWithValue(err);
  }
});

/**
 * Fetches withdrawal settings (`GET /admin/withdrawal-settings`).
 */
export const fetchAdminWithdrawalSettings = createAsyncThunk<
  AdminWithdrawalSettingsResponseDto,
  undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminWithdrawalSettings', async (_arg, thunkApi) => {
  try {
    return await adminBillingService.getWithdrawalSettings();
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải cấu hình hạn mức rút tiền'),
    );
  }
});

/**
 * Updates withdrawal settings (`PUT /admin/withdrawal-settings`), auto-reloading on `409`.
 */
export const updateAdminWithdrawalSettings = createAsyncThunk<
  AdminWithdrawalSettingsDto,
  AdminUpdateWithdrawalSettingsInput,
  AdminSliceThunkConfig
>('adminBilling/updateAdminWithdrawalSettings', async (input, thunkApi) => {
  try {
    const updated = await adminBillingService.updateWithdrawalSettings(input);
    void thunkApi.dispatch(fetchAdminWithdrawalSettings());
    return updated;
  } catch (error) {
    const err = extractBillingError(error, 'Không thể cập nhật hạn mức rút tiền');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'withdrawalSettings',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminWithdrawalSettings());
    }
    return thunkApi.rejectWithValue(err);
  }
});

// =============================================================================
// MỤC 8 — Withdrawals Review Thunks
// =============================================================================

/**
 * Fetches Admin withdrawal review queue (`GET /admin/withdrawals`).
 */
export const fetchAdminWithdrawals = createAsyncThunk<
  AdminWithdrawalsResponseDto,
  AdminWithdrawalsQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminWithdrawals', async (query, thunkApi) => {
  try {
    return await adminBillingService.getWithdrawals(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách yêu cầu rút tiền'),
    );
  }
});

/**
 * Fetches details & timeline for a withdrawal order (`GET /admin/withdrawals/:id`).
 */
export const fetchAdminWithdrawalDetail = createAsyncThunk<
  AdminWithdrawalItemDto,
  string,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminWithdrawalDetail', async (withdrawalId, thunkApi) => {
  try {
    return await adminBillingService.getWithdrawalDetail(withdrawalId);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải chi tiết đơn rút tiền'),
    );
  }
});

/**
 * Approves a `PENDING` withdrawal (`POST /admin/withdrawals/:id/approve`) and triggers automatic payOS Payout.
 */
export const approveAdminWithdrawal = createAsyncThunk<
  AdminWithdrawalItemDto,
  AdminApproveWithdrawalInput,
  AdminSliceThunkConfig
>('adminBilling/approveAdminWithdrawal', async (input, thunkApi) => {
  try {
    return await adminBillingService.approveWithdrawal(input);
  } catch (error) {
    const err = extractBillingError(error, 'Không thể duyệt chi trả yêu cầu rút tiền');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'withdrawals',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminWithdrawals());
    }
    return thunkApi.rejectWithValue(err);
  }
});

/**
 * Rejects a `PENDING` withdrawal and unlocks reserved coins (`POST /admin/withdrawals/:id/reject`).
 */
export const rejectAdminWithdrawal = createAsyncThunk<
  AdminWithdrawalItemDto,
  AdminRejectWithdrawalInput,
  AdminSliceThunkConfig
>('adminBilling/rejectAdminWithdrawal', async (input, thunkApi) => {
  try {
    return await adminBillingService.rejectWithdrawal(input);
  } catch (error) {
    const err = extractBillingError(error, 'Không thể từ chối yêu cầu rút tiền');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'withdrawals',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminWithdrawals());
    }
    return thunkApi.rejectWithValue(err);
  }
});

/**
 * Fetches decrypted beneficiary bank info and exact-amount VietQR URL for manual bank transfer
 * (`GET /admin/withdrawals/:id/manual-transfer-info`).
 */
export const fetchAdminWithdrawalManualTransferInfo = createAsyncThunk<
  AdminManualTransferInfoDto,
  string,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminWithdrawalManualTransferInfo', async (withdrawalId, thunkApi) => {
  try {
    return await adminBillingService.getWithdrawalManualTransferInfo(withdrawalId);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải thông tin chuyển tiền thủ công và mã VietQR'),
    );
  }
});

/**
 * Confirms manual bank transfer completion with a mandatory bill/receipt image upload
 * (`POST /admin/withdrawals/:id/manual-transfer/confirm`).
 */
export const confirmAdminManualWithdrawalTransfer = createAsyncThunk<
  AdminWithdrawalItemDto,
  AdminConfirmManualTransferInput,
  AdminSliceThunkConfig
>('adminBilling/confirmAdminManualWithdrawalTransfer', async (input, thunkApi) => {
  try {
    return await adminBillingService.confirmManualWithdrawalTransfer(input);
  } catch (error) {
    const err = extractBillingError(error, 'Không thể xác nhận đã chuyển tiền thủ công');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'withdrawals',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminWithdrawals());
    }
    return thunkApi.rejectWithValue(err);
  }
});

// =============================================================================
// MỤC 9 — Wallets & Ledger Thunks
// =============================================================================

/**
 * Fetches user wallets (`GET /admin/wallets`).
 */
export const fetchAdminUserWallets = createAsyncThunk<
  AdminUserWalletsResponseDto,
  AdminUserWalletsQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminUserWallets', async (query, thunkApi) => {
  try {
    return await adminBillingService.getUserWallets(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách ví xu người dùng'),
    );
  }
});

/**
 * Fetches immutable coin ledger entries (`GET /admin/wallet/ledger`).
 */
export const fetchAdminWalletLedger = createAsyncThunk<
  AdminWalletLedgerResponseDto,
  AdminWalletLedgerQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminWalletLedger', async (query, thunkApi) => {
  try {
    return await adminBillingService.getWalletLedger(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải sổ cái biến động xu'),
    );
  }
});

// =============================================================================
// MỤC 10 — Referrals Thunk
// =============================================================================

/**
 * Fetches referral records and summary KPIs (`GET /admin/referrals`).
 */
export const fetchAdminReferrals = createAsyncThunk<
  AdminReferralsResponseDto,
  AdminReferralsQueryParams | undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminReferrals', async (query, thunkApi) => {
  try {
    return await adminBillingService.getReferrals(query);
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải danh sách giới thiệu bạn bè'),
    );
  }
});

// =============================================================================
// MỤC 11 — Coin Settings Thunks
// =============================================================================

/**
 * Fetches referral & daily check-in coin settings (`GET /admin/coin-settings`).
 */
export const fetchAdminCoinSettings = createAsyncThunk<
  AdminCoinSettingsResponseDto,
  undefined,
  AdminSliceThunkConfig
>('adminBilling/fetchAdminCoinSettings', async (_arg, thunkApi) => {
  try {
    return await adminBillingService.getCoinSettings();
  } catch (error) {
    return thunkApi.rejectWithValue(
      extractBillingError(error, 'Không thể tải cấu hình thưởng xu mời bạn'),
    );
  }
});

/**
 * Updates referral & coin settings (`PUT /admin/coin-settings`), auto-reloading on `409`.
 */
export const updateAdminCoinSettings = createAsyncThunk<
  AdminCoinSettingsVersionItemDto,
  AdminUpdateCoinSettingsInput,
  AdminSliceThunkConfig
>('adminBilling/updateAdminCoinSettings', async (input, thunkApi) => {
  try {
    const updated = await adminBillingService.updateCoinSettings(input);
    void thunkApi.dispatch(fetchAdminCoinSettings());
    return updated;
  } catch (error) {
    const err = extractBillingError(error, 'Không thể cập nhật cấu hình thưởng xu');
    if (isAdminVersionConflictError(err)) {
      thunkApi.dispatch(
        recordAdminVersionConflict({
          moduleKey: 'coinSettings',
          errorCode: err.errorCode,
          message: err.message,
        }),
      );
      void thunkApi.dispatch(fetchAdminCoinSettings());
    }
    return thunkApi.rejectWithValue(err);
  }
});

// =============================================================================
// CENTRALIZED DELETE CONFIRMATION THUNK
// =============================================================================

type ExecutedAdminDeletionPayload =
  | {
      target: Extract<AdminDeleteConfirmTarget, { kind: 'BANK' }>;
      feedback: AdminDeletionFeedbackDto;
    }
  | {
      target: Extract<AdminDeleteConfirmTarget, { kind: 'REWARD_VIDEO' }>;
      feedback: AdminDeletionFeedbackDto;
    }
  | {
      target: Extract<AdminDeleteConfirmTarget, { kind: 'LUCKY_SPIN_REWARD' }>;
      feedback: AdminDeletionFeedbackDto;
    }
  | {
      target: Extract<AdminDeleteConfirmTarget, { kind: 'VOUCHER' }>;
      feedback: AdminDeletionFeedbackDto;
    };

/**
 * Executes the confirmed `DELETE` request ONLY after Admin clicks Confirm inside `AdminDeleteConfirmModal`.
 */
export const confirmAdminDelete = createAsyncThunk<
  ExecutedAdminDeletionPayload | null,
  { reason?: string; permanent?: boolean } | undefined,
  AdminSliceThunkConfig
>('adminBilling/confirmAdminDelete', async (arg, thunkApi) => {
  const { target } = thunkApi.getState().adminBilling.deleteConfirmModal;
  if (!target) {
    return null;
  }

  const cleanReason = arg?.reason?.trim();
  const permanent = Boolean(arg?.permanent);

  try {
    if (target.kind === 'BANK') {
      const res = await adminBillingService.deleteBank({ id: target.id, reason: cleanReason });
      return {
        target,
        feedback: {
          entityKind: 'BANK',
          entityLabel: `${target.bankCode} - ${target.bankName} (BIN: ${target.bankBin})`,
          deletionMode: res.deletionMode,
          message: res.message,
        },
      };
    }

    if (target.kind === 'REWARD_VIDEO') {
      const res = await adminBillingService.deleteRewardVideo({
        videoId: target.videoId,
        reason: cleanReason,
      });
      return {
        target,
        feedback: {
          entityKind: 'REWARD_VIDEO',
          entityLabel: target.title,
          deletionMode: res.deletionMode,
          message: res.message,
        },
      };
    }

    if (target.kind === 'LUCKY_SPIN_REWARD') {
      const res = await adminBillingService.deleteLuckySpinReward({
        id: target.id,
        reason: cleanReason,
      });
      void thunkApi.dispatch(fetchAdminLuckySpinAll());
      return {
        target,
        feedback: {
          entityKind: 'LUCKY_SPIN_REWARD',
          entityLabel: target.name,
          deletionMode: res.deletionMode,
          message: res.message,
        },
      };
    }

    if (target.kind === 'VOUCHER') {
      const res = await adminBillingService.deleteVoucher({
        id: target.id,
        reason: cleanReason,
        permanent,
      });
      return {
        target,
        feedback: {
          entityKind: 'VOUCHER',
          entityLabel: `${target.codePrefix} - ${target.title}`,
          deletionMode: res.deletionMode,
          message: res.message,
        },
      };
    }

    return null;
  } catch (error) {
    const err = extractBillingError(error, 'Không thể thực hiện thao tác xóa bản ghi');
    return thunkApi.rejectWithValue(
      target.kind === 'LUCKY_SPIN_REWARD' ? localizeAdminLuckySpinError(err) : err,
    );
  }
});

const adminBillingSlice = createSlice({
  name: 'adminBilling',
  initialState: createInitialAdminBillingState(),
  reducers: {
    /**
     * Opens `AdminDeleteConfirmModal` for a specific deletion target without calling `DELETE`.
     *
     * @param state - Current Admin Billing state.
     * @param action - Target descriptor to confirm before deleting.
     */
    requestAdminDeleteConfirm: (state, action: PayloadAction<AdminDeleteConfirmTarget>) => {
      state.deleteConfirmModal = {
        target: action.payload,
        status: 'idle',
        error: null,
      };
    },

    /**
     * Closes `AdminDeleteConfirmModal` safely without deleting anything.
     *
     * @param state - Current Admin Billing state.
     */
    cancelAdminDeleteConfirm: (state) => {
      state.deleteConfirmModal = {
        target: null,
        status: 'idle',
        error: null,
      };
    },

    /**
     * Dismisses the post-deletion result banner.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminDeletionFeedback: (state) => {
      state.lastDeletionFeedback = null;
    },

    /**
     * Dismisses the version conflict notice banner.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminVersionConflictNotice: (state) => {
      state.versionConflictNotice = null;
    },

    /**
     * Dismisses the global RBAC 403 forbidden toast notice.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminForbiddenAccess: (state) => {
      state.forbiddenAccess = false;
    },

    /**
     * Clears the delete confirmation modal failure error message.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminDeleteError: (state) => {
      state.deleteConfirmModal.error = null;
    },

    /**
     * Dismisses the bulk banks upsert success feedback count.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminBanksBulkFeedback: (state) => {
      state.banks.lastBulkUpsertedCount = null;
    },

    /**
     * Dismisses the voucher code import success feedback count.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminVoucherImportFeedback: (state) => {
      state.vouchers.lastImportedCount = null;
    },

    /**
     * Dismisses the last reviewed withdrawal success/info feedback banner.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminLastReviewedWithdrawal: (state) => {
      state.withdrawals.lastReviewedOrder = null;
    },

    /**
     * Clears transient list-fetching errors across Admin Billing modules.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminListErrors: (state) => {
      state.banks.error = null;
      state.plans.error = null;
      state.payments.error = null;
      state.rewardVideos.error = null;
      state.luckySpin.configError = null;
      state.luckySpin.rewardsError = null;
      state.vouchers.error = null;
      state.vouchers.redemptionsError = null;
      state.conversionAndWithdrawalSettings.rulesError = null;
      state.conversionAndWithdrawalSettings.settingsError = null;
      state.withdrawals.error = null;
      state.walletsAndLedger.walletsError = null;
      state.walletsAndLedger.ledgerError = null;
      state.referrals.error = null;
      state.coinSettings.error = null;
    },

    /**
     * Clears transient mutation, upload, and review errors across Admin modules.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminModuleErrors: (state) => {
      state.banks.mutationError = null;
      state.plans.mutationError = null;
      state.rewardVideos.mutationError = null;
      state.rewardVideos.uploadError = null;
      state.rewardVideos.uploadErrorCode = null;
      state.rewardVideos.thumbnailUploadError = null;
      state.rewardVideos.thumbnailUploadErrorCode = null;
      state.rewardVideos.settingsError = null;
      state.luckySpin.mutationError = null;
      state.luckySpin.publishError = null;
      state.luckySpin.wheelMutationError = null;
      state.vouchers.mutationError = null;
      state.conversionAndWithdrawalSettings.ruleMutationError = null;
      state.conversionAndWithdrawalSettings.settingsMutationError = null;
      state.withdrawals.reviewError = null;
      state.withdrawals.reviewErrorCode = null;
      state.withdrawals.manualTransferInfoError = null;
      state.coinSettings.mutationError = null;
    },

    /**
     * Clears cached Cloudinary upload result when resetting the video form.
     *
     * @param state - Current Admin Billing state.
     */
    clearUploadedRewardVideo: (state) => {
      state.rewardVideos.uploadStatus = 'idle';
      state.rewardVideos.uploadError = null;
      state.rewardVideos.uploadErrorCode = null;
      state.rewardVideos.lastUploadResult = null;
      state.rewardVideos.thumbnailUploadStatus = 'idle';
      state.rewardVideos.thumbnailUploadError = null;
      state.rewardVideos.thumbnailUploadErrorCode = null;
      state.rewardVideos.lastThumbnailUploadResult = null;
    },

    /**
     * Closes the payment detail drawer/modal.
     *
     * @param state - Current Admin Billing state.
     */
    clearSelectedAdminPayment: (state) => {
      state.payments.selectedDetail = null;
      state.payments.detailStatus = 'idle';
      state.payments.detailError = null;
    },

    /**
     * Closes the voucher detail modal.
     *
     * @param state - Current Admin Billing state.
     */
    clearSelectedAdminVoucher: (state) => {
      state.vouchers.selectedDetail = null;
      state.vouchers.detailStatus = 'idle';
    },

    /**
     * Closes the withdrawal detail modal.
     *
     * @param state - Current Admin Billing state.
     */
    clearSelectedAdminWithdrawal: (state) => {
      state.withdrawals.selectedDetail = null;
      state.withdrawals.detailStatus = 'idle';
      state.withdrawals.detailError = null;
    },

    /**
     * Clears the manual transfer VietQR modal info and transient error state.
     *
     * @param state - Current Admin Billing state.
     */
    clearAdminManualTransferInfo: (state) => {
      state.withdrawals.manualTransferInfo = null;
      state.withdrawals.manualTransferInfoStatus = 'idle';
      state.withdrawals.manualTransferInfoError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Mục 1 — Banks
      .addCase(fetchAdminBanks.pending, (state) => {
        state.banks.status = 'loading';
        state.banks.error = null;
      })
      .addCase(fetchAdminBanks.fulfilled, (state, action) => {
        state.banks.status = 'succeeded';
        state.banks.items = action.payload;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminBanks.rejected, (state, action) => {
        state.banks.status = 'failed';
        state.banks.error = action.payload?.message ?? 'Không thể tải danh sách ngân hàng';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(createAdminBank.pending, (state) => {
        state.banks.mutationStatus = 'loading';
        state.banks.mutationError = null;
      })
      .addCase(createAdminBank.fulfilled, (state, action) => {
        state.banks.mutationStatus = 'succeeded';
        state.banks.items = [action.payload, ...state.banks.items];
      })
      .addCase(createAdminBank.rejected, (state, action) => {
        state.banks.mutationStatus = 'failed';
        state.banks.mutationError = action.payload?.message ?? 'Không thể thêm ngân hàng';
      })
      .addCase(bulkUpsertAdminBanks.pending, (state) => {
        state.banks.mutationStatus = 'loading';
        state.banks.mutationError = null;
        state.banks.lastBulkUpsertedCount = null;
      })
      .addCase(bulkUpsertAdminBanks.fulfilled, (state, action) => {
        state.banks.mutationStatus = 'succeeded';
        state.banks.lastBulkUpsertedCount = action.payload.upsertedCount;
      })
      .addCase(bulkUpsertAdminBanks.rejected, (state, action) => {
        state.banks.mutationStatus = 'failed';
        state.banks.mutationError = action.payload?.message ?? 'Không thể nhập hàng loạt ngân hàng';
      })
      .addCase(updateAdminBank.pending, (state) => {
        state.banks.mutationStatus = 'loading';
        state.banks.mutationError = null;
      })
      .addCase(updateAdminBank.fulfilled, (state, action) => {
        state.banks.mutationStatus = 'succeeded';
        state.banks.items = state.banks.items.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })
      .addCase(updateAdminBank.rejected, (state, action) => {
        state.banks.mutationStatus = 'failed';
        state.banks.mutationError = action.payload?.message ?? 'Không thể cập nhật ngân hàng';
      })

      // Mục 2 — Subscription Plans
      .addCase(fetchAdminSubscriptionPlans.pending, (state) => {
        state.plans.status = 'loading';
        state.plans.error = null;
      })
      .addCase(fetchAdminSubscriptionPlans.fulfilled, (state, action) => {
        state.plans.status = 'succeeded';
        state.plans.items = action.payload;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminSubscriptionPlans.rejected, (state, action) => {
        state.plans.status = 'failed';
        state.plans.error = action.payload?.message ?? 'Không thể tải danh sách gói cước';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(updateAdminProPlan.pending, (state) => {
        state.plans.mutationStatus = 'loading';
        state.plans.mutationError = null;
      })
      .addCase(updateAdminProPlan.fulfilled, (state, action) => {
        state.plans.mutationStatus = 'succeeded';
        state.plans.items = state.plans.items.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })
      .addCase(updateAdminProPlan.rejected, (state, action) => {
        state.plans.mutationStatus = 'failed';
        state.plans.mutationError = action.payload?.message ?? 'Không thể cập nhật gói Pro';
      })
      .addCase(deactivateAdminLegacyPlan.fulfilled, (state, action) => {
        state.plans.items = state.plans.items.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })

      // Mục 3 — Payments Read-Only
      .addCase(fetchAdminPayments.pending, (state) => {
        state.payments.status = 'loading';
        state.payments.error = null;
      })
      .addCase(fetchAdminPayments.fulfilled, (state, action) => {
        state.payments.status = 'succeeded';
        state.payments.items = action.payload.items;
        state.payments.meta = action.payload.meta;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminPayments.rejected, (state, action) => {
        state.payments.status = 'failed';
        state.payments.error = action.payload?.message ?? 'Không thể tải danh sách thanh toán';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(fetchAdminPaymentDetail.pending, (state) => {
        state.payments.detailStatus = 'loading';
        state.payments.detailError = null;
      })
      .addCase(fetchAdminPaymentDetail.fulfilled, (state, action) => {
        state.payments.detailStatus = 'succeeded';
        state.payments.selectedDetail = action.payload;
      })
      .addCase(fetchAdminPaymentDetail.rejected, (state, action) => {
        state.payments.detailStatus = 'failed';
        state.payments.detailError =
          action.payload?.message ?? 'Không thể tải chi tiết giao dịch thanh toán';
      })

      // Mục 4 — Reward Videos & Settings
      .addCase(uploadAdminRewardVideo.pending, (state) => {
        state.rewardVideos.uploadStatus = 'loading';
        state.rewardVideos.uploadError = null;
        state.rewardVideos.uploadErrorCode = null;
      })
      .addCase(uploadAdminRewardVideo.fulfilled, (state, action) => {
        state.rewardVideos.uploadStatus = 'succeeded';
        state.rewardVideos.lastUploadResult = action.payload;
      })
      .addCase(uploadAdminRewardVideo.rejected, (state, action) => {
        state.rewardVideos.uploadStatus = 'failed';
        state.rewardVideos.uploadError = action.payload?.message ?? 'Tải tệp video thất bại';
        state.rewardVideos.uploadErrorCode = action.payload?.errorCode ?? null;
      })
      .addCase(uploadAdminRewardThumbnail.pending, (state) => {
        state.rewardVideos.thumbnailUploadStatus = 'loading';
        state.rewardVideos.thumbnailUploadError = null;
        state.rewardVideos.thumbnailUploadErrorCode = null;
      })
      .addCase(uploadAdminRewardThumbnail.fulfilled, (state, action) => {
        state.rewardVideos.thumbnailUploadStatus = 'succeeded';
        state.rewardVideos.lastThumbnailUploadResult = action.payload;
      })
      .addCase(uploadAdminRewardThumbnail.rejected, (state, action) => {
        state.rewardVideos.thumbnailUploadStatus = 'failed';
        state.rewardVideos.thumbnailUploadError = action.payload?.message ?? 'Tải ảnh bìa thất bại';
        state.rewardVideos.thumbnailUploadErrorCode = action.payload?.errorCode ?? null;
      })
      .addCase(fetchAdminRewardVideos.pending, (state) => {
        state.rewardVideos.status = 'loading';
        state.rewardVideos.error = null;
      })
      .addCase(fetchAdminRewardVideos.fulfilled, (state, action) => {
        state.rewardVideos.status = 'succeeded';
        state.rewardVideos.items = action.payload.items;
        state.rewardVideos.meta = action.payload.meta;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminRewardVideos.rejected, (state, action) => {
        state.rewardVideos.status = 'failed';
        state.rewardVideos.error =
          action.payload?.message ?? 'Không thể tải danh sách video nhận xu';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(createAdminRewardVideo.pending, (state) => {
        state.rewardVideos.mutationStatus = 'loading';
        state.rewardVideos.mutationError = null;
      })
      .addCase(createAdminRewardVideo.fulfilled, (state, action) => {
        state.rewardVideos.mutationStatus = 'succeeded';
        state.rewardVideos.items = [action.payload, ...state.rewardVideos.items];
        state.rewardVideos.meta.total += 1;
      })
      .addCase(createAdminRewardVideo.rejected, (state, action) => {
        state.rewardVideos.mutationStatus = 'failed';
        state.rewardVideos.mutationError = action.payload?.message ?? 'Không thể lưu video nhận xu';
      })
      .addCase(updateAdminRewardVideo.pending, (state) => {
        state.rewardVideos.mutationStatus = 'loading';
        state.rewardVideos.mutationError = null;
      })
      .addCase(updateAdminRewardVideo.fulfilled, (state, action) => {
        state.rewardVideos.mutationStatus = 'succeeded';
        state.rewardVideos.items = state.rewardVideos.items.map((item) =>
          item.videoId === action.payload.videoId ? action.payload : item,
        );
      })
      .addCase(updateAdminRewardVideo.rejected, (state, action) => {
        state.rewardVideos.mutationStatus = 'failed';
        state.rewardVideos.mutationError =
          action.payload?.message ?? 'Không thể cập nhật video nhận xu';
      })
      .addCase(fetchAdminVideoRewardSettings.pending, (state) => {
        state.rewardVideos.settingsStatus = 'loading';
      })
      .addCase(fetchAdminVideoRewardSettings.fulfilled, (state, action) => {
        state.rewardVideos.settingsStatus = 'succeeded';
        state.rewardVideos.settings = action.payload;
      })
      .addCase(fetchAdminVideoRewardSettings.rejected, (state, action) => {
        state.rewardVideos.settingsStatus = 'failed';
        state.rewardVideos.settingsError =
          action.payload?.message ?? 'Không thể tải cấu hình xem video';
      })
      .addCase(updateAdminVideoRewardSettings.pending, (state) => {
        state.rewardVideos.settingsMutationStatus = 'loading';
        state.rewardVideos.settingsError = null;
      })
      .addCase(updateAdminVideoRewardSettings.fulfilled, (state, action) => {
        state.rewardVideos.settingsMutationStatus = 'succeeded';
        state.rewardVideos.settings = action.payload;
      })
      .addCase(updateAdminVideoRewardSettings.rejected, (state, action) => {
        state.rewardVideos.settingsMutationStatus = 'failed';
        state.rewardVideos.settingsError =
          action.payload?.message ?? 'Không thể cập nhật cấu hình xem video';
      })

      // Mục 5 — Lucky Spin
      .addCase(fetchAdminLuckySpinAll.pending, (state) => {
        state.luckySpin.configStatus = 'loading';
        state.luckySpin.rewardsStatus = 'loading';
        state.luckySpin.statisticsStatus = 'loading';
        state.luckySpin.configError = null;
        state.luckySpin.rewardsError = null;
      })
      .addCase(fetchAdminLuckySpinAll.fulfilled, (state, action) => {
        state.luckySpin.configStatus = 'succeeded';
        state.luckySpin.rewardsStatus = 'succeeded';
        state.luckySpin.statisticsStatus = 'succeeded';
        state.luckySpin.config = action.payload.config;
        state.luckySpin.wheels = action.payload.wheels;
        state.luckySpin.rewards = action.payload.rewards;
        state.luckySpin.statistics = action.payload.statistics;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminLuckySpinAll.rejected, (state, action) => {
        state.luckySpin.configStatus = 'failed';
        state.luckySpin.rewardsStatus = 'failed';
        state.luckySpin.statisticsStatus = 'failed';
        state.luckySpin.configError =
          action.payload?.message ?? 'Không thể tải cấu hình vòng quay may mắn';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(updateAdminLuckySpinConfig.pending, (state) => {
        state.luckySpin.mutationStatus = 'loading';
        state.luckySpin.mutationError = null;
      })
      .addCase(updateAdminLuckySpinConfig.fulfilled, (state, action) => {
        state.luckySpin.mutationStatus = 'succeeded';
        state.luckySpin.config = action.payload;
      })
      .addCase(updateAdminLuckySpinConfig.rejected, (state, action) => {
        state.luckySpin.mutationStatus = 'failed';
        state.luckySpin.mutationError =
          action.payload?.message ?? 'Không thể cập nhật cấu hình vòng quay';
      })
      .addCase(createAdminLuckySpinReward.pending, (state) => {
        state.luckySpin.mutationStatus = 'loading';
        state.luckySpin.mutationError = null;
      })
      .addCase(createAdminLuckySpinReward.fulfilled, (state, action) => {
        state.luckySpin.mutationStatus = 'succeeded';
        state.luckySpin.rewards = [...state.luckySpin.rewards, action.payload];
      })
      .addCase(createAdminLuckySpinReward.rejected, (state, action) => {
        state.luckySpin.mutationStatus = 'failed';
        state.luckySpin.mutationError = action.payload?.message ?? 'Không thể thêm ô quà vòng quay';
      })
      .addCase(updateAdminLuckySpinReward.pending, (state) => {
        state.luckySpin.mutationStatus = 'loading';
        state.luckySpin.mutationError = null;
      })
      .addCase(updateAdminLuckySpinReward.fulfilled, (state, action) => {
        state.luckySpin.mutationStatus = 'succeeded';
        state.luckySpin.rewards = state.luckySpin.rewards.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })
      .addCase(updateAdminLuckySpinReward.rejected, (state, action) => {
        state.luckySpin.mutationStatus = 'failed';
        state.luckySpin.mutationError =
          action.payload?.message ?? 'Không thể cập nhật ô quà vòng quay';
      })
      .addCase(publishAdminLuckySpin.pending, (state) => {
        state.luckySpin.publishStatus = 'loading';
        state.luckySpin.publishError = null;
      })
      .addCase(publishAdminLuckySpin.fulfilled, (state, action) => {
        state.luckySpin.publishStatus = 'succeeded';
        state.luckySpin.config = action.payload;
      })
      .addCase(publishAdminLuckySpin.rejected, (state, action) => {
        state.luckySpin.publishStatus = 'failed';
        state.luckySpin.publishError =
          action.payload?.message ?? 'Không thể xuất bản cấu hình vòng quay';
      })
      .addCase(createAdminLuckySpinWheel.pending, (state) => {
        state.luckySpin.wheelMutationStatus = 'loading';
        state.luckySpin.wheelMutationError = null;
      })
      .addCase(createAdminLuckySpinWheel.fulfilled, (state) => {
        state.luckySpin.wheelMutationStatus = 'succeeded';
      })
      .addCase(createAdminLuckySpinWheel.rejected, (state, action) => {
        state.luckySpin.wheelMutationStatus = 'failed';
        state.luckySpin.wheelMutationError =
          action.payload?.message ?? 'Không thể tạo vòng quay mới';
      })
      .addCase(deleteAdminLuckySpinWheel.pending, (state) => {
        state.luckySpin.wheelMutationStatus = 'loading';
        state.luckySpin.wheelMutationError = null;
      })
      .addCase(deleteAdminLuckySpinWheel.fulfilled, (state, action) => {
        state.luckySpin.wheelMutationStatus = 'succeeded';
        if (state.luckySpin.wheels) {
          if (
            state.luckySpin.wheels.publishedWheel?.configVersion === action.payload.configVersion
          ) {
            state.luckySpin.wheels.publishedWheel = null;
          }
          state.luckySpin.wheels.draftWheels = state.luckySpin.wheels.draftWheels.filter(
            (wheel) => wheel.configVersion !== action.payload.configVersion,
          );
        }
      })
      .addCase(deleteAdminLuckySpinWheel.rejected, (state, action) => {
        state.luckySpin.wheelMutationStatus = 'failed';
        state.luckySpin.wheelMutationError = action.payload?.message ?? 'Không thể xóa vòng quay';
      })

      // Mục 6 — Vouchers & Redemptions
      .addCase(fetchAdminVouchers.pending, (state) => {
        state.vouchers.status = 'loading';
        state.vouchers.error = null;
      })
      .addCase(fetchAdminVouchers.fulfilled, (state, action) => {
        state.vouchers.status = 'succeeded';
        state.vouchers.items = action.payload.items;
        state.vouchers.meta = action.payload.meta;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminVouchers.rejected, (state, action) => {
        state.vouchers.status = 'failed';
        state.vouchers.error = action.payload?.message ?? 'Không thể tải danh sách voucher';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(fetchAdminVoucherDetail.pending, (state) => {
        state.vouchers.detailStatus = 'loading';
      })
      .addCase(fetchAdminVoucherDetail.fulfilled, (state, action) => {
        state.vouchers.detailStatus = 'succeeded';
        state.vouchers.selectedDetail = action.payload;
      })
      .addCase(fetchAdminVoucherDetail.rejected, (state) => {
        state.vouchers.detailStatus = 'failed';
      })
      .addCase(createAdminVoucher.pending, (state) => {
        state.vouchers.mutationStatus = 'loading';
        state.vouchers.mutationError = null;
      })
      .addCase(createAdminVoucher.fulfilled, (state, action) => {
        state.vouchers.mutationStatus = 'succeeded';
        const created = mergeMutatedVoucherItem(null, action.payload, action.meta.arg.singleCode);
        state.vouchers.items = [created, ...state.vouchers.items];
        state.vouchers.meta.total += 1;
      })
      .addCase(createAdminVoucher.rejected, (state, action) => {
        state.vouchers.mutationStatus = 'failed';
        state.vouchers.mutationError =
          action.payload?.message ?? 'Không thể tạo chương trình voucher';
      })
      .addCase(updateAdminVoucher.pending, (state) => {
        state.vouchers.mutationStatus = 'loading';
        state.vouchers.mutationError = null;
      })
      .addCase(updateAdminVoucher.fulfilled, (state, action) => {
        state.vouchers.mutationStatus = 'succeeded';
        state.vouchers.items = state.vouchers.items.map((item) =>
          item.id === action.payload.id
            ? mergeMutatedVoucherItem(item, action.payload, action.meta.arg.singleCode)
            : item,
        );
        if (state.vouchers.selectedDetail?.id === action.payload.id) {
          state.vouchers.selectedDetail = mergeMutatedVoucherItem(
            state.vouchers.selectedDetail,
            action.payload,
            action.meta.arg.singleCode,
          );
        }
      })
      .addCase(updateAdminVoucher.rejected, (state, action) => {
        state.vouchers.mutationStatus = 'failed';
        state.vouchers.mutationError = action.payload?.message ?? 'Không thể cập nhật voucher';
      })
      .addCase(importAdminVoucherCodes.pending, (state) => {
        state.vouchers.mutationStatus = 'loading';
        state.vouchers.mutationError = null;
        state.vouchers.lastImportedCount = null;
      })
      .addCase(importAdminVoucherCodes.fulfilled, (state, action) => {
        state.vouchers.mutationStatus = 'succeeded';
        state.vouchers.lastImportedCount = action.payload.importedCount;
      })
      .addCase(importAdminVoucherCodes.rejected, (state, action) => {
        state.vouchers.mutationStatus = 'failed';
        state.vouchers.mutationError =
          action.payload?.message ?? 'Không thể nhập hàng loạt mã voucher';
      })
      .addCase(fetchAdminVoucherRedemptions.pending, (state) => {
        state.vouchers.redemptionsStatus = 'loading';
        state.vouchers.redemptionsError = null;
      })
      .addCase(fetchAdminVoucherRedemptions.fulfilled, (state, action) => {
        state.vouchers.redemptionsStatus = 'succeeded';
        state.vouchers.redemptions = action.payload.items;
        state.vouchers.redemptionsMeta = action.payload.meta;
      })
      .addCase(fetchAdminVoucherRedemptions.rejected, (state, action) => {
        state.vouchers.redemptionsStatus = 'failed';
        state.vouchers.redemptionsError =
          action.payload?.message ?? 'Không thể tải lịch sử đổi voucher';
      })

      // Mục 7 — Conversion Rules & Withdrawal Settings
      .addCase(fetchAdminCoinConversionRules.pending, (state) => {
        state.conversionAndWithdrawalSettings.rulesStatus = 'loading';
        state.conversionAndWithdrawalSettings.rulesError = null;
      })
      .addCase(fetchAdminCoinConversionRules.fulfilled, (state, action) => {
        state.conversionAndWithdrawalSettings.rulesStatus = 'succeeded';
        state.conversionAndWithdrawalSettings.activeRule = action.payload.activeRule;
        state.conversionAndWithdrawalSettings.ruleLatestVersion = action.payload.latestVersion;
        state.conversionAndWithdrawalSettings.ruleHistory = action.payload.history;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminCoinConversionRules.rejected, (state, action) => {
        state.conversionAndWithdrawalSettings.rulesStatus = 'failed';
        state.conversionAndWithdrawalSettings.rulesError =
          action.payload?.message ?? 'Không thể tải quy tắc quy đổi xu';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(createAdminCoinConversionRule.pending, (state) => {
        state.conversionAndWithdrawalSettings.ruleMutationStatus = 'loading';
        state.conversionAndWithdrawalSettings.ruleMutationError = null;
      })
      .addCase(createAdminCoinConversionRule.fulfilled, (state, action) => {
        state.conversionAndWithdrawalSettings.ruleMutationStatus = 'succeeded';
        state.conversionAndWithdrawalSettings.activeRule = action.payload;
        state.conversionAndWithdrawalSettings.ruleLatestVersion = Math.max(
          state.conversionAndWithdrawalSettings.ruleLatestVersion,
          action.payload.version,
        );
      })
      .addCase(createAdminCoinConversionRule.rejected, (state, action) => {
        state.conversionAndWithdrawalSettings.ruleMutationStatus = 'failed';
        state.conversionAndWithdrawalSettings.ruleMutationError =
          action.payload?.message ?? 'Không thể lưu quy tắc quy đổi xu';
      })
      .addCase(fetchAdminWithdrawalSettings.pending, (state) => {
        state.conversionAndWithdrawalSettings.settingsStatus = 'loading';
        state.conversionAndWithdrawalSettings.settingsError = null;
      })
      .addCase(fetchAdminWithdrawalSettings.fulfilled, (state, action) => {
        state.conversionAndWithdrawalSettings.settingsStatus = 'succeeded';
        state.conversionAndWithdrawalSettings.activeSettings = action.payload.activeSettings;
        state.conversionAndWithdrawalSettings.settingsLatestVersion = action.payload.latestVersion;
        state.conversionAndWithdrawalSettings.settingsHistory = action.payload.history;
      })
      .addCase(fetchAdminWithdrawalSettings.rejected, (state, action) => {
        state.conversionAndWithdrawalSettings.settingsStatus = 'failed';
        state.conversionAndWithdrawalSettings.settingsError =
          action.payload?.message ?? 'Không thể tải hạn mức rút tiền';
      })
      .addCase(updateAdminWithdrawalSettings.pending, (state) => {
        state.conversionAndWithdrawalSettings.settingsMutationStatus = 'loading';
        state.conversionAndWithdrawalSettings.settingsMutationError = null;
      })
      .addCase(updateAdminWithdrawalSettings.fulfilled, (state, action) => {
        state.conversionAndWithdrawalSettings.settingsMutationStatus = 'succeeded';
        state.conversionAndWithdrawalSettings.activeSettings = action.payload;
        state.conversionAndWithdrawalSettings.settingsLatestVersion = Math.max(
          state.conversionAndWithdrawalSettings.settingsLatestVersion,
          action.payload.version,
        );
      })
      .addCase(updateAdminWithdrawalSettings.rejected, (state, action) => {
        state.conversionAndWithdrawalSettings.settingsMutationStatus = 'failed';
        state.conversionAndWithdrawalSettings.settingsMutationError =
          action.payload?.message ?? 'Không thể cập nhật hạn mức rút tiền';
      })

      // Mục 8 — Withdrawals Review
      .addCase(fetchAdminWithdrawals.pending, (state) => {
        state.withdrawals.status = 'loading';
        state.withdrawals.error = null;
      })
      .addCase(fetchAdminWithdrawals.fulfilled, (state, action) => {
        state.withdrawals.status = 'succeeded';
        state.withdrawals.items = action.payload.items;
        state.withdrawals.meta = action.payload.meta;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminWithdrawals.rejected, (state, action) => {
        state.withdrawals.status = 'failed';
        state.withdrawals.error =
          action.payload?.message ?? 'Không thể tải danh sách yêu cầu rút tiền';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(fetchAdminWithdrawalDetail.pending, (state) => {
        state.withdrawals.detailStatus = 'loading';
        state.withdrawals.detailError = null;
      })
      .addCase(fetchAdminWithdrawalDetail.fulfilled, (state, action) => {
        state.withdrawals.detailStatus = 'succeeded';
        state.withdrawals.selectedDetail = action.payload;
      })
      .addCase(fetchAdminWithdrawalDetail.rejected, (state, action) => {
        state.withdrawals.detailStatus = 'failed';
        state.withdrawals.detailError =
          action.payload?.message ?? 'Không thể tải chi tiết đơn rút tiền';
      })
      .addCase(approveAdminWithdrawal.pending, (state) => {
        state.withdrawals.reviewStatus = 'loading';
        state.withdrawals.reviewError = null;
        state.withdrawals.reviewErrorCode = null;
      })
      .addCase(approveAdminWithdrawal.fulfilled, (state, action) => {
        state.withdrawals.reviewStatus = 'succeeded';
        state.withdrawals.lastReviewedOrder = action.payload;
        state.withdrawals.items = state.withdrawals.items.map((item) =>
          item.id === action.payload.id || item.withdrawalId === action.payload.withdrawalId
            ? action.payload
            : item,
        );
        if (
          state.withdrawals.selectedDetail?.id === action.payload.id ||
          state.withdrawals.selectedDetail?.withdrawalId === action.payload.withdrawalId
        ) {
          state.withdrawals.selectedDetail = action.payload;
        }
      })
      .addCase(approveAdminWithdrawal.rejected, (state, action) => {
        state.withdrawals.reviewStatus = 'failed';
        state.withdrawals.reviewError =
          action.payload?.message ?? 'Không thể duyệt yêu cầu rút tiền';
        state.withdrawals.reviewErrorCode = action.payload?.errorCode ?? null;
      })
      .addCase(rejectAdminWithdrawal.pending, (state) => {
        state.withdrawals.reviewStatus = 'loading';
        state.withdrawals.reviewError = null;
        state.withdrawals.reviewErrorCode = null;
      })
      .addCase(rejectAdminWithdrawal.fulfilled, (state, action) => {
        state.withdrawals.reviewStatus = 'succeeded';
        state.withdrawals.lastReviewedOrder = action.payload;
        state.withdrawals.items = state.withdrawals.items.map((item) =>
          item.id === action.payload.id || item.withdrawalId === action.payload.withdrawalId
            ? action.payload
            : item,
        );
        if (
          state.withdrawals.selectedDetail?.id === action.payload.id ||
          state.withdrawals.selectedDetail?.withdrawalId === action.payload.withdrawalId
        ) {
          state.withdrawals.selectedDetail = action.payload;
        }
      })
      .addCase(rejectAdminWithdrawal.rejected, (state, action) => {
        state.withdrawals.reviewStatus = 'failed';
        state.withdrawals.reviewError =
          action.payload?.message ?? 'Không thể từ chối yêu cầu rút tiền';
        state.withdrawals.reviewErrorCode = action.payload?.errorCode ?? null;
      })
      .addCase(fetchAdminWithdrawalManualTransferInfo.pending, (state) => {
        state.withdrawals.manualTransferInfoStatus = 'loading';
        state.withdrawals.manualTransferInfoError = null;
        state.withdrawals.manualTransferInfo = null;
      })
      .addCase(fetchAdminWithdrawalManualTransferInfo.fulfilled, (state, action) => {
        state.withdrawals.manualTransferInfoStatus = 'succeeded';
        state.withdrawals.manualTransferInfo = action.payload;
      })
      .addCase(fetchAdminWithdrawalManualTransferInfo.rejected, (state, action) => {
        state.withdrawals.manualTransferInfoStatus = 'failed';
        state.withdrawals.manualTransferInfoError =
          action.payload?.message ?? 'Không thể tải thông tin chuyển tiền thủ công và mã VietQR';
      })
      .addCase(confirmAdminManualWithdrawalTransfer.pending, (state) => {
        state.withdrawals.reviewStatus = 'loading';
        state.withdrawals.reviewError = null;
        state.withdrawals.reviewErrorCode = null;
      })
      .addCase(confirmAdminManualWithdrawalTransfer.fulfilled, (state, action) => {
        state.withdrawals.reviewStatus = 'succeeded';
        state.withdrawals.lastReviewedOrder = action.payload;
        state.withdrawals.manualTransferInfo = null;
        state.withdrawals.manualTransferInfoStatus = 'idle';
        state.withdrawals.items = state.withdrawals.items.map((item) =>
          item.id === action.payload.id || item.withdrawalId === action.payload.withdrawalId
            ? action.payload
            : item,
        );
        if (
          state.withdrawals.selectedDetail?.id === action.payload.id ||
          state.withdrawals.selectedDetail?.withdrawalId === action.payload.withdrawalId
        ) {
          state.withdrawals.selectedDetail = action.payload;
        }
      })
      .addCase(confirmAdminManualWithdrawalTransfer.rejected, (state, action) => {
        state.withdrawals.reviewStatus = 'failed';
        state.withdrawals.reviewError =
          action.payload?.message ?? 'Không thể xác nhận đã chuyển tiền thủ công';
        state.withdrawals.reviewErrorCode = action.payload?.errorCode ?? null;
      })

      // Mục 9 — Wallets & Ledger
      .addCase(fetchAdminUserWallets.pending, (state) => {
        state.walletsAndLedger.walletsStatus = 'loading';
        state.walletsAndLedger.walletsError = null;
      })
      .addCase(fetchAdminUserWallets.fulfilled, (state, action) => {
        state.walletsAndLedger.walletsStatus = 'succeeded';
        state.walletsAndLedger.wallets = action.payload.items;
        state.walletsAndLedger.walletsMeta = action.payload.meta;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminUserWallets.rejected, (state, action) => {
        state.walletsAndLedger.walletsStatus = 'failed';
        state.walletsAndLedger.walletsError =
          action.payload?.message ?? 'Không thể tải danh sách ví xu';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(fetchAdminWalletLedger.pending, (state) => {
        state.walletsAndLedger.ledgerStatus = 'loading';
        state.walletsAndLedger.ledgerError = null;
      })
      .addCase(fetchAdminWalletLedger.fulfilled, (state, action) => {
        state.walletsAndLedger.ledgerStatus = 'succeeded';
        state.walletsAndLedger.ledger = action.payload.items;
        state.walletsAndLedger.ledgerMeta = action.payload.meta;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminWalletLedger.rejected, (state, action) => {
        state.walletsAndLedger.ledgerStatus = 'failed';
        state.walletsAndLedger.ledgerError =
          action.payload?.message ?? 'Không thể tải sổ cái biến động xu';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })

      // Mục 10 — Referrals
      .addCase(fetchAdminReferrals.pending, (state) => {
        state.referrals.status = 'loading';
        state.referrals.error = null;
      })
      .addCase(fetchAdminReferrals.fulfilled, (state, action) => {
        state.referrals.status = 'succeeded';
        state.referrals.summary = action.payload.summary;
        state.referrals.items = action.payload.items;
        state.referrals.meta = action.payload.meta;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminReferrals.rejected, (state, action) => {
        state.referrals.status = 'failed';
        state.referrals.error = action.payload?.message ?? 'Không thể tải dữ liệu giới thiệu';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })

      // Mục 11 — Coin Settings
      .addCase(fetchAdminCoinSettings.pending, (state) => {
        state.coinSettings.status = 'loading';
        state.coinSettings.error = null;
      })
      .addCase(fetchAdminCoinSettings.fulfilled, (state, action) => {
        state.coinSettings.status = 'succeeded';
        state.coinSettings.latestVersion = action.payload.latestVersion;
        state.coinSettings.activeSettings = action.payload.activeSettings;
        state.coinSettings.scheduledSettings = action.payload.scheduledSettings;
        state.coinSettings.history = action.payload.history;
        state.forbiddenAccess = false;
      })
      .addCase(fetchAdminCoinSettings.rejected, (state, action) => {
        state.coinSettings.status = 'failed';
        state.coinSettings.error =
          action.payload?.message ?? 'Không thể tải cấu hình thưởng xu mời bạn';
        if (action.payload?.status === 403) {
          state.forbiddenAccess = true;
        }
      })
      .addCase(updateAdminCoinSettings.pending, (state) => {
        state.coinSettings.mutationStatus = 'loading';
        state.coinSettings.mutationError = null;
      })
      .addCase(updateAdminCoinSettings.fulfilled, (state, action) => {
        state.coinSettings.mutationStatus = 'succeeded';
        state.coinSettings.activeSettings = action.payload;
        state.coinSettings.latestVersion = Math.max(
          state.coinSettings.latestVersion,
          action.payload.version,
        );
      })
      .addCase(updateAdminCoinSettings.rejected, (state, action) => {
        state.coinSettings.mutationStatus = 'failed';
        state.coinSettings.mutationError =
          action.payload?.message ?? 'Không thể cập nhật cấu hình thưởng xu';
      })

      // Centralized Delete Confirmation
      .addCase(confirmAdminDelete.pending, (state) => {
        state.deleteConfirmModal.status = 'loading';
        state.deleteConfirmModal.error = null;
      })
      .addCase(confirmAdminDelete.fulfilled, (state, action) => {
        state.deleteConfirmModal = {
          target: null,
          status: 'idle',
          error: null,
        };
        const result = action.payload;
        if (!result) {
          return;
        }

        state.lastDeletionFeedback = result.feedback;
        const { target, feedback } = result;

        if (target.kind === 'BANK') {
          state.banks.items = state.banks.items.filter((item) => item.id !== target.id);
          return;
        }

        if (target.kind === 'REWARD_VIDEO') {
          state.rewardVideos.items =
            feedback.deletionMode === 'HARD_DELETED'
              ? state.rewardVideos.items.filter((item) => item.videoId !== target.videoId)
              : state.rewardVideos.items.map((item) =>
                  item.videoId === target.videoId ? { ...item, status: 'ARCHIVED' } : item,
                );
          return;
        }

        if (target.kind === 'LUCKY_SPIN_REWARD') {
          state.luckySpin.rewards =
            feedback.deletionMode === 'HARD_DELETED'
              ? state.luckySpin.rewards.filter((item) => item.id !== target.id)
              : state.luckySpin.rewards.map((item) =>
                  item.id === target.id ? { ...item, isActive: false } : item,
                );
          return;
        }

        if (target.kind === 'VOUCHER') {
          state.vouchers.items =
            feedback.deletionMode === 'HARD_DELETED'
              ? state.vouchers.items.filter((item) => item.id !== target.id)
              : state.vouchers.items.map((item) =>
                  item.id === target.id ? { ...item, status: 'ARCHIVED' } : item,
                );
          if (feedback.deletionMode === 'HARD_DELETED') {
            state.vouchers.meta.total = Math.max(0, state.vouchers.meta.total - 1);
            if (state.vouchers.selectedDetail?.id === target.id) {
              state.vouchers.selectedDetail = null;
            }
          }
        }
      })
      .addCase(confirmAdminDelete.rejected, (state, action) => {
        state.deleteConfirmModal.status = 'failed';
        state.deleteConfirmModal.error =
          action.payload?.message ?? 'Không thể thực hiện thao tác xóa bản ghi';
      })
      .addCase(recordAdminVersionConflict, (state, action) => {
        state.versionConflictNotice = action.payload;
      });
  },
});

export const {
  requestAdminDeleteConfirm,
  cancelAdminDeleteConfirm,
  clearAdminDeletionFeedback,
  clearAdminVersionConflictNotice,
  clearAdminForbiddenAccess,
  clearAdminDeleteError,
  clearAdminBanksBulkFeedback,
  clearAdminVoucherImportFeedback,
  clearAdminLastReviewedWithdrawal,
  clearAdminListErrors,
  clearAdminModuleErrors,
  clearUploadedRewardVideo,
  clearSelectedAdminPayment,
  clearSelectedAdminVoucher,
  clearSelectedAdminWithdrawal,
  clearAdminManualTransferInfo,
} = adminBillingSlice.actions;

export const adminBillingReducer = adminBillingSlice.reducer;
