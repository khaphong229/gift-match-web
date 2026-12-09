'use client';

import { ArrowLeftIcon, ArrowRightIcon } from '@/components/icons';
import type { SelectOption } from '@/components/ui';
import { Select } from '@/components/ui';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useNow } from '../hooks/useNow';
import {
  openCreateModal,
  openEditModal,
  setSelectedMonth,
  setSelectedYear,
} from '../slices/calendarSlice';
import type { ReminderEvent } from '../types';
import { getLunarDate } from '../utils/lunarCalendar';
import { getRecipientBirthdayEvents } from '../utils/recipientBirthdayEvents';
import { getSpecialDates } from '../utils/specialDates';
import type { SpecialDateReminder } from '../utils/specialDates';
import { getCalendarMonthEvents } from '../utils/upcomingEvents';

type CalendarCell = {
  day: number;
  month: number;
  year: number;
  isCurrentMonth: boolean;
  events: ReminderEvent[];
  specialDate?: SpecialDateReminder;
  lunarDay: number;
  lunarDisplay: string;
};

const DAYS_OF_WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

const MONTH_OPTIONS: SelectOption<string>[] = Array.from({ length: 12 }, (_, index) => {
  const month = index + 1;
  return { value: String(month), label: `Tháng ${month}` };
});

const buildYearOptions = (todayYear: number, selectedYear: number): SelectOption<string>[] => {
  const minYear = Math.min(todayYear - 5, selectedYear - 1);
  const maxYear = Math.max(todayYear + 10, selectedYear + 1);
  return Array.from({ length: maxYear - minYear + 1 }, (_, index) => {
    const year = minYear + index;
    return { value: String(year), label: `Năm ${year}` };
  });
};

const getCompactEventLabel = (event: ReminderEvent): string => {
  const recipient = event.recipientNameSnapshot?.trim();
  if (recipient && event.title.toLowerCase().includes('sinh nhật')) {
    return recipient;
  }
  return event.title.trim() || recipient || 'Sự kiện';
};

const dedupeEventsById = (events: ReminderEvent[]): ReminderEvent[] => {
  const seen = new Set<number>();
  const result: ReminderEvent[] = [];
  for (const ev of events) {
    if (!seen.has(ev.id)) {
      seen.add(ev.id);
      result.push(ev);
    }
  }
  return result;
};

type CellMeta = {
  primaryEvent: ReminderEvent | null;
  primaryKey: string | null;
  primaryLabel: string;
  occasionCount: number;
  hasOccasion: boolean;
  isSelected: boolean;
  toneClass: string;
  tooltip: string;
};

const resolveCellMeta = (cell: CalendarCell, selectedItemKey: string | null): CellMeta => {
  const [primaryEvent = null] = cell.events;
  const occasionCount = cell.events.length + (cell.specialDate ? 1 : 0);
  const hasOccasion = occasionCount > 0;

  let primaryKey: string | null = null;
  let primaryLabel = '';
  let tooltip = `Thêm dịp ngày ${cell.day}/${cell.month}`;

  if (primaryEvent) {
    primaryKey = `event-${primaryEvent.id}`;
    primaryLabel = getCompactEventLabel(primaryEvent);
    tooltip = `${primaryEvent.title} · Bấm để xem chi tiết`;
  } else if (cell.specialDate) {
    primaryKey = cell.specialDate.id;
    primaryLabel = cell.specialDate.calendarLabel;
    tooltip = cell.specialDate.title;
  }

  const isSelected =
    (primaryKey !== null && selectedItemKey === primaryKey) ||
    cell.events.some((ev) => `event-${ev.id}` === selectedItemKey) ||
    (cell.specialDate !== undefined && cell.specialDate.id === selectedItemKey);

  let toneClass = 'border-transparent bg-gm-canvas hover:border-gm-outline hover:bg-[#F5EFE4]';
  if (hasOccasion && isSelected) {
    toneClass = 'border-gm-primary bg-gm-primary-soft shadow-xs';
  } else if (hasOccasion) {
    toneClass = 'border-gm-primary/25 bg-gm-primary-soft hover:border-gm-primary';
  }

  return {
    primaryEvent,
    primaryKey,
    primaryLabel,
    occasionCount,
    hasOccasion,
    isSelected,
    toneClass,
    tooltip,
  };
};

