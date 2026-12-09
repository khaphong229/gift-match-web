'use client';

import type * as React from 'react';
import { AppIcon } from '@/components/icons';
import { Select } from './Select';

export type PaginationVariant = 'footer' | 'card' | 'inline';
export type PaginationSurface = 'light' | 'navy';

export type PaginationProps = {
  page: number;
  onPageChange: (nextPage: number) => void;
  hasNext?: boolean;
  isLoading?: boolean;
  /** Tổng số bản ghi, nếu API trả về. */
  total?: number;
  /** Tổng số trang, nếu API trả về. */
  totalPages?: number;
  /** Số dòng hiện có trên trang hiện tại. */
  itemCount?: number;
  /** Số dòng mỗi trang để tính khoảng hiển thị `X–Y` chính xác. */
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (nextPageSize: number) => void;
  /** Đơn vị đếm ở phần tóm tắt, mặc định `"mục"`. */
  itemLabel?: string;
  /** Kiểu khung bọc: `footer` (cuối card bảng), `card` (thẻ độc lập), `inline` (trong footer modal). */
  variant?: PaginationVariant;
  /** Tông nền: `light` (mặc định) hoặc `navy` (modal nền tối). */
  surface?: PaginationSurface;
  /** Nội dung phụ đặt bên phải cụm nút trang (ví dụ nút quay lại trong footer modal). */
  trailing?: React.ReactNode;
  className?: string;
};

type PaginationEntry = number | 'ellipsis';

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50];

/**
 * Xây danh sách số trang hiển thị kèm dấu `...` (khớp Figma `AdminPagination`: `1 2 3 ... 65`).
 *
 * @param currentPage - Trang hiện tại (1-based).
 * @param totalPages - Tổng số trang (>= 1).
 * @returns Danh sách số trang và vị trí dấu ba chấm.
 */
const buildPaginationItems = (currentPage: number, totalPages: number): PaginationEntry[] => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 2) {
    return [1, 2, 3, 'ellipsis', totalPages];
  }
  if (currentPage === 3) {
    return [1, 2, 3, 4, 'ellipsis', totalPages];
  }
  if (currentPage >= totalPages - 1) {
    return [1, 'ellipsis', totalPages - 2, totalPages - 1, totalPages];
  }
  if (currentPage === totalPages - 2) {
    return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
};

const resolveTotalPages = (props: PaginationProps): number | undefined => {
  if (typeof props.totalPages === 'number' && props.totalPages > 0) {
    return Math.max(1, Math.trunc(props.totalPages));
  }
  if (typeof props.total === 'number' && typeof props.pageSize === 'number' && props.pageSize > 0) {
    return Math.max(1, Math.ceil(props.total / props.pageSize));
  }
  return undefined;
};

const resolveEffectivePageSize = (
  props: PaginationProps,
  resolvedTotalPages: number | undefined,
): number => {
  if (typeof props.pageSize === 'number' && props.pageSize > 0) {
    return props.pageSize;
  }
  if (typeof props.total === 'number' && resolvedTotalPages && resolvedTotalPages > 1) {
    return Math.ceil(props.total / resolvedTotalPages);
  }
  if (typeof props.itemCount === 'number' && props.itemCount > 0) {
    return props.itemCount;
  }
  return props.total ?? 1;
};

const resolveSummaryText = (
  props: PaginationProps,
  safePage: number,
  resolvedTotalPages: number | undefined,
): string => {
  const unit = props.itemLabel ?? 'mục';

  if (typeof props.total === 'number') {
    if (props.total <= 0) {
      return `Hiển thị 0–0 trong 0 ${unit}`;
    }
    const effectivePageSize = resolveEffectivePageSize(props, resolvedTotalPages);
    const start = Math.min(props.total, (safePage - 1) * effectivePageSize + 1);
    const end =
      typeof props.itemCount === 'number' && props.itemCount > 0
        ? Math.min(props.total, start + props.itemCount - 1)
        : Math.min(props.total, safePage * effectivePageSize);
    return `Hiển thị ${start}–${end} trong ${props.total} ${unit}`;
  }

  if (typeof props.itemCount === 'number') {
    if (props.itemCount <= 0) {
      return `Hiển thị 0 ${unit}`;
    }
    if (typeof props.pageSize === 'number' && props.pageSize > 0) {
      const start = (safePage - 1) * props.pageSize + 1;
      const end = start + props.itemCount - 1;
      return `Hiển thị ${start}–${end} ${unit}`;
    }
    return `Trang ${safePage} · ${props.itemCount} ${unit}`;
  }

  return `Trang ${safePage}`;
};

const resolveContainerClass = (variant: PaginationVariant, surface: PaginationSurface): string => {
  if (variant === 'inline') {
    return 'flex w-full flex-wrap items-center justify-between gap-3';
  }
  if (variant === 'card') {
    return surface === 'navy'
      ? 'flex flex-wrap items-center justify-between gap-3 rounded-gm-card border border-white/15 bg-gm-ink px-5 py-3'
      : 'flex flex-wrap items-center justify-between gap-3 rounded-gm-card border border-gm-outline bg-gm-surface px-5 py-3 shadow-gm-card-sm';
  }
  return surface === 'navy'
    ? 'flex flex-wrap items-center justify-between gap-3 border-t border-white/15 bg-gm-ink px-4 py-3 sm:px-5'
    : 'flex flex-wrap items-center justify-between gap-3 border-t border-gm-outline bg-gm-surface px-4 py-3 sm:px-5';
};

