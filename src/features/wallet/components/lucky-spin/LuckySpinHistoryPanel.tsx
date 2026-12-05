'use client';

/**
 * Màn hình Lịch sử lượt quay (`LuckySpinHistoryPanel`) hiển thị trực tiếp bên trong `LuckySpinModal`
 * (`surface="navy"`), gồm thẻ tóm tắt hạn mức hôm nay, bộ lọc đa tiêu chí và danh sách phân trang.
 */

import type { AppIconName } from '@/components/icons';
import { AppIcon } from '@/components/icons';
import type { SelectOption } from '@/components/ui';
import { Badge, Button, Chip, DatePicker, EmptyState, InlineAlert, Select } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  LuckySpinHistoryFiltersState,
  LuckySpinHistoryItemDto,
  LuckySpinHistoryModeFilter,
  LuckySpinHistoryRewardFilter,
  LuckySpinRewardType,
  LuckySpinTodayQuotaDto,
} from '@/features/wallet/types/luckySpin.types';

const MODE_FILTER_TABS: readonly { value: LuckySpinHistoryModeFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả lượt' },
  { value: 'FREE', label: 'Miễn phí' },
];

const REWARD_FILTER_OPTIONS: SelectOption<LuckySpinHistoryRewardFilter>[] = [
  { value: 'ALL', label: 'Mọi loại giải' },
  { value: 'COIN', label: 'Trúng Coin' },
  { value: 'VOUCHER', label: 'Trúng Voucher' },
  { value: 'EXTRA_SPIN', label: 'Thêm lượt' },
  { value: 'EMPTY', label: 'Không trúng' },
];

/**
 * Maps a `LuckySpinRewardType` to an `AppIconName` for visual clarity in spin history rows.
 *
 * @param rewardType - Backend reward category.
 * @returns Matching app icon name.
 */
const resolveRewardAppIcon = (rewardType: LuckySpinRewardType): AppIconName => {
  if (rewardType === 'COIN') {
    return 'coin';
  }
  if (rewardType === 'VOUCHER') {
    return 'tag';
  }
  if (rewardType === 'EXTRA_SPIN') {
    return 'wheel';
  }
  return 'sparkle';
};

/**
 * Renders the 3-card today's spin quota summary strip at the top of `LuckySpinHistoryPanel`.
 *
 * @param props - Optional `todayQuota` counters.
 * @returns Responsive 3-column quota summary grid.
 */
