'use client';

import type * as React from 'react';
import { CloseIcon, SearchIcon } from '@/components/icons';

/**
 * Hàng bộ lọc của màn Admin: ô tìm kiếm và các `Select` bên trái, phần `trailing` bên phải.
 *
 * @param props - Các ô lọc và phần tử đẩy về bên phải (ví dụ ô Sắp xếp).
 * @returns Hàng bộ lọc tự xuống dòng trên màn hình hẹp.
 */
export const AdminToolbar = (props: { children: React.ReactNode; trailing?: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:flex-1">
      {props.children}
    </div>
    {props.trailing && (
      <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">{props.trailing}</div>
    )}
  </div>
);

/**
 * Ô tìm kiếm dùng trong `AdminToolbar`, có nút xoá từ khoá.
 *
 * @param props - Giá trị, gợi ý, nhãn cho trình đọc màn hình và hàm đổi giá trị.
 * @returns Ô tìm kiếm.
 */
export const AdminSearchInput = (props: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) => (
  <label className="w-full sm:w-70">
    <span className="sr-only">{props.ariaLabel ?? props.placeholder ?? 'Tìm kiếm'}</span>
    <span className="flex h-10.5 items-center gap-2 rounded-xl border-[1.5px] border-[#DAD6CE] bg-white px-3.5 transition-all focus-within:border-gm-primary focus-within:ring-4 focus-within:ring-gm-primary/10 hover:border-[#C9C5BD]">
      <SearchIcon size={16} className="shrink-0 text-gm-ink-muted" />
      <input
        type="text"
        value={props.value}
        onChange={(e) => {
          props.onChange(e.target.value);
        }}
        placeholder={props.placeholder ?? 'Tìm kiếm...'}
        className="min-w-0 flex-1 border-none bg-transparent text-base text-gm-ink outline-none placeholder:text-[#A9AEB8] sm:text-sm"
      />
      {props.value.length > 0 && (
        <button
          type="button"
          aria-label="Xoá từ khoá tìm kiếm"
          onClick={() => {
            props.onChange('');
          }}
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-gm-ink-muted hover:bg-gm-surface-muted hover:text-gm-ink"
        >
          <CloseIcon size={14} />
        </button>
      )}
    </span>
  </label>
);
