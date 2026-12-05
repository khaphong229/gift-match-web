import Link from 'next/link';
import { ArrowRightIcon } from '@/components/icons';
import { Card } from './Card';
import { DateTile } from './DateTile';

export type EventCardProps = {
  day: string;
  month: string;
  recipientName: string;
  relationship?: string;
  occasionTitle: string;
  daysLeftLabel: string;
  isUrgent?: boolean;
  href: string;
  ctaLabel?: string;
  className?: string;
};

/**
 * Thẻ nhắc sự kiện sắp tới độc lập (Figma: `HomeUpcomingOccasionsBar` card).
 *
 * @param props - Ngày sự kiện, người nhận, số ngày còn lại và liên kết tìm quà.
 * @returns Thẻ sự kiện với ô lịch nhỏ và nút dẫn tới trang gợi ý quà.
 */
export const EventCard = (props: EventCardProps) => (
  <Card
    variant="interactive"
    padding="none"
    className={`flex items-center gap-4 px-5 py-4.5 ${props.className ?? ''}`}
  >
    <DateTile day={props.day} month={props.month} size="sm" tone="default" />

    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-1.5">
          <span className="truncate text-[15px] leading-5 font-bold text-gm-ink">
            {props.recipientName}
          </span>
          {props.relationship && (
            <span className="shrink-0 text-xs font-medium text-gm-ink-muted">
              · {props.relationship}
            </span>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] leading-4 font-bold ${
            props.isUrgent
              ? 'bg-gm-primary-soft text-gm-primary-ink'
              : 'bg-gm-surface-muted text-gm-ink-secondary'
          }`}
        >
          {props.daysLeftLabel}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs leading-[18px] text-gm-ink-secondary">
          {props.occasionTitle}
        </span>

        <Link
          href={props.href}
          className="inline-flex shrink-0 items-center gap-1 text-xs leading-[18px] font-bold text-gm-primary-ink hover:underline"
        >
          <span>{props.ctaLabel ?? 'Tìm quà'}</span>
          <ArrowRightIcon size={12} />
        </Link>
      </div>
    </div>
  </Card>
);
