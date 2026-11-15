/**
 * Kiểu dữ liệu dùng chung cho phân hệ Admin Billing & Gift Coin (`M09` & `M10` — `SVC-5`),
 * bao gồm phân trang, hộp thoại xác nhận xóa bắt buộc (`AdminDeleteConfirmModal`),
 * chế độ xóa an toàn (`HARD_DELETED` / `SOFT_DELETED` / `ARCHIVED`) và tổng quan xu trên Dashboard.
 */

import type { WithdrawalPaginationMetaDto } from '@/features/wallet/types/withdrawal.types';

/**
 * Standard lifecycle status for async Admin Billing operations.
 *
 * @public
 */
export type AdminAsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/**
 * Backend-returned deletion safety mode when removing an Admin entity.
 *
 * @public
 */
export type AdminDeletionMode = 'HARD_DELETED' | 'SOFT_DELETED' | 'ARCHIVED';

/**
 * Standard pagination metadata shared across Admin list endpoints (reuses `WithdrawalPaginationMetaDto`).
 *
 * @public
 */
export type AdminPaginationMetaDto = WithdrawalPaginationMetaDto;

/**
 * Discriminated union describing every deletion target that MUST pass through `AdminDeleteConfirmModal`
 * before executing an API `DELETE` or clearing/removing bulk draft entries.
 *
 * @public
 */
export type AdminDeleteConfirmTarget =
  | {
      kind: 'BANK';
      id: number;
      bankCode: string;
      bankName: string;
      bankBin: string;
      activeMandateCount: number;
    }
  | {
      kind: 'REWARD_VIDEO';
      videoId: string;
      title: string;
      durationSeconds: number;
      status: string;
    }
  | {
      kind: 'LUCKY_SPIN_REWARD';
      id: number;
      name: string;
      rewardType: string;
      normalizedProbabilityPct: number;
    }
  | {
      kind: 'VOUCHER';
      id: string;
      codePrefix: string;
      title: string;
      issuedCount: number;
      availableQuantity: number;
    }
  | {
      kind: 'BULK_BANK_ROW';
      rowId: string;
      label: string;
    }
  | {
      kind: 'BULK_BANK_CLEAR';
      rowCount: number;
    }
  | {
      kind: 'VOUCHER_IMPORT_CLEAR';
      codeCount: number;
    };

/**
 * Result banner state displayed after an API deletion completes.
 *
 * @public
 */
export type AdminDeletionFeedbackDto = {
  entityKind: 'BANK' | 'REWARD_VIDEO' | 'LUCKY_SPIN_REWARD' | 'VOUCHER';
  entityLabel: string;
  deletionMode: AdminDeletionMode;
  message: string | null;
};

/**
 * Optional coin circulation summary extracted from `GET /admin/billing/dashboard`.
 *
 * @public
 */
export type AdminDashboardCoinsSummaryDto = {
  totalWallets: number;
  totalCirculatingCoins: number;
  totalAvailableCoins: number;
  totalLockedCoins: number;
  totalEarnedCoins: number;
  totalSpentCoins: number;
  pendingWithdrawalsCount: number;
};

/**
 * Version conflict notice shown when an optimistic-locking update receives `409 *_VERSION_CONFLICT`.
 *
 * @public
 */
export type AdminVersionConflictNoticeDto = {
  moduleKey: string;
  errorCode: string;
  message: string;
};
