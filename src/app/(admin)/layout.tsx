import type { Metadata } from 'next';
import { AdminLayout } from '@/components/admin';

/**
 * Generates shared metadata once for all authenticated Admin Portal routes.
 *
 * @returns Localized metadata object for Admin routes.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'Quản trị hệ thống — GiftMatch Admin',
    description: 'Bảng điều khiển quản trị GiftMatch',
  };
}

/**
 * Wraps all `/admin/*` screens inside the shared `AdminLayout` shell.
 *
 * @param props - Route children rendered inside the Admin Portal layout.
 * @returns Root Admin layout wrapper.
 */
export default function RootAdminLayout(props: { children: React.ReactNode }) {
  return <AdminLayout>{props.children}</AdminLayout>;
}
