import type * as React from 'react';

type AdminStatTone = 'neutral' | 'primary' | 'success' | 'warning' | 'info';

const TONE_CLASSES: Record<AdminStatTone, { card: string; value: string }> = {
  neutral: { card: 'bg-white', value: 'text-gm-ink' },
  primary: { card: 'bg-gm-primary-soft', value: 'text-gm-primary-ink' },
  success: { card: 'bg-[#ECFDF5]', value: 'text-gm-success' },
  warning: { card: 'bg-gm-coin-soft', value: 'text-gm-coin-ink' },
  info: { card: 'bg-[#ECEEFB]', value: 'text-[#3B44B0]' },
};

/**
 * Lưới thẻ chỉ số (KPI): 1 cột trên mobile, 2 cột trên tablet, 4 cột trên desktop.
 *
 * @param props - Các `AdminStatCard`.
 * @returns Lưới thẻ chỉ số.
 */
export const AdminStatGrid = (props: { children: React.ReactNode; columns?: 3 | 4 }) => (
  <div
    className={`grid grid-cols-1 gap-3.5 sm:grid-cols-2 ${
      props.columns === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
    }`}
  >
    {props.children}
  </div>
);

/**
 * Thẻ chỉ số: nhãn, giá trị, ghi chú phụ và tông màu.
 *
 * @param props - Nhãn, giá trị, ghi chú, tông màu và trạng thái tải.
 * @returns Thẻ chỉ số.
 */
export const AdminStatCard = (props: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: AdminStatTone;
  isLoading?: boolean;
}) => {
  const tone = TONE_CLASSES[props.tone ?? 'neutral'];

  return (
    <div className={`rounded-2xl px-4.5 py-4 ${tone.card}`}>
      <div className="text-[13px] font-medium text-gm-ink-secondary">{props.label}</div>
      <div className={`mt-1 text-[26px] leading-tight font-bold ${tone.value}`}>
        {props.isLoading ? (
          <span className="inline-block h-7 w-16 animate-pulse rounded-lg bg-black/5" />
        ) : (
          props.value
        )}
      </div>
      {props.hint && <div className="mt-1 text-xs text-gm-ink-muted">{props.hint}</div>}
    </div>
  );
};
