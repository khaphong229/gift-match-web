import type { Metadata } from 'next';
import { Suspense } from 'react';
import { UserLayout } from '@/components/user';
import { CLIENT_BILLING_CONTAINER_CLASS } from '@/features/billing/constants/clientLayout';
import { WalletHubView } from '@/features/wallet/components/WalletHubView';

/**
 * Generates localized SEO metadata for the Gift Coin Wallet Hub (`/vi-xu`).
 *
 * @returns Page title and meta description.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'Ví xu & Vòng quay may mắn — GiftMatch',
    description:
      'Quản lý Gift Coin, điểm danh chuỗi ngày nhận thưởng, quay vòng quay may mắn và đổi voucher ưu đãi.',
  };
}

/**
 * Renders the Gift Coin Wallet Hub (`/vi-xu`) with Suspense boundary for URL modal search params.
 *
 * @returns Server-rendered metadata shell wrapping the interactive `WalletHubView`.
 */
export default function WalletPage() {
  const fallbackView = (
    <div className={CLIENT_BILLING_CONTAINER_CLASS}>
      <p className="text-base font-semibold text-gm-ink-muted">
        Đang tải Trung tâm Ví Gift Coin...
      </p>
      <div className="h-52 animate-pulse rounded-gm-card-lg bg-gm-coin-soft/70" />
      <div className="h-72 animate-pulse rounded-gm-card-lg bg-gm-surface" />
    </div>
  );

  return (
    <UserLayout activeNav="coin">
      <Suspense fallback={fallbackView}>
        <WalletHubView />
      </Suspense>
    </UserLayout>
  );
}
