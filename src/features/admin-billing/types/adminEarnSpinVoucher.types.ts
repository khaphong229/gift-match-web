/**
 * Kiểu dữ liệu & hàm tính xác suất cho cụm Earn, Lucky Spin & Voucher (`M10`):
 * - Mục 4: Quản lý Video nhận xu & Cấu hình xem video (`/admin/reward-videos`)
 * - Mục 5: Quản lý Vòng quay may mắn & Tỉ lệ rơi xu (`/admin/lucky-spin`)
 * - Mục 6: Quản lý Kho Voucher & Lịch sử sử dụng (`/admin/vouchers`)
 */

import type { AdminDeletionMode, AdminPaginationMetaDto } from './adminCommon.types';

/**
 * Publication lifecycle status of an Admin reward video.
 *
 * @public
 */
export type AdminRewardVideoStatus = 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'UNPUBLISHED' | 'ARCHIVED';

/**
 * Response returned by `POST /admin/reward-videos/upload` after uploading to Cloudinary.
 *
 * @public
 */
export type CloudinaryUploadRewardVideoResponseDto = {
  videoUrl: string;
  thumbnailUrl: string;
  cloudinaryPublicId: string;
  durationSeconds: number;
  aspectRatio: string;
  width: number | null;
  height: number | null;
  bytes: number;
  format: string;
  storageDriver?: 'CLOUDINARY' | 'LOCAL';
};

/**
 * Response returned by `POST /admin/reward-videos/upload-thumbnail`.
 *
 * @public
 */
export type CloudinaryUploadRewardThumbnailResponseDto = {
  thumbnailUrl: string;
  cloudinaryPublicId: string;
  bytes: number;
  format: string;
  storageDriver: 'CLOUDINARY' | 'LOCAL';
};

/**
 * Query parameters for `GET /admin/reward-videos`.
 *
 * @public
 */
export type AdminRewardVideosQueryParams = {
  page?: number;
  limit?: number;
  status?: AdminRewardVideoStatus;
  search?: string;
};

/**
 * Reward video record returned by `GET /admin/reward-videos`.
 *
 * @public
 */
