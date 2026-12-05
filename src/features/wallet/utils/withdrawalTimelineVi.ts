/**
 * Bộ chuẩn hóa hiển thị tiếng Việt cho Nhật ký tiến trình xử lý đơn rút tiền
 * (dùng chung cho cả màn hình người dùng `WithdrawalTimelineDetailStep` và quản trị `AdminWithdrawalDetailModal`).
 */

import type {
  WithdrawalPayoutMethod,
  WithdrawalTimelineEntryDto,
} from '@/features/wallet/types/withdrawal.types';

const ACTION_LABELS_VI: Record<string, string> = {
  WITHDRAWAL_CREATED_AND_COIN_LOCKED: 'Tạo yêu cầu rút tiền & tạm giữ xu',
  ADMIN_APPROVED_WITHDRAWAL: 'Quản trị viên phê duyệt yêu cầu',
  ADMIN_REJECTED_WITHDRAWAL_AND_COIN_UNLOCKED: 'Quản trị viên từ chối & hoàn xu',
  ADMIN_STARTED_PAYOUT: 'Bắt đầu xử lý chuyển khoản',
  ADMIN_PAYOUT_OUTCOME_UNCERTAIN_HOLD_FOR_RECONCILIATION: 'Tạm giữ chờ đối soát ngân hàng',
  ADMIN_MARKED_WITHDRAWAL_PAID: 'Xác nhận đã chuyển khoản thành công',
  ADMIN_MANUAL_TRANSFER_PAID: 'Chuyển khoản thủ công thành công',
  PAYOS_AUTO_PAYOUT_DISPATCHED: 'Đã gửi lệnh chi hộ tự động payOS',
  PAYOS_AUTO_PAYOUT_SETTLED_PAID: 'Chi hộ tự động payOS thành công',
  PAYOS_AUTO_PAYOUT_HELD_FOR_RECONCILIATION: 'Tạm giữ chờ đối soát chi hộ payOS',
  PAYOS_AUTO_PAYOUT_FAILED_AND_COIN_REFUNDED: 'Chi hộ payOS thất bại & đã hoàn xu',
  SYSTEM_AUTO_REJECTED_EXPIRED_PENDING_WITHDRAWAL: 'Tự động từ chối do quá hạn duyệt',
  STATUS_UPDATED: 'Cập nhật trạng thái đơn rút tiền',
};

const formatViInteger = (value: string): string => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return value;
  }
  return new Intl.NumberFormat('vi-VN').format(Math.trunc(numeric));
};

/**
 * Translates a withdrawal timeline entry action code into a readable Vietnamese heading.
 *
 * @param entry - Timeline entry from backend response.
 * @returns Readable Vietnamese step title.
 */
export const formatWithdrawalTimelineActionVi = (
  entry: Pick<WithdrawalTimelineEntryDto, 'action' | 'actionCode' | 'actionLabel' | 'status'>,
): string => {
  const explicitLabel = entry.actionLabel?.trim();
  if (explicitLabel && !/^[A-Z0-9_]+$/u.test(explicitLabel)) {
    return explicitLabel;
  }
  const code = (entry.actionCode ?? entry.action ?? '').trim().toUpperCase();
  if (code && ACTION_LABELS_VI[code]) {
    return ACTION_LABELS_VI[code];
  }
  const rawAction = entry.action?.trim();
  if (rawAction && !/^[A-Z0-9_]+$/u.test(rawAction)) {
    return rawAction;
  }
  return ACTION_LABELS_VI.STATUS_UPDATED ?? 'Cập nhật trạng thái đơn rút tiền';
};

/**
 * Formats a withdrawal timeline note into friendly Vietnamese without internal DB column names.
 *
 * @param note - Raw timeline note text.
 * @returns Clean Vietnamese description or `null` when empty.
 */
