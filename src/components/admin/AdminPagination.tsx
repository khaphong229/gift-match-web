'use client';

import { AppIcon } from '@/components/icons';
import { Button, Select } from '@/components/ui';

type AdminPaginationProps = {
  page: number;
  hasNext: boolean;
  onPageChange: (nextPage: number) => void;
  isLoading?: boolean;
  /** Tổng số bản ghi, nếu API trả về. */
  total?: number;
  /** Tổng số trang, nếu API trả về. */
  totalPages?: number;
  /** Số dòng hiện có trên trang, dùng khi API không trả `total`. */
  itemCount?: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (nextPageSize: number) => void;
};

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50];

const resolveSummary = (props: AdminPaginationProps) => {
  if (typeof props.total === 'number') {
    const totalPages = Math.max(1, props.totalPages ?? 1);
    return `Trang ${props.page}/${totalPages} · Tổng ${props.total} bản ghi`;
  }
  if (typeof props.itemCount === 'number') {
    return `Trang ${props.page} · ${props.itemCount} bản ghi`;
  }
  return `Trang ${props.page}`;
};

/**
 * Thanh phân trang dùng chung cho mọi bảng Admin.
 *
 * Hỗ trợ cả API trả tổng số (`total`, `totalPages`) lẫn API chỉ trả `hasNext`.
 *
 * @param props - Trang hiện tại, trạng thái trang sau, tổng số và tuỳ chọn số dòng mỗi trang.
 * @returns Thanh phân trang đặt ở cuối `AdminDataCard`.
 */
export const AdminPagination = (props: AdminPaginationProps) => {
  const pageSizeOptions = (props.pageSizeOptions ?? DEFAULT_PAGE_SIZE_OPTIONS).map((size) => ({
    value: String(size),
    label: `${size} / trang`,
  }));

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gm-outline bg-gm-canvas/60 px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-gm-ink-muted">
        <span>{resolveSummary(props)}</span>
        {props.onPageSizeChange && typeof props.pageSize === 'number' && (
          <Select
            size="sm"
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

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={props.page <= 1 || props.isLoading}
          leftIcon={<AppIcon name="chevron-left" size={15} />}
          onClick={() => {
            props.onPageChange(Math.max(1, props.page - 1));
          }}
        >
          Trang trước
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!props.hasNext || props.isLoading}
          rightIcon={<AppIcon name="chevron-right" size={15} />}
          onClick={() => {
            props.onPageChange(props.page + 1);
          }}
        >
          Trang sau
        </Button>
      </div>
    </div>
  );
};
