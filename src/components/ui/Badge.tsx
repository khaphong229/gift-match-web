import type { ReactNode } from 'react';

type BadgeVariant =
  | 'score'
  | 'discount'
  | 'time'
  | 'tag'
  | 'primary'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'error';

const badgeVariantClasses: Record<BadgeVariant, string> = {
  score: 'bg-gm-surface text-gm-primary-ink border border-gm-outline font-bold',
  discount: 'bg-gm-error text-white font-extrabold',
  time: 'bg-gm-primary text-white font-bold',
  tag: 'bg-gm-surface-muted text-gm-ink-secondary font-semibold',
  primary: 'bg-gm-primary-soft text-gm-primary-ink font-semibold',
  neutral: 'bg-gm-surface-muted text-gm-ink-secondary font-semibold',
  success: 'bg-gm-success-soft text-gm-success font-bold',
  warning: 'bg-gm-coin-soft text-gm-coin-ink font-bold',
  error: 'bg-gm-error-soft text-gm-error font-bold',
};

// Reusable Badge component for match score, discount, status, and tag pills. / export const
export const Badge = (props: {
  children: ReactNode;
  variant?: BadgeVariant;
  icon?: ReactNode;
  className?: string;
}) => {
  const variant = props.variant ?? 'neutral';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs leading-5 whitespace-nowrap transition-colors ${
        badgeVariantClasses[variant]
      } ${props.className ?? ''}`}
    >
      {props.icon && <span className="inline-flex shrink-0">{props.icon}</span>}
      {props.children}
    </span>
  );
};
