'use client';

import type { SelectOption } from '@/components/ui';
import { Button, Chip, EmptyState, InlineAlert, Modal, Select } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  WalletLedgerFiltersState,
  WalletLedgerFilterType,
  WalletLedgerItemDto,
  WalletLedgerSortOption,
} from '@/features/wallet/types/wallet.types';
import {
  getCurrentHoChiMinhMonth,
  isValidWalletMonth,
  WalletLedgerSortSchema,
} from '@/validations/WalletValidation';

type NormalizedLedgerRow = {
  id: string;
  reasonCode: string;
  description: string | null;
  createdAt: string;
  absAmount: number;
  balanceAfter: number;
  isCredit: boolean;
};

const LEDGER_FILTER_TABS: readonly { value: WalletLedgerFilterType; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'CREDIT', label: 'Cộng xu (+)' },
  { value: 'DEBIT', label: 'Trừ xu (−)' },
];

const LEDGER_SORT_OPTIONS: SelectOption<WalletLedgerSortOption>[] = [
  { value: 'createdAt:desc', label: 'Mới nhất trước' },
  { value: 'createdAt:asc', label: 'Cũ nhất trước' },
  { value: 'amount:desc', label: 'Giá trị giảm dần' },
  { value: 'amount:asc', label: 'Giá trị tăng dần' },
];

const LEDGER_MONTH_OPTIONS: SelectOption<string>[] = [
  { value: '', label: 'Tất cả tháng' },
  ...Array.from({ length: 12 }, (_, idx) => {
    const monthNum = String(idx + 1).padStart(2, '0');
    return { value: monthNum, label: `Tháng ${idx + 1}` };
  }),
];

const buildLedgerYearOptions = (currentYear: number): SelectOption<string>[] =>
  Array.from({ length: Math.max(1, currentYear - 2020 + 1) }, (_, idx) => {
    const year = String(currentYear - idx);
    return { value: year, label: year };
  });

/**
 * Resolves a localized human-readable label for backend wallet `reasonCode` values.
 *
 * @param reasonCode - Backend transaction reason code.
 * @param isCredit - Whether the ledger entry adds coins.
 * @returns Human-readable Vietnamese description.
 */
const getWalletReasonLabel = (reasonCode: string, isCredit: boolean): string => {
  const upper = reasonCode.toUpperCase();

  if (upper.includes('CHECKIN') || upper.includes('STREAK')) {
    return 'Thưởng điểm danh chuỗi ngày';
  }
  if (upper.includes('SPIN')) {
    return 'Vòng quay may mắn';
  }
  if (upper.includes('VOUCHER') || upper.includes('REDEEM')) {
    return 'Đổi voucher ưu đãi';
  }
  if (upper.includes('WITHDRAW') || upper.includes('PAYOUT')) {
    return 'Yêu cầu rút thưởng';
  }
  if (upper.includes('REFER') || upper.includes('INVITE')) {
    return 'Thưởng giới thiệu bạn bè';
  }
  if (upper.includes('SUBSCRIPTION') || upper.includes('PLAN') || upper.includes('TRIAL')) {
    return 'Xu thưởng gói thành viên';
  }
  if (upper.includes('VIDEO')) {
    return 'Thưởng xem video đối tác';
  }
  if (upper.includes('SWIPE')) {
    return 'Thưởng lướt khám phá quà';
  }

  return isCredit ? 'Cộng Gift Coin vào ví' : 'Sử dụng Gift Coin';
};

/**
 * Renders a table/card list of normalized ledger rows inside the ledger modal.
 *
 * @param props - Normalized rows.
 * @returns Responsive ledger table on desktop and stacked cards on mobile.
 */
