'use client';

import { useEffect, useRef, useState } from 'react';
import { AppIcon, CalendarIcon } from '@/components/icons';
import { Select } from './Select';

export type DatePickerProps = {
  /** Ngày dạng `YYYY-MM-DD`, hoặc chuỗi rỗng khi chưa chọn. */
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  ariaLabel?: string;
  isInvalid?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
  surface?: 'light' | 'navy';
  className?: string;
  /** Không cho chọn ngày sau hôm nay, ví dụ ngày sinh. */
  disableFuture?: boolean;
  minYear?: number;
  maxYear?: number;
  /** `pill`: ô bo tròn cao 48px; `rounded`: ô bo góc 12px cao 46px khớp Figma. Mặc định `boxed` cho form quản trị. */
  variant?: 'boxed' | 'pill' | 'rounded';
  /** `icon`: chỉ hiện nút lịch tròn (gắn vào ô nhập sẵn có), lịch xổ ra căn phải. */
  trigger?: 'field' | 'icon';
};

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index),
  label: `Tháng ${index + 1}`,
}));

const pad = (value: number) => String(value).padStart(2, '0');

const toDateString = (year: number, month: number, day: number) =>
  `${year}-${pad(month + 1)}-${pad(day)}`;

const getTodayString = () => {
  const today = new Date();
  return toDateString(today.getFullYear(), today.getMonth(), today.getDate());
};

const parseDateString = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(value);
  if (!match) {
    return null;
  }
  return { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
};

const formatDisplay = (value: string) => {
  const parsed = parseDateString(value);
  return parsed ? `${pad(parsed.day)}/${pad(parsed.month + 1)}/${parsed.year}` : '';
};

const resolveDatePickerClasses = (options: {
  variant: 'boxed' | 'pill' | 'rounded';
  isNavy: boolean;
  isInvalid?: boolean;
  isOpen: boolean;
  size?: 'sm' | 'md';
  hasValue: boolean;
}) => {
  let idleClass = 'border-[#DAD6CE] bg-[#FAF9F5] hover:border-[#C9C5BD]';
  if (options.variant === 'pill') {
    idleClass = 'border-[#C9C5BD] bg-gm-surface hover:border-gm-ink-muted';
  } else if (options.variant === 'rounded') {
    idleClass = 'border-gm-outline bg-gm-surface hover:border-gm-primary/60';
  }

  let borderClass = `${idleClass} ${options.isOpen ? 'border-gm-primary! bg-gm-surface ring-4 ring-gm-primary/10' : ''}`;
  if (options.isInvalid) {
    borderClass = 'border-gm-error bg-gm-error-soft';
  } else if (options.isNavy) {
    borderClass = `border-white/20 bg-white/10 text-white hover:border-white/35 ${options.isOpen ? 'border-gm-coin! ring-4 ring-gm-coin/15' : ''}`;
  }

  let shapeClass = 'h-11 rounded-xl border px-3.5 text-sm';
  if (options.variant === 'pill') {
    shapeClass = 'h-12 rounded-full border-[1.5px] px-4.5 text-[15px]';
  } else if (options.variant === 'rounded') {
    shapeClass = 'h-[46px] rounded-xl border px-3.5 text-sm';
  } else if (options.size === 'sm') {
    shapeClass = 'h-9 rounded-lg border px-3 text-xs';
  }

  let valueTextClass = options.hasValue ? 'text-gm-ink' : 'text-gm-ink-muted';
  if (options.isNavy) {
    valueTextClass = options.hasValue ? 'text-white' : 'text-white/55';
  }

  return { borderClass, shapeClass, valueTextClass };
};

/**
 * Tính class cho nút mở lịch: ô nhập đầy đủ hoặc chỉ nút biểu tượng tròn.
 * @param options - Kiểu nút, trạng thái mở, nền tối và class viền/khung của ô nhập.
 * @returns Class cho khung bọc, nút, biểu tượng và vị trí bảng lịch.
 */
const resolveTriggerClasses = (options: {
  isIconTrigger: boolean;
  isOpen: boolean;
  isNavy: boolean;
  fieldClass: string;
}) => {
  if (options.isIconTrigger) {
    return {
      container: 'shrink-0',
      trigger: `flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors outline-none hover:bg-gm-canvas hover:text-gm-primary focus-visible:ring-4 focus-visible:ring-gm-primary/10 disabled:cursor-not-allowed disabled:opacity-50 ${options.isOpen ? 'bg-gm-primary-soft text-gm-primary' : 'text-gm-ink-muted'}`,
      icon: 'shrink-0',
      panel: '-right-3',
    };
  }
  return {
    container: 'w-full',
    trigger: `flex w-full cursor-pointer items-center justify-between gap-2 text-left transition-all outline-none focus-visible:border-gm-primary focus-visible:ring-4 focus-visible:ring-gm-primary/10 disabled:cursor-not-allowed disabled:opacity-50 ${options.fieldClass}`,
    icon: `shrink-0 ${options.isNavy ? 'text-white/70' : 'text-gm-ink-muted'}`,
    panel: 'left-0',
  };
};

/**
 * Ô chọn ngày tuỳ biến thay cho `<input type="date">`: lịch theo tháng,
 * chọn nhanh tháng/năm, nút "Hôm nay" và "Xoá". Tự đóng khi bấm ra ngoài hoặc nhấn Esc.
 *
 * @param props - Giá trị `YYYY-MM-DD`, hàm đổi giá trị và các giới hạn ngày.
 * @returns Ô chọn ngày kèm lịch.
 */
