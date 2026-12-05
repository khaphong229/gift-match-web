'use client';

/**
 * Các hộp thoại thuộc Mục 8 — Duyệt yêu cầu rút tiền User (`/admin/withdrawals`):
 * - `AdminApproveWithdrawalModal`: Xác nhận duyệt đơn `PENDING` (`POST /admin/withdrawals/:id/approve`),
 *   KHÔNG gửi `skipAutoPayout: true` để payOS chi hộ tự động ngay và xử lý riêng `PAYOS_PAYOUT_NOT_CONFIGURED`.
 * - `AdminRejectWithdrawalModal`: Xác nhận từ chối đơn `PENDING` (`POST /admin/withdrawals/:id/reject`),
 *   bắt buộc nhập `reason >= 3` ký tự và giải phóng `lockedCoin` về `availableCoin`.
 * - `AdminWithdrawalDetailModal`: Xem chi tiết tài chính, đối soát payOS và `timeline` bất biến.
 */

import { useTranslations } from 'next-intl';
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
  const t = useTranslations('AdminBilling');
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
      setValidationError(parsed.error.issues[0]?.message ?? t('form_validation_failed'));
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
      title={t('wd_approve_modal_title')}
      subtitle={`${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}`}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {isPayosUnconfigured && (
          <InlineAlert
            variant="warning"
            title={t('wd_payos_not_configured_title')}
            message={t('wd_payos_not_configured_desc')}
          />
        )}

        <Toast
          isOpen={errorMessage !== null}
          variant="error"
          title={t('common_error_title')}
          message={errorMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <div className="space-y-2 rounded-2xl border border-[#0E7C6B]/30 bg-[#E8F6F3]/60 p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#5B6170]">{t('wd_col_coins')}</span>
            <CoinBadge amount={props.order.coinAmount} size="sm" />
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#5B6170]">{t('conv_sim_net')}</span>
            <span className="text-sm font-black text-[#0E7C6B]">
              {formatCurrencyVnd(props.order.netVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#DAD6CE] pt-2">
            <span className="font-semibold text-[#5B6170]">{t('wd_col_beneficiary')}</span>
            <span className="font-bold text-[#1C1F26]">
              {formatBeneficiaryLine(props.order.bankAccountSnapshot)}
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="wd-app-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="wd-app-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div>
          <label htmlFor="wd-app-note" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('banks_field_note')}
          </label>
          <input
            id="wd-app-note"
            type="text"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            {t('wd_confirm_approve_btn')}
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
  const t = useTranslations('AdminBilling');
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
      setValidationError(parsed.error.issues[0]?.message ?? t('form_validation_failed'));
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
      title={t('wd_reject_modal_title')}
      subtitle={`${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}`}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title={t('common_error_title')}
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <InlineAlert
          variant="warning"
          title={t('wd_reject_unlock_notice_title')}
          message={t('wd_reject_unlock_notice_desc', { coins: props.order.coinAmount })}
        />

        <div>
          <label htmlFor="wd-rej-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('wd_reject_reason_label')} *
          </label>
          <textarea
            id="wd-rej-reason"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            placeholder={t('wd_reject_reason_placeholder')}
            className="w-full rounded-xl border border-[#C9C5BD] bg-white p-3 text-xs font-medium text-[#1C1F26]"
          />
        </div>

        <div>
          <label htmlFor="wd-rej-note" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('banks_field_note')}
          </label>
          <input
            id="wd-rej-note"
            type="text"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button type="submit" variant="danger" size="sm" isLoading={props.isSubmitting}>
            {t('wd_confirm_reject_btn')}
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
    return { dotClass: 'bg-[#0E7C6B] ring-[#D6EFEA]', badgeVariant: 'success' };
  }
  if (upper === 'FAILED' || upper === 'REJECTED' || upper === 'AUTO_REJECTED') {
    return { dotClass: 'bg-[#C2321F] ring-[#FCE6E3]', badgeVariant: 'error' };
  }
  if (upper === 'PROCESSING_PAYOUT' || upper === 'APPROVED') {
    return { dotClass: 'bg-[#B36B00] ring-[#FBF1DF]', badgeVariant: 'warning' };
  }
  if (isLatest) {
    return { dotClass: 'bg-[#0E7C6B] ring-[#E2F1EE]', badgeVariant: 'primary' };
  }
  return { dotClass: 'bg-[#9A958C] ring-[#F2EEE6]', badgeVariant: 'neutral' };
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
const AdminWithdrawalBillCard = (props: { billImageUrl: string }) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-2xl border border-[#C7E4DD] bg-[#F4FAF8]/75 p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="font-extrabold text-[#153F2D]">{t('wd_detail_bill_heading')}</p>
        <a
          href={props.billImageUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-full border border-[#0E7C6B]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0E7C6B] transition-colors hover:bg-[#E2F1EE]"
        >
          <AppIcon name="image" size={12} />
          {t('wd_detail_bill_open_full')}
        </a>
      </div>
      <a href={props.billImageUrl} target="_blank" rel="noreferrer" className="block">
        <Image
          src={props.billImageUrl}
          alt={t('wd_detail_bill_heading')}
          width={480}
          height={288}
          unoptimized
          className="max-h-72 w-auto rounded-xl border border-[#DCE8E4] bg-white object-contain shadow-xs"
        />
      </a>
    </div>
  );
};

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
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();
  const display = resolvePayoutCardDisplay(props.order);

  return (
    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2DED6] p-4 sm:grid-cols-2">
      <div>
        <p className="font-extrabold text-[#1C1F26]">{t('wd_col_beneficiary')}</p>
        <p className="mt-1 font-semibold text-[#5B6170]">
          {display.bankName} (BIN: {display.bankBin})
        </p>
        <p className="font-mono font-bold text-[#1C1F26]">
          {display.maskedAccount} · {display.accountName}
        </p>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-extrabold text-[#1C1F26]">{t('wd_col_payout_tx')}</p>
          {props.methodLabel && (
            <Badge variant={props.effectiveMethod === 'MANUAL' ? 'primary' : 'neutral'}>
              {props.methodLabel}
            </Badge>
          )}
        </div>
        {props.order.payoutTransaction ? (
          <div className="mt-1 space-y-0.5 text-[#5B6170]">
            <p className="font-bold text-[#1C1F26]">
              {props.methodLabel ?? props.order.payoutTransaction.provider} ·{' '}
              {labels.formatWithdrawalStatus(props.order.payoutTransaction.status)}
            </p>
            <p className="font-mono">
              {t('wd_payout_ref_prefix')}: {display.transferRef}
            </p>
            {props.order.payoutTransaction.errorMessage && (
              <p className="text-[#C2321F]">{props.order.payoutTransaction.errorMessage}</p>
            )}
          </div>
        ) : (
          <p className="mt-1 text-[#5B6170]">{props.methodLabel ?? '—'}</p>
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
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();

  if (props.timeline.length === 0) {
    return null;
  }

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="font-extrabold text-[#1C1F26]">{t('wd_timeline_heading')}</p>
        <span className="rounded-full bg-[#F2EFE8] px-2.5 py-0.5 text-[11px] font-bold text-[#5B6170]">
          {props.timeline.length}
        </span>
      </div>
      <ol className="space-y-3 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-4">
        {props.timeline.map((entry, idx) => {
          const isLatest = idx === props.timeline.length - 1;
          const visual = resolveAdminTimelineStyle(entry.status, isLatest);
          const titleText = formatWithdrawalTimelineActionVi(entry);
          const noteText = formatWithdrawalTimelineNoteVi(entry.note);

          return (
            <li key={`${entry.status}-${entry.at}-${String(idx)}`} className="relative flex gap-3">
              <div className="flex flex-col items-center pt-1">
                <span className={`flex h-3 w-3 shrink-0 rounded-full ring-4 ${visual.dotClass}`} />
                {!isLatest && <span className="mt-1.5 w-0.5 flex-1 rounded-full bg-[#DED8CC]" />}
              </div>

              <div
                className={`min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 ${
                  isLatest ? 'border-[#C7E4DD] bg-white shadow-2xs' : 'border-[#E6E1D7] bg-white/80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={visual.badgeVariant}>
                      {labels.formatWithdrawalStatus(entry.status)}
                    </Badge>
                    <span className="text-xs font-extrabold text-[#1C1F26]">{titleText}</span>
                  </div>
                  <span className="rounded-full bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-semibold text-[#5B6170] ring-1 ring-[#E5E0D6]">
                    {formatDateTimeVi(entry.at)}
                  </span>
                </div>
                {noteText && (
                  <p className="mt-1.5 text-xs leading-relaxed font-medium text-[#4E5563]">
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
  const t = useTranslations('AdminBilling');

  const payoutMeta = props.order
    ? resolveAdminOrderPayoutMeta(
        props.order,
        t('wd_payout_method_auto'),
        t('wd_payout_method_manual'),
      )
    : null;

  return (
    <Modal
      isOpen={Boolean(props.order)}
      size="lg"
      onClose={props.onClose}
      title={t('wd_detail_modal_title')}
      subtitle={
        props.order ? `${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}` : ''
      }
    >
      {props.order && payoutMeta && (
        <div className="flex flex-col gap-4 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-4 sm:grid-cols-4">
            <div>
              <p className="font-semibold text-[#5B6170]">{t('wd_col_coins')}</p>
              <div className="mt-1">
                <CoinBadge amount={props.order.coinAmount} size="sm" />
              </div>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('conv_sim_gross')}</p>
              <p className="mt-1 font-bold text-[#1C1F26]">
                {formatCurrencyVnd(props.order.grossVnd)}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('conv_sim_fee')}</p>
              <p className="mt-1 font-bold text-[#C2321F]">
                {formatCurrencyVnd(props.order.feeVnd)}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('conv_sim_net')}</p>
              <p className="mt-1 text-sm font-black text-[#0E7C6B]">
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
              title={t('wd_failed_refunded_title')}
              message={t('wd_failed_refunded_desc', { coins: props.order.coinAmount })}
            />
          )}

          <AdminWithdrawalTimelineSection timeline={props.order.timeline} />
        </div>
      )}
    </Modal>
  );
};
