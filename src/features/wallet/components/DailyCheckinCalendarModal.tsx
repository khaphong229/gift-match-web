'use client';

import { useTranslations } from 'next-intl';
import { AppIcon, CheckIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, Modal, Toast } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type {
  CheckinCalendarDayDto,
  CheckinRewardScheduleItemDto,
  CheckinStatusResponseDto,
} from '@/features/wallet/types/wallet.types';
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
 * Renders the 4-metric summary cards at the top of the check-in calendar modal.
 *
 * @param props - Streak metrics, today's reward, and monthly checked-in count.
 * @returns Responsive 4-column stat strip.
 */
const CalendarSummaryStats = (props: {
  currentStreak: number;
  nextStreakDay: number;
  todayRewardCoins: number;
  checkedCountInMonth: number;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3">
        <span className="text-[11px] font-bold text-[#7D828A]">
          {t('calendar_stat_current_streak')}
        </span>
        <p className="mt-1 text-base font-extrabold text-[#23272D]">
          {t('calendar_days_unit', { count: props.currentStreak })}
        </p>
      </div>

      <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3">
        <span className="text-[11px] font-bold text-[#7D828A]">{t('calendar_stat_next_day')}</span>
        <p className="mt-1 text-base font-extrabold text-[#EF6B5B]">
          {t('schedule_day_label', { day: props.nextStreakDay })}
        </p>
      </div>

      <div className="rounded-2xl border border-[#F2B544]/50 bg-[#FDF3D8]/70 p-3">
        <span className="text-[11px] font-bold text-[#7A5300]">
          {t('calendar_stat_today_reward')}
        </span>
        <p className="mt-1 text-base font-extrabold text-[#23272D]">
          +{formatCoinAmount(props.todayRewardCoins)}
        </p>
      </div>

      <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3">
        <span className="text-[11px] font-bold text-[#7D828A]">
          {t('calendar_stat_checked_count')}
        </span>
        <p className="mt-1 text-base font-extrabold text-[#23272D]">
          {t('calendar_days_unit', { count: props.checkedCountInMonth })}
        </p>
      </div>
    </div>
  );
};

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
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={t('calendar_prev_month')}
          onClick={() => {
            props.onSelectMonth(shiftWalletMonth(props.activeMonth, -1));
          }}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#ECE6DA] bg-white text-[#23272D] transition-colors hover:bg-[#F3EFE6]"
        >
          <AppIcon name="chevron-left" size={16} />
        </button>

        <span className="min-w-24 text-center text-sm font-extrabold text-[#23272D] sm:text-base">
          {formatMonthDisplay(props.activeMonth)}
        </span>

        <button
          type="button"
          aria-label={t('calendar_next_month')}
          onClick={() => {
            props.onSelectMonth(shiftWalletMonth(props.activeMonth, 1));
          }}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#ECE6DA] bg-white text-[#23272D] transition-colors hover:bg-[#F3EFE6]"
        >
          <AppIcon name="chevron-right" size={16} />
        </button>
      </div>

      {props.activeMonth !== props.currentHcmMonth && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            props.onSelectMonth(props.currentHcmMonth);
          }}
        >
          {t('calendar_current_month')}
        </Button>
      )}
    </div>
  );
};

/**
 * Renders an individual day cell inside the 7-column monthly check-in grid.
 *
 * @param props - Calendar day cell metadata and localized today label.
 * @returns Day cell element or blank spacer cell.
 */
