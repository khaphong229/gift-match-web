'use client';

import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { RefreshIcon } from '@/components/icons';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'amber'
  | 'dark'
  | 'outline'
  | 'ghost'
  | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#EF6B5B] text-white hover:bg-[#D95D4C] border border-[#EF6B5B] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] active:scale-[0.98]',
  secondary:
    'bg-white text-[#23272D] hover:bg-[#FCF9F2] border border-[#ECE6DA] shadow-[0_1px_2px_rgba(28,31,38,0.06)] active:scale-[0.98]',
  accent:
    'bg-[#FDE8E1] text-[#D95D4C] hover:bg-[#FAD6CB] border border-[#ECE6DA] font-bold shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] active:scale-[0.98]',
  amber:
    'bg-gm-coin text-gm-ink hover:brightness-95 border border-gm-coin shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] active:scale-[0.98]',
  dark: 'bg-gm-ink text-white hover:bg-gm-ink-secondary border border-gm-ink shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] active:scale-[0.98]',
  outline:
    'bg-transparent text-[#23272D] hover:bg-[#FCF9F2] border border-[#ECE6DA] active:scale-[0.98]',
  ghost:
    'bg-transparent text-[#D95D4C] hover:text-[#23272D] hover:bg-[#FDE8E1]/50 border-none shadow-none',
  danger:
    'bg-[#C83E3B] text-white hover:bg-[#B03230] border border-[#C83E3B] shadow-[0_1px_2px_rgba(28,31,38,0.06)] active:scale-[0.98]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs font-semibold gap-1.5',
  md: 'h-11 px-5 text-sm font-bold gap-2',
  lg: 'h-14 px-8 text-base font-bold gap-2.5',
};

/**
 * Nút bo tròn theo token GiftMatch. Có `href` thì hiển thị dạng link điều hướng.
 *
 * @param props - Nội dung, biến thể, kích thước, trạng thái và hành động của nút.
 * @returns Nút hoặc link mang style nút.
 */
export const Button = (props: {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  className?: string;
  disabled?: boolean;
  form?: string;
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick'];
  href?: string;
  'aria-label'?: string;
}) => {
  const variant = props.variant ?? 'secondary';
  const size = props.size ?? 'md';
  const isDisabled = Boolean(props.disabled) || Boolean(props.isLoading);

  const content = props.isLoading ? (
    <>
      <span className="inline-flex animate-spin">
        <RefreshIcon size={16} />
      </span>
      <span>{props.loadingText ?? props.children}</span>
    </>
  ) : (
    <>
      {props.leftIcon && <span className="inline-flex shrink-0">{props.leftIcon}</span>}
      <span>{props.children}</span>
      {props.rightIcon && <span className="inline-flex shrink-0">{props.rightIcon}</span>}
    </>
  );

  // Khóa (không phải đang tải) thì thay hẳn màu biến thể để không bị chồng màu
  const colorClasses =
    props.disabled && !props.isLoading
      ? 'cursor-not-allowed border border-gm-outline bg-gm-disabled text-gm-disabled-ink shadow-none active:scale-100'
      : variantClasses[variant];

  const buttonClasses = `inline-flex cursor-pointer items-center justify-center rounded-full whitespace-nowrap transition-all duration-150 select-none ${colorClasses} ${
    sizeClasses[size]
  } ${props.fullWidth ? 'w-full' : ''} ${props.isLoading ? 'cursor-wait' : ''} ${props.className ?? ''}`;

  if (props.href && !isDisabled) {
    return (
      <Link href={props.href} aria-label={props['aria-label']} className={buttonClasses}>
        {content}
      </Link>
    );
  }

  if (props.type === 'submit') {
    return (
      <button
        type="submit"
        form={props.form}
        disabled={isDisabled}
        onClick={props.onClick}
        aria-label={props['aria-label']}
        className={buttonClasses}
      >
        {content}
      </button>
    );
  }

  if (props.type === 'reset') {
    return (
      <button
        type="reset"
        disabled={isDisabled}
        onClick={props.onClick}
        aria-label={props['aria-label']}
        className={buttonClasses}
      >
        {content}
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={props.onClick}
      aria-label={props['aria-label']}
      className={buttonClasses}
    >
      {content}
    </button>
  );
};
