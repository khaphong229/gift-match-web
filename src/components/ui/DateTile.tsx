export type DateTileTone =
  | 'default'
  | 'accent'
  | 'pine'
  | 'gold'
  | 'rose'
  | 'orchid'
  | 'peach'
  | 'sky';
export type DateTileSize = 'sm' | 'md';

export type DateTileProps = {
  day: string;
  month: string;
  tone?: DateTileTone;
  size?: DateTileSize;
  className?: string;
};

type DateTileToneStyle = {
  frame: string;
  header: string;
};

const toneStyles: Record<DateTileTone, DateTileToneStyle> = {
  default: {
    frame: 'border-gm-outline',
    header: 'border-gm-outline bg-[#F3EFE6] text-gm-ink-secondary',
  },
  accent: {
    frame: 'border-gm-border-gold/80',
    header: 'border-gm-border-gold/60 bg-[#FDF0C4] text-gm-coin-ink',
  },
  pine: {
    frame: 'border-[#C9E6D5]',
    header: 'border-[#C9E6D5] bg-[#E3F4EA] text-[#1E6B43]',
  },
  gold: {
    frame: 'border-[#E7D6A0]',
    header: 'border-[#E7D6A0] bg-[#FDF0C4] text-[#855500]',
  },
  rose: {
    frame: 'border-[#F3CDD6]',
    header: 'border-[#F3CDD6] bg-[#FCE7EC] text-[#AD3B54]',
  },
  orchid: {
    frame: 'border-[#DDD4F6]',
    header: 'border-[#DDD4F6] bg-[#EFEAFB] text-[#5A3E9E]',
  },
  peach: {
    frame: 'border-[#F3D2C6]',
    header: 'border-[#F3D2C6] bg-[#FCEAE2] text-[#B34837]',
  },
  sky: {
    frame: 'border-[#CCE0F2]',
    header: 'border-[#CCE0F2] bg-[#E7F0FA] text-[#27547D]',
  },
};

/**
 * Khối hiển thị ngày/tháng dạng tờ lịch xé 2 tầng dịu mắt dùng trong EventCard, OccasionCard và Landing CRM.
 *
 * @param props - Ngày, nhãn tháng, kích thước và tông màu theo dịp.
 * @returns Tờ lịch 2 tầng gồm dải tháng 1 dòng pastel trên nền trắng chứa chữ số ngày đậm.
 */
export const DateTile = (props: DateTileProps) => {
  const tone = props.tone ?? 'default';
  const size = props.size ?? 'md';
  const style = toneStyles[tone];

  if (size === 'sm') {
    return (
      <div
        className={`inline-flex min-w-[68px] shrink-0 flex-col overflow-hidden rounded-[13px] border bg-white select-none ${style.frame} ${
          props.className ?? ''
        }`}
      >
        <span
          className={`block border-b px-2.5 py-1 text-center text-[11px] leading-3.5 font-extrabold tracking-wide whitespace-nowrap uppercase ${style.header}`}
        >
          {props.month}
        </span>
        <span className="flex items-center justify-center bg-white px-2.5 py-1.5 text-xl leading-6 font-extrabold text-gm-ink tabular-nums">
          {props.day}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex min-w-[76px] shrink-0 flex-col overflow-hidden rounded-gm-tile border bg-white select-none ${style.frame} ${
        props.className ?? ''
      }`}
    >
      <span
        className={`block border-b px-3 py-1.25 text-center text-[11px] leading-3.5 font-extrabold tracking-[0.04em] whitespace-nowrap uppercase ${style.header}`}
      >
        {props.month}
      </span>
      <span className="flex items-center justify-center bg-white px-3 py-2 font-serif text-[26px] leading-7 font-bold text-gm-ink tabular-nums">
        {props.day}
      </span>
    </div>
  );
};
