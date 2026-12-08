import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRightIcon } from '@/components/icons';
import { Card } from './Card';
import type { DateTileTone } from './DateTile';
import { DateTile } from './DateTile';

export type OccasionCardProps = {
  title: string;
  day: string;
  month: string;
  subtitle: string;
  meta: string;
  isUpcoming?: boolean;
  countdownLabel?: string;
  dateTileTone?: DateTileTone;
  illustration?: ReactNode;
  illustrationBgClass?: string;
  href?: string;
  onClick?: () => void;
  className?: string;
};

/**
 * Khối thân thẻ dịp lễ dạng 2 tầng có minh họa biểu tượng lễ hội ở góc phải trên.
 *
 * @param props - Thông tin dịp lễ và phần tử minh họa SVG truyền vào.
 * @returns Nội dung thẻ có minh họa lễ hội, tiêu đề đủ chiều rộng không bị cắt chữ.
 */
const IllustratedOccasionCardBody = (props: OccasionCardProps) => {
  const isUpcoming = Boolean(props.isUpcoming);

  return (
    <Card
      variant="interactive"
      padding="none"
      className={`relative flex h-full flex-col justify-between overflow-hidden px-5 py-4.5 text-left ${
        isUpcoming ? 'border-gm-border-gold/85' : ''
      } ${props.className ?? ''}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <DateTile
            day={props.day}
            month={props.month}
            size="sm"
            tone={props.dateTileTone ?? (isUpcoming ? 'accent' : 'default')}
          />

          {isUpcoming && props.countdownLabel && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-gm-primary-soft px-2.5 py-1 text-[11px] leading-4 font-bold text-gm-primary-ink">
              {props.countdownLabel}
            </span>
          )}
        </div>

        <div
          className={`flex h-13.5 w-13.5 shrink-0 items-center justify-center rounded-[16px] border border-gm-outline/80 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3 ${
            props.illustrationBgClass ?? 'bg-gm-canvas'
          }`}
        >
          {props.illustration}
        </div>
      </div>

      <div className="mt-3.5 flex flex-col gap-1">
        <h3 className="text-base leading-[22px] font-bold text-gm-ink">{props.title}</h3>
        <p className="line-clamp-2 text-xs leading-[18px] text-pretty text-gm-ink-secondary">
          {props.subtitle}
        </p>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-gm-outline/70 pt-3 text-xs leading-[18px]">
        <span
          className={
            isUpcoming ? 'font-semibold text-gm-primary-ink' : 'font-semibold text-gm-ink-muted'
          }
        >
          {props.meta}
        </span>

        {isUpcoming ? (
          <span className="inline-flex shrink-0 items-center gap-1 font-bold text-gm-primary-ink">
            <span>Khám phá</span>
            <ArrowRightIcon size={12} />
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-gm-ink-secondary transition-colors group-hover:text-gm-primary-ink">
            <span>Xem quà</span>
            <ArrowRightIcon size={12} />
          </span>
        )}
      </div>
    </Card>
  );
};

/**
 * Khối thân thẻ dịp lễ dạng ngang gọn khi không truyền minh họa lễ hội.
 *
 * @param props - Thông tin ngày lễ, mô tả ngắn nhóm quà và số lượng gợi ý.
 * @returns Nội dung thẻ dịp lễ dạng ngang tương thích ngược.
 */
const CompactOccasionCardBody = (props: OccasionCardProps) => {
  const isUpcoming = Boolean(props.isUpcoming);

  return (
    <Card
      variant="interactive"
      padding="md"
      className={`flex h-full items-center gap-4.5 px-5.5 py-5 text-left ${props.className ?? ''}`}
    >
      <DateTile
        day={props.day}
        month={props.month}
        size="md"
        tone={props.dateTileTone ?? (isUpcoming ? 'accent' : 'default')}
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
};

/**
 * Thẻ dịp lễ phong cách lịch biên tập (Figma: `OccasionTile`), hỗ trợ thêm biểu tượng minh họa lễ hội.
 *
 * @param props - Thông tin ngày lễ, minh họa biểu tượng, mô tả ngắn nhóm quà, số lượng gợi ý và liên kết đích.
 * @returns Thẻ dịp lễ đồng nhất bảng màu kem ấm.
 */
export const OccasionCard = (props: OccasionCardProps) => {
  const inner = props.illustration ? (
    <IllustratedOccasionCardBody {...props} />
  ) : (
    <CompactOccasionCardBody {...props} />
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
