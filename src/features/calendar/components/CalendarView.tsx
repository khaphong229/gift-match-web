'use client';

import { useMemo } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from '@/components/icons';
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
import { getCalendarMonthEvents } from '../utils/upcomingEvents';

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

const selectClassName =
  'h-9 cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-3 text-[14px] font-semibold text-[#23272D] shadow-2xs transition-colors outline-none hover:border-[#7D828A] hover:bg-[#FCF9F2] focus-visible:border-[#7D828A]';

/**
 * Builds the year range shown in the year picker.
 * @param currentYear - Year of today.
 * @param selectedYear - Year being viewed, always included.
 * @returns Ascending list of years.
 */
const getYearOptions = (currentYear: number, selectedYear: number) => {
  const start = Math.min(currentYear - 100, selectedYear);
  const end = Math.max(currentYear + 10, selectedYear);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

export const CalendarView = () => {
  const dispatch = useAppDispatch();
  const events = useAppSelector((state) => state.calendar.events);
  const selectedMonth = useAppSelector((state) => state.calendar.selectedMonth);
  const selectedYear = useAppSelector((state) => state.calendar.selectedYear);
  const recipients = useAppSelector((state) => state.recipient.items);

  const profileBirthdays = useMemo(
    () => getRecipientBirthdayEvents(recipients, selectedYear, events),
    [recipients, selectedYear, events],
  );

  const combinedEvents = useMemo(
    () => [...events, ...profileBirthdays],
    [events, profileBirthdays],
  );

  const eventsInSelectedMonth = useMemo(
    () =>
      getCalendarMonthEvents(combinedEvents, selectedMonth, selectedYear).map(({ event }) => event),
    [combinedEvents, selectedMonth, selectedYear],
  );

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

  // Tính số ngày của tháng hiện tại
  const daysInCurrentMonth = new Date(selectedYear, selectedMonth, 0).getDate();
  const firstDayOfWeek = (new Date(selectedYear, selectedMonth - 1, 1).getDay() + 6) % 7; // T2 = 0, CN = 6
  const daysInPrevMonth = new Date(selectedYear, selectedMonth - 1, 0).getDate();

  // Tạo các ô cho lưới lịch
  const calendarCells: {
    day: number;
    month: number;
    year: number;
    isCurrentMonth: boolean;
    events: ReminderEvent[];
    lunarDisplay: string;
  }[] = [];

  // Các ngày của tháng trước (trailing)
  const prevMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
  const prevYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
  for (let i = firstDayOfWeek - 1; i >= 0; i -= 1) {
    const d = daysInPrevMonth - i;
    const lunar = getLunarDate(d, prevMonth, prevYear);
    calendarCells.push({
      day: d,
      month: prevMonth,
      year: prevYear,
      isCurrentMonth: false,
      events: [],
      lunarDisplay: lunar.displayText,
    });
  }

  // Các ngày của tháng hiện tại
  for (let d = 1; d <= daysInCurrentMonth; d += 1) {
    const dayEvents = eventsInSelectedMonth.filter((e) => e.eventDay === d);
    const lunar = getLunarDate(d, selectedMonth, selectedYear);

    calendarCells.push({
      day: d,
      month: selectedMonth,
      year: selectedYear,
      isCurrentMonth: true,
      events: dayEvents,
      lunarDisplay: lunar.displayText,
    });
  }

  // Các ngày của tháng sau để làm đầy lưới (bội số của 7)
  const nextMonth = selectedMonth === 12 ? 1 : selectedMonth + 1;
  const nextYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
  const remainingCells = 42 - calendarCells.length;
  for (let nextDay = 1; nextDay <= remainingCells; nextDay += 1) {
    const lunar = getLunarDate(nextDay, nextMonth, nextYear);
    calendarCells.push({
      day: nextDay,
      month: nextMonth,
      year: nextYear,
      isCurrentMonth: false,
      events: [],
      lunarDisplay: lunar.displayText,
    });
  }

  const daysOfWeek = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  // Tự cập nhật để ô "hôm nay" đổi đúng khi qua ngày mà không cần reload
  const today = useNow(60_000);
  const specialDates = useMemo(
    () => getSpecialDates(selectedYear, recipients),
    [recipients, selectedYear],
  );

  return (
    <div className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-4 shadow-[0_2px_12px_rgba(28,31,38,0.05)] sm:p-5 lg:h-full lg:min-h-0 lg:overflow-y-auto">
      {/* Month Navigation Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-0.5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="text-[22px] leading-7 font-bold tracking-[-0.02em] text-[#23272D] sm:text-[24px]">
            Tháng {selectedMonth}, {selectedYear}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Chọn tháng"
            value={selectedMonth}
            onChange={(e) => dispatch(setSelectedMonth(Number(e.target.value)))}
            className={selectClassName}
          >
            {MONTH_OPTIONS.map((month) => (
              <option key={month} value={month}>
                Tháng {month}
              </option>
            ))}
          </select>

          <select
            aria-label="Chọn năm"
            value={selectedYear}
            onChange={(e) => dispatch(setSelectedYear(Number(e.target.value)))}
            className={selectClassName}
          >
            {getYearOptions(today.getFullYear(), selectedYear).map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="Tháng trước"
            onClick={handlePrevMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE6DA] bg-white text-[#23272D] shadow-2xs transition-colors hover:border-[#7D828A] hover:bg-[#FCF9F2]"
          >
            <ArrowLeftIcon size={16} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            aria-label="Tháng sau"
            onClick={handleNextMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ECE6DA] bg-white text-[#23272D] shadow-2xs transition-colors hover:border-[#7D828A] hover:bg-[#FCF9F2]"
          >
            <ArrowRightIcon size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Grid Calendar */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 lg:min-h-max lg:grid-rows-[auto_repeat(6,minmax(72px,auto))]">
        {/* Day of Week Headers */}
        {daysOfWeek.map((dow, index) => (
          <div
            key={dow}
            className={`py-1 text-center text-[12px] font-bold tracking-wide ${
              index >= 5 ? 'text-[#EF6B5B]' : 'text-[#7D828A]'
            }`}
          >
            {dow}
          </div>
        ))}

        {/* Day Cells */}
        {calendarCells.map((cell, idx) => {
          if (!cell.isCurrentMonth) {
            return (
              <div
                key={`trailing-${cell.month}-${cell.day}-${idx}`}
                className="flex min-h-[72px] flex-col rounded-[14px] bg-[#FCF9F2] p-2 opacity-40 select-none sm:p-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-1 gap-y-1">
                  <span className="text-[19px] leading-6 font-semibold text-[#7D828A] sm:text-[21px]">
                    {cell.day}
                  </span>
                  <span className="shrink-0 rounded-md bg-[#F3EFE6] px-1 py-0.5 text-[10px] leading-4 font-medium whitespace-nowrap text-[#7D828A] sm:text-[11px]">
                    {cell.lunarDisplay}
                  </span>
                </div>
              </div>
            );
          }

          const hasEvents = cell.events.length > 0;
          const isToday =
            cell.day === today.getDate() &&
            cell.month === today.getMonth() + 1 &&
            cell.year === today.getFullYear();
          const specialDate = specialDates.find(
            (item) => item.day === cell.day && item.month === selectedMonth,
          );
          const specialDescription = specialDate
            ? [
                specialDate.title,
                specialDate.recipientNames.length > 0
                  ? `Dành cho: ${specialDate.recipientNames.join(', ')}`
                  : '',
              ]
                .filter(Boolean)
                .join(' · ')
            : undefined;
          const handleCreateForCell = () => {
            dispatch(openCreateModal({ day: cell.day, month: cell.month, year: cell.year }));
          };
          const dayHeader = (
            <div className="flex flex-wrap items-start justify-between gap-x-1 gap-y-1">
              <span className="text-[19px] leading-6 font-bold text-[#23272D] transition-colors group-hover:text-[#EF6B5B] sm:text-[21px]">
                {cell.day}
              </span>
              <span className="shrink-0 rounded-md bg-[#F3EFE6] px-1 py-0.5 text-[10px] leading-4 font-medium whitespace-nowrap text-[#7D828A] sm:text-[11px]">
                {cell.lunarDisplay}
              </span>
            </div>
          );

          const cellContent = (
            <>
              {hasEvents ? (
                <button
                  type="button"
                  onClick={handleCreateForCell}
                  title="Bấm để thêm sự kiện vào ngày này"
                  aria-label={`Thêm sự kiện ngày ${cell.day}/${cell.month}/${cell.year}`}
                  className="w-full text-left"
                >
                  {dayHeader}
                </button>
              ) : (
                dayHeader
              )}

              {/* Event Pills */}
              <div className="mt-1 flex flex-col gap-1">
                {specialDate && (
                  <span
                    title={specialDescription}
                    className="rounded-[6px] border border-[#ECE6DA] bg-[#FDF3D8] px-1.5 py-1 text-[11px] leading-4 font-bold break-words whitespace-normal text-[#7A5300]"
                  >
                    {specialDate.title}
                  </span>
                )}
                {cell.events
                  .filter((ev, evIdx, arr) => arr.findIndex((e) => e.id === ev.id) === evIdx)
                  .map((ev, evIdx) => {
                    let badgeBg = '#FDE8E1';
                    let textColor = '#D95D4C';
                    let borderColor = '#ECE6DA';

                    if (ev.eventType === 'HOLIDAY' && ev.calendarType === 'LUNAR') {
                      badgeBg = '#F3EFE6';
                      textColor = '#23272D';
                      borderColor = '#ECE6DA';
                    } else if (ev.eventType === 'HOLIDAY') {
                      badgeBg = '#FDF3D8';
                      textColor = '#23272D';
                      borderColor = '#ECE6DA';
                    }

                    return (
                      <button
                        key={`ev-${ev.id}-${cell.day}-${cell.month}-${evIdx}`}
                        type="button"
                        title="Bấm để chỉnh sửa sự kiện"
                        onClick={(e) => {
                          e.stopPropagation();
                          dispatch(openEditModal(ev));
                        }}
                        style={{
                          background: badgeBg,
                          color: textColor,
                          borderColor,
                        }}
                        className="rounded-[6px] border px-1.5 py-1 text-left text-[11px] leading-4 font-bold break-words whitespace-normal shadow-2xs transition-colors hover:opacity-95"
                      >
                        {ev.title}
                      </button>
                    );
                  })}
              </div>
            </>
          );
          let cellColorClass =
            'cursor-pointer border-[#ECE6DA] bg-white hover:border-[#EF6B5B]/50 hover:bg-[#FCF9F2]';
          if (hasEvents) {
            cellColorClass =
              'border-[#ECE6DA] bg-white shadow-[0_1px_3px_rgba(28,31,38,0.04)] hover:border-[#EF6B5B] hover:shadow-[0_4px_12px_rgba(239,107,91,0.12)]';
          }
          if (isToday) {
            cellColorClass =
              'border-[#EF6B5B] bg-[#FDE8E1] shadow-[0_1px_3px_rgba(28,31,38,0.04)] hover:border-[#D95D4C] hover:bg-[#FDE8E1]/80';
          }
          const cellClassName = `group flex min-h-[72px] flex-col rounded-[14px] border p-2 text-left transition-all duration-150 sm:p-2.5 ${cellColorClass}`;

          if (hasEvents) {
            return (
              <div key={`day-${cell.day}-${idx}`} className={cellClassName}>
                {cellContent}
              </div>
            );
          }

          return (
            <button
              key={`day-${cell.day}-${idx}`}
              type="button"
              onClick={handleCreateForCell}
              className={cellClassName}
              title="Bấm để thêm ngày quan trọng"
            >
              {cellContent}
            </button>
          );
        })}
      </div>
    </div>
  );
};
