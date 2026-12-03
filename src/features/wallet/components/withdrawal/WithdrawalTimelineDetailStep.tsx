'use client';

/**
 * Bước Chi tiết Đơn rút tiền & Tiến trình Timeline (`WithdrawalTimelineDetailStep`)
 * hiển thị ngay bên trong `CoinWithdrawalModal` (kèm nút `onBack` quay lại Lịch sử rút tiền):
 * - Tóm tắt số xu khóa (`coinLocked`), `grossVnd`, `feeVnd`, `netVnd`, mốc thời gian xét duyệt / chi trả.
 * - Hiển thị `bankAccountSnapshot` bất biến, lý do từ chối (`rejectReason`) và trục `timeline` đối soát.
 */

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
  const snapshot = props.item.bankAccountSnapshot;

  if (!snapshot) {
    return null;
  }

  const bankName = snapshot.bankName ?? 'Tài khoản ngân hàng thụ hưởng';
  const binText = resolveBankBinDisplay(snapshot);
  const masked = snapshot.maskedAccount ?? `•••• ${snapshot.accountLast4 ?? snapshot.last4 ?? ''}`;

  return (
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4">
      <p className="text-[11px] font-extrabold tracking-wider text-[#7D828A] uppercase">
        Tài khoản nhận tiền (bản ghi cố định)
      </p>
      <div className="mt-2.5 flex items-center gap-3">
        <BankMonogramBadge bankName={bankName} />
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-[#23272D]">{bankName}</p>
          <p className="mt-0.5 font-mono text-xs font-bold tracking-wider text-[#23272D]">
            {masked}
          </p>
          <p className="truncate text-xs font-medium text-[#7D828A]">
            {snapshot.accountName ?? '—'} · {`BIN ${binText}`}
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
const WithdrawalAuditTimeline = (props: { timeline: WithdrawalTimelineEntryDto[] }) => (
  <div className="rounded-2xl border border-[#ECE6DA] bg-white p-4 sm:p-5">
    <h4 className="text-xs font-extrabold tracking-wider text-[#7D828A] uppercase">
      Tiến trình xử lý đơn rút
    </h4>

    {props.timeline.length === 0 ? (
      <p className="mt-3 text-xs font-medium text-[#7D828A]">
        Đơn rút mới khởi tạo, đang chờ cập nhật mốc xử lý tiếp theo.
      </p>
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
  const [dismissedCreatedId, setDismissedCreatedId] = useState<string | null>(null);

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
          title="Không thể đồng bộ chi tiết đơn rút"
          message={props.errorMessage ?? ''}
          actionLabel="Tải lại"
          onActionClick={props.onRetry}
          onClose={props.onDismissError}
        />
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

  return (
    <div className="flex flex-col gap-4">
      <Toast
        isOpen={Boolean(props.justCreated) && dismissedCreatedId !== orderId}
        variant="success"
        title="Đã ghi nhận yêu cầu rút tiền"
        message={`Hệ thống đã tạm khóa ${formatCoinAmount(props.withdrawal.coinAmount)} xu để đối soát và chi trả ${formatCurrencyVnd(props.withdrawal.netVnd)} về ngân hàng của bạn.`}
        onClose={() => {
          setDismissedCreatedId(orderId);
        }}
      />

      <Toast
        isOpen={Boolean(props.errorMessage)}
        variant="error"
        title="Không thể đồng bộ chi tiết đơn rút"
        message={props.errorMessage ?? ''}
        actionLabel="Tải lại"
        onActionClick={props.onRetry}
        onClose={props.onDismissError}
      />

      {props.withdrawal.rejectReason && (
        <InlineAlert
          variant="error"
          title="Lý do từ chối / hoàn xu"
          message={props.withdrawal.rejectReason}
        />
      )}

      {props.withdrawal.status === 'FAILED' && !props.withdrawal.coinLocked && (
        <InlineAlert
          variant="warning"
          title="Giao dịch chi hộ thất bại — đã hoàn xu"
          message={`Hệ thống không thể chuyển khoản và đã hoàn lại ${formatCoinAmount(props.withdrawal.coinAmount)} Gift Coin về số dư khả dụng của bạn.`}
        />
      )}

      <div className="rounded-3xl border border-[#ECE6DA] bg-[#FCF9F2] p-4.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#ECE6DA] pb-3.5">
          <div>
            <p className="font-mono text-xs font-extrabold text-[#23272D]">#{orderId}</p>
            <p className="mt-0.5 text-xs font-medium text-[#7D828A]">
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
              {resolveStatusLabel(props.withdrawal.status)}
            </Badge>
          </div>
        </div>

        <div className="mt-3.5 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[#7D828A]">Số xu quy đổi</span>
            <CoinBadge amount={props.withdrawal.coinAmount} size="sm" />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[#7D828A]">Thành tiền trước phí</span>
            <span className="font-semibold text-[#23272D]">
              {formatCurrencyVnd(props.withdrawal.grossVnd)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[#7D828A]">Phí xử lý chi trả</span>
            <span className="font-semibold text-[#C83E3B]">
              −{formatCurrencyVnd(props.withdrawal.feeVnd)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#ECE6DA] bg-[#FDE8E1]/80 px-3.5 py-2.5">
            <span className="text-sm font-extrabold text-[#15803D]">Số tiền thực nhận</span>
            <span className="text-lg font-black text-[#EF6B5B]">
              {formatCurrencyVnd(props.withdrawal.netVnd)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#7D828A]">
          {props.withdrawal.pendingExpireAt && props.withdrawal.status === 'PENDING' && (
            <span>
              {`Hạn duyệt dự kiến: ${formatDateTimeVi(props.withdrawal.pendingExpireAt)}`}
            </span>
          )}
          {props.withdrawal.reviewedAt && (
            <span>{`Duyệt lúc: ${formatDateTimeVi(props.withdrawal.reviewedAt)}`}</span>
          )}
          {props.withdrawal.completedAt && (
            <span>{`Hoàn tất: ${formatDateTimeVi(props.withdrawal.completedAt)}`}</span>
          )}
        </div>
      </div>

      <WithdrawalBankSnapshotCard item={props.withdrawal} />

      <WithdrawalAuditTimeline timeline={props.withdrawal.timeline ?? []} />
    </div>
  );
};
