import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { SubscriptionManageView } from '@/features/billing/components';

/**
 * Sinh metadata SEO cho trang quản lý gói thành viên và lịch sử thanh toán.
 *
 * @returns Cấu hình tiêu đề và mô tả trang Quản lý gói theo ngôn ngữ hiện tại.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('SubscriptionManagePage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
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
