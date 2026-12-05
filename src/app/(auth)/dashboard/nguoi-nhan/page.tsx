/**
 * Trang Dashboard: Quản lý Người Nhận Quà.
 *
 * Server component. Layout (navigation, sidebar) được kế thừa từ dashboard/layout.tsx.
 * Dùng chung danh sách người nhận với trang `/nguoi-nhan`; nút thêm mở trang `/nguoi-nhan/them`.
 */

import type { Metadata } from 'next';
import { RecipientList } from '@/features/recipient/components/RecipientList';

/**
 * Metadata cho trang Quản lý Người nhận.
 *
 * @returns Metadata chứa title và description.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'Người nhận quà',
    description: 'Quản lý danh sách người nhận quà của bạn.',
  };
}

/**
 * Trang quản lý danh sách người nhận quà.
 *
 * @returns Danh sách người nhận.
 */
export default function RecipientsPage() {
  return (
    <div className="py-6">
      <RecipientList />
    </div>
  );
}
