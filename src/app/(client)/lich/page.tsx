import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { CalendarPageClient } from '@/features/calendar/components/CalendarPageClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Lịch nhắc ngày đặc biệt — GiftMatch',
    description: 'Theo dõi ngày kỷ niệm, sinh nhật và dịp lễ Âm/Dương để không bao giờ lỡ hẹn.',
  };
}

export default function CalendarPage() {
  return (
    <UserLayout activeNav="calendar" showFooter>
      <CalendarPageClient />
    </UserLayout>
  );
}
