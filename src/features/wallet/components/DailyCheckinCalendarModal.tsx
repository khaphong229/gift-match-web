'use client';

import { AppIcon, CheckIcon } from '@/components/icons';
import { Badge, Button, Card, IconButton, InlineAlert, Modal } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type {
  CheckinCalendarDayDto,
  CheckinRewardScheduleItemDto,
  CheckinStatusResponseDto,
} from '@/features/wallet/types/wallet.types';
import { CHECKIN_STREAK_CYCLE_DAYS } from '@/features/wallet/utils/checkinStreak';
import {
  getCurrentHoChiMinhMonth,
  isValidWalletMonth,
  shiftWalletMonth,
} from '@/validations/WalletValidation';

type CalendarGridCell = {
  key: string;
  dayOfMonth: number | null;
  dateStr: string | null;
  checkedIn: boolean;
  isToday: boolean;
  coinsEarned: number | null;
  streakDay: number | null;
};

/**
 * Builds a Monday-first 7-column calendar grid for a `YYYY-MM` month merged with backend check-in cells.
 *
 * @param options - Month string, today's date string, calendar cells, and checked-in date strings.
 * @returns Ordered array of leading blank cells and day cells for the requested month.
 */
const buildMonthlyCalendarCells = (options: {
  month: string;
  today: string | null;
  calendar: readonly CheckinCalendarDayDto[];
  checkedInDates: readonly string[];
}): CalendarGridCell[] => {
  const resolvedMonth = isValidWalletMonth(options.month)
    ? options.month
    : getCurrentHoChiMinhMonth();
  const year = Math.trunc(Number(resolvedMonth.slice(0, 4)));
  const monthNumber = Math.trunc(Number(resolvedMonth.slice(5, 7)));
  const totalDays = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const firstWeekdayUtc = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const leadingEmptyCount = (firstWeekdayUtc + 6) % 7;

  const cellMap = new Map<string, CheckinCalendarDayDto>();
  for (const item of options.calendar) {
    cellMap.set(item.date, item);
  }
  const checkedSet = new Set(options.checkedInDates);

  const cells: CalendarGridCell[] = [];
  for (let idx = 0; idx < leadingEmptyCount; idx += 1) {
    cells.push({
      key: `empty-${idx}`,
      dayOfMonth: null,
      dateStr: null,
      checkedIn: false,
      isToday: false,
      coinsEarned: null,
      streakDay: null,
    });
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const dateStr = `${resolvedMonth}-${String(day).padStart(2, '0')}`;
    const apiCell = cellMap.get(dateStr);
    const checkedIn = Boolean(apiCell?.checkedIn) || checkedSet.has(dateStr);

    cells.push({
      key: dateStr,
      dayOfMonth: day,
      dateStr,
      checkedIn,
      isToday: options.today === dateStr,
      coinsEarned: apiCell?.coinsEarned ?? null,
      streakDay: apiCell?.streakDay ?? null,
    });
  }

  return cells;
};

/**
 * Formats a `YYYY-MM` string into `MM/YYYY` for compact header display.
 *
 * @param month - Validated `YYYY-MM` month string.
 * @returns Human-friendly `MM/YYYY` string.
 */
const formatMonthDisplay = (month: string): string => {
  if (!isValidWalletMonth(month)) {
    return month;
  }

  return `${month.slice(5, 7)}/${month.slice(0, 4)}`;
};

/**
 * Renders the 4-metric summary strip at the top of the check-in calendar modal.
 *
 * @param props - Streak metrics, today's reward, and monthly checked-in count.
 * @returns Responsive 4-column stat strip.
 */
