'use client';

import type { PaginationVariant } from '@/components/ui';
import { Pagination } from '@/components/ui';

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
  /** Đơn vị đếm ở phần tóm tắt, mặc định `"mục"`. */
  itemLabel?: string;
  /** Kiểu khung bọc: mặc định `footer` (đặt ở cuối `AdminDataCard`), hoặc `card` (thẻ độc lập). */
  variant?: PaginationVariant;
  className?: string;
};

/**
 * Thanh phân trang dùng chung cho mọi bảng Admin (khớp Figma `AdminPagination`).
 *
 * Hỗ trợ cả API trả tổng số (`total`, `totalPages`) lẫn API chỉ trả `hasNext`.
 *
 * @param props - Trang hiện tại, trạng thái trang sau, tổng số và tuỳ chọn số dòng mỗi trang.
 * @returns Thanh phân trang đặt ở cuối `AdminDataCard` hoặc dạng thẻ độc lập.
 */
export const AdminPagination = (props: AdminPaginationProps) => (
  <Pagination
    page={props.page}
    hasNext={props.hasNext}
    onPageChange={props.onPageChange}
    isLoading={props.isLoading}
    total={props.total}
    totalPages={props.totalPages}
    itemCount={props.itemCount}
    pageSize={props.pageSize}
    pageSizeOptions={props.pageSizeOptions}
    onPageSizeChange={props.onPageSizeChange}
    itemLabel={props.itemLabel}
    variant={props.variant ?? 'footer'}
    className={props.className}
  />
);
