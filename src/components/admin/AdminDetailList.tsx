import type * as React from 'react';

/**
 * Nhóm thông tin dạng nhãn/giá trị, dùng trong modal xem chi tiết.
 *
 * @param props - Tiêu đề nhóm và danh sách trường.
 * @returns Khối thông tin 2 cột trên desktop.
 */
export const AdminDetailList = (props: {
  title: string;
  fields: { label: string; value: React.ReactNode }[];
}) => (
  <section>
    <h3 className="mb-2 text-xs font-semibold text-gm-ink-muted">{props.title}</h3>
    <dl className="grid grid-cols-1 overflow-hidden rounded-gm-card border border-gm-outline bg-gm-surface sm:grid-cols-2">
      {props.fields.map((field) => (
        <div
          key={field.label}
          className="border-b border-gm-outline px-4 py-3 last:border-b-0 sm:odd:border-r sm:[&:nth-last-child(-n+2):nth-child(odd)]:border-b-0"
        >
          <dt className="text-xs text-gm-ink-muted">{field.label}</dt>
          <dd className="mt-0.5 min-w-0 text-sm font-semibold text-gm-ink">{field.value}</dd>
        </div>
      ))}
    </dl>
  </section>
);