const CalendarSummaryStats = (props: {
  currentStreak: number;
  nextStreakDay: number;
  todayRewardCoins: number;
  checkedCountInMonth: number;
}) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    <Card variant="muted" padding="sm">
      <span className="text-xs font-semibold text-gm-ink-muted">Chuỗi hiện tại</span>
      <p className="mt-1 text-base font-semibold text-gm-ink tabular-nums">
        {`${props.currentStreak} ngày`}
      </p>
    </Card>

    <Card variant="muted" padding="sm">
      <span className="text-xs font-semibold text-gm-ink-muted">Mốc kế tiếp</span>
      <p className="mt-1 text-base font-semibold text-gm-primary-ink tabular-nums">
        {`Ngày ${props.nextStreakDay}`}
      </p>
    </Card>

    <Card variant="muted" padding="sm" className="border-gm-border-gold bg-gm-coin-soft/70">
      <span className="text-xs font-semibold text-gm-coin-ink">Thưởng hôm nay</span>
      <p className="mt-1 text-base font-semibold text-gm-ink tabular-nums">
        +{formatCoinAmount(props.todayRewardCoins)}
      </p>
    </Card>

    <Card variant="muted" padding="sm">
      <span className="text-xs font-semibold text-gm-ink-muted">Đã điểm danh tháng này</span>
      <p className="mt-1 text-base font-semibold text-gm-ink tabular-nums">
        {`${props.checkedCountInMonth} ngày`}
      </p>
    </Card>
  </div>
);

/**
 * Renders the month navigation bar (`prev`, `MM/YYYY`, `next`, and `This month` shortcut).
 *
 * @param props - Active month, current Ho Chi Minh month, and selection callback.
 * @returns Month navigation bar element.
 */
const CalendarMonthSwitcher = (props: {
  activeMonth: string;
  currentHcmMonth: string;
  onSelectMonth: (month: string) => void;
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gm-outline bg-gm-canvas px-3.5 py-2.5">
    <div className="flex items-center gap-2">
      <IconButton
        icon="chevron-left"
        label="Tháng trước"
        onClick={() => {
          props.onSelectMonth(shiftWalletMonth(props.activeMonth, -1));
        }}
      />

      <span className="min-w-24 text-center text-sm font-semibold text-gm-ink tabular-nums sm:text-base">
        {formatMonthDisplay(props.activeMonth)}
      </span>

      <IconButton
        icon="chevron-right"
        label="Tháng sau"
        onClick={() => {
          props.onSelectMonth(shiftWalletMonth(props.activeMonth, 1));
        }}
      />
    </div>

    {props.activeMonth !== props.currentHcmMonth && (
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          props.onSelectMonth(props.currentHcmMonth);
        }}
      >
        Tháng này
      </Button>
    )}
  </div>
);

/**
 * Renders an individual day cell inside the 7-column monthly check-in grid.
 *
 * @param props - Calendar day cell metadata and localized today label.
 * @returns Day cell element or blank spacer cell.
 */
const CalendarDayCellView = (props: { cell: CalendarGridCell; todayLabel: string }) => {
  if (props.cell.dayOfMonth === null) {
    return <div className="h-14 rounded-xl sm:h-16" />;
  }

  let cellStyle = 'border-gm-outline bg-gm-canvas/65 text-gm-ink';
  if (props.cell.checkedIn) {
    cellStyle = 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink';
  } else if (props.cell.isToday) {
    cellStyle = 'border-gm-coin bg-gm-coin-soft text-gm-ink ring-2 ring-gm-coin/40';
  }

  let bottomBadge = <span className="h-4" />;
  if (props.cell.checkedIn) {
    const earnedLabel =
      props.cell.coinsEarned !== null && props.cell.coinsEarned > 0
        ? `+${formatCoinAmount(props.cell.coinsEarned)}`
        : '';
    bottomBadge = (
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-gm-primary-ink tabular-nums">
        <CheckIcon size={12} />
        {earnedLabel}
      </span>
    );
  } else if (props.cell.isToday) {
    bottomBadge = (
      <span className="rounded-full bg-gm-coin/30 px-1.5 text-xs font-semibold text-gm-coin-ink">
        {props.todayLabel}
      </span>
    );
  }

  return (
    <div
      className={`flex h-14 flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-colors sm:h-16 ${cellStyle}`}
    >
      <span className="text-xs font-semibold tabular-nums">{props.cell.dayOfMonth}</span>
      {bottomBadge}
    </div>
  );
};