export const DatePicker = (props: DatePickerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const todayString = getTodayString();
  const initial = parseDateString(props.value) ?? parseDateString(todayString);
  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initial?.year ?? 2000);
  const [viewMonth, setViewMonth] = useState(initial?.month ?? 0);

  const maxYear = props.maxYear ?? new Date().getFullYear() + (props.disableFuture ? 0 : 10);
  const minYear = props.minYear ?? 1920;
  const yearOptions = Array.from({ length: maxYear - minYear + 1 }, (_, index) => {
    const year = maxYear - index;
    return { value: String(year), label: String(year) };
  });

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('pointerdown', handlePointerDown);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const openCalendar = () => {
    const selected = parseDateString(props.value) ?? parseDateString(todayString);
    if (selected) {
      setViewYear(selected.year);
      setViewMonth(selected.month);
    }
    setIsOpen(true);
  };

  const shiftMonth = (step: number) => {
    const next = new Date(viewYear, viewMonth + step, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const selectDate = (value: string) => {
    props.onChange(value);
    setIsOpen(false);
  };

  const firstWeekdayOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const dayCells = [
    ...Array.from({ length: firstWeekdayOffset }, (_, index) => ({
      key: `blank-${index}`,
      day: null,
    })),
    ...Array.from({ length: daysInMonth }, (_, index) => ({ key: `day-${index}`, day: index + 1 })),
  ];

  const displayValue = formatDisplay(props.value);
  const isDisabled = Boolean(props.disabled);
  const isNavy = props.surface === 'navy';
  const { borderClass, shapeClass, valueTextClass } = resolveDatePickerClasses({
    variant: props.variant ?? 'boxed',
    isNavy,
    isInvalid: props.isInvalid,
    isOpen,
    size: props.size,
    hasValue: Boolean(displayValue),
  });

  const isIconTrigger = props.trigger === 'icon';
  const triggerClasses = resolveTriggerClasses({
    isIconTrigger,
    isOpen,
    isNavy,
    fieldClass: `${shapeClass} ${borderClass}`,
  });

  return (
    <div
      ref={containerRef}
      className={`relative ${triggerClasses.container} ${props.className ?? ''}`}
    >
      <button
        id={props.id}
        type="button"
        disabled={isDisabled}
        aria-label={props.ariaLabel}
        aria-expanded={isOpen}
        onClick={() => {
          if (isDisabled) {
            return;
          }
          if (isOpen) {
            setIsOpen(false);
          } else {
            openCalendar();
          }
        }}
        className={triggerClasses.trigger}
      >
        {!isIconTrigger && (
          <span className={`truncate ${valueTextClass}`}>
            {displayValue || (props.placeholder ?? 'dd/mm/yyyy')}
          </span>
        )}
        <CalendarIcon size={16} className={triggerClasses.icon} />
      </button>

      {isOpen && !isDisabled && (
        <div
          className={`absolute top-full z-40 mt-1.5 w-72 ${triggerClasses.panel} animate-gm-dropdown-in rounded-2xl border border-[#E2DED6] bg-white p-3 shadow-[0_12px_32px_-8px_rgba(28,31,38,0.2),0_2px_6px_rgba(28,31,38,0.06)] motion-reduce:animate-none`}
        >
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              aria-label="Tháng trước"
              onClick={() => {
                shiftMonth(-1);
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gm-ink-muted hover:bg-gm-surface-muted hover:text-gm-ink"
            >
              <AppIcon name="chevron-left" size={16} />
            </button>
            <div className="flex items-center gap-1">
              <Select
                size="sm"
                ariaLabel="Chọn tháng"
                value={String(viewMonth)}
                options={MONTH_OPTIONS}
                maxVisibleOptions={5}
                onChange={(value) => {
                  setViewMonth(Number(value));
                }}
              />
              <Select
                size="sm"
                ariaLabel="Chọn năm"
                value={String(viewYear)}
                options={yearOptions}
                maxVisibleOptions={5}
                onChange={(value) => {
                  setViewYear(Number(value));
                }}
              />
            </div>
            <button
              type="button"
              aria-label="Tháng sau"
              onClick={() => {
                shiftMonth(1);
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gm-ink-muted hover:bg-gm-surface-muted hover:text-gm-ink"
            >
              <AppIcon name="chevron-right" size={16} />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_LABELS.map((label) => (
              <span key={label} className="py-1 text-[11px] font-semibold text-gm-ink-muted">
                {label}
              </span>
            ))}
            {dayCells.map((cell) => {
              if (cell.day === null) {
                return <span key={cell.key} />;
              }
              const dateString = toDateString(viewYear, viewMonth, cell.day);
              const isSelected = dateString === props.value;
              const isToday = dateString === todayString;
              const isDayDisabled = Boolean(props.disableFuture && dateString > todayString);
              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={isDayDisabled}
                  aria-pressed={isSelected}
                  aria-label={formatDisplay(dateString)}
                  onClick={() => {
                    selectDate(dateString);
                  }}
                  className={`flex h-8 cursor-pointer items-center justify-center rounded-lg text-sm transition-colors disabled:cursor-not-allowed disabled:text-[#C9C5BD] ${
                    isSelected
                      ? 'bg-gm-primary font-semibold text-white'
                      : `text-gm-ink hover:bg-gm-primary-soft ${isToday ? 'font-semibold ring-1 ring-gm-primary/50' : ''}`
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-gm-outline pt-2.5">
            <button
              type="button"
              onClick={() => {
                selectDate('');
              }}
              className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-gm-ink-muted hover:bg-gm-surface-muted hover:text-gm-ink"
            >
              Xoá
            </button>
            <button
              type="button"
              onClick={() => {
                selectDate(todayString);
              }}
              className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-gm-primary-ink hover:bg-gm-primary-soft"
            >
              Hôm nay
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
