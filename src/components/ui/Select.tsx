'use client';

import type * as React from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon } from '@/components/icons';

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  /** Hiển thị nhưng không cho chọn. */
  disabled?: boolean;
};

export type SelectProps<T extends string> = {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  /** Nhãn hiển thị bên trong nút, ví dụ "Vai trò". Cũng dùng làm tên cho trình đọc màn hình. */
  label?: string;
  ariaLabel?: string;
  id?: string;
  isInvalid?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: 'sm' | 'md';
  surface?: 'light' | 'navy';
  placement?: 'bottom' | 'top';
  menuAlignment?: 'start' | 'end';
  maxVisibleOptions?: number;
  className?: string;
};

const TRIGGER_SIZE_CLASSES = {
  sm: 'h-8 rounded-full px-3 text-xs',
  md: 'h-10.5 rounded-xl px-3.5 text-sm',
};

const resolveSelectTriggerStyle = (options: {
  isInvalid?: boolean;
  isNavy: boolean;
  isOpen: boolean;
}) => {
  const triggerBaseClass = options.isNavy
    ? 'inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] font-sans font-semibold text-white transition-all outline-none focus-visible:border-gm-coin focus-visible:ring-4 focus-visible:ring-gm-coin/15 disabled:cursor-not-allowed disabled:opacity-50'
    : 'inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] bg-gm-surface font-sans font-semibold text-gm-ink transition-all outline-none focus-visible:border-gm-primary focus-visible:ring-4 focus-visible:ring-gm-primary/10 disabled:cursor-not-allowed disabled:bg-gm-disabled disabled:text-gm-disabled-ink';

  if (options.isInvalid) {
    return { triggerBaseClass, borderClass: 'border-gm-error bg-gm-error-soft' };
  }
  if (options.isNavy) {
    return {
      triggerBaseClass,
      borderClass: `border-white/20 bg-white/10 text-white hover:border-white/35 ${options.isOpen ? 'border-gm-coin! ring-4 ring-gm-coin/15' : ''}`,
    };
  }
  return {
    triggerBaseClass,
    borderClass: `border-[#DAD6CE] hover:border-[#C9C5BD] ${options.isOpen ? 'border-gm-primary! ring-4 ring-gm-primary/10' : ''}`,
  };
};

const resolveSelectOptionClass = (isNavy: boolean, isSelected: boolean) => {
  if (isNavy) {
    return isSelected
      ? 'font-semibold text-gm-coin hover:bg-white/10 focus-visible:bg-white/10'
      : 'text-white/90 hover:bg-white/10 focus-visible:bg-white/10';
  }
  if (isSelected) {
    return 'font-semibold text-gm-primary-ink hover:bg-gm-surface-muted focus-visible:bg-gm-surface-muted';
  }
  return 'text-gm-ink hover:bg-gm-surface-muted focus-visible:bg-gm-surface-muted';
};

/**
 * Giới hạn chiều cao danh sách theo số lựa chọn hiển thị tối đa.
 *
 * @param maxVisibleOptions - Số lựa chọn hiển thị tối đa (bỏ qua nếu không phải số dương).
 * @returns Style giới hạn chiều cao (rỗng nếu không giới hạn).
 */
const getOptionsListStyle = (maxVisibleOptions: number | undefined): React.CSSProperties => {
  if (typeof maxVisibleOptions !== 'number' || maxVisibleOptions <= 0) {
    return {};
  }
  return {
    maxHeight: `calc(${maxVisibleOptions} * 2.25rem + (${maxVisibleOptions} - 1) * 0.125rem + 0.5rem)`,
  };
};

/**
 * Ô chọn tuỳ biến thay cho `<select>` gốc: danh sách xổ xuống có hiệu ứng,
 * hỗ trợ bàn phím (mũi tên, Enter, Esc) và tự đóng khi bấm ra ngoài.
 *
 * @param props - Giá trị, danh sách lựa chọn, hàm đổi giá trị và tuỳ chọn hiển thị.
 * @returns Nút chọn kèm danh sách lựa chọn.
 */