/**
 * Renders the 7-column weekday header and monthly check-in grid (or loading skeleton).
 *
 * @param props - Calendar cells and initial loading flag.
 * @returns Monthly grid container element.
 */
const CalendarMonthGrid = (props: {
  cells: readonly CalendarGridCell[];
  showSkeleton: boolean;
}) => {
  const todayLabel = 'Hôm nay';
  const weekdayHeaders = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  return (
    <div className="rounded-2xl border border-gm-outline bg-gm-surface p-3.5 sm:p-4">
      <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
        {weekdayHeaders.map((dayLabel) => (
          <span key={dayLabel} className="py-1 text-xs font-semibold text-gm-ink-muted">
            {dayLabel}
          </span>
        ))}
      </div>

      {props.showSkeleton ? (
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: 28 }, (_, idx) => (
            <div
              key={`skeleton-${idx}`}
              className="h-14 animate-pulse rounded-xl bg-gm-canvas sm:h-16"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {props.cells.map((cell) => (
            <CalendarDayCellView key={cell.key} cell={cell} todayLabel={todayLabel} />
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Renders the reward policy milestone pills beneath the monthly calendar grid.
 *
 * @param props - Schedule tiers, current streak, milestone day, and streak-broken flag.
 * @returns Milestone schedule panel, or `null` when empty.
 */
const CalendarMilestonePanel = (props: {
  schedule: readonly CheckinRewardScheduleItemDto[];
  currentStreak: number;
  milestoneDay: number;
  streakBroken: boolean;
}) => {
  if (props.schedule.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-gm-outline bg-gm-canvas p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-gm-ink">Lộ trình mốc thưởng chuỗi ngày</h4>
        {props.streakBroken && (
          <Badge variant="warning">Chuỗi vừa đặt lại — bắt đầu chu kỳ mới hôm nay</Badge>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {props.schedule.map((item) => {
          let badgeVariant: 'success' | 'warning' | 'neutral' = 'neutral';
          if (item.streakDay <= props.currentStreak) {
            badgeVariant = 'success';
          } else if (item.streakDay === props.milestoneDay) {
            badgeVariant = 'warning';
          }

          return (
            <Badge key={item.streakDay} variant={badgeVariant}>
              {`Ngày ${item.streakDay}`}: +{formatCoinAmount(item.coins)}
            </Badge>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Resolves derived streak and reward display numbers from optional check-in status payload.
 *
 * @param statusData - Monthly check-in status response or `null`.
 * @param fallbackCurrentStreak - Fallback streak from wallet overview.
 * @param fallbackTodayCheckedIn - Fallback today-checked-in flag from wallet overview.
 * @returns Normalized streak and reward numbers.
 */
const resolveCalendarStats = (
  statusData: CheckinStatusResponseDto | null,
  fallbackCurrentStreak: number,
  fallbackTodayCheckedIn: boolean,
) => {
  const todayCheckedIn = statusData?.todayCheckedIn ?? fallbackTodayCheckedIn;
  const currentStreak = statusData?.currentStreak ?? fallbackCurrentStreak;
  const nextStreakDay =
    statusData && statusData.nextStreakDay > 0 ? statusData.nextStreakDay : currentStreak + 1;
  const todayRewardCoins =
    statusData && statusData.todayRewardCoins > 0
      ? statusData.todayRewardCoins
      : (statusData?.rewardPolicy.baseCoins ?? 10);

  return {
    todayCheckedIn,
    currentStreak,
    nextStreakDay,
    todayRewardCoins,
  };
};

/**
 * Renders the Monthly Check-in Calendar Modal (`?modal=checkin`) backed by `GET /wallet/checkin/status`
 * and `POST /wallet/checkin`.
 *
 * @param props - Visibility, month navigation, check-in status payload, loading/error states, and callbacks.
 * @returns Accessible modal dialog displaying the monthly check-in calendar and reward schedule.
 */
export const DailyCheckinCalendarModal = (props: {
  isOpen: boolean;
  selectedMonth: string;
  checkinStatus: CheckinStatusResponseDto | null;
  fallbackCurrentStreak: number;
  fallbackTodayCheckedIn: boolean;
  isLoadingCalendar: boolean;
  calendarError: string | null;
  isSubmittingCheckin: boolean;
  onSelectMonth: (month: string) => void;
  onRetryLoad: () => void;
  onDismissError?: () => void;
  onCheckin: () => void;
  onClose: () => void;
}) => {
  const currentHcmMonth = getCurrentHoChiMinhMonth();
  const activeMonth = isValidWalletMonth(props.selectedMonth)
    ? props.selectedMonth
    : currentHcmMonth;

  const statusData = props.checkinStatus;
  const stats = resolveCalendarStats(
    statusData,
    props.fallbackCurrentStreak,
    props.fallbackTodayCheckedIn,
  );

  const calendarCells = buildMonthlyCalendarCells({
    month: activeMonth,
    today: statusData?.today ?? null,
    calendar: statusData?.calendar ?? [],
    checkedInDates: statusData?.checkedInDates ?? [],
  });

  const checkedCountInMonth = calendarCells.filter((cell) => cell.checkedIn).length;
  const visibleSchedule = (statusData?.rewardPolicy.schedule ?? []).slice(
    0,
    CHECKIN_STREAK_CYCLE_DAYS,
  );
  const milestoneDay = visibleSchedule.at(-1)?.streakDay ?? CHECKIN_STREAK_CYCLE_DAYS;

  const modalFooter = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-gm-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-gm-primary" />
          Đã điểm danh
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-gm-coin bg-gm-coin-soft" />
          Hôm nay
        </span>
      </div>

      <Button
        variant={stats.todayCheckedIn ? 'secondary' : 'primary'}
        size="md"
        isLoading={props.isSubmittingCheckin}
        loadingText="Đang điểm danh..."
        disabled={stats.todayCheckedIn}
        leftIcon={
          stats.todayCheckedIn ? (
            <CheckIcon size={16} className="text-gm-primary-ink" />
          ) : (
            <AppIcon name="coin" size={18} />
          )
        }
        onClick={props.onCheckin}
      >
        {stats.todayCheckedIn
          ? 'Đã điểm danh hôm nay'
          : `Điểm danh nhận +${formatCoinAmount(stats.todayRewardCoins)} Xu`}
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="lg"
      title="Lịch điểm danh tháng"
      footer={modalFooter}
    >
      <div className="flex flex-col gap-5">
        {props.calendarError && (
          <InlineAlert
            variant="error"
            title="Không thể tải lịch điểm danh"
            message={props.calendarError}
            actionLabel="Thử lại"
            onActionClick={props.onRetryLoad}
            onClose={props.onDismissError}
          />
        )}

        <CalendarSummaryStats
          currentStreak={stats.currentStreak}
          nextStreakDay={stats.nextStreakDay}
          todayRewardCoins={stats.todayRewardCoins}
          checkedCountInMonth={checkedCountInMonth}
        />

        <CalendarMonthSwitcher
          activeMonth={activeMonth}
          currentHcmMonth={currentHcmMonth}
          onSelectMonth={props.onSelectMonth}
        />

        <CalendarMonthGrid
          cells={calendarCells}
          showSkeleton={props.isLoadingCalendar && statusData === null}
        />

        <CalendarMilestonePanel
          schedule={visibleSchedule}
          currentStreak={stats.currentStreak}
          milestoneDay={milestoneDay}
          streakBroken={statusData?.streakBroken ?? false}
        />
      </div>
    </Modal>
  );
};
