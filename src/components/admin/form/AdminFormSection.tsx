import type * as React from 'react';

/**
 * Nhóm trường nhập có tiêu đề, bố cục 2 cột trên desktop.
 *
 * @param props - Tiêu đề, mô tả và các trường con.
 * @returns Khối nhóm trường.
 */
export const AdminFormSection = (props: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-2xl border border-gm-outline bg-white p-4 sm:p-5">
    <h3 className="text-sm font-bold text-gm-ink">{props.title}</h3>
    {props.description && <p className="mt-0.5 text-xs text-gm-ink-muted">{props.description}</p>}
    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">{props.children}</div>
  </section>
);
