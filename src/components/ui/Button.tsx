'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { RefreshIcon } from '@/components/icons';

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0E7C6B] text-white hover:bg-[#0A5F52] border border-[#0E7C6B] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] active:scale-[0.98]',
  secondary:
    'bg-white text-[#1C1F26] hover:bg-[#F7F5F0] border border-[#DAD6CE] shadow-[0_1px_2px_rgba(28,31,38,0.06)] active:scale-[0.98]',
  accent:
    'bg-[#F2B544] text-[#1C1F26] hover:bg-[#E0A334] border border-[#DAD6CE] font-bold shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] active:scale-[0.98]',
  outline:
    'bg-transparent text-[#1C1F26] hover:bg-[#F7F5F0] border border-[#DAD6CE] active:scale-[0.98]',
  ghost:
    'bg-transparent text-[#0B6B5D] hover:text-[#1C1F26] hover:bg-[#E2F1EE]/50 border-none shadow-none',
  danger:
    'bg-[#C2321F] text-white hover:bg-[#A92A1A] border border-[#C2321F] shadow-[0_1px_2px_rgba(28,31,38,0.06)] active:scale-[0.98]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs font-semibold gap-1.5',
  md: 'h-11 px-5 text-sm font-bold gap-2',
  lg: 'h-14 px-8 text-base font-bold gap-2.5',
};

// Reusable rounded button conforming to GiftMatch design tokens and state specifications. / export const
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
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick'];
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

  const buttonClasses = `inline-flex cursor-pointer items-center justify-center rounded-full whitespace-nowrap transition-all duration-150 select-none ${
    variantClasses[variant]
  } ${sizeClasses[size]} ${props.fullWidth ? 'w-full' : ''} ${
    isDisabled
      ? 'cursor-not-allowed border-[#E2DED6] bg-[#EFECE6] text-[#5B6170] opacity-60 shadow-none active:scale-100'
      : ''
  } ${props.className ?? ''}`;

  if (props.type === 'submit') {
    return (
      <button
        type="submit"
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
