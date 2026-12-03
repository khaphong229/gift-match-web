'use client';

import type * as React from 'react';
import { EmptyState } from '@/components/ui';
import {
  ADMIN_TABLE_CLASS,
  ADMIN_TABLE_HEAD_ROW_CLASS,
  ADMIN_TABLE_TD_CLASS,
  ADMIN_TABLE_TH_CLASS,
  AdminTableScroll,
  AdminTableStateBox,
} from './AdminDataCard';

export type AdminTableColumn<T> = {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  /** Class thêm cho cả `th` và `td` của cột, ví dụ `min-w-[240px]`. */
  className?: string;
};

type AdminTableProps<T> = {
  columns: AdminTableColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  isLoading?: boolean;
  loadingRowCount?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onRowClick?: (row: T) => void;
};

const ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

/**
 * Bảng dữ liệu dùng chung cho các màn Admin: khai báo theo cột, có skeleton khi tải,
 * trạng thái trống và cuộn ngang khi màn hình hẹp. Đặt bên trong `AdminDataCard`.
 *
 * @param props - Danh sách cột, dữ liệu, khoá dòng và các tuỳ chọn trạng thái.
 * @returns Bảng dữ liệu hoặc trạng thái trống.
 */
export const AdminTable = <T,>(props: AdminTableProps<T>) => {
  if (!props.isLoading && props.rows.length === 0) {
    return (
      <AdminTableStateBox>
        <EmptyState
          mascotVariant="empty"
          mascotSize={90}
          title={props.emptyTitle ?? 'Chưa có dữ liệu'}
          description={props.emptyDescription}
          actionLabel={props.emptyActionLabel}
          onActionClick={props.onEmptyAction}
          className="border-none shadow-none"
        />
      </AdminTableStateBox>
    );
  }

  const loadingRowKeys = Array.from(
    { length: props.loadingRowCount ?? 5 },
    (_, index) => `loading-${index}`,
  );

  return (
    <AdminTableScroll>
      <table className={ADMIN_TABLE_CLASS} aria-busy={props.isLoading}>
        <thead>
          <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
            {props.columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`${ADMIN_TABLE_TH_CLASS} ${ALIGN_CLASSES[column.align ?? 'left']} ${column.className ?? ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {props.isLoading
            ? loadingRowKeys.map((rowKey) => (
                <tr key={rowKey} className="border-b border-gm-outline last:border-b-0">
                  {props.columns.map((column) => (
                    <td key={column.key} aria-label="Đang tải" className={ADMIN_TABLE_TD_CLASS}>
                      <div className="h-4 w-full max-w-28 animate-pulse rounded bg-gm-surface-muted" />
                    </td>
                  ))}
                </tr>
              ))
            : props.rows.map((row) => (
                <tr
                  key={props.getRowKey(row)}
                  onClick={
                    props.onRowClick
                      ? () => {
                          props.onRowClick?.(row);
                        }
                      : undefined
                  }
                  className={`border-b border-gm-outline transition-colors last:border-b-0 hover:bg-gm-canvas ${
                    props.onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {props.columns.map((column) => (
                    <td
                      key={column.key}
                      className={`${ADMIN_TABLE_TD_CLASS} ${ALIGN_CLASSES[column.align ?? 'left']} ${column.className ?? ''}`}
                    >
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
    </AdminTableScroll>
  );
};
