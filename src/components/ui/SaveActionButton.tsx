import { CheckIcon, GiftIcon, HeartIcon } from '@/components/icons';

type SaveActionKind = 'wishlist' | 'recipient';
type SaveActionSize = 'md' | 'icon';

const defaultLabels: Record<SaveActionKind, { idle: string; saved: string }> = {
  wishlist: { idle: 'Thêm ước muốn', saved: 'Đã có trong danh sách ước' },
  recipient: { idle: 'Lưu để tặng', saved: 'Đã lưu để tặng' },
};

const colorClasses: Record<SaveActionKind, { idle: string; saved: string }> = {
  wishlist: {
    idle: 'border-gm-outline bg-gm-surface text-gm-ink hover:border-gm-primary hover:bg-gm-primary-soft',
    saved: 'border-gm-primary bg-gm-primary-soft text-gm-primary-ink',
  },
  recipient: {
    idle: 'border-gm-outline bg-gm-surface text-gm-ink hover:border-gm-primary hover:bg-gm-primary-soft',
    saved: 'border-gm-success bg-gm-success-soft text-gm-success',
  },
};

const SaveActionIcon = (props: { kind: SaveActionKind; isSaved: boolean; size: number }) => {
  if (props.kind === 'wishlist') {
    return (
      <HeartIcon
        size={props.size}
        className={props.isSaved ? 'fill-current text-gm-primary' : ''}
        strokeWidth={2}
      />
    );
  }
  return props.isSaved ? (
    <CheckIcon size={props.size} />
  ) : (
    <GiftIcon size={props.size} className="text-gm-primary" />
  );
};

/**
 * Nút lưu quà (Figma: `SaveActionButton`). Tách hai hành động: `wishlist` là món tôi muốn được tặng,
 * `recipient` là món tôi định tặng người nhận.
 *
 * @param props - Loại hành động, trạng thái đã lưu, cỡ nút, nhãn tuỳ chỉnh và hàm bấm.
 * @returns Nút có chữ hoặc nút tròn chỉ có icon.
 */
export const SaveActionButton = (props: {
  kind: SaveActionKind;
  isSaved: boolean;
  size?: SaveActionSize;
  label?: string;
  disabled?: boolean;
  className?: string;
  onClick: () => void;
}) => {
  const size = props.size ?? 'md';
  const state = props.isSaved ? 'saved' : 'idle';
  const label = props.label ?? defaultLabels[props.kind][state];
  const sizeClasses =
    size === 'icon'
      ? 'size-9 justify-center shadow-gm-card-sm'
      : 'h-12 gap-2 px-5 text-sm font-bold';

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={props.isSaved}
      title={size === 'icon' ? label : undefined}
      disabled={props.disabled}
      onClick={props.onClick}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border whitespace-nowrap transition-colors disabled:cursor-wait disabled:opacity-60 ${colorClasses[props.kind][state]} ${sizeClasses} ${props.className ?? ''}`}
    >
      <SaveActionIcon kind={props.kind} isSaved={props.isSaved} size={size === 'icon' ? 18 : 16} />
      {size === 'md' && <span>{label}</span>}
    </button>
  );
};
