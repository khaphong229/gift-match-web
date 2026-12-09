'use client';

import type { ButtonHTMLAttributes } from 'react';
import { useState } from 'react';
import type { AppIconName } from '@/components/icons';
import { AppIcon } from '@/components/icons';

type IconButtonVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
type IconButtonSize = 'sm' | 'md';

type TooltipPosition = {
  top: number;
  left?: number;
  right?: number;
  align: 'center' | 'left' | 'right';
  placement: 'top' | 'bottom';
};

const TOOLTIP_EDGE_MARGIN_PX = 96;
const TOOLTIP_TOP_CLEARANCE_PX = 44;
const TOOLTIP_OFFSET_PX = 8;

const variantClasses: Record<IconButtonVariant, string> = {
  neutral:
    'border-[#ECE6DA] bg-white text-[#7D828A] hover:border-[#EF6B5B]/40 hover:bg-[#FCF9F2] hover:text-[#23272D]',
  primary:
    'border-[#ECE6DA] bg-white text-[#EF6B5B] hover:border-[#EF6B5B]/45 hover:bg-[#FDE8E1] hover:text-[#D95D4C]',
  success:
    'border-[#ECE6DA] bg-[#ECFDF5] text-[#15803D] hover:border-[#15803D]/50 hover:bg-[#ECFDF5] hover:text-[#15803D]',
  warning:
    'border-[#ECE6DA] bg-[#FDF3D8] text-[#7A5300] hover:border-[#D97706]/50 hover:bg-[#FDF3D8] hover:text-[#7A5300]',
  danger:
    'border-[#ECE6DA] bg-[#FEF2F2] text-[#C83E3B] hover:border-[#C83E3B]/50 hover:bg-[#FEF2F2] hover:text-[#C83E3B]',
};

const sizeClasses: Record<IconButtonSize, { button: string; icon: number }> = {
  sm: { button: 'h-9 w-9 rounded-lg sm:h-7 sm:w-7', icon: 14 },
  md: { button: 'h-9 w-9 rounded-xl sm:h-8 sm:w-8', icon: 15 },
};

/**
 * Computes a viewport-safe fixed position for the floating tooltip so table scroll containers never clip it.
 *
 * @param rect - Trigger element bounding client rect.
 * @returns Fixed anchor coordinates and placement direction.
 */
const isTouchOnlyDevice = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(hover: none)').matches;

const computeTooltipPosition = (rect: DOMRect): TooltipPosition => {
  const viewportWidth = typeof window === 'undefined' ? 1024 : window.innerWidth;
  const placement: 'top' | 'bottom' = rect.top < TOOLTIP_TOP_CLEARANCE_PX ? 'bottom' : 'top';
  const top = placement === 'top' ? rect.top - TOOLTIP_OFFSET_PX : rect.bottom + TOOLTIP_OFFSET_PX;

  if (viewportWidth - rect.right < TOOLTIP_EDGE_MARGIN_PX) {
    return {
      top,
      right: Math.max(8, viewportWidth - rect.right),
      align: 'right',
      placement,
    };
  }

  if (rect.left < TOOLTIP_EDGE_MARGIN_PX) {
    return {
      top,
      left: Math.max(8, rect.left),
      align: 'left',
      placement,
    };
  }

  return {
    top,
    left: rect.left + rect.width / 2,
    align: 'center',
    placement,
  };
};

/**
 * Resolves transform classes for the floating tooltip based on horizontal alignment and vertical placement.
 *
 * @param position - Computed tooltip placement state.
 * @returns Tailwind transform utility string.
 */
const resolveTooltipTransformClass = (position: TooltipPosition): string => {
  const yTransform = position.placement === 'top' ? '-translate-y-full' : '';
  const xTransform = position.align === 'center' ? '-translate-x-1/2' : '';
  return `${xTransform} ${yTransform}`.trim();
};

/**
 * Renders the floating fixed-position tooltip above or below the hovered/focused icon button.
 *
 * @param props - Tooltip label and computed viewport coordinates.
 * @returns Floating tooltip element or `null`.
 */
const FloatingTooltip = (props: { label: string; position: TooltipPosition | null }) => {
  if (!props.position) {
    return null;
  }

  const transformClass = resolveTooltipTransformClass(props.position);

  return (
    <span
      role="tooltip"
      style={{
        position: 'fixed',
        pointerEvents: 'none',
        top: props.position.top,
        left: props.position.left,
        right: props.position.right,
      }}
      className={`pointer-events-none fixed z-[9999] rounded-lg bg-[#23272D] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white shadow-[0_6px_18px_rgba(28,31,38,0.22)] ${transformClass}`}
    >
      {props.label}
    </span>
  );
};

/**
 * Renders a synchronized icon-only action button (or link when `href` is set) with accessible `aria-label`
 * and an unclipped hover/focus tooltip.
 *
 * @param props - Icon name, localized label, visual variant, size, click handler or link `href`, and disabled flag.
 * @returns Styled icon-only action control with floating tooltip.
 */
export const IconButton = (props: {
  icon: AppIconName;
  label: string;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  disabled?: boolean;
  className?: string;
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick'];
  href?: string;
  target?: '_blank' | '_self';
}) => {
  const [tooltipPosition, setTooltipPosition] = useState<TooltipPosition | null>(null);

  const variant = props.variant ?? 'neutral';
  const size = props.size ?? 'md';
  const sizeSpec = sizeClasses[size];
  const isDisabled = Boolean(props.disabled);

  const controlClasses = `inline-flex shrink-0 cursor-pointer items-center justify-center border transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF6B5B]/40 focus-visible:ring-offset-1 active:scale-95 ${
    sizeSpec.button
  } ${variantClasses[variant]} ${
    isDisabled ? 'pointer-events-none cursor-not-allowed opacity-45 active:scale-100' : ''
  } ${props.className ?? ''}`;

  const showTooltip = (element: HTMLElement) => {
    if (isDisabled || isTouchOnlyDevice()) {
      return;
    }
    setTooltipPosition(computeTooltipPosition(element.getBoundingClientRect()));
  };

  const hideTooltip = () => {
    setTooltipPosition(null);
  };

  if (props.href) {
    return (
      <>
        <a
          href={props.href}
          target={props.target}
          rel={props.target === '_blank' ? 'noopener noreferrer' : undefined}
          aria-label={props.label}
          className={controlClasses}
          onClick={hideTooltip}
          onMouseEnter={(event) => {
            showTooltip(event.currentTarget);
          }}
          onMouseLeave={hideTooltip}
          onFocus={(event) => {
            showTooltip(event.currentTarget);
          }}
          onBlur={hideTooltip}
        >
          <AppIcon name={props.icon} size={sizeSpec.icon} />
        </a>
        <FloatingTooltip label={props.label} position={tooltipPosition} />
      </>
    );
  }

  return (
    <>
      <button
        type={props.type === 'submit' ? 'submit' : 'button'}
        disabled={isDisabled}
        aria-label={props.label}
        onClick={(event) => {
          hideTooltip();
          props.onClick?.(event);
        }}
        className={controlClasses}
        onMouseEnter={(event) => {
          showTooltip(event.currentTarget);
        }}
        onMouseLeave={hideTooltip}
        onFocus={(event) => {
          showTooltip(event.currentTarget);
        }}
        onBlur={hideTooltip}
      >
        <AppIcon name={props.icon} size={sizeSpec.icon} />
      </button>
      <FloatingTooltip label={props.label} position={tooltipPosition} />
    </>
  );
};
