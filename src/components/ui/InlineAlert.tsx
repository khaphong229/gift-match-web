'use client';

import type { ReactNode } from 'react';
import { AppIcon, CheckIcon, CloseIcon, GigiMascot } from '@/components/icons';
import { Button } from './Button';

type AlertVariant = 'success' | 'error' | 'warning' | 'info' | 'reminder';

const alertStyles: Record<
  AlertVariant,
  { bg: string; border: string; text: string; iconColor: string }
> = {
  success: {
    bg: 'bg-[#ECFDF3]',
    border: 'border-[#BFE7CE]',
    text: 'text-[#23272D]',
    iconColor: '#15803D',
  },
  error: {
    bg: 'bg-[#FEF2F2]',
    border: 'border-[#F3C1BF]',
    text: 'text-[#C83E3B]',
    iconColor: '#C83E3B',
  },
  warning: {
    bg: 'bg-[#FDF6E2]',
    border: 'border-[#E7CF91]',
    text: 'text-[#7A5300]',
    iconColor: '#7A5300',
  },
  info: {
    bg: 'bg-[#FEF0EB]',
    border: 'border-[#F3C7BA]',
    text: 'text-[#D95D4C]',
    iconColor: '#D95D4C',
  },
  reminder: {
    bg: 'bg-white',
    border: 'border-[#ECE6DA]',
    text: 'text-[#23272D]',
    iconColor: '#EF6B5B',
  },
};

// Reusable Alert / Toast notification conforming to V1-States-Kit specification. / export const
export const InlineAlert = (props: {
  variant: AlertVariant;
  title?: string;
  message: ReactNode;
  actionLabel?: string;
  onActionClick?: () => void;
  onClose?: () => void;
  className?: string;
}) => {
  const style = alertStyles[props.variant];

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors ${
        style.bg
      } ${style.border} ${props.className ?? ''}`}
    >
      <div className="flex shrink-0 items-center justify-center">
        {props.variant === 'reminder' ? (
          <GigiMascot variant="reminder" size={48} className="shrink-0" />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/6 bg-white/90">
            {props.variant === 'success' && <CheckIcon size={18} className="text-[#15803D]" />}
            {props.variant === 'error' && (
              <AppIcon name="alert" size={18} className="text-[#C83E3B]" />
            )}
            {props.variant === 'warning' && (
              <AppIcon name="alert" size={18} className="text-[#7A5300]" />
            )}
            {props.variant === 'info' && (
              <AppIcon name="info" size={18} className="text-[#D95D4C]" />
            )}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {props.title && (
          <div className="mb-0.5 text-sm leading-tight font-bold text-[#23272D]">{props.title}</div>
        )}
        <div className="text-xs leading-relaxed font-medium text-pretty text-[#5B6068]">
          {props.message}
        </div>
      </div>

      {props.onActionClick && (
        <Button
          variant={props.variant === 'reminder' ? 'primary' : 'secondary'}
          size="sm"
          onClick={props.onActionClick}
          className="shrink-0"
        >
          {props.actionLabel ?? (props.variant === 'error' ? 'Thử lại' : 'Xem')}
        </Button>
      )}

      {props.onClose && (
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Hủy"
          className="shrink-0 cursor-pointer rounded-full p-1 text-[#7D828A] hover:text-[#23272D]"
        >
          <CloseIcon size={16} />
        </button>
      )}
    </div>
  );
};
