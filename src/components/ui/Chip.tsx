import type * as React from 'react';

export type ChipTone =
  | 'default'
  | 'neutral'
  | 'amber'
  | 'coral'
  | 'navy'
  | 'muted'
  | 'filter'
  | 'primary';

const toneClasses: Record<ChipTone, string> = {
  default: 'border-[#C9C5BD] bg-white text-gm-ink',
  neutral: 'border-transparent bg-gm-surface-muted text-gm-ink-secondary',
  amber: 'border-transparent bg-[#FBE9C2] text-gm-coin-ink',
  coral: 'border-transparent bg-[#FBE4E2] text-gm-error',
  navy: 'border-transparent bg-gm-ink text-gm-coin',
  muted: 'border-transparent bg-[#EFECE6] text-gm-ink-muted',
  filter: 'border-gm-outline bg-white text-gm-ink-secondary font-semibold',
  primary: 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink font-bold',
};

const SELECTED_CLASSES = 'border-gm-ink bg-gm-ink text-white';

/**
 * Viên nhãn bo tròn (Figma: `Chip`). Có `onClick` thì thành nút bật/tắt dùng cho bộ lọc, không có thì là nhãn tĩnh.
 *
 * @param props - Nội dung, tông màu, trạng thái chọn (kèm tông khi chọn nếu khác nền tối mặc định), icon và hàm bấm.
 * @returns Chip dạng nút hoặc nhãn.
 */
export const Chip = (props: {
  children: React.ReactNode;
  tone?: ChipTone;
  isSelected?: boolean;
  selectedTone?: ChipTone;
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) => {
  const selectedClasses = props.selectedTone ? toneClasses[props.selectedTone] : SELECTED_CLASSES;
  const colorClasses = props.isSelected ? selectedClasses : toneClasses[props.tone ?? 'default'];
  const classes = `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.25 text-[13px] leading-5 font-medium whitespace-nowrap transition-colors ${colorClasses} ${props.className ?? ''}`;
  const content = (
    <>
      {props.icon && <span className="inline-flex shrink-0">{props.icon}</span>}
      {props.children}
    </>
  );

  if (!props.onClick) {
    return <span className={classes}>{content}</span>;
  }

  const idleHoverClass =
    props.tone === 'filter'
      ? 'hover:border-gm-primary/50 hover:bg-gm-canvas'
      : 'hover:border-gm-ink-muted';

  return (
    <button
      type="button"
      aria-pressed={props.isSelected}
      onClick={props.onClick}
      className={`cursor-pointer active:scale-[0.98] ${props.isSelected ? '' : idleHoverClass} ${classes}`}
    >
      {content}
    </button>
  );
};
