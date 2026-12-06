/**
 * Dịch vụ HTTP duy nhất cho phân hệ Admin Billing & Gift Coin (`M09` & `M10` — `SVC-5`),
 * giao tiếp độc quyền qua `axiosClient` (`@/libs/AxiosClient`) kết hợp `buildIdempotentConfig`
 * và `createIdempotencyKey` cho mọi thao tác ghi (`POST`, `PUT`, `PATCH`, `DELETE`).
 */

import type { AdminDashboardCoinsSummaryDto } from '@/features/admin-billing/types/adminCommon.types';
import type {
  AdminCreateLuckySpinWheelInput,
  AdminCreateRewardVideoInput,
  AdminCreateVoucherInput,
  AdminDeleteLuckySpinRewardResponseDto,
  AdminDeleteLuckySpinWheelResponseDto,
  AdminDeleteRewardVideoResponseDto,
  AdminDeleteVoucherResponseDto,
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
  AdminBankLogoUploadResponseDto,
  AdminBulkBanksInput,
  AdminBulkBanksResponseDto,
  AdminCreateBankInput,
  AdminDeactivateLegacyPlanInput,
  AdminDeleteBankResponseDto,
  AdminPaymentListItemDto,
  AdminPaymentsQueryParams,
  AdminPaymentsResponseDto,
  AdminSubscriptionPlanItemDto,
  AdminSubscriptionPlanQueryParams,
  AdminUpdateBankInput,
  AdminUpdateSubscriptionPlanInput,
  AdminUpsertProPlanInput,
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
import { buildIdempotentConfig, createIdempotencyKey } from '@/features/billing/utils/billingHttp';
import { axiosClient } from '@/libs/AxiosClient';
import {
  extractArrayItems,
  extractPaginationMeta,
  isRecord,
  parseAdminBankItem,
  parseAdminBankLogoUploadResponse,
  parseAdminManualTransferInfo,
  parseAdminPaymentItem,
  parseAdminReferralItem,
  parseAdminReferralSummary,
  parseAdminSubscriptionPlanItem,
  parseAdminUserWalletItem,
  parseAdminVoucherItem,
  parseAdminWalletLedgerItem,
  parseAdminWithdrawalItem,
  parseCloudinaryThumbnailUploadResponse,
  parseCloudinaryUploadResponse,
  parseCoinConversionRuleItem,
  parseCoinSettingsVersionItem,
  parseDashboardCoinsSummary,
  parseDeletionMode,
  parseLuckySpinConfig,
  parseLuckySpinRewardItem,
  parseLuckySpinStatistics,
  parseLuckySpinWheel,
  parseLuckySpinWheelsOverview,
  parseRewardVideoItem,
  parseVideoRewardSettings,
  parseVoucherRedemptionItem,
  parseWithdrawalSettingsItem,
  readNumber,
  unwrapDataEnvelope,
} from './adminBillingParsers';

/**
 * Strips `undefined` and empty-string query values before calling `axiosClient.get`.
 *
 * @param raw - Raw query dictionary.
 * @returns Sanitized query parameter record.
 */
const cleanQueryParams = (
  raw: Record<string, string | number | boolean | undefined> | undefined,
): Record<string, string | number | boolean> => {
  const cleaned: Record<string, string | number | boolean> = {};
  if (!raw) {
    return cleaned;
  }
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) {
      continue;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        cleaned[key] = trimmed;
      }
      continue;
    }
    cleaned[key] = value;
  }
  return cleaned;
};

/**
 * Builds the `DELETE` request configuration combining `Idempotency-Key` header and optional `{ reason }` body.
 *
 * @param prefix - Idempotency prefix.
 * @param reason - Optional audit deletion reason.
 * @returns Axios delete config object.
 */
const buildDeleteConfig = (prefix: string, reason?: string) => {
  const idempotent = buildIdempotentConfig(createIdempotencyKey(prefix));
  const cleanReason = reason?.trim();
  return {
    ...idempotent,
    data: cleanReason && cleanReason.length > 0 ? { reason: cleanReason } : {},
  };
};

/**
 * Maps raw array items with a parser function and drops invalid `null` entries.
 *
 * @param rawItems - Raw item list.
 * @param parser - Item parser returning `T | null`.
 * @returns Typed array `T[]`.
 */
const mapParsedItems = <T>(rawItems: unknown[], parser: (item: unknown) => T | null): T[] => {
  const output: T[] = [];
  for (const item of rawItems) {
    const parsed = parser(item);
    if (parsed !== null) {
      output.push(parsed);
    }
  }
  return output;
};

/**
 * Centralized HTTP client for all 11 Admin Billing & Gift Coin modules (`M09` & `M10`).
 */
