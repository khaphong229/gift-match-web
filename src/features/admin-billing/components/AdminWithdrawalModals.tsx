'use client';

/**
 * Các hộp thoại thuộc Mục 8 — Duyệt yêu cầu rút tiền User (`/admin/withdrawals`):
 * - `AdminApproveWithdrawalModal`: Xác nhận duyệt đơn `PENDING` (`POST /admin/withdrawals/:id/approve`),
 *   KHÔNG gửi `skipAutoPayout: true` để payOS chi hộ tự động ngay và xử lý riêng `PAYOS_PAYOUT_NOT_CONFIGURED`.
 * - `AdminRejectWithdrawalModal`: Xác nhận từ chối đơn `PENDING` (`POST /admin/withdrawals/:id/reject`),
 *   bắt buộc nhập `reason >= 3` ký tự và giải phóng `lockedCoin` về `availableCoin`.
 * - `AdminWithdrawalDetailModal`: Xem chi tiết tài chính, đối soát payOS và `timeline` bất biến.
 */

import Image from 'next/image';
import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert, Modal, Toast } from '@/components/ui';
import type {
  AdminApproveWithdrawalInput,
  AdminRejectWithdrawalInput,
  AdminWithdrawalItemDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import { trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  WithdrawalBankAccountSnapshotDto,
  WithdrawalTimelineEntryDto,
} from '@/features/wallet/types/withdrawal.types';
import {
  formatWithdrawalTimelineActionVi,
  formatWithdrawalTimelineNoteVi,
  resolveEffectiveWithdrawalPayoutMethod,
} from '@/features/wallet/utils/withdrawalTimelineVi';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  AdminApproveWithdrawalValidation,
  AdminRejectWithdrawalValidation,
} from '@/validations/AdminBillingValidation';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { formatAdminUserLabel } from './shared/AdminTableLayout';

/**
 * Formats beneficiary bank name/BIN and masked account safely.
 *
 * @param snapshot - Optional immutable bank account snapshot on a withdrawal order.
 * @returns Formatted summary line.
 */
const formatBeneficiaryLine = (snapshot: WithdrawalBankAccountSnapshotDto | null): string => {
  const bankLabel = snapshot?.bankName ?? snapshot?.bankBIN ?? snapshot?.bankBin ?? '—';
  return `${bankLabel} · ${snapshot?.maskedAccount ?? '—'}`;
};

/**
 * Renders the Approve Pending Withdrawal confirmation modal (`POST /admin/withdrawals/:id/approve`).
 *
 * @param props - Target withdrawal order, review status/error/errorCode, and approve submit callback.
 * @returns Approve confirmation modal.
 */
