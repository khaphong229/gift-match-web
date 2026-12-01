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
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
      <p className="text-[11px] font-extrabold tracking-wider text-[#7D828A] uppercase">
        {t('wd_detail_bank_heading')}
      </p>
      <div className="mt-2.5 flex items-center gap-3">
        <BankMonogramBadge bankName={bankName} />
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-[#23272D]">{bankName}</p>
          <p className="mt-0.5 font-mono text-xs font-bold tracking-wider text-[#23272D]">
            {masked}
          </p>
          <p className="truncate text-xs font-medium text-[#7D828A]">
            {snapshot.accountName ?? '—'} · {t('wd_bank_bin_badge', { bin: binText })}
          </p>
        </div>
      </div>
    </div>
  );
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
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4 sm:p-5">
      <h4 className="text-xs font-extrabold tracking-wider text-[#7D828A] uppercase">
        {t('wd_timeline_heading')}
      </h4>

      {props.timeline.length === 0 ? (
        <p className="mt-3 text-xs font-medium text-[#7D828A]">{t('wd_timeline_empty')}</p>
      ) : (
        <ol className="mt-3.5 space-y-3.5">
          {props.timeline.map((entry, index) => {
            const isLatest = index === props.timeline.length - 1;
            const itemKey = `${entry.at}-${entry.action}-${String(index)}`;

            return (
              <li key={itemKey} className="relative flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1 flex h-3 w-3 shrink-0 rounded-full ring-4 ${
                      isLatest ? 'bg-[#EF6B5B] ring-[#FDE8E1]' : 'bg-[#7D828A] ring-[#FCF9F2]'
                    }`}
                  />
                  {!isLatest && <span className="mt-1 w-0.5 flex-1 bg-[#ECE6DA]" />}
                </div>

                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#23272D]">
                      {entry.action || entry.status}
                    </span>
                    <span className="text-xs font-semibold text-[#7D828A]">
                      {formatDateTimeVi(entry.at)}
                    </span>
                  </div>

                  {entry.note && (
                    <p className="mt-1 text-xs leading-relaxed font-medium text-[#7D828A]">
                      {entry.note}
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
    if (status === 'PENDING') {
      return t('wd_status_pending');
    }
    if (status === 'APPROVED') {
      return t('wd_status_approved');
    }
    if (status === 'PROCESSING_PAYOUT') {
      return t('wd_status_processing_payout');
    }
    if (status === 'PAID') {
      return t('wd_status_paid');
    }
    if (status === 'REJECTED') {
      return t('wd_status_rejected');
    }
    if (status === 'AUTO_REJECTED') {
      return t('wd_status_auto_rejected');
    }
    if (status === 'FAILED') {
      return t('wd_status_failed');
    }
    return t('wd_status_cancelled');
  };

  if (props.isLoading && !props.withdrawal) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <div className="h-36 animate-pulse rounded-3xl bg-[#F3EFE6]" />
        <div className="h-24 animate-pulse rounded-2xl bg-[#F3EFE6]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#F3EFE6]" />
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

      {props.withdrawal.rejectReason && (
        <InlineAlert
          variant="error"
          title={t('wd_reject_reason_title')}
          message={props.withdrawal.rejectReason}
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

      <div className="rounded-3xl border border-[#ECE6DA] bg-[#FCF9F2] p-4.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#ECE6DA] pb-3.5">
          <div>
            <p className="font-mono text-xs font-extrabold text-[#23272D]">#{orderId}</p>
            <p className="mt-0.5 text-xs font-medium text-[#7D828A]">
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
              {props.withdrawal.coinLocked
                ? t('wd_coin_locked_badge')
                : t('wd_coin_unlocked_badge')}
            </Badge>
            <Badge variant={resolveWithdrawalStatusBadgeVariant(props.withdrawal.status)}>
              {resolveStatusLabel(props.withdrawal.status)}
            </Badge>
          </div>
        </div>

        <div className="mt-3.5 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[#7D828A]">{t('wd_quote_coins_label')}</span>
            <CoinBadge amount={props.withdrawal.coinAmount} size="sm" />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[#7D828A]">{t('wd_quote_gross_label')}</span>
            <span className="font-semibold text-[#23272D]">
              {formatCurrencyVnd(props.withdrawal.grossVnd)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[#7D828A]">{t('wd_quote_fee_label')}</span>
            <span className="font-semibold text-[#C83E3B]">
              −{formatCurrencyVnd(props.withdrawal.feeVnd)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#ECE6DA] bg-[#FDE8E1]/80 px-3.5 py-2.5">
            <span className="text-sm font-extrabold text-[#15803D]">{t('wd_quote_net_label')}</span>
            <span className="text-lg font-black text-[#EF6B5B]">
              {formatCurrencyVnd(props.withdrawal.netVnd)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#7D828A]">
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
          {props.withdrawal.completedAt && (
            <span>
              {t('wd_completed_at_label', {
                date: formatDateTimeVi(props.withdrawal.completedAt),
              })}
            </span>
          )}
        </div>
      </div>

      <WithdrawalBankSnapshotCard item={props.withdrawal} />

      <WithdrawalAuditTimeline timeline={props.withdrawal.timeline ?? []} />
    </div>
  );
};
