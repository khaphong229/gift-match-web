'use client';

/**
 * Màn hình Lịch sử lượt quay (`LuckySpinHistoryPanel`) hiển thị trực tiếp bên trong `LuckySpinModal`
 * (`surface="navy"`), gồm thẻ tóm tắt hạn mức hôm nay, bộ lọc đa tiêu chí và danh sách phân trang.
 */

import { useTranslations } from 'next-intl';
import type { FeatureIconName } from '@/components/icons';
import { AppIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, EmptyState, InlineAlert } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  LuckySpinHistoryFiltersState,
  LuckySpinHistoryItemDto,
  LuckySpinHistoryModeFilter,
  LuckySpinHistoryRewardFilter,
  LuckySpinRewardType,
  LuckySpinTodayQuotaDto,
} from '@/features/wallet/types/luckySpin.types';

const VALID_REWARD_FILTERS: readonly LuckySpinHistoryRewardFilter[] = [
  'ALL',
  'COIN',
  'VOUCHER',
  'EXTRA_SPIN',
  'EMPTY',
  'NONE',
];

/**
 * Type guard checking whether a string is a supported `LuckySpinHistoryRewardFilter`.
 *
 * @param value - Raw select option value.
 * @returns `true` when `value` matches a valid reward filter option.
 */
const isHistoryRewardFilter = (value: string): value is LuckySpinHistoryRewardFilter =>
  VALID_REWARD_FILTERS.some((candidate) => candidate === value);

/**
 * Maps a `LuckySpinRewardType` to a `FeatureIconName` for visual clarity in spin history rows.
 *
 * @param rewardType - Backend reward category.
 * @returns Matching feature icon name.
 */
const resolveRewardFeatureIcon = (rewardType: LuckySpinRewardType): FeatureIconName => {
  if (rewardType === 'COIN') {
    return 'coin';
  }
  if (rewardType === 'VOUCHER') {
    return 'gift-card';
  }
  if (rewardType === 'EXTRA_SPIN') {
    return 'lucky-spin';
  }
  return 'meaning';
};

/**
 * Renders the 4-card today's spin quota summary strip at the top of `LuckySpinHistoryPanel`.
 *
 * @param props - Optional `todayQuota` counters and `dailyPaidSpinLimit` from config.
 * @returns Responsive 4-column quota summary grid.
 */
