'use client';

/**
 * Bước Chi tiết Đơn rút tiền & Tiến trình Timeline (`WithdrawalTimelineDetailStep`)
 * hiển thị ngay bên trong `CoinWithdrawalModal` (kèm nút `onBack` quay lại Lịch sử rút tiền):
 * - Tóm tắt số xu khóa (`coinLocked`), `grossVnd`, `feeVnd`, `netVnd`, mốc thời gian xét duyệt / chi trả.
 * - Hiển thị `bankAccountSnapshot` bất biến, lý do từ chối (`rejectReason`) và trục `timeline` đối soát.
 */

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, CoinBadge, EmptyState, InlineAlert, Toast } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  WithdrawalItemDto,
  WithdrawalStatus,
  WithdrawalTimelineEntryDto,
} from '@/features/wallet/types/withdrawal.types';
import {
  formatWithdrawalTimelineActionVi,
  formatWithdrawalTimelineNoteVi,
  resolveEffectiveWithdrawalPayoutMethod,
} from '@/features/wallet/utils/withdrawalTimelineVi';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { BankMonogramBadge, resolveBankBinDisplay } from './WithdrawalBankAccountsStep';

/**
 * Maps a `WithdrawalStatus` lifecycle value to a UI Kit `Badge` color variant.
 *
 * @param status - Lifecycle status of the withdrawal order.
 * @returns Matching `Badge` variant.
 */
export const resolveWithdrawalStatusBadgeVariant = (status: WithdrawalStatus) => {
  if (status === 'PAID') {
    return 'success';
  }
  if (status === 'APPROVED' || status === 'PROCESSING_PAYOUT') {
    return 'primary';
  }
  if (status === 'PENDING') {
    return 'warning';
  }
  if (status === 'REJECTED' || status === 'AUTO_REJECTED' || status === 'FAILED') {
    return 'error';
  }
  return 'neutral';
};

/**
 * Renders the beneficiary bank snapshot stored on the withdrawal order.
 *
 * @param props - Withdrawal item containing `bankAccountSnapshot`.
 * @returns Bank snapshot summary card.
 */
