/**
 * Alias tiếng Việt cho trang Khám phá Quà tặng Hằng ngày (/kham-pha -> chung DiscoveryFeedView với /discover).
 */

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { DiscoveryFeedView } from '@/features/catalog/components/DiscoveryFeedView';

/**
 * Khai báo SEO metadata cho alias /kham-pha.
 *
 * @returns Metadata đã quốc tế hóa.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('DiscoveryPage');
  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Trang Khám phá hằng ngày (đường dẫn tiếng Việt).
 *
 * @returns Trang Next.js bọc trong UserLayout với mục activeNav="discover".
 */
export default function KhamPhaPage() {
  return (
    <UserLayout activeNav="discover">
      <DiscoveryFeedView />
    </UserLayout>
  );
}
