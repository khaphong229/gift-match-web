import type { Metadata } from 'next';
import { AdminUsersView } from '@/features/admin-users/components';

export const metadata: Metadata = {
  title: 'Người dùng — GiftMatch Admin',
  description: 'Danh sách, tìm kiếm, khoá / mở khoá tài khoản người dùng GiftMatch',
};

/**
 * Renders the Admin Users management route (`/admin/users`).
 *
 * @returns Admin Users management page.
 */
export default function AdminUsersPage() {
  return <AdminUsersView />;
}
