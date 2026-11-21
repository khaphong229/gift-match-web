/**
 * Định nghĩa kiểu dữ liệu, hợp đồng DTO cho Vòng Quay May Mắn (`SVC-5`)
 * và hàm thuần tính góc dừng bánh xe SVG khớp tâm múi trúng thưởng.
 */

import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';

const FULL_ROTATION_DEG = 360;
const MIN_SPIN_REVOLUTIONS = 5;

/**
 * Reward categories supported by `SVC-5` Lucky Spin slots and spin outcomes.
 *
 * @public
 */
export type LuckySpinRewardType = 'COIN' | 'EMPTY' | 'NONE' | 'EXTRA_SPIN' | 'VOUCHER';

/**
 * Execution mode for a Lucky Spin request (`FREE` daily quota or `PAID` Gift Coin spend).
 *
 * @public
 */
export type LuckySpinMode = 'FREE' | 'PAID';

/**
 * Public wheel slot definition returned inside `GET /wallet/lucky-spin/config`.
 *
 * @public
 */
export type LuckySpinPublicSlotDto = {
  slotId: number;
  name: string;
  rewardType: LuckySpinRewardType;
  coinAmount: number;
  extraSpins: number;
  voucherCampaignCode?: string | null;
  probabilityWeight?: number;
};

/**
 * Wheel configuration and spin policy payload returned by `GET /wallet/lucky-spin/config`.
 *
 * @public
 */
export type LuckySpinConfigResponseDto = {
  configVersion: number;
  name: string;
  status: string;
  freeSpinEnabled: boolean;
  paidSpinEnabled: boolean;
  paidSpinCostCoin: number;
  dailyPaidSpinLimit: number | null;
  weightsExposed: boolean;
  slots: LuckySpinPublicSlotDto[];
};

/**
 * Strictly whitelisted request payload accepted by `POST /wallet/lucky-spin`.
 * Never includes client-side reward override fields.
 *
 * @public
 */
export type ExecuteLuckySpinRequestDto = {
  userId: number;
  mode?: LuckySpinMode;
  idempotencyKey?: string;
};

/**
 * Voucher reward details attached when `ExecuteLuckySpinResponseDto.rewardType === 'VOUCHER'`.
 *
 * @public
 */
export type LuckySpinVoucherRewardDto = {
  userVoucherId: string;
  redemptionId: string;
  voucherId: string;
  codePrefix: string;
  title: string;
  maskedCode: string;
  validUntil: string | null;
};

/**
 * Outcome and updated wallet/quota snapshot returned by `POST /wallet/lucky-spin`.
 *
 * @public
 */
export type ExecuteLuckySpinResponseDto = {
  spinLogId: number;
  userId: number;
  mode: LuckySpinMode;
  configVersion: number;
  spinDate: string;
  rewardId: number;
  rewardName: string;
  rewardType: LuckySpinRewardType;
  paidCostCoin: number;
  coinsWon: number;
  netCoinDelta: number;
  extraSpinsWon: number;
  coinBalance: number;
  lockedCoin: number;
  availableCoin: number;
  dailyFreeSpinsTotal: number;
  usedFreeSpinsToday: number;
  remainingFreeSpinsToday: number;
  debitLedgerId: number | null;
  rewardLedgerId: number | null;
  voucherReward?: LuckySpinVoucherRewardDto | null;
  idempotentReplay?: boolean;
};

/**
 * Query parameters accepted by `GET /wallet/lucky-spin/history` (`userId` is mandatory).
 *
 * @public
 */
export type LuckySpinHistoryQueryParams = {
  userId: number;
  page?: number;
  limit?: number;
  mode?: LuckySpinMode;
  rewardType?: LuckySpinRewardType;
  fromDate?: string;
  toDate?: string;
};

/**
 * Daily free and paid spin quota counters returned inside `GET /wallet/lucky-spin/history`.
 *
 * @public
 */
export type LuckySpinTodayQuotaDto = {
  todayDate: string;
  baseDailyFreeSpins: number;
  extraFreeSpinsWonToday: number;
  totalDailyFreeSpins: number;
  usedFreeSpinsToday: number;
  remainingFreeSpinsToday: number;
  usedPaidSpinsToday: number;
};