const TodayQuotaSummaryStrip = (props: {
  todayQuota: LuckySpinTodayQuotaDto | null;
  dailyPaidSpinLimit: number | null;
}) => {
  const t = useTranslations('Wallet');

  const usedFree = props.todayQuota?.usedFreeSpinsToday ?? 0;
  const totalFree = props.todayQuota?.totalDailyFreeSpins ?? 0;
  const remainingFree = props.todayQuota?.remainingFreeSpinsToday ?? 0;
  const extraWon = props.todayQuota?.extraFreeSpinsWonToday ?? 0;
  const usedPaid = props.todayQuota?.usedPaidSpinsToday ?? 0;
  const paidDisplay =
    props.dailyPaidSpinLimit === null
      ? String(usedPaid)
      : `${usedPaid}/${props.dailyPaidSpinLimit}`;

  const metrics = [
    {
      id: 'free-used',
      label: t('spin_quota_free_used'),
      value: `${usedFree}/${totalFree}`,
      accentClass: 'text-white',
    },
    {
      id: 'free-left',
      label: t('spin_quota_free_left'),
      value: String(remainingFree),
      accentClass: 'text-[#F2B544]',
    },
    {
      id: 'extra-won',
      label: t('spin_quota_extra_won'),
      value: `+${extraWon}`,
      accentClass: 'text-[#8FD3C7]',
    },
    {
      id: 'paid-used',
      label: t('spin_quota_paid_used'),
      value: paidDisplay,
      accentClass: 'text-white',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {metrics.map((metric) => (
        <div
          key={metric.id}
          className="flex flex-col gap-1 rounded-2xl border border-white/12 bg-white/6 px-3.5 py-3"
        >
          <span className="text-[11px] font-semibold text-[#C9D1E8]">{metric.label}</span>
          <span className={`text-lg font-extrabold tracking-tight ${metric.accentClass}`}>
            {metric.value}
          </span>
        </div>
      ))}
    </div>
  );
};

/**
 * Renders the mode tabs, reward type selector, and date range inputs for filtering spin history.
 *
 * @param props - Current history filters and update callback.
 * @returns Navy-themed filter toolbar.
 */
const HistoryFilterBar = (props: {
  filters: LuckySpinHistoryFiltersState;
  onUpdateFilters: (next: Partial<LuckySpinHistoryFiltersState>) => void;
}) => {
  const t = useTranslations('Wallet');

  const modeTabs: { value: LuckySpinHistoryModeFilter; label: string }[] = [
    { value: 'ALL', label: t('spin_filter_mode_all') },
    { value: 'FREE', label: t('spin_filter_mode_free') },
    { value: 'PAID', label: t('spin_filter_mode_paid') },
  ];

  const hasDateFilter = props.filters.fromDate.length > 0 || props.filters.toDate.length > 0;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/12 bg-white/6 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {modeTabs.map((tab) => {
            const isActive = props.filters.mode === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  props.onUpdateFilters({ mode: tab.value });
                }}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  isActive
                    ? 'bg-[#F2B544] text-[#1C1F26]'
                    : 'bg-white/10 text-[#C9D1E8] hover:bg-white/18 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <select
          aria-label={t('spin_filter_reward_all')}
          value={props.filters.rewardType}
          onChange={(event) => {
            const raw = event.target.value;
            if (isHistoryRewardFilter(raw)) {
              props.onUpdateFilters({ rewardType: raw });
            }
          }}
          className="h-8 cursor-pointer rounded-full border border-white/18 bg-[#0F1A30] px-3 text-xs font-bold text-white focus:outline-none"
        >
          <option value="ALL">{t('spin_filter_reward_all')}</option>
          <option value="COIN">{t('spin_filter_reward_coin')}</option>
          <option value="VOUCHER">{t('spin_filter_reward_voucher')}</option>
          <option value="EXTRA_SPIN">{t('spin_filter_reward_extra')}</option>
          <option value="EMPTY">{t('spin_filter_reward_empty')}</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0F1A30]/80 px-3 py-1 text-xs font-semibold text-white">
          <AppIcon name="calendar" size={13} className="text-[#F2B544]" />
          <span className="text-[#C9D1E8]">{t('spin_filter_from_date')}:</span>
          <input
            type="date"
            value={props.filters.fromDate}
            onChange={(event) => {
              props.onUpdateFilters({ fromDate: event.target.value });
            }}
            className="bg-transparent text-xs font-bold text-white scheme-dark focus:outline-none"
          />
        </label>

        <label className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0F1A30]/80 px-3 py-1 text-xs font-semibold text-white">
          <AppIcon name="calendar" size={13} className="text-[#F2B544]" />
          <span className="text-[#C9D1E8]">{t('spin_filter_to_date')}:</span>
          <input
            type="date"
            value={props.filters.toDate}
            onChange={(event) => {
              props.onUpdateFilters({ toDate: event.target.value });
            }}
            className="bg-transparent text-xs font-bold text-white scheme-dark focus:outline-none"
          />
        </label>

        {hasDateFilter && (
          <button
            type="button"
            onClick={() => {
              props.onUpdateFilters({ fromDate: '', toDate: '' });
            }}
            className="cursor-pointer rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/20"
          >
            {t('spin_filter_clear_dates')} ×
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * Renders the outcome badge for a single history entry based on its `rewardType`.
 *
 * @param props - Spin history item DTO.
 * @returns Styled `Badge` describing the reward won.
 */
const HistoryOutcomeBadge = (props: { item: LuckySpinHistoryItemDto }) => {
  const t = useTranslations('Wallet');

  if (props.item.rewardType === 'COIN' && props.item.coinsWon > 0) {
    return (
      <Badge variant="warning">
        {t('spin_history_outcome_coin', { coins: formatCoinAmount(props.item.coinsWon) })}
      </Badge>
    );
  }

  if (props.item.rewardType === 'EXTRA_SPIN' && props.item.extraSpinsWon > 0) {
    return (
      <Badge variant="primary">
        {t('spin_history_outcome_extra', { spins: props.item.extraSpinsWon })}
      </Badge>
    );
  }

  if (props.item.rewardType === 'VOUCHER') {
    return <Badge variant="success">{t('spin_history_outcome_voucher')}</Badge>;
  }

  return <Badge variant="neutral">{t('spin_history_outcome_empty')}</Badge>;
};

/**
 * Renders the spin history list, loading skeletons, or empty mascot state without nested ternaries.
 *
 * @param props - Loading flag, history items, and callback to return to the wheel.
 * @returns History list view.
 */
const HistoryItemsList = (props: {
  isLoading: boolean;
  items: readonly LuckySpinHistoryItemDto[];
  onBackToWheel: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: 5 }, (_, idx) => (
          <div
            key={`spin-history-skeleton-${idx}`}
            className="h-16 animate-pulse rounded-2xl bg-white/8"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    return (
      <EmptyState
        title={t('spin_history_empty_title')}
        description={t('spin_history_empty_desc')}
        mascotVariant="empty"
        mascotSize={120}
        actionLabel={t('spin_back_to_wheel')}
        onActionClick={props.onBackToWheel}
        className="py-8"
      />
    );
  }

  return (
    <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/12 bg-white/6">
      {props.items.map((item) => {
        const isPaid = item.mode === 'PAID';
        const modeLabel = isPaid
          ? t('spin_history_mode_paid_badge', { cost: formatCoinAmount(item.paidCostCoin) })
          : t('spin_history_mode_free_badge');

        return (
          <div
            key={item.spinLogId}
            className="flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-white/6 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                <FeatureIcon name={resolveRewardFeatureIcon(item.rewardType)} size={26} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{item.rewardName}</p>
                <p className="mt-0.5 text-xs font-medium text-[#C9D1E8]">
                  {formatDateTimeVi(item.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isPaid ? 'bg-[#FCE8E2]/15 text-[#FFB4A2]' : 'bg-[#E2F1EE]/15 text-[#8FD3C7]'
                }`}
              >
                {modeLabel}
              </span>
              <HistoryOutcomeBadge item={item} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Renders the pagination footer bar for the history view inside `LuckySpinModal`.
 *
 * @param props - Current page, total pages, total count, loading flag, and page change callback.
 * @returns Pagination controls row.
 */
export const LuckySpinHistoryFooter = (props: {
  page: number;
  totalPages: number;
  total: number;
  isLoading: boolean;
  onChangePage: (nextPage: number) => void;
}) => {
  const t = useTranslations('Wallet');

  const canGoPrev = props.page > 1 && !props.isLoading;
  const canGoNext = props.page < props.totalPages && !props.isLoading;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-bold text-[#C9D1E8]">
        {t('spin_history_pagination', {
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
            props.onChangePage(Math.max(1, props.page - 1));
          }}
        >
          {t('ledger_prev_page')}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={!canGoNext}
          onClick={() => {
            props.onChangePage(props.page + 1);
          }}
        >
          {t('ledger_next_page')}
        </Button>
      </div>
    </div>
  );
};

/**
 * Renders the complete spin history sub-screen inside `LuckySpinModal`.
 *
 * @param props - Quota snapshot, items, filters, loading/error states, and filter/navigation handlers.
 * @returns Spin history panel body.
 */
export const LuckySpinHistoryPanel = (props: {
  todayQuota: LuckySpinTodayQuotaDto | null;
  dailyPaidSpinLimit: number | null;
  items: readonly LuckySpinHistoryItemDto[];
  filters: LuckySpinHistoryFiltersState;
  isLoading: boolean;
  errorMessage: string | null;
  onUpdateFilters: (next: Partial<LuckySpinHistoryFiltersState>) => void;
  onRetry: () => void;
  onBackToWheel: () => void;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="flex flex-col gap-4">
      <TodayQuotaSummaryStrip
        todayQuota={props.todayQuota}
        dailyPaidSpinLimit={props.dailyPaidSpinLimit}
      />

      <HistoryFilterBar filters={props.filters} onUpdateFilters={props.onUpdateFilters} />

      {props.errorMessage && (
        <InlineAlert
          variant="error"
          title={t('spin_err_title')}
          message={props.errorMessage}
          onActionClick={props.onRetry}
        />
      )}

      <HistoryItemsList
        isLoading={props.isLoading}
        items={props.items}
        onBackToWheel={props.onBackToWheel}
      />
    </div>
  );
};