const TodayQuotaSummaryStrip = (props: { todayQuota: LuckySpinTodayQuotaDto | null }) => {
  const usedFree = props.todayQuota?.usedFreeSpinsToday ?? 0;
  const totalFree = props.todayQuota?.totalDailyFreeSpins ?? 0;
  const remainingFree = props.todayQuota?.remainingFreeSpinsToday ?? 0;
  const extraWon = props.todayQuota?.extraFreeSpinsWonToday ?? 0;

  const metrics = [
    {
      id: 'free-used',
      label: 'Miễn phí đã dùng',
      value: `${usedFree}/${totalFree}`,
      accentClass: 'text-white',
    },
    {
      id: 'free-left',
      label: 'Miễn phí còn lại',
      value: String(remainingFree),
      accentClass: 'text-gm-coin',
    },
    {
      id: 'extra-won',
      label: 'Lượt thưởng thêm',
      value: `+${extraWon}`,
      accentClass: 'text-gm-primary-soft',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      {metrics.map((metric) => (
        <div
          key={metric.id}
          className="flex flex-col gap-1 rounded-2xl border border-white/12 bg-white/6 px-3.5 py-3"
        >
          <span className="text-xs font-semibold text-gm-outline">{metric.label}</span>
          <span
            className={`text-lg font-semibold tracking-tight tabular-nums ${metric.accentClass}`}
          >
            {metric.value}
          </span>
        </div>
      ))}
    </div>
  );
};

/**
 * Renders the mode chips, reward type select, and date range pickers for filtering spin history.
 *
 * @param props - Current history filters and update callback.
 * @returns Navy-themed filter toolbar.
 */
const HistoryFilterBar = (props: {
  filters: LuckySpinHistoryFiltersState;
  onUpdateFilters: (next: Partial<LuckySpinHistoryFiltersState>) => void;
}) => {
  const hasDateFilter = props.filters.fromDate.length > 0 || props.filters.toDate.length > 0;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/12 bg-white/6 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_FILTER_TABS.map((tab) => {
            const isActive = props.filters.mode === tab.value;
            return (
              <Chip
                key={tab.value}
                tone="navy"
                selectedTone="amber"
                isSelected={isActive}
                onClick={() => {
                  props.onUpdateFilters({ mode: tab.value });
                }}
                className={
                  isActive
                    ? ''
                    : 'border-white/15 bg-white/10 text-gm-outline hover:bg-white/20 hover:text-white'
                }
              >
                {tab.label}
              </Chip>
            );
          })}
        </div>

        <Select
          surface="navy"
          size="sm"
          ariaLabel="Lọc theo loại giải"
          value={props.filters.rewardType}
          options={REWARD_FILTER_OPTIONS}
          onChange={(nextRewardType) => {
            props.onUpdateFilters({ rewardType: nextRewardType });
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-36 flex-1 sm:max-w-44">
          <DatePicker
            surface="navy"
            size="sm"
            ariaLabel="Từ ngày"
            placeholder="Từ ngày"
            value={props.filters.fromDate}
            onChange={(value) => {
              props.onUpdateFilters({ fromDate: value });
            }}
          />
        </div>

        <div className="min-w-36 flex-1 sm:max-w-44">
          <DatePicker
            surface="navy"
            size="sm"
            ariaLabel="Đến ngày"
            placeholder="Đến ngày"
            value={props.filters.toDate}
            onChange={(value) => {
              props.onUpdateFilters({ toDate: value });
            }}
          />
        </div>

        {hasDateFilter && (
          <Chip
            tone="navy"
            onClick={() => {
              props.onUpdateFilters({ fromDate: '', toDate: '' });
            }}
            className="border-white/15 bg-white/10 text-white hover:bg-white/20"
          >
            Xóa ngày ×
          </Chip>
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
  if (props.item.rewardType === 'COIN' && props.item.coinsWon > 0) {
    return <Badge variant="warning">{`+${formatCoinAmount(props.item.coinsWon)} Coin`}</Badge>;
  }

  if (props.item.rewardType === 'EXTRA_SPIN' && props.item.extraSpinsWon > 0) {
    return <Badge variant="primary">{`+${props.item.extraSpinsWon} lượt quay`}</Badge>;
  }

  if (props.item.rewardType === 'VOUCHER') {
    return <Badge variant="success">Voucher quà</Badge>;
  }

  return <Badge variant="neutral">Chúc may mắn</Badge>;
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
  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: 5 }, (_, idx) => (
          <div
            key={`spin-history-skeleton-${idx}`}
            className="h-16 animate-pulse rounded-2xl bg-white/8 motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    return (
      <EmptyState
        title="Chưa có lịch sử lượt quay phù hợp"
        description="Quay trở lại bánh xe may mắn để thử vận may săn Gift Coin và mã ưu đãi hôm nay."
        mascotVariant="empty"
        mascotSize={120}
        actionLabel="Vòng quay"
        onActionClick={props.onBackToWheel}
        className="py-8"
      />
    );
  }

  return (
    <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/12 bg-white/6">
      {props.items.map((item) => {
        const isPaid = item.mode === 'PAID';
        const modeLabel = isPaid ? `−${formatCoinAmount(item.paidCostCoin)} Coin` : 'Lượt miễn phí';

        return (
          <div
            key={item.spinLogId}
            className="flex flex-col gap-2.5 px-4 py-3.5 transition-colors hover:bg-white/6 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-gm-coin">
                <AppIcon name={resolveRewardAppIcon(item.rewardType)} size={18} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{item.rewardName}</p>
                <p className="mt-0.5 text-xs font-medium text-gm-outline tabular-nums">
                  {formatDateTimeVi(item.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <Badge variant={isPaid ? 'warning' : 'primary'}>{modeLabel}</Badge>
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
  const canGoPrev = props.page > 1 && !props.isLoading;
  const canGoNext = props.page < props.totalPages && !props.isLoading;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-semibold text-gm-outline tabular-nums">
        {`Trang ${props.page}/${props.totalPages} · Tổng ${props.total} lượt quay`}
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
          Trang trước
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={!canGoNext}
          onClick={() => {
            props.onChangePage(props.page + 1);
          }}
        >
          Trang sau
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
  items: readonly LuckySpinHistoryItemDto[];
  filters: LuckySpinHistoryFiltersState;
  isLoading: boolean;
  errorMessage: string | null;
  onUpdateFilters: (next: Partial<LuckySpinHistoryFiltersState>) => void;
  onRetry: () => void;
  onDismissError?: () => void;
  onBackToWheel: () => void;
}) => (
  <div className="flex flex-col gap-4">
    <TodayQuotaSummaryStrip todayQuota={props.todayQuota} />

    <HistoryFilterBar filters={props.filters} onUpdateFilters={props.onUpdateFilters} />

    {props.errorMessage && (
      <InlineAlert
        variant="error"
        title="Không thể tải lịch sử lượt quay"
        message={props.errorMessage}
        actionLabel="Thử lại"
        onActionClick={props.onRetry}
        onClose={props.onDismissError}
      />
    )}

    <HistoryItemsList
      isLoading={props.isLoading}
      items={props.items}
      onBackToWheel={props.onBackToWheel}
    />
  </div>
);
