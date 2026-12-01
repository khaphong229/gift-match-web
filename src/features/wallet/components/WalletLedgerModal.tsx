'use client';

import { useTranslations } from 'next-intl';
import { AppIcon } from '@/components/icons';
import { Badge, Button, EmptyState, Modal, Toast } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  WalletLedgerFiltersState,
  WalletLedgerFilterType,
  WalletLedgerItemDto,
  WalletLedgerSortOption,
} from '@/features/wallet/types/wallet.types';
import { isValidWalletMonth, WalletLedgerSortSchema } from '@/validations/WalletValidation';

type NormalizedLedgerRow = {
  id: string;
  reasonCode: string;
  description: string | null;
  createdAt: string;
  absAmount: number;
  balanceAfter: number;
  isCredit: boolean;
};

/**
 * Renders a table/card list of normalized ledger rows shared between the recent summary and full modal.
 *
 * @param props - Normalized rows and localized label resolver.
 * @returns Responsive ledger table on desktop and stacked cards on mobile.
 */
const LedgerEntriesList = (props: {
  rows: readonly NormalizedLedgerRow[];
  resolveReasonLabel: (reasonCode: string, isCredit: boolean) => string;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="overflow-hidden rounded-2xl border border-[#ECE6DA] bg-white">
      <div className="hidden grid-cols-12 gap-3 border-b border-[#ECE6DA] bg-[#FCF9F2] px-4 py-3 text-[11px] font-extrabold tracking-wider text-[#7D828A] uppercase sm:grid">
        <span className="col-span-5">{t('ledger_col_reason')}</span>
        <span className="col-span-3">{t('ledger_col_time')}</span>
        <span className="col-span-2 text-right">{t('ledger_col_amount')}</span>
        <span className="col-span-2 text-right">{t('ledger_col_balance_after')}</span>
      </div>

      <div className="divide-y divide-[#F3EFE6]">
        {props.rows.map((row) => {
          const title =
            row.description && row.description.trim().length > 0
              ? row.description.trim()
              : props.resolveReasonLabel(row.reasonCode, row.isCredit);
          const signedAmount = `${row.isCredit ? '+' : '−'}${formatCoinAmount(row.absAmount)}`;

          return (
            <div
              key={row.id}
              className="flex flex-col gap-2 px-4 py-3.5 transition-colors hover:bg-[#FCF9F2]/55 sm:grid sm:grid-cols-12 sm:items-center sm:gap-3"
            >
              <div className="min-w-0 sm:col-span-5">
                <p className="truncate text-sm font-bold text-[#23272D]">{title}</p>
                <span className="mt-0.5 inline-block rounded-md bg-[#FCF9F2] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#7D828A]">
                  {row.reasonCode}
                </span>
              </div>

              <div className="text-xs font-medium text-[#7D828A] sm:col-span-3">
                {formatDateTimeVi(row.createdAt)}
              </div>

              <div className="flex items-center justify-between sm:col-span-4 sm:grid sm:grid-cols-2 sm:items-center">
                <span
                  className={`text-sm font-extrabold sm:text-right ${
                    row.isCredit ? 'text-[#D95D4C]' : 'text-[#D95D4C]'
                  }`}
                >
                  {signedAmount}
                </span>

                <span className="text-xs font-bold text-[#23272D] sm:text-right">
                  {formatCoinAmount(row.balanceAfter)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Renders loading skeletons, empty state, or ledger rows without nested ternaries.
 *
 * @param props - Loading flag, skeleton count, rows, reason resolver, and optional empty CTA.
 * @returns Appropriate content view for the ledger section or modal.
 */
const LedgerContentState = (props: {
  isLoading: boolean;
  skeletonCount: number;
  rows: readonly NormalizedLedgerRow[];
  resolveReasonLabel: (reasonCode: string, isCredit: boolean) => string;
  emptyActionLabel?: string;
  onEmptyActionClick?: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: props.skeletonCount }, (_, idx) => (
          <div
            key={`ledger-skeleton-${idx}`}
            className="h-14 animate-pulse rounded-2xl bg-[#FCF9F2]"
          />
        ))}
      </div>
    );
  }

  if (props.rows.length === 0) {
    return (
      <EmptyState
        title={t('ledger_empty_title')}
        description={t('ledger_empty_desc')}
        mascotSize={115}
        actionLabel={props.emptyActionLabel}
        onActionClick={props.onEmptyActionClick}
        className="border-dashed py-8 shadow-none"
      />
    );
  }

  return <LedgerEntriesList rows={props.rows} resolveReasonLabel={props.resolveReasonLabel} />;
};

/**
 * Custom hook returning a localized human-readable label for backend wallet `reasonCode` values.
 *
 * @returns Pure resolver function `(reasonCode, isCredit) => localizedLabel`.
 */
const useWalletReasonLabel = () => {
  const t = useTranslations('Wallet');

  return (reasonCode: string, isCredit: boolean): string => {
    const upper = reasonCode.toUpperCase();

    if (upper.includes('CHECKIN') || upper.includes('STREAK')) {
      return t('reason_daily_checkin');
    }
    if (upper.includes('SPIN')) {
      return t('reason_lucky_spin');
    }
    if (upper.includes('VOUCHER') || upper.includes('REDEEM')) {
      return t('reason_voucher_redeem');
    }
    if (upper.includes('WITHDRAW') || upper.includes('PAYOUT')) {
      return t('reason_withdrawal');
    }
    if (upper.includes('REFER') || upper.includes('INVITE')) {
      return t('reason_referral');
    }
    if (upper.includes('SUBSCRIPTION') || upper.includes('PLAN') || upper.includes('TRIAL')) {
      return t('reason_subscription_bonus');
    }
    if (upper.includes('VIDEO')) {
      return t('reason_video_reward');
    }
    if (upper.includes('SWIPE')) {
      return t('reason_swipe_reward');
    }

    return isCredit ? t('reason_default_credit') : t('reason_default_debit');
  };
};

/**
 * Renders the filter toolbar inside `WalletLedgerModal` (type tabs, `YYYY-MM` month input, and sort select).
 *
 * @param props - Active ledger filters and change callback.
 * @returns Filter bar element.
 */
const LedgerFilterToolbar = (props: {
  filters: WalletLedgerFiltersState;
  onUpdateFilters: (next: Partial<WalletLedgerFiltersState>) => void;
}) => {
  const t = useTranslations('Wallet');

  const filterTabs: { value: WalletLedgerFilterType; label: string }[] = [
    { value: 'ALL', label: t('ledger_filter_all') },
    { value: 'CREDIT', label: t('ledger_filter_credit') },
    { value: 'DEBIT', label: t('ledger_filter_debit') },
  ];

  const handleMonthChange = (rawValue: string) => {
    const trimmed = rawValue.trim();
    if (trimmed.length === 0 || isValidWalletMonth(trimmed)) {
      props.onUpdateFilters({ month: trimmed });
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
    <div className="flex flex-col gap-3 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        {filterTabs.map((tab) => {
          const isActive = props.filters.type === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                props.onUpdateFilters({ type: tab.value });
              }}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                isActive
                  ? 'bg-[#EF6B5B] text-white shadow-xs'
                  : 'bg-white text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-white px-3 py-1 text-xs font-semibold text-[#23272D]">
          <AppIcon name="calendar" size={14} className="text-[#7D828A]" />
          <span className="text-[#7D828A]">{t('ledger_month_label')}:</span>
          <input
            type="month"
            min="2020-01"
            max="2100-12"
            value={props.filters.month}
            onChange={(event) => {
              handleMonthChange(event.target.value);
            }}
            className="bg-transparent text-xs font-bold text-[#23272D] focus:outline-none"
          />
        </label>

        {props.filters.month.length > 0 && (
          <Badge variant="neutral" className="cursor-pointer">
            <button
              type="button"
              onClick={() => {
                props.onUpdateFilters({ month: '' });
              }}
              className="cursor-pointer text-[11px] font-bold"
            >
              {t('ledger_month_clear')} ×
            </button>
          </Badge>
        )}

        <select
          aria-label={t('ledger_col_time')}
          value={props.filters.sort}
          onChange={(event) => {
            handleSortChange(event.target.value);
          }}
          className="h-8 cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-3 text-xs font-bold text-[#23272D] focus:outline-none"
        >
          <option value="createdAt:desc">{t('ledger_sort_newest')}</option>
          <option value="createdAt:asc">{t('ledger_sort_oldest')}</option>
          <option value="amount:desc">{t('ledger_sort_amount_desc')}</option>
          <option value="amount:asc">{t('ledger_sort_amount_asc')}</option>
        </select>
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
  const t = useTranslations('Wallet');
  const resolveReasonLabel = useWalletReasonLabel();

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
      <span className="text-xs font-bold text-[#7D828A]">
        {t('ledger_pagination_summary', {
          page: props.page,
          totalPages: props.totalPages,
          total: props.total,
        })}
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
          {t('ledger_prev_page')}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={!canGoNext}
          onClick={() => {
            props.onUpdateFilters({ page: props.page + 1 });
          }}
        >
          {t('ledger_next_page')}
        </Button>
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="lg"
      title={t('ledger_modal_title')}
      subtitle={t('ledger_modal_subtitle')}
      footer={modalFooter}
    >
      <div className="flex flex-col gap-4">
        <LedgerFilterToolbar filters={props.filters} onUpdateFilters={props.onUpdateFilters} />

        <Toast
          isOpen={Boolean(props.errorMessage)}
          variant="error"
          title={t('overview_error_title')}
          message={props.errorMessage ?? ''}
          onActionClick={props.onRetry}
          onClose={props.onDismissError}
        />

        <LedgerContentState
          isLoading={props.isLoading}
          skeletonCount={5}
          rows={rows}
          resolveReasonLabel={resolveReasonLabel}
        />
      </div>
    </Modal>
  );
};
