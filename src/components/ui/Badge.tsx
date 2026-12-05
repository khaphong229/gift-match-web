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
  score: 'bg-[#FDF3D8] text-[#23272D] border border-[#ECE6DA] font-bold',
  discount: 'bg-[#FDE8E1] text-[#D95D4C] font-bold',
  time: 'bg-[#EF6B5B] text-white font-bold',
  tag: 'bg-[#FDF3D8] text-[#23272D] border border-[#ECE6DA] font-bold',
  primary: 'bg-[#FDE8E1] text-[#D95D4C] font-semibold',
  neutral: 'bg-[#F3EFE6] text-[#7D828A] font-semibold',
  success: 'bg-[#ECFDF5] text-[#15803D] font-bold border border-[#ECE6DA]',
  warning: 'bg-[#FDF3D8] text-[#7A5300] font-bold border border-[#ECE6DA]',
  error: 'bg-[#FEF2F2] text-[#C83E3B] font-bold border border-[#ECE6DA]',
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