const resolveButtonPalette = (surface: PaginationSurface, variant: PaginationVariant) => {
  if (surface === 'navy') {
    return {
      summary: 'text-gm-outline',
      idle: 'border-white/15 bg-white/10 text-white hover:border-gm-coin/60 hover:bg-white/15',
      active: 'border-gm-primary bg-gm-primary text-white',
      ellipsis: 'border-white/15 bg-white/10 text-white/60',
    };
  }
  const idleBg = variant === 'inline' ? 'bg-gm-surface' : 'bg-gm-canvas';
  return {
    summary: 'text-gm-ink-muted',
    idle: `border-gm-outline ${idleBg} text-gm-ink hover:border-gm-primary/60 hover:bg-gm-primary-soft/50`,
    active: 'border-gm-primary bg-gm-primary text-white',
    ellipsis: `border-gm-outline ${idleBg} text-gm-ink-muted`,
  };
};

/**
 * Thanh phân trang dùng chung cho toàn bộ màn hình Admin và Người dùng (khớp Figma `AdminPagination`).
 *
 * Hiển thị khoảng bản ghi (`Hiển thị 1–10 trong 642 mục`) bên trái và cụm nút số trang kèm mũi tên `<`/`>` bên phải.
 *
 * @param props - Trang hiện tại, tổng số trang/bản ghi, kích thước trang và hàm chuyển trang.
 * @returns Thanh phân trang đồng bộ hệ thống.
 */
export const Pagination = (props: PaginationProps) => {
  const variant = props.variant ?? 'footer';
  const surface = props.surface ?? 'light';
  const resolvedTotalPages = resolveTotalPages(props);
  const safePage =
    resolvedTotalPages === undefined
      ? Math.max(1, props.page)
      : Math.min(Math.max(1, props.page), resolvedTotalPages);

  const pageItems: PaginationEntry[] =
    resolvedTotalPages === undefined
      ? [safePage]
      : buildPaginationItems(safePage, resolvedTotalPages);

  const canGoPrev = safePage > 1 && !props.isLoading;
  const canGoNext =
    !props.isLoading &&
    (props.hasNext ?? (resolvedTotalPages !== undefined && safePage < resolvedTotalPages));

  const palette = resolveButtonPalette(surface, variant);
  const containerClass = resolveContainerClass(variant, surface);
  const controlBaseClass =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-gm-tile border px-2.5 text-sm font-semibold tabular-nums transition-colors';

  const pageSizeOptions = (props.pageSizeOptions ?? DEFAULT_PAGE_SIZE_OPTIONS).map((size) => ({
    value: String(size),
    label: `${size} / trang`,
  }));

  return (
    <nav aria-label="Phân trang" className={`${containerClass} ${props.className ?? ''}`}>
      <div
        className={`flex flex-wrap items-center gap-3 text-sm font-medium tabular-nums ${palette.summary}`}
      >
        <span>{resolveSummaryText(props, safePage, resolvedTotalPages)}</span>
        {props.onPageSizeChange && typeof props.pageSize === 'number' && (
          <Select
            size="sm"
            surface={surface}
            label="Hiển thị"
            ariaLabel="Số dòng mỗi trang"
            placement="top"
            value={String(props.pageSize)}
            options={pageSizeOptions}
            onChange={(value) => {
              props.onPageSizeChange?.(Number(value));
            }}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!canGoPrev}
            aria-label="Trang trước"
            onClick={() => {
              props.onPageChange(Math.max(1, safePage - 1));
            }}
            className={`${controlBaseClass} cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${palette.idle}`}
          >
            <AppIcon name="chevron-left" size={16} />
          </button>

          {pageItems.map((entry, index) => {
            if (entry === 'ellipsis') {
              return (
                <span
                  key={`ellipsis-${index}`}
                  aria-hidden="true"
                  className={`${controlBaseClass} select-none ${palette.ellipsis}`}
                >
                  ...
                </span>
              );
            }

            const isCurrent = entry === safePage;
            return (
              <button
                key={entry}
                type="button"
                disabled={props.isLoading}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Trang ${entry}`}
                onClick={() => {
                  if (!isCurrent) {
                    props.onPageChange(entry);
                  }
                }}
                className={`${controlBaseClass} cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                  isCurrent ? palette.active : palette.idle
                }`}
              >
                {entry}
              </button>
            );
          })}

          <button
            type="button"
            disabled={!canGoNext}
            aria-label="Trang sau"
            onClick={() => {
              props.onPageChange(safePage + 1);
            }}
            className={`${controlBaseClass} cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${palette.idle}`}
          >
            <AppIcon name="chevron-right" size={16} />
          </button>
        </div>

        {props.trailing}
      </div>
    </nav>
  );
};
