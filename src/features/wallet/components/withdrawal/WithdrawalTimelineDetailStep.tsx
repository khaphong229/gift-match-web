'use client';

/**
 * Bước Chi tiết Đơn rút tiền & Tiến trình Timeline (`WithdrawalTimelineDetailStep`)
 * hiển thị ngay bên trong `CoinWithdrawalModal` (kèm nút `onBack` quay lại Lịch sử rút tiền):
 * - Tóm tắt số xu khóa (`coinLocked`), `grossVnd`, `feeVnd`, `netVnd`, mốc thời gian xét duyệt / chi trả.
 * - Hiển thị `bankAccountSnapshot` bất biến, lý do từ chối (`rejectReason`) và trục `timeline` đối soát.
 */

import { useEffect, useRef } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Card, CoinBadge, EmptyState, InlineAlert, toast } from '@/components/ui';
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
  const snapshot = props.item.bankAccountSnapshot;

  if (!snapshot) {
    return null;
  }

  const bankName = snapshot.bankName ?? 'Tài khoản ngân hàng thụ hưởng';
  const binText = resolveBankBinDisplay(snapshot);
  const masked = snapshot.maskedAccount ?? `•••• ${snapshot.accountLast4 ?? snapshot.last4 ?? ''}`;

  return (
    <Card variant="default" padding="sm" className="shadow-none">
      <p className="text-xs font-semibold text-gm-ink-muted">
        Tài khoản nhận tiền (bản ghi cố định)
      </p>
      <div className="mt-2.5 flex items-center gap-3">
        <BankMonogramBadge bankName={bankName} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gm-ink">{bankName}</p>
          <p className="mt-0.5 font-mono text-xs font-semibold tracking-wider text-gm-ink">
            {masked}
          </p>
          <p className="truncate text-xs font-medium text-gm-ink-muted">
            {snapshot.accountName ?? '—'} · {`BIN ${binText}`}
          </p>
        </div>
      </div>
    </Card>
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
    return 'bg-gm-success ring-gm-success-soft';
  }
  if (upper === 'FAILED' || upper === 'REJECTED' || upper === 'AUTO_REJECTED') {
    return 'bg-gm-error ring-gm-error-soft';
  }
  if (isLatest) {
    return 'bg-gm-primary ring-gm-primary-soft';
  }
  if (upper === 'PROCESSING_PAYOUT' || upper === 'APPROVED') {
    return 'bg-gm-coin-ink ring-gm-coin-soft';
  }
  return 'bg-gm-ink-muted ring-gm-canvas';
};

/**
 * Renders the chronological vertical audit timeline of a withdrawal order.
 *
 * @param props - Timeline entries array from `GET /wallet/withdrawals/:id`.
 * @returns Vertical timeline list card.
 */
