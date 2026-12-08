import type { Metadata } from 'next';
import { AdminOverviewDashboardClient } from '@/features/admin/components/AdminOverviewDashboardClient';

export function generateMetadata(): Metadata {
  return {
    title: 'Quản trị hệ thống',
    description: 'Bảng điều khiển quản trị GiftMatch',
  };
}

export default function AdminDashboardPage() {
  return <AdminOverviewDashboardClient />;
}
