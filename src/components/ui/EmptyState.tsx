'use client';

import type { ReactNode } from 'react';
import { GigiMascot } from '@/components/icons';
import type { GigiVariant } from '@/components/icons';
import { Button } from './Button';

// Reusable Empty State component with GiGi mascot illustration and primary action. / export const
export const EmptyState = (props: {
  title: string;
  description?: string;
  actionLabel?: string;
  onActionClick?: () => void;
  mascotVariant?: GigiVariant;
  mascotSize?: number;
  extraContent?: ReactNode;
  className?: string;
}) => {
  const variant = props.mascotVariant ?? 'empty';
  const size = props.mascotSize ?? 160;

  return (
    <div
      className={`flex flex-col items-center rounded-[28px] border border-[#ECE6DA] bg-white p-8 text-center shadow-[0_4px_20px_rgba(28,31,38,0.04)] sm:p-12 ${
        props.className ?? ''
      }`}
    >
      <div className="mb-5 transition-transform hover:scale-105">
        <GigiMascot variant={variant} size={size} />
      </div>

      <h3 className="mb-2 font-sans text-xl font-bold tracking-tight text-[#23272D] sm:text-2xl">
        {props.title}
      </h3>

      {props.description && (
        <p className="mb-6 max-w-md text-sm leading-relaxed font-medium text-[#7D828A] sm:text-base">
          {props.description}
        </p>
      )}

      {props.extraContent && <div className="mb-6 w-full max-w-md">{props.extraContent}</div>}

      {props.actionLabel && props.onActionClick && (
        <Button variant="primary" size="md" onClick={props.onActionClick}>
          {props.actionLabel}
        </Button>
      )}
    </div>
  );
};
