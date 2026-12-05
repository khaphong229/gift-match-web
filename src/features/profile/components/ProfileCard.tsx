import type * as React from 'react';

/** Class khung thẻ trắng bo góc dùng trên các trang hồ sơ. */
export const PROFILE_CARD_CLASS =
  'rounded-[26px] bg-white p-5 shadow-[0_8px_24px_rgba(28,31,38,0.06)] sm:p-6';

/**
 * Thẻ nội dung có tiêu đề và vùng thao tác bên phải.
 *
 * @param props - Tiêu đề, thao tác tuỳ chọn và nội dung thẻ.
 * @returns Thẻ hồ sơ.
 */
export const ProfileCard = (props: {
  title: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <section className={`flex flex-col gap-3 ${PROFILE_CARD_CLASS} ${props.className ?? ''}`}>
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-xl font-bold tracking-tight text-gm-ink">{props.title}</h2>
      {props.action}
    </div>
    {props.children}
  </section>
);

/**
 * Một dòng nhãn và giá trị trong thẻ hồ sơ.
 *
 * @param props - Nhãn, giá trị và phần phụ bên phải.
 * @returns Dòng thông tin có đường kẻ phân cách.
 */
export const ProfileInfoRow = (props: {
  label: string;
  value: React.ReactNode;
  trailing?: React.ReactNode;
}) => (
  <div className="flex items-center gap-3 border-b border-[#EFECE6] py-3 last:border-b-0">
    <div className="min-w-0 flex-1">
      <div className="text-[13px] text-gm-ink-muted">{props.label}</div>
      <div className="truncate text-[15px] font-semibold text-gm-ink">{props.value}</div>
    </div>
    {props.trailing}
  </div>
);
