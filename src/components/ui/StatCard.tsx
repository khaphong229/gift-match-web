import type { ReactNode } from 'react';
import { Card } from './Card';

export type StatCardProps = {
  label: string;
  value: string | number;
  icon?: ReactNode;
  delta?: string;
  deltaTone?: 'neutral' | 'brand' | 'success';
  className?: string;
};

const deltaToneClasses: Record<NonNullable<StatCardProps['deltaTone']>, string> = {
  neutral: 'bg-gm-surface-muted text-gm-ink-secondary',
  brand: 'bg-gm-primary-soft text-gm-primary-ink',
  success: 'bg-gm-success-soft text-gm-success',
};

/**
 * Thẻ chỉ số thống kê chuẩn hệ thống GiftMatch (Figma: `StatCard`).
 *
 * @param props - Nhãn chỉ số, giá trị, icon tuỳ chọn và pill biến động.
 * @returns Thẻ thống kê nhất quán cho Dashboard và Admin.
 */
export const StatCard = (props: StatCardProps) => {
  const deltaTone = props.deltaTone ?? 'neutral';

  return (
    <Card variant="default" padding="md" className={`flex flex-col gap-3 ${props.className ?? ''}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs leading-4 font-semibold text-gm-ink-muted">{props.label}</span>
        {props.icon && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
            {props.icon}
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-2xl leading-8 font-extrabold text-gm-ink tabular-nums">
          {props.value}
        </span>
        {props.delta && (
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] leading-4 font-bold ${deltaToneClasses[deltaTone]}`}
          >
            {props.delta}
          </span>
        )}
      </div>
    </Card>
  );
};
