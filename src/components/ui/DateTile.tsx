export type DateTileTone = 'default' | 'accent';
export type DateTileSize = 'sm' | 'md';

export type DateTileProps = {
  day: string;
  month: string;
  tone?: DateTileTone;
  size?: DateTileSize;
  className?: string;
};

const toneClasses: Record<DateTileTone, string> = {
  default: 'border border-gm-outline bg-gm-canvas',
  accent: 'bg-gm-primary-soft',
};

/**
 * Khối hiển thị ngày/tháng dạng lịch biên tập dùng trong EventCard và OccasionCard.
 *
 * @param props - Ngày, nhãn tháng, kích thước và tông màu nhấn.
 * @returns Khối ô ngày cố định tỉ lệ theo thiết kế Figma.
 */
export const DateTile = (props: DateTileProps) => {
  const tone = props.tone ?? 'default';
  const size = props.size ?? 'md';

  if (size === 'sm') {
    return (
      <div
        className={`flex h-14 w-13 shrink-0 flex-col items-center justify-center rounded-[14px] select-none ${toneClasses[tone]} ${
          props.className ?? ''
        }`}
      >
        <span
          className={`text-[10px] leading-3.5 font-bold tracking-wider uppercase ${
            tone === 'accent' ? 'text-gm-primary-ink' : 'text-gm-ink-muted'
          }`}
        >
          {props.month}
        </span>
        <span
          className={`text-xl leading-6 font-extrabold tabular-nums ${
            tone === 'accent' ? 'text-gm-primary-ink' : 'text-gm-ink'
          }`}
        >
          {props.day}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`flex h-20 w-18 shrink-0 flex-col items-center justify-center gap-0.5 rounded-gm-tile select-none ${toneClasses[tone]} ${
        props.className ?? ''
      }`}
    >
      <span
        className={`font-serif text-[26px] leading-7 font-bold tabular-nums ${
          tone === 'accent' ? 'text-gm-primary-ink' : 'text-gm-ink'
        }`}
      >
        {props.day}
      </span>
      <span
        className={`text-[10px] leading-3.5 font-extrabold tracking-[0.04em] uppercase ${
          tone === 'accent' ? 'text-gm-primary-ink' : 'text-gm-ink-muted'
        }`}
      >
        {props.month}
      </span>
    </div>
  );
};
