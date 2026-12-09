'use client';

import Link from 'next/link';
import { GigiCoinIcon } from '@/components/icons';

const sizeClassesMap: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5',
  md: 'h-10.5 px-3.5 py-0 text-sm gap-2',
  lg: 'h-12 px-4 text-lg gap-2.5',
};

const iconSizeMap: Record<'sm' | 'md' | 'lg', number> = {
  sm: 18,
  md: 22,
  lg: 28,
};

// Reusable Coin Balance Badge displayed in headers, cards, and reward sections.
export const CoinBadge = (props: {
  amount: number | string;
  href?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showPlus?: boolean;
  onClick?: () => void;
  'aria-label'?: string;
}) => {
  const size = props.size ?? 'md';
  const sizeClasses = sizeClassesMap[size];
  const iconSize = iconSizeMap[size];

  const content = (
    <>
      <GigiCoinIcon size={iconSize} className="shrink-0" />
      <span className="leading-none font-bold whitespace-nowrap text-[#23272D] tabular-nums">
        {props.showPlus ? '+' : ''}
        {typeof props.amount === 'number' ? props.amount.toLocaleString('vi-VN') : props.amount}
      </span>
    </>
  );

  const hasHiddenClass = /\bhidden\b/u.test(props.className ?? '');
  const displayClass = hasHiddenClass ? '' : 'inline-flex';
  const baseClasses = `${displayClass} shrink-0 items-center whitespace-nowrap rounded-full bg-[#FDF3D8] hover:bg-[#F3EFE6] transition-colors border border-[#ECE6DA] select-none cursor-pointer text-[#23272D] ${sizeClasses} ${
    props.className ?? ''
  }`;

  if (props.href) {
    return (
      <Link
        href={props.href}
        className={baseClasses}
        aria-label={props['aria-label'] ?? 'Gift Coin'}
        onClick={props.onClick}
      >
        {content}
      </Link>
    );
  }

  if (props.onClick) {
    return (
      <button
        type="button"
        onClick={props.onClick}
        className={baseClasses}
        aria-label={props['aria-label'] ?? 'Gift Coin'}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={baseClasses} aria-label={props['aria-label'] ?? 'Gift Coin'}>
      {content}
    </div>
  );
};
