import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { NotificationCenterClient } from '@/features/notification/components/NotificationCenterClient';

export const metadata: Metadata = {
  title: 'Thông báo | GiftMatch',
  description: 'Trung tâm thông báo, lịch nhắc nhở quà tặng và cập nhật từ GiGi',
};

export default function NotificationPage() {
  return (
    <UserLayout activeNav="calendar" showFooter={false}>
      <NotificationCenterClient />
    </UserLayout>
  );
}
