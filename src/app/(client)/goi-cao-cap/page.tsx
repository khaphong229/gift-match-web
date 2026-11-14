import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { BillingPlansView } from '@/features/billing/components';

/**
 * Sinh metadata SEO cho trang danh sách gói thành viên GiftMatch Premium.
 *
 * @returns Cấu hình tiêu đề và mô tả trang theo ngôn ngữ hiện tại.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('BillingPlansPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Trang chọn gói thành viên GiftMatch Premium (/goi-cao-cap).
 *
 * @returns Giao diện trang Gói cao cấp nằm trong bố cục người dùng chuẩn.
 */
export default function BillingPlansPage() {
  return (
    <UserLayout>
      <BillingPlansView />
    </UserLayout>
  );
}
