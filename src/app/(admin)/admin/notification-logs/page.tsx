import type { Metadata } from 'next';
import { AdminNotificationLogsClient } from '@/features/admin/components/AdminNotificationLogsClient';

export const metadata: Metadata = {
  title: 'Nhật ký thông báo đa kênh | GiftMatch Admin',
  description:
    'Quản lý và theo dõi nhật ký phát thông báo Web Push, Email nhắc lịch sự kiện và gợi ý quà tặng từ trợ lý GiGi.',
};

export default function AdminNotificationLogsPage() {
  return <AdminNotificationLogsClient />;
}
