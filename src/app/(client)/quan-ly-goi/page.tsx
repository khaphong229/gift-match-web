import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { SubscriptionManageView } from '@/features/billing/components';

/**
 * Sinh metadata SEO cho trang quản lý gói thành viên và lịch sử thanh toán.
 *
 * @returns Cấu hình tiêu đề và mô tả trang Quản lý gói theo ngôn ngữ hiện tại.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'Quản lý gói & gia hạn — GiftMatch',
    description:
      'Theo dõi gói thành viên hiện tại, cài đặt tự động gia hạn và lịch sử giao dịch trên GiftMatch.',
  };
}

/**
 * Trang quản lý gói thành viên, gia hạn tự động và lịch sử giao dịch (/quan-ly-goi).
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