const WithdrawalAuditTimeline = (props: { timeline: WithdrawalTimelineEntryDto[] }) => (
  <Card variant="default" padding="md" className="shadow-none">
    <div className="flex items-center justify-between gap-2">
      <h4 className="text-xs font-semibold text-gm-ink-muted">Tiến trình xử lý đơn rút</h4>
      {props.timeline.length > 0 && <Badge variant="neutral">{props.timeline.length}</Badge>}
    </div>

    {props.timeline.length === 0 ? (
      <p className="mt-3 text-xs font-medium text-gm-ink-muted">
        Đơn rút mới khởi tạo, đang chờ cập nhật mốc xử lý tiếp theo.
      </p>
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
                {!isLatest && <span className="mt-1.5 w-0.5 flex-1 rounded-full bg-gm-outline" />}
              </div>

              <div
                className={`min-w-0 flex-1 rounded-gm-tile border px-3.5 py-2.5 transition-colors ${
                  isLatest
                    ? 'border-gm-primary/35 bg-gm-primary-soft/35'
                    : 'border-gm-outline bg-gm-canvas/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-gm-ink">{titleText}</span>
                  <Badge variant="neutral">{formatDateTimeVi(entry.at)}</Badge>
                </div>

                {noteText && (
                  <p className="mt-1.5 text-xs leading-relaxed font-medium text-gm-ink-muted">
                    {noteText}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    )}
  </Card>
);

/**
 * Maps a withdrawal status to its Vietnamese label.
 *
 * @param status - Withdrawal order status code.
 * @returns Vietnamese display label for the status.
 */
const resolveStatusLabel = (status: WithdrawalStatus): string => {
  if (status === 'PENDING') {
    return 'Chờ duyệt';
  }
  if (status === 'APPROVED') {
    return 'Đã duyệt';
  }
  if (status === 'PROCESSING_PAYOUT') {
    return 'Đang chuyển khoản';
  }
  if (status === 'PAID') {
    return 'Đã chi trả';
  }
  if (status === 'REJECTED') {
    return 'Từ chối';
  }
  if (status === 'AUTO_REJECTED') {
    return 'Tự động từ chối';
  }
  if (status === 'FAILED') {
    return 'Chi trả lỗi';
  }
  return 'Đã hủy';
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
}) => (
  <Card variant="muted" padding="md" radius="lg" className="bg-gm-canvas">
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-gm-outline pb-3.5">
      <div>
        <p className="font-mono text-xs font-semibold text-gm-ink">#{props.orderId}</p>
        <p className="mt-0.5 text-xs font-medium text-gm-ink-muted">
          {`Tạo lúc ${formatDateTimeVi(props.withdrawal.createdAt)}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Badge
          variant={props.withdrawal.coinLocked ? 'warning' : 'neutral'}
          icon={<AppIcon name="lock" size={11} />}
        >
          {props.withdrawal.coinLocked ? 'Đang khóa xu' : 'Đã giải tỏa xu'}
        </Badge>
        <Badge variant={resolveWithdrawalStatusBadgeVariant(props.withdrawal.status)}>
          {props.statusLabel}
        </Badge>
      </div>
    </div>

    <div className="mt-3.5 space-y-2.5 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-gm-ink-muted">Số xu quy đổi</span>
        <CoinBadge amount={props.withdrawal.coinAmount} size="sm" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-gm-ink-muted">Thành tiền trước phí</span>
        <span className="font-semibold text-gm-ink tabular-nums">
          {formatCurrencyVnd(props.withdrawal.grossVnd)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-gm-ink-muted">Phí xử lý chi trả</span>
        <span className="font-semibold text-gm-error tabular-nums">
          −{formatCurrencyVnd(props.withdrawal.feeVnd)}
        </span>
      </div>

      {props.payoutMethodDisplay && (
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-gm-ink-muted">Phương thức chuyển khoản</span>
          <Badge variant={props.effectivePayoutMethod === 'MANUAL' ? 'primary' : 'neutral'}>
            {props.payoutMethodDisplay}
          </Badge>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-gm-tile border border-gm-outline bg-gm-primary-soft/80 px-3.5 py-2.5">
        <span className="text-sm font-semibold text-gm-success">Số tiền thực nhận</span>
        <span className="text-lg font-semibold text-gm-primary-ink tabular-nums">
          {formatCurrencyVnd(props.withdrawal.netVnd)}
        </span>
      </div>
    </div>

    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-gm-ink-muted">
      {props.withdrawal.pendingExpireAt && props.withdrawal.status === 'PENDING' && (
        <span>{`Hạn duyệt dự kiến: ${formatDateTimeVi(props.withdrawal.pendingExpireAt)}`}</span>
      )}
      {props.withdrawal.reviewedAt && (
        <span>{`Duyệt lúc: ${formatDateTimeVi(props.withdrawal.reviewedAt)}`}</span>
      )}
      {props.withdrawal.paidAt && (
        <span>{`Thanh toán lúc: ${formatDateTimeVi(props.withdrawal.paidAt)}`}</span>
      )}
      {props.withdrawal.completedAt && !props.withdrawal.paidAt && (
        <span>{`Hoàn tất: ${formatDateTimeVi(props.withdrawal.completedAt)}`}</span>
      )}
    </div>
  </Card>
);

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
  const announcedCreatedIdRef = useRef<string | null>(null);
  const activeOrderId = props.withdrawal
    ? props.withdrawal.withdrawalId || props.withdrawal.id
    : null;

  useEffect(() => {
    if (!props.justCreated || !props.withdrawal || !activeOrderId) {
      return;
    }
    if (announcedCreatedIdRef.current === activeOrderId) {
      return;
    }
    announcedCreatedIdRef.current = activeOrderId;
    toast.success('Đã ghi nhận yêu cầu rút tiền', {
      message: `Hệ thống đã tạm khóa ${formatCoinAmount(props.withdrawal.coinAmount)} xu để đối soát và chi trả ${formatCurrencyVnd(props.withdrawal.netVnd)} về ngân hàng của bạn.`,
    });
  }, [activeOrderId, props.justCreated, props.withdrawal]);

  if (props.isLoading && !props.withdrawal) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <div className="h-36 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
        <div className="h-24 animate-pulse rounded-gm-card bg-gm-surface-muted" />
        <div className="h-40 animate-pulse rounded-gm-card bg-gm-surface-muted" />
      </div>
    );
  }

  if (!props.withdrawal) {
    return (
      <div className="flex flex-col gap-3">
        {props.errorMessage && (
          <InlineAlert
            variant="error"
            title="Không thể đồng bộ chi tiết đơn rút"
            message={props.errorMessage}
            actionLabel="Tải lại"
            onActionClick={props.onRetry}
            onClose={props.onDismissError}
          />
        )}
        <EmptyState
          mascotVariant="empty"
          mascotSize={80}
          title="Không tìm thấy thông tin đơn rút tiền"
          description="Đơn rút tiền này không tồn tại hoặc chưa thể tải dữ liệu."
          actionLabel="Tải lại"
          onActionClick={props.onRetry}
        />
      </div>
    );
  }

  const orderId = props.withdrawal.withdrawalId || props.withdrawal.id;
  const payoutDisplay = resolveUserPayoutMethodDisplay(
    props.withdrawal,
    'Tự động (payOS)',
    'Thủ công',
  );
  const formattedRejectReason = formatWithdrawalTimelineNoteVi(props.withdrawal.rejectReason);

  return (
    <div className="flex flex-col gap-4">
      {props.errorMessage && (
        <InlineAlert
          variant="error"
          title="Không thể đồng bộ chi tiết đơn rút"
          message={props.errorMessage}
          actionLabel="Tải lại"
          onActionClick={props.onRetry}
          onClose={props.onDismissError}
        />
      )}

      {props.withdrawal.status === 'PAID' && (
        <InlineAlert
          variant="success"
          title="Thanh toán thành công"
          message={`Đã chuyển ${formatCurrencyVnd(props.withdrawal.netVnd)} về tài khoản nhận tiền của bạn (${payoutDisplay.displayLabel ?? 'Tự động (payOS)'}).`}
        />
      )}

      {formattedRejectReason && (
        <InlineAlert
          variant="error"
          title="Lý do từ chối / hoàn xu"
          message={formattedRejectReason}
        />
      )}

      {props.withdrawal.status === 'FAILED' && !props.withdrawal.coinLocked && (
        <InlineAlert
          variant="warning"
          title="Giao dịch chi hộ thất bại — đã hoàn xu"
          message={`Hệ thống không thể chuyển khoản và đã hoàn lại ${formatCoinAmount(props.withdrawal.coinAmount)} Gift Coin về số dư khả dụng của bạn.`}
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
