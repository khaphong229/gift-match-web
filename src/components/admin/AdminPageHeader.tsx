import type * as React from 'react';

/**
 * Tiêu đề trang Admin: tên trang, mô tả ngắn và cụm nút thao tác bên phải.
 *
 * @param props - Tiêu đề, mô tả và các nút thao tác.
 * @returns Khối tiêu đề trang.
 */
export const AdminPageHeader = (props: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) => (
  <div className="flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <h1 className="text-2xl font-extrabold tracking-tight text-gm-ink sm:text-3xl">
        {props.title}
      </h1>
      {props.description && <p className="mt-1 text-sm text-gm-ink-muted">{props.description}</p>}
    </div>
    {props.actions && <div className="flex flex-wrap items-center gap-2.5">{props.actions}</div>}
  </div>
);