/**
 * Single spin log entry returned inside `GET /wallet/lucky-spin/history`.
 *
 * @public
 */
export type LuckySpinHistoryItemDto = {
  spinLogId: number;
  spinDate: string;
  mode: LuckySpinMode;
  configVersion: number;
  rewardId: number;
  rewardName: string;
  rewardType: LuckySpinRewardType;
  paidCostCoin: number;
  coinsWon: number;
  extraSpinsWon: number;
  debitLedgerId: number | null;
  rewardLedgerId: number | null;
  createdAt: string;
};

/**
 * Paginated spin history and today's quota snapshot returned by `GET /wallet/lucky-spin/history`.
 *
 * @public
 */
export type LuckySpinHistoryResponseDto = {
  userId: number;
  todayQuota: LuckySpinTodayQuotaDto;
  items: LuckySpinHistoryItemDto[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/**
 * Domain error codes returned by `SVC-5` Lucky Spin endpoints.
 *
 * @public
 */
export type LuckySpinErrorCode =
  | 'DAILY_FREE_SPIN_QUOTA_EXCEEDED'
  | 'PAID_SPIN_POLICY_NOT_ENABLED'
  | 'DAILY_PAID_SPIN_LIMIT_EXCEEDED'
  | 'INSUFFICIENT_COIN_BALANCE'
  | 'LUCKY_SPIN_CONFIG_INVALID_WEIGHTS'
  | 'CLIENT_OUTCOME_OVERRIDE_FORBIDDEN';

/**
 * Internal screen inside `LuckySpinModal` (`wheel` primary screen vs `history` sub-screen).
 *
 * @public
 */
export type LuckySpinModalView = 'wheel' | 'history';

/**
 * Filter tab option for spin mode in `LuckySpinHistoryPanel`.
 *
 * @public
 */
export type LuckySpinHistoryModeFilter = 'ALL' | LuckySpinMode;

/**
 * Filter option for spin reward type in `LuckySpinHistoryPanel`.
 *
 * @public
 */
export type LuckySpinHistoryRewardFilter = 'ALL' | LuckySpinRewardType;

/**
 * Active filter state for `LuckySpinHistoryPanel`.
 *
 * @public
 */
export type LuckySpinHistoryFiltersState = {
  page: number;
  limit: number;
  mode: LuckySpinHistoryModeFilter;
  rewardType: LuckySpinHistoryRewardFilter;
  fromDate: string;
  toDate: string;
};

type LuckySpinAsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/**
 * Redux state shape for the Lucky Spin feature (`state.luckySpin`).
 *
 * @public
 */
export type LuckySpinState = {
  activeView: LuckySpinModalView;

  config: LuckySpinConfigResponseDto | null;
  configStatus: LuckySpinAsyncStatus;
  configError: string | null;
  configErrorCode: LuckySpinErrorCode | null;

  spinStatus: LuckySpinAsyncStatus;
  isWheelAnimating: boolean;
  wheelRotationDeg: number;
  pendingSpinResult: ExecuteLuckySpinResponseDto | null;
  lastSpinResult: ExecuteLuckySpinResponseDto | null;
  isRewardModalOpen: boolean;
  spinError: string | null;
  spinErrorCode: LuckySpinErrorCode | null;

  todayQuota: LuckySpinTodayQuotaDto | null;
  historyItems: LuckySpinHistoryItemDto[];
  historyPage: number;
  historyLimit: number;
  historyTotal: number;
  historyTotalPages: number;
  historyStatus: LuckySpinAsyncStatus;
  historyError: string | null;
  historyFilters: LuckySpinHistoryFiltersState;
};

const KNOWN_LUCKY_SPIN_ERROR_CODES: readonly LuckySpinErrorCode[] = [
  'DAILY_FREE_SPIN_QUOTA_EXCEEDED',
  'PAID_SPIN_POLICY_NOT_ENABLED',
  'DAILY_PAID_SPIN_LIMIT_EXCEEDED',
  'INSUFFICIENT_COIN_BALANCE',
  'LUCKY_SPIN_CONFIG_INVALID_WEIGHTS',
  'CLIENT_OUTCOME_OVERRIDE_FORBIDDEN',
];

/**
 * Calculates the cumulative clockwise CSS rotation angle so the winning slot stops directly
 * beneath the 12 o'clock pointer after at least 5 full revolutions.
 *
 * @param currentDeg - Current cumulative wheel rotation angle in degrees.
 * @param slots - Ordered wheel slots from `GET /wallet/lucky-spin/config` (slot 0 centered at 12 o'clock).
 * @param winningSlotId - Server-selected `rewardId` matching `slot.slotId`.
 * @returns Next cumulative clockwise rotation angle in degrees.
 */
export const calculateWheelTargetRotation = (
  currentDeg: number,
  slots: readonly LuckySpinPublicSlotDto[],
  winningSlotId: number,
): number => {
  const safeCurrentDeg = Number.isFinite(currentDeg) ? currentDeg : 0;
  const baseRevolutionsDeg = MIN_SPIN_REVOLUTIONS * FULL_ROTATION_DEG;

  if (slots.length === 0) {
    return safeCurrentDeg + baseRevolutionsDeg;
  }

  const winningIndex = slots.findIndex((slot) => slot.slotId === winningSlotId);
  if (winningIndex === -1) {
    return safeCurrentDeg + baseRevolutionsDeg;
  }

  const sliceDeg = FULL_ROTATION_DEG / slots.length;
  const slotCenterClockwiseDeg = (winningIndex * sliceDeg) % FULL_ROTATION_DEG;
  const targetNormalizedDeg = (FULL_ROTATION_DEG - slotCenterClockwiseDeg) % FULL_ROTATION_DEG;
  const currentNormalizedDeg =
    ((safeCurrentDeg % FULL_ROTATION_DEG) + FULL_ROTATION_DEG) % FULL_ROTATION_DEG;
  const forwardDeltaDeg =
    (targetNormalizedDeg - currentNormalizedDeg + FULL_ROTATION_DEG) % FULL_ROTATION_DEG;

  return safeCurrentDeg + baseRevolutionsDeg + forwardDeltaDeg;
};

/**
 * Extracts a positive integer `userId` from wallet overview or authenticated user state.
 *
 * @param options - Candidate user IDs from `state.wallet.wallet?.userId` and `state.auth.user?.id`.
 * @returns Positive integer `userId` when available, otherwise `null`.
 */
export const resolveNumericUserId = (options: {
  walletUserId?: number | null;
  authUserId?: number | string | null;
}): number | null => {
  if (
    typeof options.walletUserId === 'number' &&
    Number.isFinite(options.walletUserId) &&
    options.walletUserId > 0
  ) {
    return Math.trunc(options.walletUserId);
  }

  if (
    typeof options.authUserId === 'number' &&
    Number.isFinite(options.authUserId) &&
    options.authUserId > 0
  ) {
    return Math.trunc(options.authUserId);
  }

  if (typeof options.authUserId === 'string') {
    const trimmed = options.authUserId.trim();
    if (trimmed.length > 0) {
      const parsed = Number(trimmed);
      if (Number.isInteger(parsed) && parsed > 0) {
        return parsed;
      }
    }
  }

  return null;
};

/**
 * Matches a structured `BillingApiErrorInfo` against known `SVC-5` Lucky Spin business error codes.
 *
 * @param errorInfo - Normalized API error object from `extractBillingError`.
 * @returns Matched `LuckySpinErrorCode` when recognized, otherwise `null`.
 */
export const resolveLuckySpinErrorCode = (
  errorInfo: BillingApiErrorInfo | null | undefined,
): LuckySpinErrorCode | null => {
  if (!errorInfo) {
    return null;
  }

  const upperCode = errorInfo.errorCode.toUpperCase();
  const upperMessage = errorInfo.message.toUpperCase();

  for (const knownCode of KNOWN_LUCKY_SPIN_ERROR_CODES) {
    if (upperCode === knownCode || upperMessage.includes(knownCode)) {
      return knownCode;
    }
  }

  return null;
};