const CalendarDayCellView = (props: { cell: CalendarGridCell; todayLabel: string }) => {
  const { cell } = props;
  if (cell.dayOfMonth === null) {
    return <div className="h-13 rounded-xl sm:h-15" />;
  }

  let cellStyle = 'border-[#ECE6DA] bg-[#FCF9F2]/65 text-[#23272D]';
  if (cell.checkedIn) {
    cellStyle = 'border-[#EF6B5B] bg-[#FDE8E1] text-[#D95D4C]';
  } else if (cell.isToday) {
    cellStyle = 'border-[#F2B544] bg-[#FDF3D8] text-[#23272D] ring-2 ring-[#F2B544]/40';
  }

  let bottomBadge = <span className="h-3" />;
  if (cell.checkedIn) {
    const earnedLabel =
      cell.coinsEarned !== null && cell.coinsEarned > 0
        ? `+${formatCoinAmount(cell.coinsEarned)}`
        : '';
    bottomBadge = (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-[#EF6B5B]">
        <CheckIcon size={11} />
        {earnedLabel}
      </span>
    );
  } else if (cell.isToday) {
    bottomBadge = (
      <span className="rounded-full bg-[#F2B544]/35 px-1.5 text-[9px] font-extrabold text-[#7A5300]">
        {props.todayLabel}
      </span>
    );
  }

  return (
    <div
      className={`flex h-13 flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-colors sm:h-15 ${cellStyle}`}
    >
      <span className="text-xs font-extrabold">{cell.dayOfMonth}</span>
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
  const t = useTranslations('Wallet');
  const todayLabel = t('calendar_legend_today');
  const weekdayHeaders = [
    t('calendar_weekday_mon'),
    t('calendar_weekday_tue'),
    t('calendar_weekday_wed'),
    t('calendar_weekday_thu'),
    t('calendar_weekday_fri'),
    t('calendar_weekday_sat'),
    t('calendar_weekday_sun'),
  ];

  return (
    <div className="rounded-2xl border border-[#ECE6DA] bg-white p-3.5 sm:p-4">
      <div className="mb-2 grid grid-cols-7 gap-1.5 text-center">
        {weekdayHeaders.map((dayLabel) => (
          <span key={dayLabel} className="py-1 text-xs font-extrabold text-[#7D828A]">
            {dayLabel}
          </span>
        ))}
      </div>

      {props.showSkeleton ? (
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: 28 }, (_, idx) => (
            <div
              key={`skeleton-${idx}`}
              className="h-13 animate-pulse rounded-xl bg-[#FCF9F2] sm:h-15"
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
  const t = useTranslations('Wallet');

  if (props.schedule.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-xs font-extrabold tracking-wide text-[#23272D] uppercase">
          {t('calendar_milestone_title')}
        </h4>
        {props.streakBroken && <Badge variant="warning">{t('streak_broken_badge')}</Badge>}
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
              {t('schedule_day_label', { day: item.streakDay })}: +{formatCoinAmount(item.coins)}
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
  const t = useTranslations('Wallet');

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

  const modalFooter = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#7D828A]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-[#EF6B5B]" />
          {t('calendar_legend_checked')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border-2 border-[#F2B544] bg-[#FDF3D8]" />
          {t('calendar_legend_today')}
        </span>
      </div>

      <Button
        variant={stats.todayCheckedIn ? 'secondary' : 'primary'}
        size="md"
        isLoading={props.isSubmittingCheckin}
        loadingText={t('checkin_btn_loading')}
        disabled={stats.todayCheckedIn}
        leftIcon={
          stats.todayCheckedIn ? (
            <CheckIcon size={16} className="text-[#EF6B5B]" />
          ) : (
            <FeatureIcon name="coin" size={18} />
          )
        }
        onClick={props.onCheckin}
      >
        {stats.todayCheckedIn
          ? t('checkin_btn_done')
          : t('checkin_btn_now', { coins: formatCoinAmount(stats.todayRewardCoins) })}
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="lg"
      title={t('calendar_modal_title')}
      subtitle={t('calendar_modal_subtitle')}
      footer={modalFooter}
    >
      <div className="flex flex-col gap-5">
        <Toast
          isOpen={Boolean(props.calendarError)}
          variant="error"
          title={t('checkin_error_title')}
          message={props.calendarError ?? ''}
          onActionClick={props.onRetryLoad}
          onClose={props.onDismissError}
        />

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
          schedule={statusData?.rewardPolicy.schedule ?? []}
          currentStreak={stats.currentStreak}
          milestoneDay={statusData?.rewardPolicy.milestoneStreakDays ?? 7}
          streakBroken={statusData?.streakBroken ?? false}
        />
      </div>
    </Modal>
  );
};