export const formatWithdrawalTimelineNoteVi = (note: string | null | undefined): string | null => {
  if (!note) {
    return null;
  }
  const trimmed = note.trim();
  if (!trimmed) {
    return null;
  }

  let result = trimmed;

  result = result.replace(
    /^Đã khóa\s+(\d+)\s+Gift Coin sang locked_coin\s*\(reservation\s+[^)]+\);\s*chờ Admin xét duyệt\.?$/iu,
    (_m, amount: string) =>
      `Đã tạm giữ ${formatViInteger(amount)} xu và chuyển sang chờ quản trị viên xét duyệt.`,
  );

  result = result.replace(
    /^Admin đã phê duyệt yêu cầu rút tiền\.?$/iu,
    'Quản trị viên đã phê duyệt yêu cầu rút tiền.',
  );

  result = result.replace(
    /^Đã gửi lệnh chi hộ tự động payOS\s*\((\d+)\s*VNĐ,\s*mã đối soát\s+([^)]+)\)\.?$/iu,
    (_m, vnd: string, ref: string) =>
      `Đã gửi lệnh chi hộ tự động qua payOS (${formatViInteger(vnd)}đ, mã đối soát ${ref.trim()}).`,
  );

  result = result.replace(
    /^Chi hộ tự động payOS xác nhận thất bại\s*\(([^)]+)\);\s*đã hoàn lại\s+(\d+)\s+Gift Coin về số dư khả dụng của người dùng\.?$/iu,
    (_m, code: string, coins: string) =>
      `Chi hộ tự động qua payOS thất bại (mã lỗi ${code.trim()}); đã hoàn lại ${formatViInteger(coins)} xu về số dư khả dụng.`,
  );

  result = result.replace(
    /^Đã chi hộ tự động\s+(\d+)\s*VNĐ qua payOS\s*\(mã GD:\s*([^,]+),\s*nội dung:\s*([^)]+)\)\s*và trừ dứt điểm\s+(\d+)\s+Gift Coin\.?$/iu,
    (_m, vnd: string, txRef: string, content: string, coins: string) =>
      `Đã chuyển khoản tự động ${formatViInteger(vnd)}đ qua payOS (mã giao dịch: ${txRef.trim()}, nội dung: ${content.trim()}) và trừ ${formatViInteger(coins)} xu.`,
  );

  result = result.replace(
    /^Đã xác nhận chuyển khoản\s+(\d+)\s*VNĐ\s*\(mã tham chiếu:\s*([^)]+)\)\s*và trừ dứt điểm\s+(\d+)\s+Gift Coin khỏi locked_coin \+ total_coin\.?$/iu,
    (_m, vnd: string, ref: string, coins: string) =>
      `Đã xác nhận chuyển khoản ${formatViInteger(vnd)}đ (mã tham chiếu: ${ref.trim()}) và trừ ${formatViInteger(coins)} xu.`,
  );

  result = result.replace(
    /^Tự động từ chối yêu cầu rút tiền PENDING quá hạn sau\s+(\d+)\s+giờ\s*\([^)]*\);\s*đã mở khóa\s+(\d+)\s+Gift Coin về available_coin\.?$/iu,
    (_m, hours: string, coins: string) =>
      `Tự động từ chối yêu cầu rút tiền do chờ duyệt quá ${hours} giờ; đã hoàn lại ${formatViInteger(coins)} xu về số dư khả dụng.`,
  );

  result = result
    .replaceAll(/\s*\(reservation\s+[^)]+\)/giu, '')
    .replaceAll(/\blocked_coin\b/gu, 'số dư tạm giữ')
    .replaceAll(/\bavailable_coin\b/gu, 'số dư khả dụng')
    .replaceAll(/\btotal_coin\b/gu, 'tổng số xu')
    .replaceAll(/\bPROCESSING_PAYOUT\b/gu, 'Đang chi trả')
    .replaceAll(/\bAUTO_REJECTED\b/gu, 'Tự động từ chối')
    .replaceAll(/\bPENDING\b/gu, 'Chờ duyệt')
    .replaceAll(/\bAPPROVED\b/gu, 'Đã duyệt')
    .replaceAll(/\bREJECTED\b/gu, 'Đã từ chối')
    .replaceAll(/\bCANCELLED\b/gu, 'Đã hủy')
    .replaceAll(/\bPROCESSING\b/gu, 'Đang xử lý')
    .replaceAll(/\bPAID\b/gu, 'Đã chi trả')
    .replaceAll(/\bFAILED\b/gu, 'Thất bại')
    .replaceAll(/\bpayOS\s+Payout\b/giu, 'payOS')
    .replaceAll(/\bchờ Admin xét duyệt\b/giu, 'chờ quản trị viên xét duyệt')
    .replaceAll(/\bAdmin đã\b/gu, 'Quản trị viên đã')
    .replaceAll(
      /\b(\d+)\s*(?:Gift Coin|Coin)\b/giu,
      (_m, amount: string) => `${formatViInteger(amount)} xu`,
    )
    .replaceAll(/\b(\d{4,})\s*xu\b/giu, (_m, amount: string) => `${formatViInteger(amount)} xu`)
    .replaceAll(/\b(\d+)\s*VNĐ\b/giu, (_m, amount: string) => `${formatViInteger(amount)}đ`);

  return result;
};

/**
 * Resolves the effective payout method (`'AUTO'` or `'MANUAL'`) from explicit DTO fields,
 * payout provider, or withdrawal timeline entries.
 *
 * @param params - Optional explicit `payoutMethod`, `provider`, and `timeline`.
 * @returns `'AUTO'`, `'MANUAL'`, or `null` when no payout has been initiated yet.
 */
export const resolveEffectiveWithdrawalPayoutMethod = (params: {
  payoutMethod?: WithdrawalPayoutMethod | null;
  provider?: string | null;
  timeline?: readonly WithdrawalTimelineEntryDto[];
}): WithdrawalPayoutMethod | null => {
  if (params.payoutMethod === 'AUTO' || params.payoutMethod === 'MANUAL') {
    return params.payoutMethod;
  }
  const providerRaw = (params.provider ?? '').trim().toUpperCase();
  if (providerRaw === 'MANUAL_BANK_TRANSFER') {
    return 'MANUAL';
  }
  if (providerRaw === 'PAYOS') {
    return 'AUTO';
  }
  const timeline = params.timeline ?? [];
  for (let idx = timeline.length - 1; idx >= 0; idx -= 1) {
    const entry = timeline[idx];
    if (!entry) {
      continue;
    }
    const code = (entry.actionCode ?? entry.action ?? '').trim().toUpperCase();
    if (
      code === 'ADMIN_MANUAL_TRANSFER_PAID' ||
      code === 'ADMIN_MARKED_WITHDRAWAL_PAID' ||
      code === 'ADMIN_STARTED_PAYOUT' ||
      code === 'ADMIN_PAYOUT_OUTCOME_UNCERTAIN_HOLD_FOR_RECONCILIATION'
    ) {
      return 'MANUAL';
    }
    if (code.startsWith('PAYOS_AUTO_PAYOUT_')) {
      return 'AUTO';
    }
  }
  return null;
};
