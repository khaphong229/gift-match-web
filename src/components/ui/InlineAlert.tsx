'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { AppIcon, CheckIcon, CloseIcon, GigiMascot } from '@/components/icons';
import { Button } from './Button';

type AlertVariant = 'success' | 'error' | 'warning' | 'info' | 'reminder';

const alertStyles: Record<
  AlertVariant,
  { bg: string; border: string; text: string; iconColor: string }
> = {
  success: {
    bg: 'bg-[#ECFDF5]',
    border: 'border-[#ECE6DA]',
    text: 'text-[#23272D]',
    iconColor: '#15803D',
  },
  error: {
    bg: 'bg-[#FEF2F2]',
    border: 'border-[#C83E3B]',
    text: 'text-[#C83E3B]',
    iconColor: '#C83E3B',
  },
  warning: {
    bg: 'bg-[#FDF3D8]',
    border: 'border-[#7A5300]',
    text: 'text-[#7A5300]',
    iconColor: '#7A5300',
  },
  info: {
    bg: 'bg-[#FDE8E1]',
    border: 'border-[#D95D4C]',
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
  const t = useTranslations('CommonUI');
  const style = alertStyles[props.variant];

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border p-3.5 px-4 shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all ${
        style.bg
      } ${style.border} ${props.className ?? ''}`}
    >
      <div className="flex shrink-0 items-center justify-center">
        {props.variant === 'reminder' ? (
          <GigiMascot variant="reminder" size={48} className="shrink-0" />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#ECE6DA] bg-white">
            {props.variant === 'success' && <CheckIcon size={20} className="text-[#15803D]" />}
            {props.variant === 'error' && (
              <AppIcon name="alert" size={20} className="text-[#C83E3B]" />
            )}
            {props.variant === 'warning' && (
              <AppIcon name="wifi-off" size={20} className="text-[#7A5300]" />
            )}
            {props.variant === 'info' && (
              <AppIcon name="info" size={20} className="text-[#D95D4C]" />
            )}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {props.title && (
          <div className="mb-0.5 text-sm leading-tight font-bold text-[#23272D]">{props.title}</div>
        )}
        <div className="text-xs leading-snug font-semibold text-[#7D828A]">{props.message}</div>
      </div>

      {props.onActionClick && (
        <Button
          variant={props.variant === 'reminder' ? 'primary' : 'secondary'}
          size="sm"
          onClick={props.onActionClick}
          className="shrink-0"
        >
          {props.actionLabel ?? (props.variant === 'error' ? t('retry') : t('view'))}
        </Button>
      )}

      {props.onClose && (
        <button
          type="button"
          onClick={props.onClose}
          aria-label={t('cancel')}
          className="shrink-0 cursor-pointer rounded-full p-1 text-[#7D828A] hover:text-[#23272D]"
        >
          <CloseIcon size={16} />
        </button>
      )}
    </div>
  );
};
