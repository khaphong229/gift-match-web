import Link from 'next/link';
import { ArrowRightIcon } from '@/components/icons';
import { Card } from './Card';
import { DateTile } from './DateTile';

export type OccasionCardProps = {
  title: string;
  day: string;
  month: string;
  subtitle: string;
  meta: string;
  isUpcoming?: boolean;
  countdownLabel?: string;
  href?: string;
  onClick?: () => void;
  className?: string;
};

/**
 * Thẻ dịp lễ phong cách lịch biên tập (Figma: `OccasionTile`).
 *
 * @param props - Thông tin ngày lễ, mô tả ngắn nhóm quà, số lượng gợi ý và liên kết đích.
 * @returns Thẻ dịp lễ đồng nhất bảng màu kem ấm.
 */
export const OccasionCard = (props: OccasionCardProps) => {
  const isUpcoming = Boolean(props.isUpcoming);

  const inner = (
    <Card
      variant="interactive"
      padding="md"
      className={`flex h-full items-center gap-4.5 px-5.5 py-5 text-left ${props.className ?? ''}`}
    >
      <DateTile
        day={props.day}
        month={props.month}
        size="md"
        tone={isUpcoming ? 'accent' : 'default'}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-base leading-[22px] font-bold text-gm-ink">{props.title}</h3>

          {isUpcoming && props.countdownLabel ? (
            <span className="inline-flex shrink-0 items-center rounded-full bg-gm-primary-soft px-2.5 py-1 text-[11px] leading-4 font-bold text-gm-primary-ink">
              {props.countdownLabel}
            </span>
          ) : (
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gm-outline bg-gm-canvas text-gm-ink-secondary transition-colors group-hover:bg-gm-primary-soft group-hover:text-gm-primary-ink">
              <ArrowRightIcon size={14} />
            </span>
          )}
        </div>

        <p className="line-clamp-1 text-xs leading-[18px] text-gm-ink-secondary">
          {props.subtitle}
        </p>

        <div className="flex items-center justify-between gap-2 text-xs leading-[18px]">
          <span
            className={
              isUpcoming ? 'font-semibold text-gm-primary-ink' : 'font-semibold text-gm-ink-muted'
            }
          >
            {props.meta}
          </span>
          {isUpcoming && (
            <span className="inline-flex shrink-0 items-center gap-1 font-bold text-gm-primary-ink">
              <span>Khám phá</span>
              <ArrowRightIcon size={12} />
            </span>
          )}
        </div>
      </div>
    </Card>
  );

  if (props.href) {
    return (
      <Link href={props.href} className="group block h-full focus:outline-hidden">
        {inner}
      </Link>
    );
  }

  if (props.onClick) {
    return (
      <button
        type="button"
        onClick={props.onClick}
        className="group block h-full w-full cursor-pointer text-left focus:outline-hidden"
      >
        {inner}
      </button>
    );
  }

  return <div className="group h-full">{inner}</div>;
};