export const AdminApproveWithdrawalModal = (props: {
  order: AdminWithdrawalItemDto | null;
  isSubmitting: boolean;
  reviewError: string | null;
  reviewErrorCode: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onConfirmApprove: (input: AdminApproveWithdrawalInput) => void;
}) => {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!props.order) {
    return null;
  }

  const isPayosUnconfigured =
    props.reviewErrorCode?.toUpperCase().includes('PAYOS_PAYOUT_NOT_CONFIGURED') === true;
  const errorMessage = validationError ?? (isPayosUnconfigured ? null : props.reviewError);

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!props.order) {
      return;
    }
    setValidationError(null);

    const parsed = AdminApproveWithdrawalValidation.safeParse({
      expectedStatus: 'PENDING',
      expectedVersion: props.order.version ?? undefined,
      reason: trimToUndefined(reason),
      note: trimToUndefined(note),
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    props.onConfirmApprove({
      id: props.order.id,
      expectedStatus: parsed.data.expectedStatus,
      expectedVersion: parsed.data.expectedVersion,
      reason: parsed.data.reason,
      note: parsed.data.note,
    });
  };

  return (
    <Modal
      isOpen
      size="md"
      onClose={props.onClose}
      title="Duyệt yêu cầu & kích hoạt chi hộ payOS"
      subtitle={`${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}`}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {isPayosUnconfigured && (
          <InlineAlert
            variant="warning"
            title="Chưa cấu hình cổng chi hộ payOS"
            message="Máy chủ chưa cấu hình thông tin kết nối chi hộ tự động payOS. Vui lòng hoàn tất cấu hình cổng chi hộ trước khi duyệt đơn."
          />
        )}

        <Toast
          isOpen={errorMessage !== null}
          variant="error"
          title="Thao tác không thành công"
          message={errorMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <div className="space-y-2 rounded-2xl border border-[#EF6B5B]/30 bg-[#FDE8E1]/60 p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#7D828A]">Số xu rút</span>
            <CoinBadge amount={props.order.coinAmount} size="sm" />
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#7D828A]">Thực nhận VND</span>
            <span className="text-sm font-black text-[#EF6B5B]">
              {formatCurrencyVnd(props.order.netVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#ECE6DA] pt-2">
            <span className="font-semibold text-[#7D828A]">Tài khoản thụ hưởng</span>
            <span className="font-bold text-[#23272D]">
              {formatBeneficiaryLine(props.order.bankAccountSnapshot)}
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="wd-app-reason" className="mb-1 block text-xs font-bold text-[#23272D]">
            Lý do thay đổi (nhật ký kiểm toán)
          </label>
          <input
            id="wd-app-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div>
          <label htmlFor="wd-app-note" className="mb-1 block text-xs font-bold text-[#23272D]">
            Ghi chú quản trị
          </label>
          <input
            id="wd-app-note"
            type="text"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            Xác nhận duyệt & chi trả
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/**
 * Renders the Reject Pending Withdrawal modal (`POST /admin/withdrawals/:id/reject`),
 * requiring a mandatory `reason` (`>= 3` characters).
 *
 * @param props - Target withdrawal order, review status/error, and reject submit callback.
 * @returns Reject confirmation modal.
 */
export const AdminRejectWithdrawalModal = (props: {
  order: AdminWithdrawalItemDto | null;
  isSubmitting: boolean;
  reviewError: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onConfirmReject: (input: AdminRejectWithdrawalInput) => void;
}) => {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!props.order) {
    return null;
  }

  const alertMessage = validationError ?? props.reviewError;

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!props.order) {
      return;
    }
    setValidationError(null);

    const parsed = AdminRejectWithdrawalValidation.safeParse({
      expectedStatus: 'PENDING',
      expectedVersion: props.order.version ?? undefined,
      reason: reason.trim(),
      note: trimToUndefined(note),
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    props.onConfirmReject({
      id: props.order.id,
      expectedStatus: parsed.data.expectedStatus,
      expectedVersion: parsed.data.expectedVersion,
      reason: parsed.data.reason,
      note: parsed.data.note,
    });
  };

  return (
    <Modal
      isOpen
      size="md"
      onClose={props.onClose}
      title="Từ chối yêu cầu rút tiền"
      subtitle={`${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}`}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title="Thao tác không thành công"
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <InlineAlert
          variant="warning"
          title="Hoàn trả xu tạm khóa về ví người dùng"
          message={`Khi từ chối, ${props.order.coinAmount} xu đang tạm khóa sẽ được giải phóng ngay về số dư khả dụng của người dùng.`}
        />

        <div>
          <label htmlFor="wd-rej-reason" className="mb-1 block text-xs font-bold text-[#23272D]">
            Lý do từ chối (tối thiểu 3 ký tự) *
          </label>
          <textarea
            id="wd-rej-reason"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            placeholder="Nhập rõ lý do từ chối để thông báo cho người dùng..."
            className="w-full rounded-xl border border-[#ECE6DA] bg-white p-3 text-xs font-medium text-[#23272D]"
          />
        </div>

        <div>
          <label htmlFor="wd-rej-note" className="mb-1 block text-xs font-bold text-[#23272D]">
            Ghi chú quản trị
          </label>
          <input
            id="wd-rej-note"
            type="text"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" variant="danger" size="sm" isLoading={props.isSubmitting}>
            Từ chối & hoàn xu
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/**
 * Resolves the dot & badge styling for an Admin withdrawal timeline milestone.
 *
 * @param status - Milestone status string.
 * @param isLatest - Whether this milestone is the latest entry.
 * @returns Dot classes and UI badge variant.
 */
const resolveAdminTimelineStyle = (
  status: string,
  isLatest: boolean,
): { dotClass: string; badgeVariant: 'success' | 'warning' | 'error' | 'primary' | 'neutral' } => {
  const upper = status.trim().toUpperCase();
  if (upper === 'PAID') {
    return { dotClass: 'bg-[#15803D] ring-[#DCFCE7]', badgeVariant: 'success' };
  }
  if (upper === 'FAILED' || upper === 'REJECTED' || upper === 'AUTO_REJECTED') {
    return { dotClass: 'bg-[#C83E3B] ring-[#FCE6E3]', badgeVariant: 'error' };
  }
  if (upper === 'PROCESSING_PAYOUT' || upper === 'APPROVED') {
    return { dotClass: 'bg-[#B36B00] ring-[#FBF1DF]', badgeVariant: 'warning' };
  }
  if (isLatest) {
    return { dotClass: 'bg-[#EF6B5B] ring-[#FDE8E1]', badgeVariant: 'primary' };
  }
  return { dotClass: 'bg-[#7D828A] ring-[#FCF9F2]', badgeVariant: 'neutral' };
};

/**
 * Resolves the effective payout method, badge label, and Admin-only bill image URL for a withdrawal order.
 *
 * @param order - Target withdrawal order.
 * @param autoLabel - Localized auto payOS label.
 * @param manualLabel - Localized manual transfer label.
 * @returns Resolved payout method, badge text, and optional bill image URL.
 */
const resolveAdminOrderPayoutMeta = (
  order: AdminWithdrawalItemDto,
  autoLabel: string,
  manualLabel: string,
) => {
  const effectiveMethod = resolveEffectiveWithdrawalPayoutMethod({
    payoutMethod: order.payoutMethod,
    provider: order.payoutTransaction?.provider,
    timeline: order.timeline,
  });
  let methodLabel: string | null = order.payoutMethodLabel ?? null;
  if (!methodLabel && effectiveMethod === 'AUTO') {
    methodLabel = autoLabel;
  } else if (!methodLabel && effectiveMethod === 'MANUAL') {
    methodLabel = manualLabel;
  }
  const evidenceBillUrl =
    order.payoutEvidence && typeof order.payoutEvidence.billImageUrl === 'string'
      ? order.payoutEvidence.billImageUrl
      : null;
  return {
    effectiveMethod,
    methodLabel,
    billImageUrl: order.billImageUrl ?? evidenceBillUrl,
  };
};

/**
 * Renders the Admin-only manual transfer bill/receipt image card inside `AdminWithdrawalDetailModal`.
 *
 * @param props - Uploaded bill image URL stored internally for Admin audit.
 * @returns Bill image preview card with full-size link.
 */
const AdminWithdrawalBillCard = (props: { billImageUrl: string }) => (
  <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4">
    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <p className="font-extrabold text-[#23272D]">
        Hình ảnh bill đã chuyển khoản (lưu trữ nội bộ Admin)
      </p>
      <a
        href={props.billImageUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-full border border-[#EF6B5B]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#EF6B5B] transition-colors hover:bg-[#FDE8E1]"
      >
        <AppIcon name="image" size={12} />
        Mở ảnh gốc
      </a>
    </div>
    <a href={props.billImageUrl} target="_blank" rel="noreferrer" className="block">
      <Image
        src={props.billImageUrl}
        alt="Hình ảnh bill đã chuyển khoản (lưu trữ nội bộ Admin)"
        width={480}
        height={288}
        unoptimized
        className="max-h-72 w-auto rounded-xl border border-[#ECE6DA] bg-white object-contain shadow-xs"
      />
    </a>
  </div>
);

/**
 * Extracts formatted beneficiary and payout reconciliation display strings for an Admin withdrawal order.
 *
 * @param order - Detailed withdrawal order DTO.
 * @returns Normalized beneficiary and payout reference fields.
 */
const resolvePayoutCardDisplay = (order: AdminWithdrawalItemDto) => {
  const snap = order.bankAccountSnapshot;
  const tx = order.payoutTransaction;
  return {
    bankName: snap?.bankName ?? '—',
    bankBin: snap?.bankBIN ?? snap?.bankBin ?? '—',
    maskedAccount: snap?.maskedAccount ?? '—',
    accountName: snap?.accountName ?? '—',
    transferRef:
      tx?.bankTransferReference ?? tx?.providerTxId ?? order.bankTransferReference ?? '—',
  };
};

/**
 * Renders the beneficiary bank & payout transaction card inside `AdminWithdrawalDetailModal`.
 *
 * @param props - Detailed withdrawal order and resolved payout method metadata.
 * @returns Two-column beneficiary & payout reconciliation card.
 */
const AdminWithdrawalPayoutCard = (props: {
  order: AdminWithdrawalItemDto;
  effectiveMethod: 'AUTO' | 'MANUAL' | null;
  methodLabel: string | null;
}) => {
  const labels = useAdminBillingLabels();
  const display = resolvePayoutCardDisplay(props.order);

  return (
    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#ECE6DA] p-4 sm:grid-cols-2">
      <div>
        <p className="font-extrabold text-[#23272D]">Tài khoản thụ hưởng</p>
        <p className="mt-1 font-semibold text-[#7D828A]">
          {display.bankName} (BIN: {display.bankBin})
        </p>
        <p className="font-mono font-bold text-[#23272D]">
          {display.maskedAccount} · {display.accountName}
        </p>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-extrabold text-[#23272D]">Giao dịch chi hộ payOS</p>
          {props.methodLabel && (
            <Badge variant={props.effectiveMethod === 'MANUAL' ? 'primary' : 'neutral'}>
              {props.methodLabel}
            </Badge>
          )}
        </div>
        {props.order.payoutTransaction ? (
          <div className="mt-1 space-y-0.5 text-[#7D828A]">
            <p className="font-bold text-[#23272D]">
              {props.methodLabel ?? props.order.payoutTransaction.provider} ·{' '}
              {labels.formatWithdrawalStatus(props.order.payoutTransaction.status)}
            </p>
            <p className="font-mono">Mã TC: {display.transferRef}</p>
            {props.order.payoutTransaction.errorMessage && (
              <p className="text-[#C83E3B]">{props.order.payoutTransaction.errorMessage}</p>
            )}
          </div>
        ) : (
          <p className="mt-1 text-[#7D828A]">{props.methodLabel ?? '—'}</p>
        )}
      </div>
    </div>
  );
};

/**
 * Renders the Vietnamese vertical stepper audit timeline inside `AdminWithdrawalDetailModal`.
 *
 * @param props - Chronological timeline entries for the withdrawal order.
 * @returns Styled Vietnamese audit timeline list.
 */
const AdminWithdrawalTimelineSection = (props: { timeline: WithdrawalTimelineEntryDto[] }) => {
  const labels = useAdminBillingLabels();

  if (props.timeline.length === 0) {
    return null;
  }

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="font-extrabold text-[#23272D]">Nhật ký tiến trình xử lý</p>
        <span className="rounded-full bg-[#FCF9F2] px-2.5 py-0.5 text-[11px] font-bold text-[#7D828A]">
          {props.timeline.length}
        </span>
      </div>
      <ol className="space-y-3 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4">
        {props.timeline.map((entry, idx) => {
          const isLatest = idx === props.timeline.length - 1;
          const visual = resolveAdminTimelineStyle(entry.status, isLatest);
          const titleText = formatWithdrawalTimelineActionVi(entry);
          const noteText = formatWithdrawalTimelineNoteVi(entry.note);

          return (
            <li key={`${entry.status}-${entry.at}-${String(idx)}`} className="relative flex gap-3">
              <div className="flex flex-col items-center pt-1">
                <span className={`flex h-3 w-3 shrink-0 rounded-full ring-4 ${visual.dotClass}`} />
                {!isLatest && <span className="mt-1.5 w-0.5 flex-1 rounded-full bg-[#ECE6DA]" />}
              </div>

              <div
                className={`min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 ${
                  isLatest
                    ? 'border-[#EF6B5B]/35 bg-white shadow-2xs'
                    : 'border-[#ECE6DA] bg-white/80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={visual.badgeVariant}>
                      {labels.formatWithdrawalStatus(entry.status)}
                    </Badge>
                    <span className="text-xs font-extrabold text-[#23272D]">{titleText}</span>
                  </div>
                  <span className="rounded-full bg-[#FCF9F2] px-2 py-0.5 text-[11px] font-semibold text-[#7D828A] ring-1 ring-[#ECE6DA]">
                    {formatDateTimeVi(entry.at)}
                  </span>
                </div>
                {noteText && (
                  <p className="mt-1.5 text-xs leading-relaxed font-medium text-[#7D828A]">
                    {noteText}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

/**
 * Renders the Withdrawal Order Detail & Timeline modal (`GET /admin/withdrawals/:id`).
 *
 * @param props - Detailed withdrawal order DTO and close handler.
 * @returns Withdrawal detail & chronological audit timeline modal.
 */
export const AdminWithdrawalDetailModal = (props: {
  order: AdminWithdrawalItemDto | null;
  onClose: () => void;
}) => {
  const payoutMeta = props.order
    ? resolveAdminOrderPayoutMeta(props.order, 'Tự động (payOS)', 'Thủ công')
    : null;

  return (
    <Modal
      isOpen={Boolean(props.order)}
      size="lg"
      onClose={props.onClose}
      title="Chi tiết đối soát & tiến trình đơn rút tiền"
      subtitle={
        props.order ? `${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}` : ''
      }
    >
      {props.order && payoutMeta && (
        <div className="flex flex-col gap-4 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4 sm:grid-cols-4">
            <div>
              <p className="font-semibold text-[#7D828A]">Số xu rút</p>
              <div className="mt-1">
                <CoinBadge amount={props.order.coinAmount} size="sm" />
              </div>
            </div>
            <div>
              <p className="font-semibold text-[#7D828A]">Thành tiền trước phí</p>
              <p className="mt-1 font-bold text-[#23272D]">
                {formatCurrencyVnd(props.order.grossVnd)}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#7D828A]">Phí khấu trừ</p>
              <p className="mt-1 font-bold text-[#C83E3B]">
                {formatCurrencyVnd(props.order.feeVnd)}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#7D828A]">Thực nhận VND</p>
              <p className="mt-1 text-sm font-black text-[#EF6B5B]">
                {formatCurrencyVnd(props.order.netVnd)}
              </p>
            </div>
          </div>

          <AdminWithdrawalPayoutCard
            order={props.order}
            effectiveMethod={payoutMeta.effectiveMethod}
            methodLabel={payoutMeta.methodLabel}
          />

          {payoutMeta.billImageUrl && (
            <AdminWithdrawalBillCard billImageUrl={payoutMeta.billImageUrl} />
          )}

          {props.order.status === 'FAILED' && !props.order.coinLocked && (
            <InlineAlert
              variant="success"
              title="Đã tự động hoàn xu do chi hộ thất bại"
              message={`Chi hộ payOS thất bại nên hệ thống đã tự động mở khóa và hoàn lại ${props.order.coinAmount} xu về số dư khả dụng của người dùng.`}
            />
          )}

          <AdminWithdrawalTimelineSection timeline={props.order.timeline} />
        </div>
      )}
    </Modal>
  );
};
