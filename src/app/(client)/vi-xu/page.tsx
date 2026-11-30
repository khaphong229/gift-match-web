import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { UserLayout } from '@/components/user';
import { CLIENT_BILLING_CONTAINER_CLASS } from '@/features/billing/constants/clientLayout';
import { WalletHubView } from '@/features/wallet/components/WalletHubView';

/**
 * Generates localized SEO metadata for the Gift Coin Wallet Hub (`/vi-xu`).
 *
 * @returns Page title and meta description.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('WalletPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Renders the Gift Coin Wallet Hub (`/vi-xu`) with Suspense boundary for URL modal search params.
 *
 * @returns Server-rendered metadata shell wrapping the interactive `WalletHubView`.
 */
export default async function WalletPage() {
  const t = await getTranslations('WalletPage');

  const fallbackView = (
    <UserLayout activeNav="coin">
      <div className={`${CLIENT_BILLING_CONTAINER_CLASS} pb-20`}>
        <p className="text-base font-semibold text-[#7D828A]">{t('loading_hint')}</p>
        <div className="h-52 animate-pulse rounded-[32px] bg-[#FDF3D8]/70" />
        <div className="h-72 animate-pulse rounded-[28px] bg-white" />
      </div>
    </UserLayout>
  );

  return (
    <Suspense fallback={fallbackView}>
      <WalletHubView />
    </Suspense>
  );
}
