import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { UserLayout } from '@/components/user';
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
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 pb-20 sm:px-6">
        <p className="text-sm font-semibold text-[#5B6170]">{t('loading_hint')}</p>
        <div className="h-44 animate-pulse rounded-[28px] bg-[#FBF0D9]/70" />
        <div className="h-64 animate-pulse rounded-[24px] bg-white" />
      </div>
    </UserLayout>
  );

  return (
    <Suspense fallback={fallbackView}>
      <WalletHubView />
    </Suspense>
  );
}