export const adminBillingService = {
  // ===========================================================================
  // MỤC 1 — Quản lý Ngân hàng hỗ trợ Rút tiền (/admin/banks)
  // ===========================================================================

  /**
   * Lists supported banks with optional search & capability filters (`GET /admin/banks`).
   *
   * @param query - Optional search and boolean capability filters.
   * @returns Normalized list of `AdminBankItemDto` preserving string `bankBin`.
   */
  async getBanks(query?: AdminBankListQueryParams): Promise<AdminBankItemDto[]> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/banks', { params });
    return mapParsedItems(extractArrayItems(response.data), parseAdminBankItem);
  },

  /**
   * Uploads a bank logo image (`POST /admin/banks/upload-logo`) to Cloudinary / local dev fallback.
   *
   * @param file - Browser `File` object (JPG, PNG, or WebP up to 5 MB).
   * @returns Uploaded `logoUrl`, `cloudinaryPublicId`, `bytes`, `format`, and `storageDriver`.
   */
  async uploadBankLogoFile(file: File): Promise<AdminBankLogoUploadResponseDto> {
    const formData = new FormData();
    formData.append('file', file);
    const idempotent = buildIdempotentConfig(createIdempotencyKey('admin-bank-logo-upload'));

    const response = await axiosClient.post<unknown>('/admin/banks/upload-logo', formData, {
      headers: {
        ...idempotent.headers,
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60_000,
    });
    return parseAdminBankLogoUploadResponse(response.data);
  },

  /**
   * Creates a single bank record (`POST /admin/banks`), preserving leading `'0'` on `bankBin`.
   *
   * @param input - Validated bank creation payload.
   * @returns Newly created `AdminBankItemDto`.
   */
  async createBank(input: AdminCreateBankInput): Promise<AdminBankItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-bank-create'));
    const response = await axiosClient.post<unknown>('/admin/banks', input, config);
    const unwrapped = unwrapDataEnvelope(response.data);
    return (
      parseAdminBankItem(unwrapped) ?? {
        id: 0,
        bankBin: input.bankBin,
        bankCode: input.bankCode,
        bankName: input.bankName,
        shortName: input.shortName ?? null,
        logoUrl: input.logoUrl ?? null,
        provider: 'VIETQR',
        enabled: input.enabled,
        supportsWithdrawal: input.supportsWithdrawal,
        source: input.source ?? 'MANUAL_ADMIN_ENTRY',
        displayOrder: input.displayOrder,
        note: input.note ?? null,
        version: 1,
        deletedAt: null,
        updatedAt: new Date().toISOString(),
      }
    );
  },

  /**
   * Bulk creates or updates banks (`POST /admin/banks/bulk`).
   *
   * @param input - Bulk bank rows and optional audit `reason`.
   * @returns Upserted bank items and count.
   */
  async bulkUpsertBanks(input: AdminBulkBanksInput): Promise<AdminBulkBanksResponseDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-bank-bulk'));
    const response = await axiosClient.post<unknown>('/admin/banks/bulk', input, config);
    const items = mapParsedItems(extractArrayItems(response.data), parseAdminBankItem);
    const unwrapped = unwrapDataEnvelope(response.data);
    const fallbackCount = items.length > 0 ? items.length : input.banks.length;
    const upsertedCount = isRecord(unwrapped)
      ? readNumber(unwrapped, 'upsertedCount', fallbackCount)
      : fallbackCount;

    return { items, upsertedCount };
  },

  /**
   * Updates an existing bank or toggles flags with optimistic locking (`PATCH /admin/banks/:id`).
   *
   * @param input - Bank `id`, `expectedVersion`, and mutable fields (`bankBin` excluded).
   * @returns Updated `AdminBankItemDto`.
   */
  async updateBank(input: AdminUpdateBankInput): Promise<AdminBankItemDto> {
    const { id, ...body } = input;
    const config = buildIdempotentConfig(createIdempotencyKey('admin-bank-update'));
    const response = await axiosClient.patch<unknown>(`/admin/banks/${id}`, body, config);
    const parsed = parseAdminBankItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi cập nhật ngân hàng không hợp lệ');
  },

  /**
   * Deletes or soft-deletes a bank (`DELETE /admin/banks/:id`).
   * Must only be invoked after explicit confirmation in `AdminDeleteConfirmModal`.
   *
   * @param input - Target bank `id` and optional audit `reason`.
   * @returns Deletion result including `deletionMode`.
   */
  async deleteBank(input: { id: number; reason?: string }): Promise<AdminDeleteBankResponseDto> {
    const response = await axiosClient.delete<unknown>(
      `/admin/banks/${input.id}`,
      buildDeleteConfig('admin-bank-del', input.reason),
    );
    const modeInfo = parseDeletionMode(response.data, 'SOFT_DELETED');
    return {
      id: input.id,
      deletionMode: modeInfo.deletionMode,
      message: modeInfo.message,
    };
  },

  // ===========================================================================
  // MỤC 2 — Quản lý Gói đăng ký Pro (/admin/subscription-plans)
  // ===========================================================================

  /**
   * Lists subscription plans (`GET /admin/subscription-plans`).
   *
   * @param query - Optional `includeInactive`, `isActive`, `tier`, and `search` filters.
   * @returns Normalized subscription plan list.
   */
  async getSubscriptionPlans(
    query?: AdminSubscriptionPlanQueryParams,
  ): Promise<AdminSubscriptionPlanItemDto[]> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/subscription-plans', { params });
    return mapParsedItems(extractArrayItems(response.data), parseAdminSubscriptionPlanItem);
  },

  /**
   * Creates a Pro subscription plan (`POST /admin/subscription-plans`), synchronizing `priceVnd`/`price` & `benefits`/`features`.
   *
   * @param input - Validated Pro plan payload (`tier: 'PRO'`, `billingCycleDays: 30 | 365`).
   * @returns Created `AdminSubscriptionPlanItemDto`.
   */
  async createSubscriptionPlan(
    input: AdminUpsertProPlanInput,
  ): Promise<AdminSubscriptionPlanItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-plan-create'));
    const body = {
      code: input.code,
      tier: input.tier,
      name: input.name,
      description: input.description ?? null,
      priceVnd: input.priceVnd,
      price: input.priceVnd,
      currency: 'VND',
      billingCycleDays: input.billingCycleDays,
      trialDays: input.trialDays,
      isActive: input.isActive,
      benefits: input.benefits,
      features: input.benefits,
      effectiveAt: input.effectiveAt ?? undefined,
      reason: input.reason ?? undefined,
    };
    const response = await axiosClient.post<unknown>('/admin/subscription-plans', body, config);
    const parsed = parseAdminSubscriptionPlanItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi tạo gói Pro không hợp lệ');
  },

  /**
   * Updates an existing `FREE` or `PRO` subscription plan (`PATCH /admin/subscription-plans/:id`) with `expectedVersion`.
   *
   * @param input - Plan `id`, `expectedVersion`, `tier`, and updated plan fields.
   * @returns Updated `AdminSubscriptionPlanItemDto`.
   */
  async updateSubscriptionPlan(
    input: AdminUpdateSubscriptionPlanInput,
  ): Promise<AdminSubscriptionPlanItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-plan-update'));
    const body =
      input.tier === 'FREE'
        ? {
            expectedVersion: input.expectedVersion,
            tier: 'FREE' as const,
            name: input.name,
            description: input.description ?? null,
            priceVnd: 0,
            billingCycle: null,
            billingCycleDays: input.billingCycleDays,
            trialDays: 0,
            isActive: true,
            benefits: input.benefits,
            effectiveAt: input.effectiveAt ?? undefined,
            reason: input.reason ?? undefined,
          }
        : {
            expectedVersion: input.expectedVersion,
            tier: 'PRO' as const,
            name: input.name,
            description: input.description ?? null,
            priceVnd: input.priceVnd,
            price: input.priceVnd,
            billingCycleDays: input.billingCycleDays,
            trialDays: input.trialDays,
            isActive: input.isActive,
            benefits: input.benefits,
            features: input.benefits,
            effectiveAt: input.effectiveAt ?? undefined,
            reason: input.reason ?? undefined,
          };
    const response = await axiosClient.patch<unknown>(
      `/admin/subscription-plans/${input.id}`,
      body,
      config,
    );
    const parsed = parseAdminSubscriptionPlanItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi cập nhật gói đăng ký không hợp lệ');
  },

  /**
   * Deactivates a legacy `PLUS_MONTHLY` plan if still active (`PATCH /admin/subscription-plans/:id`).
   *
   * @param input - Plan `id`, `expectedVersion`, and optional `reason`.
   * @returns Updated legacy `AdminSubscriptionPlanItemDto`.
   */
  async deactivateLegacyPlan(
    input: AdminDeactivateLegacyPlanInput,
  ): Promise<AdminSubscriptionPlanItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-plan-deactivate'));
    const response = await axiosClient.patch<unknown>(
      `/admin/subscription-plans/${input.id}`,
      {
        expectedVersion: input.expectedVersion,
        isActive: false,
        reason: input.reason ?? 'Ngừng kích hoạt gói lịch sử PLUS_MONTHLY',
      },
      config,
    );
    const parsed = parseAdminSubscriptionPlanItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi tắt gói lịch sử không hợp lệ');
  },

  // ===========================================================================
  // MỤC 3 — Quản lý Thanh toán gói của User — Read-Only (/admin/payments)
  // ===========================================================================

  /**
   * Lists user subscription payments (`GET /admin/payments` — 100% Read-Only).
   *
   * @param query - Pagination, search, status, method, date range, and sort parameters.
   * @returns Paginated payment items and metadata.
   */
  async getPayments(query?: AdminPaymentsQueryParams): Promise<AdminPaymentsResponseDto> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/payments', { params });
    const items = mapParsedItems(extractArrayItems(response.data), parseAdminPaymentItem);
    return {
      items,
      meta: extractPaginationMeta(response.data, items.length),
    };
  },

  /**
   * Fetches reconciliation details for a single payment (`GET /admin/payments/:paymentId`).
   *
   * @param paymentId - Target payment identifier or order code.
   * @returns Normalized `AdminPaymentListItemDto`.
   */
  async getPaymentDetail(paymentId: string): Promise<AdminPaymentListItemDto> {
    const cleanId = encodeURIComponent(paymentId.trim());
    const response = await axiosClient.get<unknown>(`/admin/payments/${cleanId}`);
    const parsed = parseAdminPaymentItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Không tìm thấy chi tiết giao dịch thanh toán');
  },

  // ===========================================================================
  // MỤC 4 — Quản lý Video nhận xu & Cấu hình xem video (/admin/reward-videos)
  // ===========================================================================

  /**
   * Uploads a vertical reward video file (`mp4`/`webm`/`quicktime`, `<= 100MB`) to Cloudinary
   * via `POST /admin/reward-videos/upload` (`multipart/form-data`, field `'file'`).
   *
   * @param file - Browser `File` instance selected by Admin.
   * @returns Cloudinary video/thumbnail URLs, `cloudinaryPublicId`, and `durationSeconds`.
   */
  async uploadRewardVideoFile(file: File): Promise<CloudinaryUploadRewardVideoResponseDto> {
    const formData = new FormData();
    formData.append('file', file);
    const idempotent = buildIdempotentConfig(createIdempotencyKey('admin-video-upload'));

    const response = await axiosClient.post<unknown>('/admin/reward-videos/upload', formData, {
      headers: {
        ...idempotent.headers,
        'Content-Type': 'multipart/form-data',
      },
      timeout: 120_000,
    });
    return parseCloudinaryUploadResponse(response.data);
  },

  /**
   * Uploads a custom thumbnail image (`jpeg`/`png`/`webp`, `<= 10MB`) to Cloudinary or local fallback
   * via `POST /admin/reward-videos/upload-thumbnail` (`multipart/form-data`, field `'file'`).
   *
   * @param file - Browser `File` instance selected by Admin.
   * @returns Uploaded `thumbnailUrl`, `cloudinaryPublicId`, and `storageDriver`.
   */
  async uploadRewardThumbnailFile(file: File): Promise<CloudinaryUploadRewardThumbnailResponseDto> {
    const formData = new FormData();
    formData.append('file', file);
    const idempotent = buildIdempotentConfig(createIdempotencyKey('admin-thumb-upload'));

    const response = await axiosClient.post<unknown>(
      '/admin/reward-videos/upload-thumbnail',
      formData,
      {
        headers: {
          ...idempotent.headers,
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60_000,
      },
    );
    return parseCloudinaryThumbnailUploadResponse(response.data);
  },

  /**
   * Lists reward videos (`GET /admin/reward-videos`).
   *
   * @param query - Optional `page`, `limit`, `status`, and `search` filters.
   * @returns Paginated `RewardVideoItemDto` list.
   */
  async getRewardVideos(
    query?: AdminRewardVideosQueryParams,
  ): Promise<AdminRewardVideosResponseDto> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/reward-videos', { params });
    const items = mapParsedItems(extractArrayItems(response.data), parseRewardVideoItem);
    return {
      items,
      meta: extractPaginationMeta(response.data, items.length),
    };
  },

  /**
   * Creates a reward video metadata record (`POST /admin/reward-videos`).
   *
   * @param input - Validated video metadata including `durationSeconds` and `rewardCoin`.
   * @returns Created `RewardVideoItemDto`.
   */
  async createRewardVideo(input: AdminCreateRewardVideoInput): Promise<RewardVideoItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-video-create'));
    const response = await axiosClient.post<unknown>('/admin/reward-videos', input, config);
    const parsed = parseRewardVideoItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi tạo video nhận xu không hợp lệ');
  },

  /**
   * Updates an existing reward video or toggles publish status (`PATCH /admin/reward-videos/:videoId`).
   *
   * @param input - Video `videoId`, `expectedVersion`, and updated fields.
   * @returns Updated `RewardVideoItemDto`.
   */
  async updateRewardVideo(input: AdminUpdateRewardVideoInput): Promise<RewardVideoItemDto> {
    const { videoId, ...body } = input;
    const config = buildIdempotentConfig(createIdempotencyKey('admin-video-update'));
    const response = await axiosClient.patch<unknown>(
      `/admin/reward-videos/${encodeURIComponent(videoId.trim())}`,
      body,
      config,
    );
    const parsed = parseRewardVideoItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi cập nhật video nhận xu không hợp lệ');
  },

  /**
   * Deletes or archives a reward video (`DELETE /admin/reward-videos/:videoId`).
   *
   * @param input - Target `videoId` and optional audit `reason`.
   * @returns Deletion confirmation with `deletionMode`.
   */
  async deleteRewardVideo(input: {
    videoId: string;
    reason?: string;
  }): Promise<AdminDeleteRewardVideoResponseDto> {
    const cleanId = input.videoId.trim();
    const response = await axiosClient.delete<unknown>(
      `/admin/reward-videos/${encodeURIComponent(cleanId)}`,
      buildDeleteConfig('admin-video-del', input.reason),
    );
    const modeInfo = parseDeletionMode(response.data, 'SOFT_DELETED');
    return {
      videoId: cleanId,
      deletionMode: modeInfo.deletionMode,
      message: modeInfo.message,
    };
  },

  /**
   * Fetches global reward video settings (`GET /admin/video-reward-settings`).
   *
   * @returns Active `AdminVideoRewardSettingsDto`.
   */
  async getVideoRewardSettings(): Promise<AdminVideoRewardSettingsDto> {
    const response = await axiosClient.get<unknown>('/admin/video-reward-settings');
    return parseVideoRewardSettings(response.data);
  },

  /**
   * Updates global reward video settings (`PUT /admin/video-reward-settings`), keeping `repeatRewardAllowed: false`.
   *
   * @param input - Validated video reward settings payload.
   * @returns Updated `AdminVideoRewardSettingsDto`.
   */
  async updateVideoRewardSettings(
    input: AdminUpdateVideoRewardSettingsInput,
  ): Promise<AdminVideoRewardSettingsDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-video-settings'));
    const response = await axiosClient.put<unknown>(
      '/admin/video-reward-settings',
      { ...input, repeatRewardAllowed: false },
      config,
    );
    return parseVideoRewardSettings(response.data);
  },

  // ===========================================================================
  // MỤC 5 — Quản lý Vòng quay may mắn & Tỉ lệ rơi xu (/admin/lucky-spin)
  // ===========================================================================

  /**
   * Fetches Lucky Spin wheel configuration (`GET /admin/lucky-spin/config`).
   *
   * @returns Normalized `AdminLuckySpinConfigDto`.
   */
  async getLuckySpinConfig(): Promise<AdminLuckySpinConfigDto> {
    const response = await axiosClient.get<unknown>('/admin/lucky-spin/config');
    return parseLuckySpinConfig(response.data);
  },

  /**
   * Fetches Lucky Spin config together with the multi-wheel overview (`GET /admin/lucky-spin/config`).
   *
   * @returns Flattened `config` and `wheels` overview (published wheel and every DRAFT wheel).
   */
  async getLuckySpinConfigOverview(): Promise<{
    config: AdminLuckySpinConfigDto;
    wheels: AdminLuckySpinWheelsOverviewDto;
  }> {
    const response = await axiosClient.get<unknown>('/admin/lucky-spin/config');
    return {
      config: parseLuckySpinConfig(response.data),
      wheels: parseLuckySpinWheelsOverview(response.data),
    };
  },

  /**
   * Creates a brand-new DRAFT wheel with all its reward slots (`POST /admin/lucky-spin/wheels`).
   *
   * @param input - Validated wheel settings and slot rows.
   * @returns Created `AdminLuckySpinWheelDto`.
   */
  async createLuckySpinWheel(
    input: AdminCreateLuckySpinWheelInput,
  ): Promise<AdminLuckySpinWheelDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-spin-wheel-add'));
    const response = await axiosClient.post<unknown>('/admin/lucky-spin/wheels', input, config);
    const parsed = parseLuckySpinWheel(response.data);
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi tạo vòng quay mới không hợp lệ');
  },

  /**
   * Deletes a DRAFT wheel and all its slots (`DELETE /admin/lucky-spin/wheels/:configVersion`).
   *
   * @param configVersion - Target DRAFT wheel version.
   * @returns Deletion summary.
   */
  async deleteLuckySpinWheel(configVersion: number): Promise<AdminDeleteLuckySpinWheelResponseDto> {
    const response = await axiosClient.delete<unknown>(
      `/admin/lucky-spin/wheels/${configVersion}`,
      buildIdempotentConfig(createIdempotencyKey('admin-spin-wheel-del')),
    );
    const unwrapped = unwrapDataEnvelope(response.data);
    const rec = isRecord(unwrapped) ? unwrapped : {};
    return {
      deleted: rec.deleted !== false,
      configVersion: readNumber(rec, 'configVersion', configVersion),
      deletedSlotsCount: readNumber(rec, 'deletedSlotsCount', 0),
    };
  },

  /**
   * Updates Lucky Spin wheel configuration (`PUT /admin/lucky-spin/config`).
   *
   * @param input - Validated wheel configuration payload.
   * @returns Updated `AdminLuckySpinConfigDto`.
   */
  async updateLuckySpinConfig(
    input: AdminUpdateLuckySpinConfigInput,
  ): Promise<AdminLuckySpinConfigDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-spin-config'));
    const response = await axiosClient.put<unknown>('/admin/lucky-spin/config', input, config);
    return parseLuckySpinConfig(response.data);
  },

  /**
   * Lists Lucky Spin reward slots (`GET /admin/lucky-spin/rewards`).
   *
   * @param configVersion - Optional version filter (`DRAFT` or `PUBLISHED`).
   * @returns Sorted list of `AdminLuckySpinRewardItemDto`.
   */
  async getLuckySpinRewards(configVersion?: number): Promise<AdminLuckySpinRewardItemDto[]> {
    const params = cleanQueryParams(configVersion ? { configVersion } : undefined);
    const response = await axiosClient.get<unknown>('/admin/lucky-spin/rewards', { params });
    const items = mapParsedItems(extractArrayItems(response.data), parseLuckySpinRewardItem);
    return items.toSorted((a, b) => a.sortOrder - b.sortOrder);
  },

  /**
   * Adds a new reward slot to the DRAFT wheel (`POST /admin/lucky-spin/rewards`).
   *
   * @param input - Validated reward slot payload.
   * @returns Created `AdminLuckySpinRewardItemDto`.
   */
  async createLuckySpinReward(
    input: AdminUpsertLuckySpinRewardInput,
  ): Promise<AdminLuckySpinRewardItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-spin-slot-add'));
    const response = await axiosClient.post<unknown>('/admin/lucky-spin/rewards', input, config);
    const parsed = parseLuckySpinRewardItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi thêm ô quà vòng quay không hợp lệ');
  },

  /**
   * Updates a DRAFT reward slot (`PATCH /admin/lucky-spin/rewards/:id`).
   *
   * @param input - Reward slot `id` and updated weight/reward fields.
   * @returns Updated `AdminLuckySpinRewardItemDto`.
   */
  async updateLuckySpinReward(
    input: AdminUpsertLuckySpinRewardInput & { id: number },
  ): Promise<AdminLuckySpinRewardItemDto> {
    const { id, ...body } = input;
    const config = buildIdempotentConfig(createIdempotencyKey('admin-spin-slot-edit'));
    const response = await axiosClient.patch<unknown>(
      `/admin/lucky-spin/rewards/${id}`,
      body,
      config,
    );
    const parsed = parseLuckySpinRewardItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi cập nhật ô quà vòng quay không hợp lệ');
  },

  /**
   * Deletes a DRAFT reward slot (`DELETE /admin/lucky-spin/rewards/:id`).
   *
   * @param input - Target slot `id` and optional `reason`.
   * @returns Deletion result including `deletionMode`.
   */
  async deleteLuckySpinReward(input: {
    id: number;
    reason?: string;
  }): Promise<AdminDeleteLuckySpinRewardResponseDto> {
    const response = await axiosClient.delete<unknown>(
      `/admin/lucky-spin/rewards/${input.id}`,
      buildDeleteConfig('admin-spin-slot-del', input.reason),
    );
    const modeInfo = parseDeletionMode(response.data, 'HARD_DELETED');
    return {
      id: input.id,
      deletionMode: modeInfo.deletionMode,
      message: modeInfo.message,
    };
  },

  /**
   * Publishes the DRAFT Lucky Spin configuration (`POST /admin/lucky-spin/publish`).
   *
   * @param input - Optional `configVersion` and `reason`.
   * @returns Updated published `AdminLuckySpinConfigDto`.
   */
  async publishLuckySpin(input: AdminPublishLuckySpinInput): Promise<AdminLuckySpinConfigDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-spin-publish'));
    const response = await axiosClient.post<unknown>('/admin/lucky-spin/publish', input, config);
    return parseLuckySpinConfig(response.data);
  },

  /**
   * Fetches Lucky Spin statistics (`GET /admin/lucky-spin/statistics`).
   *
   * @returns Normalized `AdminLuckySpinStatisticsDto`.
   */
  async getLuckySpinStatistics(): Promise<AdminLuckySpinStatisticsDto> {
    const response = await axiosClient.get<unknown>('/admin/lucky-spin/statistics');
    return parseLuckySpinStatistics(response.data);
  },

  // ===========================================================================
  // MỤC 6 — Quản lý Kho Voucher & Lịch sử sử dụng (/admin/vouchers)
  // ===========================================================================

  /**
   * Lists voucher campaigns (`GET /admin/vouchers`).
   *
   * @param query - Optional `page`, `limit`, `status`, `sourceType`, and `search`.
   * @returns Paginated `AdminVoucherItemDto` list.
   */
  async getVouchers(query?: AdminVouchersQueryParams): Promise<AdminVouchersResponseDto> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/vouchers', { params });
    const items = mapParsedItems(extractArrayItems(response.data), parseAdminVoucherItem);
    return {
      items,
      meta: extractPaginationMeta(response.data, items.length),
    };
  },

  /**
   * Fetches full details and code-pool metrics for a single voucher (`GET /admin/vouchers/:id`).
   *
   * @param voucherId - Target voucher ID.
   * @returns Normalized `AdminVoucherItemDto`.
   */
  async getVoucherDetail(voucherId: string): Promise<AdminVoucherItemDto> {
    const cleanId = encodeURIComponent(voucherId.trim());
    const response = await axiosClient.get<unknown>(`/admin/vouchers/${cleanId}`);
    const parsed = parseAdminVoucherItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Không tìm thấy chi tiết chương trình voucher');
  },

  /**
   * Creates a new voucher campaign (`POST /admin/vouchers`).
   *
   * @param input - Validated voucher campaign payload.
   * @returns Created `AdminVoucherItemDto`.
   */
  async createVoucher(input: AdminCreateVoucherInput): Promise<AdminVoucherItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-voucher-create'));
    const response = await axiosClient.post<unknown>('/admin/vouchers', input, config);
    const parsed = parseAdminVoucherItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi tạo chương trình voucher không hợp lệ');
  },

  /**
   * Updates an existing voucher campaign (`PATCH /admin/vouchers/:id`).
   *
   * @param input - Voucher `id` and mutable fields.
   * @returns Updated `AdminVoucherItemDto`.
   */
  async updateVoucher(input: AdminUpdateVoucherInput): Promise<AdminVoucherItemDto> {
    const { id, ...body } = input;
    const config = buildIdempotentConfig(createIdempotencyKey('admin-voucher-update'));
    const response = await axiosClient.patch<unknown>(
      `/admin/vouchers/${encodeURIComponent(id.trim())}`,
      body,
      config,
    );
    const parsed = parseAdminVoucherItem(unwrapDataEnvelope(response.data));
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi cập nhật voucher không hợp lệ');
  },

  /**
   * Deletes or archives a voucher campaign (`DELETE /admin/vouchers/:id`).
   *
   * @param input - Target voucher `id` and optional `reason`.
   * @returns Deletion result (`HARD_DELETED` or `ARCHIVED`).
   */
  async deleteVoucher(input: {
    id: string;
    reason?: string;
    permanent?: boolean;
  }): Promise<AdminDeleteVoucherResponseDto> {
    const cleanId = input.id.trim();
    const deleteConfig = buildDeleteConfig('admin-voucher-del', input.reason);
    const permanent = Boolean(input.permanent);
    const response = await axiosClient.delete<unknown>(
      `/admin/vouchers/${encodeURIComponent(cleanId)}`,
      {
        ...deleteConfig,
        ...(permanent ? { params: { permanent: 'true' } } : {}),
        data: {
          ...deleteConfig.data,
          ...(permanent ? { permanent: true } : {}),
        },
      },
    );
    const modeInfo = parseDeletionMode(response.data, 'ARCHIVED');
    return {
      id: cleanId,
      deletionMode: modeInfo.deletionMode,
      message: modeInfo.message,
    };
  },

  /**
   * Bulk imports voucher promo codes (`POST /admin/vouchers/:id/codes/import`).
   *
   * @param input - Target `voucherId` plus `codes[]` or `csvContent`.
   * @returns Imported count and updated code-pool counts.
   */
  async importVoucherCodes(
    input: AdminImportVoucherCodesInput,
  ): Promise<AdminImportVoucherCodesResponseDto> {
    const { voucherId, ...body } = input;
    const cleanId = voucherId.trim();
    const config = buildIdempotentConfig(createIdempotencyKey('admin-voucher-import'));
    const response = await axiosClient.post<unknown>(
      `/admin/vouchers/${encodeURIComponent(cleanId)}/codes/import`,
      body,
      config,
    );
    const unwrapped = unwrapDataEnvelope(response.data);
    const rec = isRecord(unwrapped) ? unwrapped : {};

    return {
      voucherId: cleanId,
      importedCount: readNumber(rec, 'importedCount', input.codes?.length ?? 0),
      duplicateSkippedCount: readNumber(rec, 'duplicateSkippedCount', 0),
      availablePoolCodes: readNumber(rec, 'availablePoolCodes', 0),
      totalPoolCodes: readNumber(rec, 'totalPoolCodes', 0),
    };
  },

  /**
   * Lists masked voucher redemption records (`GET /admin/voucher-redemptions`).
   *
   * @param query - Optional `voucherId`, `userId`, `status`, `search`, `page`, `limit`.
   * @returns Paginated `AdminVoucherRedemptionItemDto` list.
   */
  async getVoucherRedemptions(
    query?: AdminVoucherRedemptionsQueryParams,
  ): Promise<AdminVoucherRedemptionsResponseDto> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/voucher-redemptions', { params });
    const items = mapParsedItems(extractArrayItems(response.data), parseVoucherRedemptionItem);
    return {
      items,
      meta: extractPaginationMeta(response.data, items.length),
    };
  },

  // ===========================================================================
  // MỤC 7 — Cấu hình tỉ lệ đổi Xu → VND & Hạn mức rút tiền
  // ===========================================================================

  /**
   * Fetches active conversion rule, `latestVersion`, and rule history (`GET /admin/coin-conversion-rules`).
   *
   * @returns Normalized `AdminCoinConversionRulesResponseDto`.
   */
  async getCoinConversionRules(): Promise<AdminCoinConversionRulesResponseDto> {
    const response = await axiosClient.get<unknown>('/admin/coin-conversion-rules');
    const unwrapped = unwrapDataEnvelope(response.data);
    const root = isRecord(unwrapped) ? unwrapped : {};
    const history = Array.isArray(root.history)
      ? mapParsedItems(root.history, parseCoinConversionRuleItem)
      : mapParsedItems(extractArrayItems(root), parseCoinConversionRuleItem);
    const activeRule = isRecord(root.activeRule)
      ? parseCoinConversionRuleItem(root.activeRule)
      : (history[0] ?? null);
    const latestVersion = readNumber(root, 'latestVersion', activeRule?.version ?? 0);

    return {
      activeRule,
      latestVersion,
      history,
    };
  },

  /**
   * Creates a new Coin → VND conversion rule version (`POST /admin/coin-conversion-rules`).
   *
   * @param input - Validated conversion rule payload with `expectedVersion`.
   * @returns Created `AdminCoinConversionRuleItemDto`.
   */
  async createCoinConversionRule(
    input: AdminCreateCoinConversionRuleInput,
  ): Promise<AdminCoinConversionRuleItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-conv-rule'));
    const response = await axiosClient.post<unknown>('/admin/coin-conversion-rules', input, config);
    const unwrapped = unwrapDataEnvelope(response.data);
    const target =
      isRecord(unwrapped) && isRecord(unwrapped.activeRule) ? unwrapped.activeRule : unwrapped;
    const parsed = parseCoinConversionRuleItem(target);
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi tạo quy tắc quy đổi xu không hợp lệ');
  },

  /**
   * Fetches withdrawal quota, cooldown, and auto-reject settings (`GET /admin/withdrawal-settings`).
   *
   * @returns Normalized `AdminWithdrawalSettingsResponseDto`.
   */
  async getWithdrawalSettings(): Promise<AdminWithdrawalSettingsResponseDto> {
    const response = await axiosClient.get<unknown>('/admin/withdrawal-settings');
    const unwrapped = unwrapDataEnvelope(response.data);
    const root = isRecord(unwrapped) ? unwrapped : {};
    const history = Array.isArray(root.history)
      ? mapParsedItems(root.history, parseWithdrawalSettingsItem)
      : [];
    const activeSettings = isRecord(root.activeSettings)
      ? parseWithdrawalSettingsItem(root.activeSettings)
      : parseWithdrawalSettingsItem(root);
    const latestVersion = readNumber(root, 'latestVersion', activeSettings?.version ?? 0);

    return {
      activeSettings,
      latestVersion,
      history,
    };
  },

  /**
   * Updates withdrawal quota & cooldown settings (`PUT /admin/withdrawal-settings`).
   *
   * @param input - Validated withdrawal settings payload with `expectedVersion`.
   * @returns Updated `AdminWithdrawalSettingsDto`.
   */
  async updateWithdrawalSettings(
    input: AdminUpdateWithdrawalSettingsInput,
  ): Promise<AdminWithdrawalSettingsDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-wd-settings'));
    const response = await axiosClient.put<unknown>('/admin/withdrawal-settings', input, config);
    const unwrapped = unwrapDataEnvelope(response.data);
    const target =
      isRecord(unwrapped) && isRecord(unwrapped.activeSettings)
        ? unwrapped.activeSettings
        : unwrapped;
    const parsed = parseWithdrawalSettingsItem(target);
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi cập nhật hạn mức rút tiền không hợp lệ');
  },

  // ===========================================================================
  // MỤC 8 — Duyệt yêu cầu rút tiền User (/admin/withdrawals)
  // ===========================================================================

  /**
   * Lists user withdrawal requests (`GET /admin/withdrawals`).
   *
   * @param query - Optional `status`, `userId`, `search`, `page`, `limit`.
   * @returns Paginated `AdminWithdrawalItemDto` list.
   */
  async getWithdrawals(query?: AdminWithdrawalsQueryParams): Promise<AdminWithdrawalsResponseDto> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/withdrawals', {
      params,
    });
    const items = mapParsedItems(extractArrayItems(response.data), parseAdminWithdrawalItem);
    const metaField = 'meta' in response && isRecord(response.meta) ? response.meta : null;
    const metaInput = metaField ? { meta: metaField } : response.data;
    return {
      items,
      meta: extractPaginationMeta(metaInput, items.length),
    };
  },

  /**
   * Fetches full details and timeline of a single withdrawal order (`GET /admin/withdrawals/:id`).
   *
   * @param withdrawalId - Target withdrawal order ID.
   * @returns Normalized `AdminWithdrawalItemDto`.
   */
  async getWithdrawalDetail(withdrawalId: string): Promise<AdminWithdrawalItemDto> {
    const cleanId = encodeURIComponent(withdrawalId.trim());
    const response = await axiosClient.get<unknown>(`/admin/withdrawals/${cleanId}`);
    const parsed = parseAdminWithdrawalItem(response.data);
    if (parsed) {
      return parsed;
    }
    throw new Error('Không tìm thấy chi tiết yêu cầu rút tiền');
  },

  /**
   * Approves a `PENDING` withdrawal and triggers automatic payOS Payout (`POST /admin/withdrawals/:id/approve`).
   * Never sends `skipAutoPayout: true`.
   *
   * @param input - Withdrawal `id`, `expectedStatus: 'PENDING'`, optional `expectedVersion`, `reason`, `note`.
   * @returns Updated `AdminWithdrawalItemDto` (`PAID` or `PROCESSING_PAYOUT`).
   */
  async approveWithdrawal(input: AdminApproveWithdrawalInput): Promise<AdminWithdrawalItemDto> {
    const cleanId = encodeURIComponent(input.id.trim());
    const config = buildIdempotentConfig(createIdempotencyKey('admin-wd-approve'));
    const body: {
      expectedStatus: 'PENDING';
      expectedVersion?: number;
      reason?: string;
      note?: string;
    } = {
      expectedStatus: 'PENDING',
    };
    if (typeof input.expectedVersion === 'number' && input.expectedVersion >= 1) {
      body.expectedVersion = input.expectedVersion;
    }
    if (input.reason && input.reason.trim().length > 0) {
      body.reason = input.reason.trim();
    }
    if (input.note && input.note.trim().length > 0) {
      body.note = input.note.trim();
    }

    const response = await axiosClient.post<unknown>(
      `/admin/withdrawals/${cleanId}/approve`,
      body,
      config,
    );
    const parsed = parseAdminWithdrawalItem(response.data);
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi duyệt yêu cầu rút tiền không hợp lệ');
  },

  /**
   * Rejects a `PENDING` withdrawal and unlocks reserved coins back to user (`POST /admin/withdrawals/:id/reject`).
   *
   * @param input - Withdrawal `id`, `expectedStatus: 'PENDING'`, mandatory `reason` (`>= 3` chars), and optional `note`.
   * @returns Updated `AdminWithdrawalItemDto` (`REJECTED`).
   */
  async rejectWithdrawal(input: AdminRejectWithdrawalInput): Promise<AdminWithdrawalItemDto> {
    const cleanId = encodeURIComponent(input.id.trim());
    const config = buildIdempotentConfig(createIdempotencyKey('admin-wd-reject'));
    const body: {
      expectedStatus: 'PENDING';
      expectedVersion?: number;
      reason: string;
      note?: string;
    } = {
      expectedStatus: 'PENDING',
      reason: input.reason.trim(),
    };
    if (typeof input.expectedVersion === 'number' && input.expectedVersion >= 1) {
      body.expectedVersion = input.expectedVersion;
    }
    if (input.note && input.note.trim().length > 0) {
      body.note = input.note.trim();
    }

    const response = await axiosClient.post<unknown>(
      `/admin/withdrawals/${cleanId}/reject`,
      body,
      config,
    );
    const parsed = parseAdminWithdrawalItem(response.data);
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi từ chối yêu cầu rút tiền không hợp lệ');
  },

  /**
   * Fetches decrypted beneficiary bank account info and exact-amount VietQR image URL
   * for manual Admin bank transfer (`GET /admin/withdrawals/:id/manual-transfer-info`).
   *
   * @param withdrawalId - Target withdrawal order ID.
   * @returns Normalized `AdminManualTransferInfoDto` with VietQR URL and transfer details.
   */
  async getWithdrawalManualTransferInfo(withdrawalId: string): Promise<AdminManualTransferInfoDto> {
    const cleanId = encodeURIComponent(withdrawalId.trim());
    const response = await axiosClient.get<unknown>(
      `/admin/withdrawals/${cleanId}/manual-transfer-info`,
    );
    const parsed = parseAdminManualTransferInfo(response.data);
    if (parsed) {
      return parsed;
    }
    throw new Error('Không thể tải thông tin chuyển tiền thủ công và mã VietQR');
  },

  /**
   * Confirms manual bank transfer completion with a mandatory uploaded bill/receipt image
   * (`POST /admin/withdrawals/:id/manual-transfer/confirm`, `multipart/form-data`).
   *
   * @param input - Withdrawal `id`, required bill `file`, optional `bankTransferReference`, `note`, and `expectedVersion`.
   * @returns Updated `AdminWithdrawalItemDto` (`PAID`, `payoutMethod: 'MANUAL'`, with Admin-only `billImageUrl`).
   */
  async confirmManualWithdrawalTransfer(
    input: AdminConfirmManualTransferInput,
  ): Promise<AdminWithdrawalItemDto> {
    const cleanId = encodeURIComponent(input.id.trim());
    const formData = new FormData();
    formData.append('file', input.file);
    if (input.bankTransferReference && input.bankTransferReference.trim().length > 0) {
      formData.append('bankTransferReference', input.bankTransferReference.trim());
    }
    if (input.note && input.note.trim().length > 0) {
      formData.append('note', input.note.trim());
    }
    if (typeof input.expectedVersion === 'number' && input.expectedVersion >= 1) {
      formData.append('expectedVersion', String(input.expectedVersion));
    }

    const idempotent = buildIdempotentConfig(createIdempotencyKey('admin-wd-manual-confirm'));
    const response = await axiosClient.post<unknown>(
      `/admin/withdrawals/${cleanId}/manual-transfer/confirm`,
      formData,
      {
        headers: {
          ...idempotent.headers,
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60_000,
      },
    );
    const parsed = parseAdminWithdrawalItem(response.data);
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi xác nhận chuyển tiền thủ công không hợp lệ');
  },

  // ===========================================================================
  // MỤC 9 — Theo dõi Ví xu & Sổ cái biến động xu User (/admin/wallets & ledger)
  // ===========================================================================

  /**
   * Fetches coin circulation overview from `GET /admin/billing/dashboard`.
   *
   * @returns Normalized `AdminDashboardCoinsSummaryDto`.
   */
  async getBillingDashboardSummary(): Promise<AdminDashboardCoinsSummaryDto> {
    const response = await axiosClient.get<unknown>('/admin/billing/dashboard');
    return parseDashboardCoinsSummary(response.data);
  },

  /**
   * Lists user wallets (`GET /admin/wallets`).
   *
   * @param query - Optional `userId`, `minBalance`, `sort`, `page`, `limit`.
   * @returns Paginated `AdminUserWalletListItemDto` list.
   */
  async getUserWallets(query?: AdminUserWalletsQueryParams): Promise<AdminUserWalletsResponseDto> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/wallets', { params });
    const items = mapParsedItems(extractArrayItems(response.data), parseAdminUserWalletItem);
    return {
      items,
      meta: extractPaginationMeta(response.data, items.length),
    };
  },

  /**
   * Lists immutable coin ledger entries (`GET /admin/wallet/ledger` — 100% Read-Only).
   *
   * @param query - Optional `userId`, `type`, `reasonCode`, `refType`, `refId`, `from`, `to`, `sort`.
   * @returns Paginated `AdminWalletLedgerItemDto` list.
   */
  async getWalletLedger(
    query?: AdminWalletLedgerQueryParams,
  ): Promise<AdminWalletLedgerResponseDto> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/wallet/ledger', { params });
    const items = mapParsedItems(extractArrayItems(response.data), parseAdminWalletLedgerItem);
    return {
      items,
      meta: extractPaginationMeta(response.data, items.length),
    };
  },

  // ===========================================================================
  // MỤC 10 — Theo dõi giới thiệu bạn bè — Read-Only (/admin/referrals)
  // ===========================================================================

  /**
   * Lists referral records and summary KPIs (`GET /admin/referrals` — Read-Only).
   *
   * @param query - Optional `status`, `referrerUserId`, `referredUserId`, `referralCode`, `search`, `page`, `limit`.
   * @returns Summary KPIs, enriched referral items, and pagination metadata.
   */
  async getReferrals(query?: AdminReferralsQueryParams): Promise<AdminReferralsResponseDto> {
    const params = cleanQueryParams(query);
    const response = await axiosClient.get<unknown>('/admin/referrals', { params });
    const items = mapParsedItems(extractArrayItems(response.data), parseAdminReferralItem);
    return {
      summary: parseAdminReferralSummary(response.data),
      items,
      meta: extractPaginationMeta(response.data, items.length),
    };
  },

  // ===========================================================================
  // MỤC 11 — Cấu hình thưởng xu khi mời bạn (/admin/coin-settings)
  // ===========================================================================

  /**
   * Fetches referral & daily check-in coin settings (`GET /admin/coin-settings`).
   *
   * @returns `latestVersion`, `activeSettings`, `scheduledSettings`, and `history`.
   */
  async getCoinSettings(): Promise<AdminCoinSettingsResponseDto> {
    const response = await axiosClient.get<unknown>('/admin/coin-settings');
    const unwrapped = unwrapDataEnvelope(response.data);
    const root = isRecord(unwrapped) ? unwrapped : {};
    const scheduledSettings = Array.isArray(root.scheduledSettings)
      ? mapParsedItems(root.scheduledSettings, parseCoinSettingsVersionItem)
      : [];
    const history = Array.isArray(root.history)
      ? mapParsedItems(root.history, parseCoinSettingsVersionItem)
      : [];
    const activeSettings = isRecord(root.activeSettings)
      ? parseCoinSettingsVersionItem(root.activeSettings)
      : parseCoinSettingsVersionItem(root);
    const latestVersion = readNumber(root, 'latestVersion', activeSettings?.version ?? 0);

    return {
      latestVersion,
      activeSettings,
      scheduledSettings,
      history,
    };
  },

  /**
   * Updates referral & coin settings (`PUT /admin/coin-settings`) with `expectedVersion`.
   *
   * @param input - Validated coin settings payload preserving `checkin` & `luckySpin`.
   * @returns Updated `AdminCoinSettingsVersionItemDto`.
   */
  async updateCoinSettings(
    input: AdminUpdateCoinSettingsInput,
  ): Promise<AdminCoinSettingsVersionItemDto> {
    const config = buildIdempotentConfig(createIdempotencyKey('admin-coin-settings'));
    const response = await axiosClient.put<unknown>('/admin/coin-settings', input, config);
    const unwrapped = unwrapDataEnvelope(response.data);
    const target =
      isRecord(unwrapped) && isRecord(unwrapped.activeSettings)
        ? unwrapped.activeSettings
        : unwrapped;
    const parsed = parseCoinSettingsVersionItem(target);
    if (parsed) {
      return parsed;
    }
    throw new Error('Phản hồi cập nhật cấu hình thưởng xu không hợp lệ');
  },
};
