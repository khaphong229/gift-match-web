'use client';

/**
 * Lớp bọc giữ tương thích cho các màn Admin Billing. Màn mới dùng `AdminPagination` từ `@/components/admin`.
 */

import { AdminPagination } from '@/components/admin/AdminPagination';
import type { AdminPaginationMetaDto } from '@/features/admin-billing/types/adminCommon.types';

/**
 * Hiển thị thanh phân trang từ metadata phân trang của API Admin Billing.
 *
 * @param props - Metadata phân trang, trạng thái tải và hàm đổi trang.
 * @returns `AdminPagination` tương ứng.
 */
export const AdminPaginationBar = (props: {
  meta: AdminPaginationMetaDto;
  isLoading: boolean;
  onPageChange: (nextPage: number) => void;
}) => (
  <AdminPagination
    page={props.meta.page}
    hasNext={props.meta.hasNext}
    total={props.meta.total}
    totalPages={props.meta.totalPages}
    isLoading={props.isLoading}
    onPageChange={props.onPageChange}
  />
);
