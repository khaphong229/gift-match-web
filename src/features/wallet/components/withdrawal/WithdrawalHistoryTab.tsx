'use client';

/**
 * Tab Lịch sử rút tiền (`WithdrawalHistoryTab`) và thanh phân trang (`WithdrawalPaginationFooter`)
 * bên trong `CoinWithdrawalModal`, hỗ trợ lọc theo trạng thái và mở chi tiết timeline từng đơn rút.
 */

import { AppIcon } from '@/components/icons';
import type { SelectOption } from '@/components/ui';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  InlineAlert,
  Pagination,
  Select,
} from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  WithdrawalHistoryFiltersState,
  WithdrawalItemDto,
  WithdrawalPaginationMetaDto,
  WithdrawalStatus,
} from '@/features/wallet/types/withdrawal.types';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { WithdrawalStatusFilterSchema } from '@/validations/WithdrawalValidation';
import { resolveWithdrawalStatusBadgeVariant } from './WithdrawalTimelineDetailStep';

const QUICK_HISTORY_FILTERS: readonly ('ALL' | WithdrawalStatus)[] = [
  'ALL',
  'PENDING',
  'PROCESSING_PAYOUT',
  'PAID',
];

const ALL_HISTORY_STATUS_FILTERS: readonly ('ALL' | WithdrawalStatus)[] = [
  'ALL',
  'PENDING',
  'APPROVED',
  'PROCESSING_PAYOUT',
  'PAID',
  'REJECTED',
  'AUTO_REJECTED',
  'FAILED',
  'CANCELLED',
];

/**
 * Maps a withdrawal status filter option to its Vietnamese label.
 *
 * @param status - Withdrawal status or `ALL`.
 * @returns Vietnamese status filter label.
 */