const WithdrawalBankSnapshotCard = (props: { item: WithdrawalItemDto }) => {
  const t = useTranslations('Wallet');
  const snapshot = props.item.bankAccountSnapshot;

  if (!snapshot) {
    return null;
  }

  const bankName = snapshot.bankName ?? t('wd_snapshot_unknown_bank');
  const binText = resolveBankBinDisplay(snapshot);
  const masked = snapshot.maskedAccount ?? `•••• ${snapshot.accountLast4 ?? snapshot.last4 ?? ''}`;

  return (
    <div className="rounded-2xl border border-[#E2DED6] bg-white p-4">
      <p className="text-[11px] font-extrabold tracking-wider text-[#5B6170] uppercase">
        {t('wd_detail_bank_heading')}
      </p>
      <div className="mt-2.5 flex items-center gap-3">
        <BankMonogramBadge bankName={bankName} />
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-[#1C1F26]">{bankName}</p>
          <p className="mt-0.5 font-mono text-xs font-bold tracking-wider text-[#1C1F26]">
            {masked}
          </p>
          <p className="truncate text-xs font-medium text-[#5B6170]">
            {snapshot.accountName ?? '—'} · {t('wd_bank_bin_badge', { bin: binText })}
          </p>
        </div>
      </div>
    </div>
  );
};

/**
 * Resolves the dot color classes for a timeline step based on status and latest-step state.
 *
 * @param status - Lifecycle status of the timeline step.
 * @param isLatest - Whether this entry is the most recent step.
 * @returns Tailwind dot background and ring classes.
 */
const resolveTimelineDotClass = (status: string, isLatest: boolean): string => {
  const upper = status.trim().toUpperCase();
  if (upper === 'PAID') {
    return 'bg-[#0E7C6B] ring-[#D6EFEA]';
  }
  if (upper === 'FAILED' || upper === 'REJECTED' || upper === 'AUTO_REJECTED') {
    return 'bg-[#C2321F] ring-[#FCE6E3]';
  }
  if (isLatest) {
    return 'bg-[#0E7C6B] ring-[#E2F1EE]';
  }
  if (upper === 'PROCESSING_PAYOUT' || upper === 'APPROVED') {
    return 'bg-[#B36B00] ring-[#FBF1DF]';
  }
  return 'bg-[#9A958C] ring-[#F3EFE8]';
};

/**
 * Renders the chronological vertical audit timeline of a withdrawal order.
 *
 * @param props - Timeline entries array from `GET /wallet/withdrawals/:id`.
 * @returns Vertical timeline list card.
 */
const WithdrawalAuditTimeline = (props: { timeline: WithdrawalTimelineEntryDto[] }) => {
  const t = useTranslations('Wallet');

  return (
    <div className="rounded-2xl border border-[#E2DED6] bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-extrabold tracking-wider text-[#5B6170] uppercase">
          {t('wd_timeline_heading')}
        </h4>
        {props.timeline.length > 0 && (
          <span className="rounded-full bg-[#F7F5F0] px-2.5 py-0.5 text-[11px] font-bold text-[#5B6170]">
            {props.timeline.length}
          </span>
        )}
      </div>

      {props.timeline.length === 0 ? (
        <p className="mt-3 text-xs font-medium text-[#5B6170]">{t('wd_timeline_empty')}</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {props.timeline.map((entry, index) => {
            const isLatest = index === props.timeline.length - 1;
            const itemKey = `${entry.at}-${entry.action}-${String(index)}`;
            const titleText = formatWithdrawalTimelineActionVi(entry);
            const noteText = formatWithdrawalTimelineNoteVi(entry.note);

            return (
              <li key={itemKey} className="relative flex gap-3.5">
                <div className="flex flex-col items-center pt-1">
                  <span
                    className={`flex h-3 w-3 shrink-0 rounded-full ring-4 ${resolveTimelineDotClass(
                      entry.status,
                      isLatest,
                    )}`}
                  />
                  {!isLatest && <span className="mt-1.5 w-0.5 flex-1 rounded-full bg-[#E5E0D6]" />}
                </div>

                <div
                  className={`min-w-0 flex-1 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                    isLatest
                      ? 'border-[#C7E4DD] bg-[#F4FAF8]/85'
                      : 'border-[#EAE6DE] bg-[#FAF8F4]/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#1C1F26]">{titleText}</span>
                    <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#5B6170] ring-1 ring-[#E5E0D6]">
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
      )}
    </div>
  );
};

/**
 * Resolves the localized payout method display text for a user withdrawal order.
 *
 * @param withdrawal - Target withdrawal order.
 * @param autoLabel - Localized label for automated payOS payout.
 * @param manualLabel - Localized label for manual Admin bank transfer.
 * @returns Resolved payout method and human-readable label.
 */
const resolveUserPayoutMethodDisplay = (
  withdrawal: WithdrawalItemDto,
  autoLabel: string,
  manualLabel: string,
) => {
  const effectiveMethod = resolveEffectiveWithdrawalPayoutMethod({
    payoutMethod: withdrawal.payoutMethod,
    timeline: withdrawal.timeline,
  });
  let displayLabel: string | null = withdrawal.payoutMethodLabel ?? null;
  if (!displayLabel && effectiveMethod === 'AUTO') {
    displayLabel = autoLabel;
  } else if (!displayLabel && effectiveMethod === 'MANUAL') {
    displayLabel = manualLabel;
  }
  return { effectiveMethod, displayLabel };
};

/**
 * Renders the financial & status summary card for a user withdrawal order.
 *
 * @param props - Withdrawal order, resolved status label, and optional payout method details.
 * @returns Financial summary card.
 */
const WithdrawalDetailSummaryCard = (props: {
  withdrawal: WithdrawalItemDto;
  orderId: string;
  statusLabel: string;
  effectivePayoutMethod: 'AUTO' | 'MANUAL' | null;
  payoutMethodDisplay: string | null;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="rounded-3xl border border-[#E2DED6] bg-[#FAF8F4] p-4.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E2DED6] pb-3.5">
        <div>
          <p className="font-mono text-xs font-extrabold text-[#1C1F26]">#{props.orderId}</p>
          <p className="mt-0.5 text-xs font-medium text-[#5B6170]">
            {t('wd_created_at_label', {
              date: formatDateTimeVi(props.withdrawal.createdAt),
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant={props.withdrawal.coinLocked ? 'warning' : 'neutral'}
            icon={<AppIcon name="lock" size={11} />}
          >
            {props.withdrawal.coinLocked ? t('wd_coin_locked_badge') : t('wd_coin_unlocked_badge')}
          </Badge>
          <Badge variant={resolveWithdrawalStatusBadgeVariant(props.withdrawal.status)}>
            {props.statusLabel}
          </Badge>
        </div>
      </div>

      <div className="mt-3.5 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#5B6170]">{t('wd_quote_coins_label')}</span>
          <CoinBadge amount={props.withdrawal.coinAmount} size="sm" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#5B6170]">{t('wd_quote_gross_label')}</span>
          <span className="font-semibold text-[#1C1F26]">
            {formatCurrencyVnd(props.withdrawal.grossVnd)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#5B6170]">{t('wd_quote_fee_label')}</span>
          <span className="font-semibold text-[#C2321F]">
            −{formatCurrencyVnd(props.withdrawal.feeVnd)}
          </span>
        </div>

        {props.payoutMethodDisplay && (
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[#5B6170]">{t('wd_payout_method_label')}</span>
            <Badge variant={props.effectivePayoutMethod === 'MANUAL' ? 'primary' : 'neutral'}>
              {props.payoutMethodDisplay}
            </Badge>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#B5DAC3] bg-[#E2F1EE]/80 px-3.5 py-2.5">
          <span className="text-sm font-extrabold text-[#153F2D]">{t('wd_quote_net_label')}</span>
          <span className="text-lg font-black text-[#0E7C6B]">
            {formatCurrencyVnd(props.withdrawal.netVnd)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#5B6170]">
        {props.withdrawal.pendingExpireAt && props.withdrawal.status === 'PENDING' && (
          <span>
            {t('wd_pending_expire_label', {
              date: formatDateTimeVi(props.withdrawal.pendingExpireAt),
            })}
          </span>
        )}
        {props.withdrawal.reviewedAt && (
          <span>
            {t('wd_reviewed_at_label', {
              date: formatDateTimeVi(props.withdrawal.reviewedAt),
            })}
          </span>
        )}
        {props.withdrawal.paidAt && (
          <span>
            {t('wd_paid_at_label', {
              date: formatDateTimeVi(props.withdrawal.paidAt),
            })}
          </span>
        )}
        {props.withdrawal.completedAt && !props.withdrawal.paidAt && (
          <span>
            {t('wd_completed_at_label', {
              date: formatDateTimeVi(props.withdrawal.completedAt),
            })}
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * Renders the complete detail & timeline step for a single withdrawal order (`GET /wallet/withdrawals/:id`).
 *
 * @param props - Withdrawal detail DTO, loading/error states, creation flag, and retry callback.
 * @returns Withdrawal timeline detail view inside `CoinWithdrawalModal`.
 */
export const WithdrawalTimelineDetailStep = (props: {
  withdrawal: WithdrawalItemDto | null;
  isLoading: boolean;
  errorMessage: string | null;
  justCreated?: boolean;
  onRetry: () => void;
  onDismissError?: () => void;
}) => {
  const t = useTranslations('Wallet');
  const [dismissedCreatedId, setDismissedCreatedId] = useState<string | null>(null);

  const resolveStatusLabel = (status: WithdrawalStatus): string => {
    const labelMap: Record<WithdrawalStatus, string> = {
      PENDING: t('wd_status_pending'),
      APPROVED: t('wd_status_approved'),
      PROCESSING_PAYOUT: t('wd_status_processing_payout'),
      PAID: t('wd_status_paid'),
      REJECTED: t('wd_status_rejected'),
      AUTO_REJECTED: t('wd_status_auto_rejected'),
      FAILED: t('wd_status_failed'),
      CANCELLED: t('wd_status_cancelled'),
    };
    return labelMap[status];
  };

  if (props.isLoading && !props.withdrawal) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <div className="h-36 animate-pulse rounded-3xl bg-[#EFECE6]" />
        <div className="h-24 animate-pulse rounded-2xl bg-[#EFECE6]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#EFECE6]" />
      </div>
    );
  }

  if (!props.withdrawal) {
    return (
      <div className="flex flex-col gap-3">
        <Toast
          isOpen={Boolean(props.errorMessage)}
          variant="error"
          title={t('wd_detail_err_title')}
          message={props.errorMessage ?? ''}
          actionLabel={t('ref_retry_action')}
          onActionClick={props.onRetry}
          onClose={props.onDismissError}
        />
        <EmptyState
          mascotVariant="empty"
          mascotSize={80}
          title={t('wd_detail_empty_title')}
          description={t('wd_detail_empty_desc')}
          actionLabel={t('ref_retry_action')}
          onActionClick={props.onRetry}
        />
      </div>
    );
  }

  const orderId = props.withdrawal.withdrawalId || props.withdrawal.id;
  const payoutDisplay = resolveUserPayoutMethodDisplay(
    props.withdrawal,
    t('wd_payout_method_auto'),
    t('wd_payout_method_manual'),
  );
  const formattedRejectReason = formatWithdrawalTimelineNoteVi(props.withdrawal.rejectReason);

  return (
    <div className="flex flex-col gap-4">
      <Toast
        isOpen={Boolean(props.justCreated) && dismissedCreatedId !== orderId}
        variant="success"
        title={t('wd_created_banner_title')}
        message={t('wd_created_banner_desc', {
          coins: formatCoinAmount(props.withdrawal.coinAmount),
          netVnd: formatCurrencyVnd(props.withdrawal.netVnd),
        })}
        onClose={() => {
          setDismissedCreatedId(orderId);
        }}
      />

      <Toast
        isOpen={Boolean(props.errorMessage)}
        variant="error"
        title={t('wd_detail_err_title')}
        message={props.errorMessage ?? ''}
        actionLabel={t('ref_retry_action')}
        onActionClick={props.onRetry}
        onClose={props.onDismissError}
      />

      {props.withdrawal.status === 'PAID' && (
        <InlineAlert
          variant="success"
          title={t('wd_paid_success_title')}
          message={t('wd_paid_success_desc', {
            netVnd: formatCurrencyVnd(props.withdrawal.netVnd),
            method: payoutDisplay.displayLabel ?? t('wd_payout_method_auto'),
          })}
        />
      )}

      {formattedRejectReason && (
        <InlineAlert
          variant="error"
          title={t('wd_reject_reason_title')}
          message={formattedRejectReason}
        />
      )}

      {props.withdrawal.status === 'FAILED' && !props.withdrawal.coinLocked && (
        <InlineAlert
          variant="warning"
          title={t('wd_failed_refund_title')}
          message={t('wd_failed_refund_desc', {
            coins: formatCoinAmount(props.withdrawal.coinAmount),
          })}
        />
      )}

      <WithdrawalDetailSummaryCard
        withdrawal={props.withdrawal}
        orderId={orderId}
        statusLabel={resolveStatusLabel(props.withdrawal.status)}
        effectivePayoutMethod={payoutDisplay.effectiveMethod}
        payoutMethodDisplay={payoutDisplay.displayLabel}
      />

      <WithdrawalBankSnapshotCard item={props.withdrawal} />

      <WithdrawalAuditTimeline timeline={props.withdrawal.timeline ?? []} />
    </div>
  );
};