const LedgerEntriesList = (props: { rows: readonly NormalizedLedgerRow[] }) => (
  <div className="overflow-hidden rounded-2xl border border-gm-outline bg-gm-surface">
    <div className="hidden grid-cols-12 gap-3 border-b border-gm-outline bg-gm-canvas px-4 py-3 text-xs font-semibold text-gm-ink-muted sm:grid">
      <span className="col-span-5">Nội dung giao dịch</span>
      <span className="col-span-3">Thời gian</span>
      <span className="col-span-2 text-right">Biến động</span>
      <span className="col-span-2 text-right">Số dư sau GD</span>
    </div>

    <div className="divide-y divide-gm-surface-muted">
      {props.rows.map((row) => {
        const title =
          row.description && row.description.trim().length > 0
            ? row.description.trim()
            : getWalletReasonLabel(row.reasonCode, row.isCredit);
        const signedAmount = `${row.isCredit ? '+' : '−'}${formatCoinAmount(row.absAmount)}`;

        return (
          <div
            key={row.id}
            className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-gm-canvas/55 sm:grid sm:grid-cols-12 sm:items-center sm:gap-3"
          >
            <div className="min-w-0 sm:col-span-5">
              <p className="truncate text-sm font-semibold text-gm-ink">{title}</p>
              <span className="mt-0.5 inline-block rounded-md bg-gm-canvas px-1.5 py-0.5 font-mono text-xs font-medium text-gm-ink-muted">
                {row.reasonCode}
              </span>
            </div>

            <div className="text-xs font-medium text-gm-ink-muted tabular-nums sm:col-span-3">
              {formatDateTimeVi(row.createdAt)}
            </div>

            <div className="flex items-center justify-between sm:col-span-4 sm:grid sm:grid-cols-2 sm:items-center">
              <span
                className={`text-sm font-semibold tabular-nums sm:text-right ${
                  row.isCredit ? 'text-gm-success' : 'text-gm-primary-ink'
                }`}
              >
                {signedAmount}
              </span>

              <span className="text-xs font-semibold text-gm-ink tabular-nums sm:text-right">
                {formatCoinAmount(row.balanceAfter)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

/**
 * Renders loading skeletons, empty state, or ledger rows without nested ternaries.
 *
 * @param props - Loading flag, skeleton count, rows, and optional empty CTA.
 * @returns Appropriate content view for the ledger modal.
 */
const LedgerContentState = (props: {
  isLoading: boolean;
  skeletonCount: number;
  rows: readonly NormalizedLedgerRow[];
  emptyActionLabel?: string;
  onEmptyActionClick?: () => void;
}) => {
  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: props.skeletonCount }, (_, idx) => (
          <div
            key={`ledger-skeleton-${idx}`}
            className="h-14 animate-pulse rounded-2xl bg-gm-canvas"
          />
        ))}
      </div>
    );
  }

  if (props.rows.length === 0) {
    return (
      <EmptyState
        title="Chưa có biến động số dư nào"
        description="Điểm danh chuỗi ngày hoặc hoàn thành nhiệm vụ để nhận những đồng Gift Coin đầu tiên."
        mascotSize={115}
        actionLabel={props.emptyActionLabel}
        onActionClick={props.onEmptyActionClick}
        className="border-dashed py-8 shadow-none"
      />
    );
  }

  return <LedgerEntriesList rows={props.rows} />;
};

/**
 * Renders the filter toolbar inside `WalletLedgerModal` (type chips, month/year selects, and sort select).
 *
 * @param props - Active ledger filters and change callback.
 * @returns Filter bar element.
 */
const LedgerFilterToolbar = (props: {
  filters: WalletLedgerFiltersState;
  onUpdateFilters: (next: Partial<WalletLedgerFiltersState>) => void;
}) => {
  const currentMonthStr = getCurrentHoChiMinhMonth();
  const currentYear = Number(currentMonthStr.slice(0, 4));
  const currentMonthPart = currentMonthStr.slice(5, 7);

  const hasValidMonth = isValidWalletMonth(props.filters.month);
  const selectedYear = hasValidMonth ? props.filters.month.slice(0, 4) : String(currentYear);
  const selectedMonthPart = hasValidMonth ? props.filters.month.slice(5, 7) : '';
  const yearOptions = buildLedgerYearOptions(currentYear);

  const handleMonthPartChange = (nextMonthPart: string) => {
    if (nextMonthPart.length === 0) {
      props.onUpdateFilters({ month: '' });
      return;
    }
    const candidate = `${selectedYear}-${nextMonthPart}`;
    if (isValidWalletMonth(candidate)) {
      props.onUpdateFilters({ month: candidate });
    }
  };

  const handleYearChange = (nextYear: string) => {
    const targetMonth = selectedMonthPart.length > 0 ? selectedMonthPart : currentMonthPart;
    const candidate = `${nextYear}-${targetMonth}`;
    if (isValidWalletMonth(candidate)) {
      props.onUpdateFilters({ month: candidate });
    }
  };

  const handleSortChange = (rawValue: string) => {
    const parsed = WalletLedgerSortSchema.safeParse(rawValue);
    if (parsed.success) {
      const nextSort: WalletLedgerSortOption = parsed.data;
      props.onUpdateFilters({ sort: nextSort });
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-gm-outline bg-gm-canvas p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        {LEDGER_FILTER_TABS.map((tab) => (
          <Chip
            key={tab.value}
            isSelected={props.filters.type === tab.value}
            onClick={() => {
              props.onUpdateFilters({ type: tab.value });
            }}
          >
            {tab.label}
          </Chip>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          size="sm"
          label="Tháng"
          ariaLabel="Lọc theo tháng"
          value={selectedMonthPart}
          options={LEDGER_MONTH_OPTIONS}
          onChange={handleMonthPartChange}
        />

        {hasValidMonth && (
          <>
            <Select
              size="sm"
              label="Năm"
              ariaLabel="Lọc theo năm"
              value={selectedYear}
              options={yearOptions}
              onChange={handleYearChange}
            />

            <Chip
              tone="neutral"
              onClick={() => {
                props.onUpdateFilters({ month: '' });
              }}
            >
              Tất cả tháng ×
            </Chip>
          </>
        )}

        <Select
          size="sm"
          ariaLabel="Sắp xếp giao dịch"
          value={props.filters.sort}
          options={LEDGER_SORT_OPTIONS}
          onChange={handleSortChange}
        />
      </div>
    </div>
  );
};

/**
 * Renders the full paginated Balance Ledger Modal (`?modal=ledger`, `size="lg"`) backed by `GET /wallet/ledger`.
 *
 * @param props - Visibility, paginated items, pagination counters, filter state, error/loading flags, and callbacks.
 * @returns Accessible large modal dialog for inspecting and filtering wallet transactions.
 */
export const WalletLedgerModal = (props: {
  isOpen: boolean;
  items: readonly WalletLedgerItemDto[];
  page: number;
  totalPages: number;
  total: number;
  hasNextPage: boolean;
  filters: WalletLedgerFiltersState;
  isLoading: boolean;
  errorMessage: string | null;
  onUpdateFilters: (next: Partial<WalletLedgerFiltersState>) => void;
  onRetry: () => void;
  onDismissError?: () => void;
  onClose: () => void;
}) => {
  const rows: NormalizedLedgerRow[] = props.items.map((item) => ({
    id: String(item.id),
    reasonCode: item.reasonCode,
    description: item.description,
    createdAt: item.createdAt,
    absAmount: Math.abs(item.amount),
    balanceAfter: item.balanceAfter,
    isCredit: item.type === 'CREDIT',
  }));

  const canGoPrev = props.page > 1 && !props.isLoading;
  const canGoNext = (props.hasNextPage || props.page < props.totalPages) && !props.isLoading;

  const modalFooter = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-semibold text-gm-ink-muted tabular-nums">
        {`Trang ${props.page}/${props.totalPages} · Tổng ${props.total} giao dịch`}
      </span>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!canGoPrev}
          onClick={() => {
            props.onUpdateFilters({ page: Math.max(1, props.page - 1) });
          }}
        >
          Trang trước
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={!canGoNext}
          onClick={() => {
            props.onUpdateFilters({ page: props.page + 1 });
          }}
        >
          Trang sau
        </Button>
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="lg"
      title="Sổ cái biến động số dư"
      footer={modalFooter}
    >
      <div className="flex flex-col gap-4">
        <LedgerFilterToolbar filters={props.filters} onUpdateFilters={props.onUpdateFilters} />

        {props.errorMessage && (
          <InlineAlert
            variant="error"
            title="Không thể đồng bộ Ví Gift Coin"
            message={props.errorMessage}
            actionLabel="Thử lại"
            onActionClick={props.onRetry}
            onClose={props.onDismissError}
          />
        )}

        <LedgerContentState isLoading={props.isLoading} skeletonCount={5} rows={rows} />
      </div>
    </Modal>
  );
};
