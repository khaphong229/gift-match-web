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
  score: 'bg-[#CFE8D8] text-[#1C1F26] border border-[#DAD6CE] font-bold',
  discount: 'bg-[#E2F1EE] text-[#0B6B5D] font-bold',
  time: 'bg-[#D9573D] text-white font-bold',
  tag: 'bg-[#8FD3C7] text-[#1C1F26] border border-[#DAD6CE] font-bold',
  primary: 'bg-[#E2F1EE] text-[#0A5F52] font-semibold',
  neutral: 'bg-[#EFECE6] text-[#5B6170] font-semibold',
  success: 'bg-[#E8F4EC] text-[#2E6B45] font-bold border border-[#DAD6CE]',
  warning: 'bg-[#FBF0D9] text-[#7A5300] font-bold border border-[#DAD6CE]',
  error: 'bg-[#FCE8E2] text-[#C2321F] font-bold border border-[#DAD6CE]',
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