export type RewardVideoItemDto = {
  videoId: string;
  title: string;
  description: string | null;
  videoUrl: string;
  thumbnailUrl: string;
  cloudinaryPublicId: string | null;
  durationSeconds: number;
  rewardCoin: number | null;
  aspectRatio: string;
  displayOrder: number;
  status: AdminRewardVideoStatus;
  version: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Paginated response returned by `GET /admin/reward-videos`.
 *
 * @public
 */
export type AdminRewardVideosResponseDto = {
  items: RewardVideoItemDto[];
  meta: AdminPaginationMetaDto;
};

/**
 * Request payload for `POST /admin/reward-videos`.
 *
 * @public
 */
export type AdminCreateRewardVideoInput = {
  title: string;
  description?: string | null;
  videoUrl: string;
  thumbnailUrl: string;
  cloudinaryPublicId?: string | null;
  durationSeconds: number;
  rewardCoin: number;
  aspectRatio?: string;
  displayOrder: number;
  status: 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'UNPUBLISHED';
  reason?: string;
};

/**
 * Request payload for `PATCH /admin/reward-videos/:videoId`.
 *
 * @public
 */
export type AdminUpdateRewardVideoInput = {
  videoId: string;
  expectedVersion: number;
  title?: string;
  description?: string | null;
  videoUrl?: string;
  thumbnailUrl?: string;
  cloudinaryPublicId?: string | null;
  durationSeconds?: number;
  rewardCoin?: number;
  aspectRatio?: string;
  displayOrder?: number;
  status?: 'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'UNPUBLISHED';
  reason?: string;
};

/**
 * Global reward video settings DTO (`GET /admin/video-reward-settings` & `PUT /admin/video-reward-settings`).
 * Coins per view come from each video's `rewardCoin` and the required watch time is the video's
 * original `durationSeconds`; the only daily limit is `maxViewsPerDay` free rewarded views.
 * Note: `repeatRewardAllowed` is locked to `false` by hard domain policy.
 *
 * @public
 */
export type AdminVideoRewardSettingsDto = {
  version: number;
  enabled: boolean;
  maxViewsPerDay: number;
  repeatRewardAllowed: boolean;
  effectiveAt: string | null;
  updatedAt: string | null;
};

/**
 * Request payload for `PUT /admin/video-reward-settings`.
 *
 * @public
 */
export type AdminUpdateVideoRewardSettingsInput = {
  expectedVersion?: number;
  enabled: boolean;
  maxViewsPerDay: number;
  repeatRewardAllowed: false;
  effectiveAt?: string | null;
  changeReason?: string;
};

/**
 * Normalized response returned by `DELETE /admin/reward-videos/:videoId`.
 *
 * @public
 */
export type AdminDeleteRewardVideoResponseDto = {
  videoId: string;
  deletionMode: AdminDeletionMode;
  message: string | null;
};

/**
 * Supported reward slot types on the Lucky Spin wheel.
 *
 * @public
 */
export type AdminLuckySpinRewardType = 'COIN' | 'VOUCHER' | 'EXTRA_SPIN' | 'NONE';

/**
 * Lucky Spin wheel general settings returned by `GET /admin/lucky-spin/config`.
 *
 * @public
 */
export type AdminLuckySpinConfigDto = {
  configVersion: number;
  publishedVersion: number | null;
  draftVersion: number | null;
  name: string;
  dailyFreeSpins: number;
  freeSpinEnabled: boolean;
  paidSpinEnabled: boolean;
  paidSpinCostCoin: number;
  dailyPaidSpinLimit: number;
  exposeWeightsPublicly: boolean;
  effectiveAt: string | null;
  updatedAt: string | null;
};

/**
 * Request payload for `PUT /admin/lucky-spin/config`.
 *
 * @public
 */
export type AdminUpdateLuckySpinConfigInput = {
  configVersion?: number;
  expectedVersion?: number;
  name: string;
  freeSpinEnabled: boolean;
  exposeWeightsPublicly: boolean;
  effectiveAt?: string | null;
  clonePublishedSlots?: boolean;
  changeReason?: string;
};

/**
 * Single reward slot returned by `GET /admin/lucky-spin/rewards`.
 *
 * @public
 */
export type AdminLuckySpinRewardItemDto = {
  id: number;
  configVersion: number;
  name: string;
  label: string | null;
  rewardType: AdminLuckySpinRewardType;
  coinAmount: number;
  extraSpins: number;
  voucherId: string | null;
  probabilityWeight: number;
  normalizedProbabilityPct: number;
  sortOrder: number;
  isActive: boolean;
};

/**
 * Request payload for creating (`POST /admin/lucky-spin/rewards`) or updating (`PATCH /admin/lucky-spin/rewards/:id`)
 * a DRAFT Lucky Spin reward slot.
 *
 * @public
 */
export type AdminUpsertLuckySpinRewardInput = {
  id?: number;
  configVersion?: number;
  name: string;
  label?: string | null;
  rewardType: AdminLuckySpinRewardType;
  coinAmount: number;
  extraSpins: number;
  voucherId?: string | null;
  probabilityWeight: number;
  sortOrder: number;
  isActive: boolean;
  reason?: string;
};

/**
 * Request payload for `POST /admin/lucky-spin/publish`.
 *
 * @public
 */
export type AdminPublishLuckySpinInput = {
  configVersion?: number;
  reason?: string;
};

/**
 * Lifecycle status of a Lucky Spin wheel version.
 *
 * @public
 */
export type AdminLuckySpinWheelStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

/**
 * Complete Lucky Spin wheel version (settings and every reward slot) returned inside `GET /admin/lucky-spin/config`.
 *
 * @public
 */
export type AdminLuckySpinWheelDto = {
  id: number;
  configVersion: number;
  name: string;
  status: AdminLuckySpinWheelStatus;
  dailyFreeSpins: number;
  freeSpinEnabled: boolean;
  paidSpinEnabled: boolean;
  paidSpinCostCoin: number;
  dailyPaidSpinLimit: number;
  exposeWeightsPublicly: boolean;
  effectiveAt: string | null;
  publishedAt: string | null;
  changeReason: string | null;
  totalActiveWeight: number;
  totalNormalizedPct: number;
  slots: AdminLuckySpinRewardItemDto[];
  createdAt: string | null;
  updatedAt: string | null;
};

/**
 * Multi-wheel overview (published wheel plus every DRAFT wheel) parsed from `GET /admin/lucky-spin/config`.
 *
 * @public
 */
export type AdminLuckySpinWheelsOverviewDto = {
  publishedWheel: AdminLuckySpinWheelDto | null;
  draftWheels: AdminLuckySpinWheelDto[];
  maxDraftWheels: number;
  maxTotalProbabilityPct: number;
};

/**
 * Single reward slot row inside `POST /admin/lucky-spin/wheels`.
 *
 * @public
 */
export type AdminCreateLuckySpinWheelSlotInput = {
  name: string;
  rewardType: AdminLuckySpinRewardType;
  probabilityPct: number;
  coinAmount: number;
  extraSpins: number;
  voucherId?: string | null;
  sortOrder: number;
  isActive: boolean;
};

/**
 * Request payload for `POST /admin/lucky-spin/wheels` (creates a whole DRAFT wheel with all slots).
 *
 * @public
 */
export type AdminCreateLuckySpinWheelInput = {
  name: string;
  freeSpinEnabled: boolean;
  exposeWeightsPublicly: boolean;
  changeReason?: string;
  slots: AdminCreateLuckySpinWheelSlotInput[];
};

/**
 * Response returned by `DELETE /admin/lucky-spin/wheels/:configVersion`.
 *
 * @public
 */
export type AdminDeleteLuckySpinWheelResponseDto = {
  deleted: boolean;
  configVersion: number;
  deletedSlotsCount: number;
};

/**
 * Default maximum number of DRAFT wheels kept alongside the published wheel.
 */
export const DEFAULT_MAX_LUCKY_SPIN_DRAFT_WHEELS = 4;

/**
 * Default maximum total drop rate (%) of a single Lucky Spin wheel.
 */
export const DEFAULT_MAX_LUCKY_SPIN_TOTAL_PCT = 100;

/**
 * Sums the drop rate percentages of active slots, rounded to 2 decimals.
 *
 * @param slots - Slots exposing `isActive` and a percentage value.
 * @returns Total active percentage.
 */
export const sumActiveSlotProbabilityPct = (
  slots: readonly { isActive: boolean; probabilityPct: number }[],
): number => {
  let total = 0;
  for (const slot of slots) {
    if (slot.isActive && Number.isFinite(slot.probabilityPct) && slot.probabilityPct > 0) {
      total += slot.probabilityPct;
    }
  }
  return Number(total.toFixed(2));
};

/**
 * Sums the active probability weights (percentages) of a wheel's reward slots.
 *
 * @param slots - Wheel reward slots.
 * @returns Total active percentage.
 */
export const sumWheelActivePct = (
  slots: readonly Pick<AdminLuckySpinRewardItemDto, 'isActive' | 'probabilityWeight'>[],
): number =>
  sumActiveSlotProbabilityPct(
    slots.map((slot) => ({ isActive: slot.isActive, probabilityPct: slot.probabilityWeight })),
  );

/**
 * Breakdown per reward type inside `GET /admin/lucky-spin/statistics`.
 *
 * @public
 */
export type AdminLuckySpinTypeStatDto = {
  rewardType: string;
  count: number;
  percentage: number;
};

/**
 * Statistics summary returned by `GET /admin/lucky-spin/statistics`.
 *
 * @public
 */
export type AdminLuckySpinStatisticsDto = {
  totalSpins: number;
  freeSpins: number;
  paidSpins: number;
  totalCoinsSpent: number;
  totalCoinsRewarded: number;
  totalVouchersIssued: number;
  byRewardType: AdminLuckySpinTypeStatDto[];
};

/**
 * Normalized response returned by `DELETE /admin/lucky-spin/rewards/:id`.
 *
 * @public
 */
export type AdminDeleteLuckySpinRewardResponseDto = {
  id: number;
  deletionMode: AdminDeletionMode;
  message: string | null;
};

/**
 * Live draft probability breakdown calculated client-side while editing Lucky Spin weights.
 *
 * @public
 */
export type DraftLuckySpinProbabilitySummary = {
  totalActiveWeight: number;
  totalCoinProbabilityPct: number;
  activeSlotCount: number;
  slotPercentages: Record<number, number>;
};

/**
 * Computes normalized real-time drop percentages (`weight / sumActiveWeights * 100`)
 * and total `COIN` drop rate across active Lucky Spin slots.
 *
 * @param slots - Current Lucky Spin reward slot items.
 * @returns Total active weight, total COIN probability percentage, active slot count, and per-slot map.
 */
export const calculateDraftSlotProbabilities = (
  slots: readonly Pick<
    AdminLuckySpinRewardItemDto,
    'id' | 'rewardType' | 'probabilityWeight' | 'isActive'
  >[],
): DraftLuckySpinProbabilitySummary => {
  let totalActiveWeight = 0;
  let activeSlotCount = 0;

  for (const slot of slots) {
    if (slot.isActive && Number.isFinite(slot.probabilityWeight) && slot.probabilityWeight > 0) {
      totalActiveWeight += slot.probabilityWeight;
      activeSlotCount += 1;
    }
  }

  const slotPercentages: Record<number, number> = {};
  let totalCoinProbabilityPct = 0;

  for (const slot of slots) {
    if (
      !slot.isActive ||
      totalActiveWeight <= 0 ||
      !Number.isFinite(slot.probabilityWeight) ||
      slot.probabilityWeight <= 0
    ) {
      slotPercentages[slot.id] = 0;
    } else {
      const pct = Number(((slot.probabilityWeight / totalActiveWeight) * 100).toFixed(2));
      slotPercentages[slot.id] = pct;
      if (slot.rewardType === 'COIN') {
        totalCoinProbabilityPct += pct;
      }
    }
  }

  return {
    totalActiveWeight: Number(totalActiveWeight.toFixed(2)),
    totalCoinProbabilityPct: Number(totalCoinProbabilityPct.toFixed(2)),
    activeSlotCount,
    slotPercentages,
  };
};

/**
 * Operational lifecycle status of an Admin voucher campaign.
 *
 * @public
 */
export type AdminVoucherStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'PAUSED'
  | 'EXPIRED'
  | 'DEPLETED'
  | 'ARCHIVED';

/**
 * Benefit payload inside an Admin voucher campaign.
 *
 * @public
 */
export type AdminVoucherBenefitDto = {
  discountType: 'PERCENT' | 'FIXED_VND' | 'GIFT_ITEM';
  discountValue: number;
  maxDiscountVnd?: number | null;
  summary?: string | null;
};

/**
 * Redemption condition rules inside an Admin voucher campaign.
 *
 * @public
 */
export type AdminVoucherConditionsDto = {
  minOrderVnd?: number | null;
  applicablePlatform?: string | null;
  termsText?: string | null;
};

/**
 * Query parameters for `GET /admin/vouchers`.
 *
 * @public
 */
export type AdminVouchersQueryParams = {
  page?: number;
  limit?: number;
  status?: AdminVoucherStatus;
  sourceType?: 'INTERNAL' | 'THIRD_PARTY';
  search?: string;
};

/**
 * Code issuance mode of an Admin voucher campaign:
 * - `'SINGLE_CODE'`: Uses 1 shared promo code for every redemption (no code pool import needed).
 * - `'MULTI_CODE'`: Uses unique promo codes per redemption imported into `voucher_code`.
 *
 * @public
 */
export type AdminVoucherCodeMode = 'MULTI_CODE' | 'SINGLE_CODE';

/**
 * Lifecycle status of an individual promo code inside `voucher_code`.
 *
 * @public
 */
export type AdminVoucherPoolCodeStatus = 'AVAILABLE' | 'ISSUED' | 'REDEEMED' | 'EXPIRED' | 'VOIDED';

/**
 * Individual promo code record inside a `MULTI_CODE` voucher pool (`GET /admin/vouchers/:id`).
 *
 * @public
 */
export type AdminVoucherPoolCodeItemDto = {
  id: string;
  code: string;
  maskedCode: string;
  status: AdminVoucherPoolCodeStatus;
  isUsed: boolean;
  sourceBatchRef: string | null;
  issuedToUserId: number | null;
  issuedAt: string | null;
  redeemedAt: string | null;
  channel: string | null;
  orderOrUsageRef: string | null;
  createdAt: string;
};

/**
 * Voucher campaign record returned by `GET /admin/vouchers` and `GET /admin/vouchers/:id`.
 *
 * @public
 */
export type AdminVoucherItemDto = {
  id: string;
  voucherId: string;
  codePrefix: string;
  title: string;
  description: string | null;
  sourceType: 'INTERNAL' | 'THIRD_PARTY';
  codeMode: AdminVoucherCodeMode;
  singleCodeMasked: string | null;
  /** Plain shared code for `SINGLE_CODE` vouchers (only present on admin detail). */
  singleCode: string | null;
  partnerName: string | null;
  partnerLicenseRef: string | null;
  costCoin: number;
  quantity: number;
  totalQuantity: number;
  availableQuantity: number;
  issuedCount: number;
  redeemedCount: number;
  availablePoolCodes: number;
  assignedPoolCodes: number;
  totalPoolCodes: number;
  remainingQuota: number;
  poolCodes: AdminVoucherPoolCodeItemDto[];
  maxPerUser: number;
  validFrom: string;
  validUntil: string;
  benefit: AdminVoucherBenefitDto;
  conditions: AdminVoucherConditionsDto;
  status: AdminVoucherStatus;
  version: number;
  updatedAt: string;
};

/**
 * Paginated response returned by `GET /admin/vouchers`.
 *
 * @public
 */
export type AdminVouchersResponseDto = {
  items: AdminVoucherItemDto[];
  meta: AdminPaginationMetaDto;
};

/**
 * Request payload for `POST /admin/vouchers`.
 *
 * @public
 */
export type AdminCreateVoucherInput = {
  codePrefix: string;
  title: string;
  description?: string | null;
  sourceType: 'INTERNAL' | 'THIRD_PARTY';
  codeMode?: AdminVoucherCodeMode;
  singleCode?: string | null;
  partnerName?: string | null;
  partnerLicenseRef?: string | null;
  costCoin: number;
  quantity: number;
  maxPerUser: number;
  validFrom: string;
  validUntil: string;
  benefit: AdminVoucherBenefitDto;
  conditions: AdminVoucherConditionsDto;
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED';
  reason?: string;
};

/**
 * Request payload for `PATCH /admin/vouchers/:id`.
 * Note: When `issuedCount > 0`, core financial/benefit fields are locked and `validUntil` may only be extended.
 *
 * @public
 */
export type AdminUpdateVoucherInput = {
  id: string;
  expectedVersion?: number;
  title?: string;
  description?: string | null;
  sourceType?: 'INTERNAL' | 'THIRD_PARTY';
  codeMode?: AdminVoucherCodeMode;
  singleCode?: string | null;
  partnerName?: string | null;
  partnerLicenseRef?: string | null;
  costCoin?: number;
  quantity?: number;
  maxPerUser?: number;
  validFrom?: string;
  validUntil?: string;
  benefit?: AdminVoucherBenefitDto;
  conditions?: AdminVoucherConditionsDto;
  status?: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  reason?: string;
};

/**
 * Request payload for `POST /admin/vouchers/:id/codes/import`.
 *
 * @public
 */
export type AdminImportVoucherCodesInput = {
  voucherId: string;
  codes?: string[];
  csvContent?: string;
  autoGenerateCount?: number;
  sourceBatchRef?: string;
  partnerLicenseRef?: string;
  reason?: string;
};

/**
 * Response returned by `POST /admin/vouchers/:id/codes/import`.
 *
 * @public
 */
export type AdminImportVoucherCodesResponseDto = {
  voucherId: string;
  importedCount: number;
  duplicateSkippedCount: number;
  availablePoolCodes: number;
  totalPoolCodes: number;
};

/**
 * Redemption lifecycle status filter for `GET /admin/voucher-redemptions`.
 *
 * @public
 */
export type AdminVoucherRedemptionStatus = 'ISSUED' | 'USED' | 'EXPIRED' | 'REVOKED';

/**
 * Query parameters for `GET /admin/voucher-redemptions`.
 *
 * @public
 */
export type AdminVoucherRedemptionsQueryParams = {
  page?: number;
  limit?: number;
  voucherId?: string;
  userId?: number;
  status?: AdminVoucherRedemptionStatus;
  search?: string;
};

/**
 * Voucher redemption audit record returned by `GET /admin/voucher-redemptions` (`maskedCode` only).
 *
 * @public
 */
export type AdminVoucherRedemptionItemDto = {
  id: string;
  voucherId: string;
  title: string;
  userId: number;
  user?: { fullName?: string | null; email?: string | null } | null;
  userFullName?: string | null;
  userEmail?: string | null;
  maskedCode: string;
  costCoin: number;
  source: string;
  status: AdminVoucherRedemptionStatus;
  redeemedAt: string;
  usedAt: string | null;
  expiresAt: string | null;
};

/**
 * Paginated response returned by `GET /admin/voucher-redemptions`.
 *
 * @public
 */
export type AdminVoucherRedemptionsResponseDto = {
  items: AdminVoucherRedemptionItemDto[];
  meta: AdminPaginationMetaDto;
};

/**
 * Normalized response returned by `DELETE /admin/vouchers/:id`.
 *
 * @public
 */
export type AdminDeleteVoucherResponseDto = {
  id: string;
  deletionMode: AdminDeletionMode;
  message: string | null;
};
