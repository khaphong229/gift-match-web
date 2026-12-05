/**
 * Component HomeUpcomingOccasions: Danh sách sự kiện sắp tới dạng 3 card tách biệt.
 *
 * Khớp thiết kế `HomeUpcomingOccasionsBar` trên Figma.
 */

'use client';

import Link from 'next/link';
import { ArrowRightIcon } from '@/components/icons';
import { EventCard } from '@/components/ui';

type UpcomingEventItem = {
  id: string;
  day: string;
  month: string;
  recipientName: string;
  relationship: string;
  occasionTitle: string;
  daysLeftLabel: string;
  isUrgent?: boolean;
  href: string;
};

const UPCOMING_EVENTS: readonly UpcomingEventItem[] = [
  {
    id: 'occ-1',
    day: '13',
    month: 'TH11',
    recipientName: 'Chị Lan',
    relationship: 'Chị gái',
    occasionTitle: 'Sinh nhật lần thứ 28',
    daysLeftLabel: 'Còn 3 ngày',
    isUrgent: true,
    href: '/goi-y-qua',
  },
  {
    id: 'occ-2',
    day: '25',
    month: 'TH11',
    recipientName: 'Minh',
    relationship: 'Bạn thân',
    occasionTitle: 'Kỷ niệm 2 năm tình bạn',
    daysLeftLabel: 'Còn 15 ngày',
    href: '/goi-y-qua',
  },
  {
    id: 'occ-3',
    day: '02',
    month: 'TH12',
    recipientName: 'Mẹ yêu',
    relationship: 'Mẹ',
    occasionTitle: 'Kỷ niệm gia đình',
    daysLeftLabel: 'Còn 22 ngày',
    href: '/goi-y-qua',
  },
];

/**
 * Hiển thị section Sự kiện sắp tới với 3 EventCard tách rời.
 *
 * @param props - Class tuỳ chỉnh bổ sung.
 * @returns Khối Sự kiện sắp tới chuẩn hệ thống card mới.
 */
export const HomeUpcomingOccasions = (props: { className?: string }) => (
  <section className={`flex flex-col gap-3.5 ${props.className ?? ''}`}>
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[22px] leading-7 font-bold text-gm-ink">Sự kiện sắp tới</h2>
      <Link
        href="/lich"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-gm-primary-ink hover:underline"
      >
        <span>Xem tất cả lịch</span>
        <ArrowRightIcon size={14} />
      </Link>
    </div>

    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {UPCOMING_EVENTS.map((item) => (
        <EventCard
          key={item.id}
          day={item.day}
          month={item.month}
          recipientName={item.recipientName}
          relationship={item.relationship}
          occasionTitle={item.occasionTitle}
          daysLeftLabel={item.daysLeftLabel}
          isUrgent={item.isUrgent}
          href={item.href}
        />
      ))}
    </div>
  </section>
);