export const Select = <T extends string>(props: SelectProps<T>) => {
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const selectedIndex = Math.max(
    0,
    props.options.findIndex((option) => option.value === props.value),
  );
  const selectedOption = props.options[selectedIndex];
  const size = props.size ?? 'md';
  const isNavy = props.surface === 'navy';
  const isDisabled = Boolean(props.disabled);
  const menuAlignment = props.menuAlignment ?? 'end';
  const optionsListStyle = getOptionsListStyle(props.maxVisibleOptions);
  const hasMaxVisibleOptions = optionsListStyle.maxHeight !== undefined;

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      optionRefs.current[selectedIndex]?.focus();
      document.addEventListener('pointerdown', handlePointerDown);
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen, selectedIndex]);

  const closeList = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleOptionKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeList();
      return;
    }
    if (event.key === 'Tab') {
      setIsOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = (index + step + props.options.length) % props.options.length;
      optionRefs.current[nextIndex]?.focus();
    }
  };

  const { triggerBaseClass, borderClass } = resolveSelectTriggerStyle({
    isInvalid: props.isInvalid,
    isNavy,
    isOpen,
  });

  return (
    <div
      ref={containerRef}
      className={`relative ${props.fullWidth ? 'w-full' : 'inline-block'} ${props.className ?? ''}`}
    >
      <button
        ref={triggerRef}
        id={props.id}
        type="button"
        disabled={isDisabled}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-label={props.ariaLabel ?? props.label}
        onClick={() => {
          if (!isDisabled) {
            setIsOpen(!isOpen);
          }
        }}
        onKeyDown={(event) => {
          if (!isDisabled && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setIsOpen(true);
          }
        }}
        className={`${triggerBaseClass} ${TRIGGER_SIZE_CLASSES[size]} ${borderClass} ${props.fullWidth ? 'w-full justify-between' : ''}`}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {props.label && (
            <span
              className={`text-xs font-semibold whitespace-nowrap ${isNavy ? 'text-white/70' : 'text-gm-ink-muted'}`}
            >
              {props.label}:
            </span>
          )}
          <span className="truncate">{selectedOption?.label}</span>
        </span>
        <ChevronDownIcon
          size={16}
          className={`shrink-0 transition-transform duration-200 ${isNavy ? 'text-white/70' : 'text-gm-ink-muted'} ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && !isDisabled && (
        <div
          id={panelId}
          style={optionsListStyle}
          className={`absolute z-40 flex w-max max-w-[calc(100vw-2rem)] min-w-full animate-gm-dropdown-in flex-col gap-0.5 overflow-y-auto rounded-xl border p-1 shadow-gm-modal motion-reduce:animate-none ${
            isNavy ? 'border-white/15 bg-gm-ink text-white' : 'border-gm-outline bg-gm-surface'
          } ${
            props.placement === 'top'
              ? 'bottom-full mb-1.5 origin-bottom'
              : 'top-full mt-1.5 origin-top'
          } ${menuAlignment === 'start' ? 'left-0 origin-left' : 'right-0 origin-right'} ${
            hasMaxVisibleOptions
              ? 'touch-pan-y snap-y snap-mandatory overscroll-contain'
              : 'max-h-64'
          }`}
        >
          {props.options.map((option, index) => {
            const isSelected = index === selectedIndex;
            const optionClass = resolveSelectOptionClass(isNavy, isSelected);

            return (
              <button
                key={option.value}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                aria-pressed={isSelected}
                disabled={option.disabled}
                onClick={() => {
                  props.onChange(option.value);
                  closeList();
                }}
                onKeyDown={(event) => {
                  handleOptionKeyDown(event, index);
                }}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left font-sans text-sm whitespace-nowrap transition-colors outline-none disabled:cursor-not-allowed disabled:opacity-45 ${hasMaxVisibleOptions ? 'h-9 shrink-0 snap-center' : ''} ${optionClass}`}
              >
                <span>{option.label}</span>
                <CheckIcon
                  size={15}
                  className={`shrink-0 ${isNavy ? 'text-gm-coin' : 'text-gm-primary'} ${isSelected ? 'opacity-100' : 'opacity-0'}`}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
