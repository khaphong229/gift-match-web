import type { ReactNode } from 'react';

export type CardVariant = 'default' | 'elevated' | 'muted' | 'interactive' | 'embedded';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardRadius = 'md' | 'lg';

export type CardProps = {
  children: ReactNode;
  variant?: CardVariant;
  padding?: CardPadding;
  radius?: CardRadius;
  as?: 'div' | 'section' | 'article';
  className?: string;
};

const variantClasses: Record<CardVariant, string> = {
  default: 'border border-gm-outline bg-gm-surface shadow-gm-card-sm',
  elevated: 'border border-gm-outline bg-gm-surface shadow-gm-card-hover',
  muted: 'border border-gm-outline bg-gm-surface-muted',
  interactive:
    'border border-gm-outline bg-gm-surface shadow-gm-card-sm transition-shadow hover:shadow-gm-card-hover',
  embedded: 'border-0 bg-transparent shadow-none',
};

const paddingClasses: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6 sm:p-7',
};

const radiusClasses: Record<CardRadius, string> = {
  md: 'rounded-gm-card',
  lg: 'rounded-gm-card-lg',
};

/**
 * Thẻ bề mặt chuẩn hệ thống GiftMatch (khớp Figma `Card` primitives).
 *
 * @param props - Biến thể bề mặt, khoảng đệm, bo góc và nội dung bên trong.
 * @returns Phần tử khung thẻ thống nhất token `gm-*`.
 */
export const Card = (props: CardProps) => {
  const variant = props.variant ?? 'default';
  const padding = props.padding ?? 'md';
  const radius = props.radius ?? 'md';
  const Tag = props.as ?? 'div';

  const classes = `${radiusClasses[radius]} ${variantClasses[variant]} ${paddingClasses[padding]} ${
    props.className ?? ''
  }`;

  return <Tag className={classes}>{props.children}</Tag>;
};
