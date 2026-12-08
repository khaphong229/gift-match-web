import type { Metadata } from 'next';
import { Suspense } from 'react';
import { UserLayout } from '@/components/user';
import { VoucherCenterView } from '@/features/wallet/components/referral-voucher/VoucherCenterView';

/**
 * Generates localized SEO metadata for the dedicated Coin Voucher Exchange & Vault page (`/doi-voucher`).
 *
 * @returns Page title and meta description.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'Đổi Voucher bằng Xu — GiftMatch',
    description:
      'Đổi Gift Coin lấy voucher ưu đãi GiftMatch & Đối tác và quản lý kho voucher cá nhân của bạn.',
  };
}

/**
 * Renders the dedicated `/doi-voucher` page with Suspense boundary for `?tab=vault` and `?source=` params.
 *
 * @returns Server-rendered layout shell wrapping `VoucherCenterView`.
 */
export default function VoucherCenterPage() {
  return (
    <UserLayout activeNav="coin">
      <Suspense fallback={null}>
        <VoucherCenterView />
      </Suspense>
    </UserLayout>
  );
}
