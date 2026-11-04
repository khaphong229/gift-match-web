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
    bg: 'bg-[#E8F4EC]',
    border: 'border-[#DAD6CE]',
    text: 'text-[#1C1F26]',
    iconColor: '#2E6B45',
  },
  error: {
    bg: 'bg-[#FCE8E2]',
    border: 'border-[#C2321F]',
    text: 'text-[#C2321F]',
    iconColor: '#C2321F',
  },
  warning: {
    bg: 'bg-[#FBF0D9]',
    border: 'border-[#7A5300]',
    text: 'text-[#7A5300]',
    iconColor: '#7A5300',
  },
  info: {
    bg: 'bg-[#ECEEFB]',
    border: 'border-[#3B44B0]',
    text: 'text-[#3B44B0]',
    iconColor: '#3B44B0',
  },
  reminder: {
    bg: 'bg-white',
    border: 'border-[#DAD6CE]',
    text: 'text-[#1C1F26]',
    iconColor: '#0E7C6B',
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
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DAD6CE] bg-white">
            {props.variant === 'success' && <CheckIcon size={20} className="text-[#2E6B45]" />}
            {props.variant === 'error' && (
              <AppIcon name="alert" size={20} className="text-[#C2321F]" />
            )}
            {props.variant === 'warning' && (
              <AppIcon name="wifi-off" size={20} className="text-[#7A5300]" />
            )}
            {props.variant === 'info' && (
              <AppIcon name="info" size={20} className="text-[#3B44B0]" />
            )}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {props.title && (
          <div className="mb-0.5 text-sm leading-tight font-bold text-[#1C1F26]">{props.title}</div>
        )}
        <div className="text-xs leading-snug font-semibold text-[#5B6170]">{props.message}</div>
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
          className="shrink-0 cursor-pointer rounded-full p-1 text-[#5B6170] hover:text-[#1C1F26]"
        >
          <CloseIcon size={16} />
        </button>
      )}
    </div>
  );
};
