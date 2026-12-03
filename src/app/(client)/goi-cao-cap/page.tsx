import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { BillingPlansView } from '@/features/billing/components';

/**
 * Sinh metadata SEO cho trang danh sách gói thành viên GiftMatch Premium.
 *
 * @returns Cấu hình tiêu đề và mô tả trang theo ngôn ngữ hiện tại.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'GiftMatch Premium — Gói thành viên',
    description:
      'Nâng cấp GiftMatch Premium để tắt quảng cáo, mở khóa gợi ý quà AI chuyên sâu và nhận thêm 500 Gift Coin mỗi tháng.',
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