const resolveFilterLabel = (status: 'ALL' | WithdrawalStatus): string => {
  if (status === 'ALL') {
    return 'Tất cả';
  }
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

const ALL_HISTORY_FILTER_OPTIONS: SelectOption<'ALL' | WithdrawalStatus>[] =
  ALL_HISTORY_STATUS_FILTERS.map((status) => ({
    value: status,
    label: status === 'ALL' ? 'Tất cả trạng thái' : resolveFilterLabel(status),
  }));

/**
 * Renders loading skeletons, empty state, or withdrawal history cards without nested ternaries.
 *
 * @param props - Loading flag, active status filter, items, label resolver, and callbacks.
 * @returns Withdrawal history list content.
 */
const WithdrawalHistoryListContent = (props: {
  isLoading: boolean;
  activeFilter: 'ALL' | WithdrawalStatus;
  items: WithdrawalItemDto[];
  resolveStatusLabel: (status: WithdrawalStatus) => string;
  onSelectWithdrawal: (withdrawalId: string) => void;
  onGoToConvertTab: () => void;
  onResetFilter: () => void;
}) => {
  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[1, 2, 3].map((skeletonId) => (
          <div
            key={skeletonId}
            className="h-24 animate-pulse rounded-gm-card-lg border border-gm-outline bg-gm-surface-muted"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    if (props.activeFilter !== 'ALL') {
      return (
        <EmptyState
          mascotVariant="empty"
          mascotSize={84}
          title="Không có đơn rút tiền phù hợp"
          description="Chưa có đơn rút tiền nào ở trạng thái đã chọn."
          actionLabel="Xem tất cả trạng thái"
          onActionClick={props.onResetFilter}
        />
      );
    }

    return (
      <EmptyState
        mascotVariant="empty"
        mascotSize={84}
        title="Chưa có yêu cầu rút tiền nào"
        description="Các đơn quy đổi Gift Coin sang VNĐ và trạng thái chi trả sẽ hiển thị tại đây."
        actionLabel="Tạo yêu cầu rút tiền"
        onActionClick={props.onGoToConvertTab}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {props.items.map((item) => {
        const orderId = item.withdrawalId || item.id;
        const bankLabel = item.bankAccountSnapshot?.bankName ?? 'Tài khoản ngân hàng thụ hưởng';
        const maskedAccount = item.bankAccountSnapshot?.maskedAccount ?? '';

        return (
          <Card
            key={orderId}
            variant="interactive"
            padding="md"
            radius="lg"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={resolveWithdrawalStatusBadgeVariant(item.status)}>
                  {props.resolveStatusLabel(item.status)}
                </Badge>
                <span className="font-mono text-xs font-semibold text-gm-ink-muted">
                  #{orderId}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold text-gm-primary-ink tabular-nums">
                  {formatCurrencyVnd(item.netVnd)}
                </span>
                <span className="text-xs font-semibold text-gm-ink-muted tabular-nums">
                  ({`${formatCoinAmount(item.coinAmount)} xu`})
                </span>
              </div>

              <p className="truncate text-xs font-medium text-gm-ink-muted">
                {bankLabel} {maskedAccount && `· ${maskedAccount}`} ·{' '}
                {formatDateTimeVi(item.createdAt)}
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              rightIcon={<AppIcon name="chevron-right" size={15} />}
              onClick={() => {
                props.onSelectWithdrawal(orderId);
              }}
            >
              Chi tiết
            </Button>
          </Card>
        );
      })}
    </div>
  );
};

/**
 * Renders Tab 3 (`Lịch sử rút tiền`) with status filter chips and withdrawal order list.
 *
 * @param props - Withdrawal items, filter state, loading/error flags, and selection callbacks.
 * @returns Tab 3 withdrawal history panel.
 */
export const WithdrawalHistoryTab = (props: {
  items: WithdrawalItemDto[];
  filters: WithdrawalHistoryFiltersState;
  isLoading: boolean;
  errorMessage: string | null;
  onSelectStatus: (status: 'ALL' | WithdrawalStatus) => void;
  onSelectWithdrawal: (withdrawalId: string) => void;
  onGoToConvertTab: () => void;
  onRetry: () => void;
  onDismissError?: () => void;
}) => {
  const handleStatusChange = (nextStatus: 'ALL' | WithdrawalStatus) => {
    const parsed = WithdrawalStatusFilterSchema.safeParse(nextStatus);
    if (parsed.success) {
      props.onSelectStatus(parsed.data);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex [scrollbar-width:none] items-center gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
          {QUICK_HISTORY_FILTERS.map((option) => (
            <Chip
              key={option}
              tone="filter"
              isSelected={props.filters.status === option}
              onClick={() => {
                handleStatusChange(option);
              }}
            >
              {resolveFilterLabel(option)}
            </Chip>
          ))}
        </div>

        <Select
          size="sm"
          tone="canvas"
          ariaLabel="Lọc trạng thái đơn rút"
          value={props.filters.status}
          options={ALL_HISTORY_FILTER_OPTIONS}
          onChange={handleStatusChange}
        />
      </div>

      {props.errorMessage && (
        <InlineAlert
          variant="error"
          title="Không thể tải lịch sử rút tiền"
          message={props.errorMessage}
          actionLabel="Tải lại"
          onActionClick={props.onRetry}
          onClose={props.onDismissError}
        />
      )}

      <WithdrawalHistoryListContent
        isLoading={props.isLoading}
        activeFilter={props.filters.status}
        items={props.items}
        resolveStatusLabel={resolveFilterLabel}
        onSelectWithdrawal={props.onSelectWithdrawal}
        onGoToConvertTab={props.onGoToConvertTab}
        onResetFilter={() => {
          props.onSelectStatus('ALL');
        }}
      />
    </div>
  );
};

/**
 * Renders pagination controls for Tab 3 (`Lịch sử rút tiền`) in the `CoinWithdrawalModal` footer.
 *
 * @param props - Pagination metadata, loading flag, page change handler, and modal close callback.
 * @returns Modal footer bar.
 */
export const WithdrawalPaginationFooter = (props: {
  meta: WithdrawalPaginationMetaDto;
  isLoading: boolean;
  onChangePage: (nextPage: number) => void;
  onClose: () => void;
}) => (
  <Pagination
    variant="inline"
    page={props.meta.page}
    total={props.meta.total}
    totalPages={Math.max(1, props.meta.totalPages)}
    pageSize={props.meta.limit}
    hasNext={props.meta.hasNext}
    isLoading={props.isLoading}
    onPageChange={props.onChangePage}
    trailing={
      <Button variant="ghost" size="sm" onClick={props.onClose}>
        Quay lại Ví Gift Coin
      </Button>
    }
  />
);
