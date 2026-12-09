/**
 * Component HomeUpcomingOccasions: Danh sách sự kiện sắp tới dạng 3 card tách biệt,
 * kết nối trực tiếp tới SVC-4 (`GET /api/v1/events/upcoming`).
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';
import { EventCard } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { calendarApi } from '@/features/calendar/services/calendarApi';
import type { ReminderEvent } from '@/features/calendar/types';

type UpcomingEventCardModel = {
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

const computeDaysLeft = (nextOccurrenceSolar: string, precomputed?: number): number => {
  if (typeof precomputed === 'number' && Number.isFinite(precomputed)) {
    return Math.max(0, Math.round(precomputed));
  }
  const target = new Date(`${nextOccurrenceSolar.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return 0;
  }
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((target.getTime() - todayStart.getTime()) / 86_400_000));
};

const formatDaysLeftLabel = (daysLeft: number): string => {
  if (daysLeft <= 0) {
    return 'Hôm nay';
  }
  if (daysLeft === 1) {
    return 'Ngày mai';
  }
  return `Còn ${daysLeft} ngày`;
};

const toUpcomingEventCardModel = (event: ReminderEvent): UpcomingEventCardModel => {
  const daysLeft = computeDaysLeft(event.nextOccurrenceSolar, event.daysLeft);
  const dayStr = String(event.eventDay).padStart(2, '0');
  const monthStr =
    event.calendarType === 'LUNAR'
      ? `ÂL T${String(event.eventMonth).padStart(2, '0')}`
      : `TH${String(event.eventMonth).padStart(2, '0')}`;

  return {
    id: String(event.id),
    day: dayStr,
    month: monthStr,
    recipientName: event.recipientNameSnapshot,
    relationship: event.recipientRelationship ?? 'Người thân',
    occasionTitle: event.title,
    daysLeftLabel: formatDaysLeftLabel(daysLeft),
    isUrgent: daysLeft <= 7,
    href: `/goi-y-qua?recipientId=${event.recipientId}`,
  };
};

/**
 * Hiển thị section Sự kiện sắp tới với dữ liệu thật từ SVC-4 (`reminder_db`).
 *
 * @param props - Class tuỳ chỉnh bổ sung.
 * @returns Khối Sự kiện sắp tới chuẩn hệ thống card mới.
 */
export const HomeUpcomingOccasions = (props: { className?: string }) => {
  const { user } = useAuth();
  const numericUserId = user?.id ? Number(user.id) : undefined;
  const [items, setItems] = useState<UpcomingEventCardModel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      if (!numericUserId || Number.isNaN(numericUserId)) {
        if (active) {
          setItems([]);
          setIsLoading(false);
        }
        return;
      }

      try {
        const upcoming = await calendarApi.getUpcomingEvents(numericUserId);
        if (active) {
          setItems(upcoming.slice(0, 3).map(toUpcomingEventCardModel));
        }
      } catch {
        if (active) {
          setItems([]);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadEvents();
    return () => {
      active = false;
    };
  }, [numericUserId]);

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-[118px] animate-pulse rounded-[22px] border border-[#ECE6DA] bg-white/80"
            />
          ))}
        </div>
      );
    }

    if (items.length > 0) {
      return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {items.map((item) => (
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
      );
    }

    return (
      <div className="flex flex-col items-start justify-between gap-4 rounded-[22px] border border-dashed border-[#DFD8C8] bg-[#FCF9F2] px-6 py-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-[#23272D]">
            Chưa có sự kiện nhắc hẹn nào trong lịch của bạn
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#7D828A]">
            Thêm ngày sinh nhật hoặc dịp kỷ niệm (hỗ trợ cả Âm lịch) để GiGi nhắc trước 7 / 3 / 1
            ngày.
          </p>
        </div>
        <Link
          href="/lich"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#EF6B5B] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#D95D4C]"
        >
          <span>Thêm sự kiện ngay</span>
          <ArrowRightIcon size={14} />
        </Link>
      </div>
    );
  };

  return (
    <section className={`flex flex-col gap-3.5 ${props.className ?? ''}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[22px] leading-7 font-bold text-gm-ink">Sự kiện sắp tới</h2>
        <Link
          href="/lich"
          className="inline-flex min-h-9 items-center gap-1.5 py-1.5 text-sm font-bold text-gm-primary-ink hover:underline"
        >
          <span>Xem tất cả lịch</span>
          <ArrowRightIcon size={14} />
        </Link>
      </div>

      {renderContent()}
    </section>
  );
};
