'use client';

import type * as React from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon } from '@/components/icons';

export type SelectOption<T extends string> = {
  value: T;
  label: string;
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
  fullWidth?: boolean;
  size?: 'sm' | 'md';
  placement?: 'bottom' | 'top';
  className?: string;
};

const TRIGGER_SIZE_CLASSES = {
  sm: 'h-8 rounded-full px-3 text-xs',
  md: 'h-10.5 rounded-xl px-3.5 text-sm',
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

  const borderClass = props.isInvalid
    ? 'border-[#C83E3B] bg-[#FEF6F5]'
    : `border-[#DAD6CE] hover:border-[#C9C5BD] ${isOpen ? 'border-[#0E7C6B]! ring-4 ring-[#0E7C6B]/10' : ''}`;

  return (
    <div
      ref={containerRef}
      className={`relative ${props.fullWidth ? 'w-full' : 'inline-block'} ${props.className ?? ''}`}
    >
      <button
        ref={triggerRef}
        id={props.id}
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-label={props.ariaLabel ?? props.label}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setIsOpen(true);
          }
        }}
        className={`inline-flex cursor-pointer items-center gap-1.5 border-[1.5px] bg-white font-semibold text-[#1C1F26] transition-all outline-none focus-visible:border-[#0E7C6B] focus-visible:ring-4 focus-visible:ring-[#0E7C6B]/10 ${TRIGGER_SIZE_CLASSES[size]} ${borderClass} ${props.fullWidth ? 'w-full justify-between' : ''}`}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          {props.label && (
            <span className="text-xs font-semibold whitespace-nowrap text-[#7C8293]">
              {props.label}:
            </span>
          )}
          <span className="truncate">{selectedOption?.label}</span>
        </span>
        <ChevronDownIcon
          size={16}
          className={`shrink-0 text-[#7C8293] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          id={panelId}
          className={`absolute right-0 z-40 flex max-h-64 min-w-full animate-gm-dropdown-in flex-col gap-0.5 overflow-y-auto rounded-xl border border-[#E2DED6] bg-white p-1 shadow-[0_12px_32px_-8px_rgba(28,31,38,0.2),0_2px_6px_rgba(28,31,38,0.06)] motion-reduce:animate-none ${
            props.placement === 'top'
              ? 'bottom-full mb-1.5 origin-bottom'
              : 'top-full mt-1.5 origin-top'
          }`}
        >
          {props.options.map((option, index) => {
            const isSelected = index === selectedIndex;
            return (
              <button
                key={option.value}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  props.onChange(option.value);
                  closeList();
                }}
                onKeyDown={(event) => {
                  handleOptionKeyDown(event, index);
                }}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm whitespace-nowrap transition-colors outline-none hover:bg-[#F3F1EC] focus-visible:bg-[#F3F1EC] ${
                  isSelected ? 'font-semibold text-[#0A5F52]' : 'text-[#1C1F26]'
                }`}
              >
                <span>{option.label}</span>
                <CheckIcon
                  size={15}
                  className={`shrink-0 text-[#0E7C6B] ${isSelected ? 'opacity-100' : 'opacity-0'}`}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
