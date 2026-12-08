import type { ReactNode } from 'react';

/**
 * Tiêu đề đầu trang đồng nhất cho tất cả các màn chức năng người dùng GiftMatch.
 *
 * @param props - Tiêu đề chính, mô tả ngắn tùy chọn và cụm nút hành động bên phải.
 * @returns Thanh tiêu đề trang gọn gàng, không dùng eyebrow thừa.
 */
export const UserPageHeader = (props: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) => (
  <header className={`flex flex-wrap items-center justify-between gap-3 ${props.className ?? ''}`}>
    <div className="min-w-0">
      <h1 className="text-2xl leading-tight font-bold tracking-tight text-gm-ink sm:text-[28px] sm:leading-9">
        {props.title}
      </h1>
      {props.description && (
        <p className="mt-1 max-w-2xl text-sm font-medium text-gm-ink-muted">{props.description}</p>
      )}
    </div>

    {props.actions && <div className="flex flex-wrap items-center gap-2.5">{props.actions}</div>}
  </header>
);