const CalendarDayCell = (props: {
  cell: CalendarCell;
  isToday: boolean;
  selectedItemKey: string | null;
  onSelectItem: (key: string) => void;
  onOpenCreate: (date: { day: number; month: number; year: number }) => void;
  onOpenEdit: (event: ReminderEvent) => void;
}) => {
  const { cell } = props;

  if (!cell.isCurrentMonth) {
    return (
      <div
        data-slot="calendar-day-cell"
        className="flex min-h-[76px] flex-col rounded-xl bg-gm-canvas/55 p-2 opacity-40 select-none sm:p-2.5"
      >
        <span className="text-sm leading-5 font-semibold text-gm-ink-muted">{cell.day}</span>
      </div>
    );
  }

  const meta = resolveCellMeta(cell, props.selectedItemKey);
  const isSpecialLunarDay = cell.lunarDay === 1 || cell.lunarDay === 15;

  const handleCellClick = () => {
    if (!meta.hasOccasion || !meta.primaryKey) {
      props.onOpenCreate({ day: cell.day, month: cell.month, year: cell.year });
      return;
    }
    if (meta.primaryEvent && props.selectedItemKey === meta.primaryKey) {
      props.onOpenEdit(meta.primaryEvent);
      return;
    }
    props.onSelectItem(meta.primaryKey);
  };

  return (
    <button
      type="button"
      data-slot="calendar-day-cell"
      onClick={handleCellClick}
      title={meta.tooltip}
      className={`group flex min-h-[66px] cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-1 text-center transition-colors sm:min-h-[76px] sm:p-2.5 sm:text-left ${meta.toneClass}`}
    >
      <div className="flex w-full flex-col items-center gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-1">
        {props.isToday ? (
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-gm-primary px-1.5 text-xs leading-none font-extrabold text-white">
            {cell.day}
          </span>
        ) : (
          <span
            className={`text-sm leading-5 font-bold tabular-nums sm:text-[15px] ${
              meta.hasOccasion ? 'text-gm-primary-ink' : 'text-gm-ink'
            }`}
          >
            {cell.day}
          </span>
        )}
        <span
          className={`text-[11px] leading-3.5 whitespace-nowrap tabular-nums sm:leading-4 ${
            isSpecialLunarDay
              ? 'font-semibold text-gm-primary-ink/85'
              : 'font-medium text-gm-ink-muted/70'
          }`}
        >
          {cell.lunarDisplay}
        </span>
      </div>

      {meta.hasOccasion && (
        <>
          <div className="mt-1 flex w-full items-center justify-center gap-0.5 sm:hidden">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gm-primary" />
            {meta.occasionCount > 1 && (
              <span className="text-[11px] leading-none font-bold text-gm-primary-ink">
                +{meta.occasionCount - 1}
              </span>
            )}
          </div>
          <div className="mt-1 hidden w-full items-center gap-1 sm:flex">
            <span className="line-clamp-1 text-xs leading-4 font-semibold text-gm-primary-ink">
              {meta.primaryLabel}
            </span>
            {meta.occasionCount > 1 && (
              <span className="shrink-0 text-[11px] font-bold text-gm-primary-ink/80">
                +{meta.occasionCount - 1}
              </span>
            )}
          </div>
        </>
      )}
    </button>
  );
};

/**
 * Bảng lịch tháng Âm/Dương tinh gọn chuẩn Figma `11:2454` (không cuộn lồng nhau,
 * chỉ render đúng số tuần của tháng và đồng bộ chọn dịp sang cột Sự kiện tháng).
 *
 * @param props - Mã sự kiện đang chọn và hàm cập nhật lựa chọn.
 * @returns Thẻ lịch tháng với điều hướng tháng trước/sau và nút quay về hôm nay.
 */
