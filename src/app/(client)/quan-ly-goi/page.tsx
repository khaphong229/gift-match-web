import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { SubscriptionManageView } from '@/features/billing/components';

/**
 * Sinh metadata SEO cho trang quản lý gói thành viên và lịch sử thanh toán.
 *
 * @returns Cấu hình tiêu đề và mô tả cho trang Quản lý gói.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'Quản lý gói & gia hạn — GiftMatch',
    description:
      'Theo dõi gói thành viên hiện tại, gia hạn chủ động qua QR payOS và lịch sử giao dịch trên GiftMatch.',
  };
}

/**
 * Trang quản lý gói thành viên, gia hạn qua QR payOS và lịch sử giao dịch (/quan-ly-goi).
 *
 * @returns Giao diện trang Quản lý gói nằm trong bố cục người dùng chuẩn.
 */
export default function SubscriptionManagePage() {
  return (
    <UserLayout>
      <SubscriptionManageView />
    </UserLayout>
  );
}