export const CalendarView = (props: {
  selectedItemKey: string | null;
  onSelectItem: (key: string) => void;
}) => {
  const dispatch = useAppDispatch();
  const events = useAppSelector((state) => state.calendar.events);
  const selectedMonth = useAppSelector((state) => state.calendar.selectedMonth);
  const selectedYear = useAppSelector((state) => state.calendar.selectedYear);
  const recipients = useAppSelector((state) => state.recipient.items);

  const today = useNow(60_000);
  const todayDay = today.getDate();
  const todayMonth = today.getMonth() + 1;
  const todayYear = today.getFullYear();
  const isViewingCurrentMonth = selectedMonth === todayMonth && selectedYear === todayYear;

  const profileBirthdays = getRecipientBirthdayEvents(recipients, selectedYear, events);
  const combinedEvents = [...events, ...profileBirthdays];
  const monthEvents = getCalendarMonthEvents(combinedEvents, selectedMonth, selectedYear);
  const specialDates = getSpecialDates(selectedYear, recipients);
  const yearOptions = buildYearOptions(todayYear, selectedYear);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      dispatch(setSelectedMonth(12));
      dispatch(setSelectedYear(selectedYear - 1));
    } else {
      dispatch(setSelectedMonth(selectedMonth - 1));
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      dispatch(setSelectedMonth(1));
      dispatch(setSelectedYear(selectedYear + 1));
    } else {
      dispatch(setSelectedMonth(selectedMonth + 1));
    }
  };

  const handleJumpToToday = () => {
    dispatch(setSelectedMonth(todayMonth));
    dispatch(setSelectedYear(todayYear));
  };

  const daysInCurrentMonth = new Date(selectedYear, selectedMonth, 0).getDate();
  const firstDayOfWeek = (new Date(selectedYear, selectedMonth - 1, 1).getDay() + 6) % 7;
  const daysInPrevMonth = new Date(selectedYear, selectedMonth - 1, 0).getDate();
  const totalCells = Math.ceil((firstDayOfWeek + daysInCurrentMonth) / 7) * 7;

  const calendarCells: CalendarCell[] = [];

  const prevMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
  const prevYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
  for (let i = firstDayOfWeek - 1; i >= 0; i -= 1) {
    const day = daysInPrevMonth - i;
    calendarCells.push({
      day,
      month: prevMonth,
      year: prevYear,
      isCurrentMonth: false,
      events: [],
      lunarDay: 0,
      lunarDisplay: '',
    });
  }

  for (let day = 1; day <= daysInCurrentMonth; day += 1) {
    const dayEvents = dedupeEventsById(
      monthEvents.filter((item) => item.solarDay === day).map((item) => item.event),
    );
    const specialDate = specialDates.find(
      (item) => item.day === day && item.month === selectedMonth,
    );
    const lunar = getLunarDate(day, selectedMonth, selectedYear);

    calendarCells.push({
      day,
      month: selectedMonth,
      year: selectedYear,
      isCurrentMonth: true,
      events: dayEvents,
      specialDate,
      lunarDay: lunar.lunarDay,
      lunarDisplay: lunar.displayText,
    });
  }

  const nextMonth = selectedMonth === 12 ? 1 : selectedMonth + 1;
  const nextYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
  const remainingCells = totalCells - calendarCells.length;
  for (let nextDay = 1; nextDay <= remainingCells; nextDay += 1) {
    calendarCells.push({
      day: nextDay,
      month: nextMonth,
      year: nextYear,
      isCurrentMonth: false,
      events: [],
      lunarDay: 0,
      lunarDisplay: '',
    });
  }

  return (
    <div
      data-slot="calendar-month-card"
      className="flex flex-col gap-3.5 rounded-[24px] border border-gm-outline bg-white p-3 shadow-gm-card-sm sm:p-6"
    >
      {/* Thanh chọn tháng / năm & nút điều hướng */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="sr-only">
          Tháng {selectedMonth}, {selectedYear}
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            size="lg"
            tone="canvas"
            align="left"
            ariaLabel="Chọn tháng"
            value={String(selectedMonth)}
            options={MONTH_OPTIONS}
            onChange={(value) => {
              dispatch(setSelectedMonth(Number(value)));
            }}
          />
          <Select
            size="lg"
            tone="canvas"
            align="left"
            ariaLabel="Chọn năm"
            value={String(selectedYear)}
            options={yearOptions}
            onChange={(value) => {
              dispatch(setSelectedYear(Number(value)));
            }}
          />
        </div>

        <div className="flex items-center gap-2">
          {!isViewingCurrentMonth && (
            <button
              type="button"
              onClick={handleJumpToToday}
              className="inline-flex h-10 cursor-pointer items-center rounded-full border border-gm-outline bg-gm-canvas px-3.5 text-xs font-bold text-gm-ink transition-colors hover:border-gm-primary hover:text-gm-primary-ink"
            >
              Hôm nay
            </button>
          )}
          <button
            type="button"
            aria-label="Tháng trước"
            onClick={handlePrevMonth}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-gm-outline bg-white text-gm-ink transition-colors hover:border-gm-primary hover:bg-gm-canvas"
          >
            <ArrowLeftIcon size={16} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            aria-label="Tháng sau"
            onClick={handleNextMonth}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-gm-outline bg-white text-gm-ink transition-colors hover:border-gm-primary hover:bg-gm-canvas"
          >
            <ArrowRightIcon size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Lưới 7 cột Thứ + Ngày (chiều cao tự nhiên, không cuộn lồng) */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {DAYS_OF_WEEK.map((dow) => (
          <div
            key={dow}
            className="py-1 text-center text-xs leading-4 font-semibold text-gm-ink-muted"
          >
            {dow}
          </div>
        ))}

        {calendarCells.map((cell, idx) => (
          <CalendarDayCell
            key={
              cell.isCurrentMonth
                ? `day-${cell.year}-${cell.month}-${cell.day}`
                : `trailing-${cell.year}-${cell.month}-${cell.day}-${idx}`
            }
            cell={cell}
            isToday={cell.day === todayDay && cell.month === todayMonth && cell.year === todayYear}
            selectedItemKey={props.selectedItemKey}
            onSelectItem={props.onSelectItem}
            onOpenCreate={(date) => {
              dispatch(openCreateModal(date));
            }}
            onOpenEdit={(ev) => {
              dispatch(openEditModal(ev));
            }}
          />
        ))}
      </div>
    </div>
  );
};
