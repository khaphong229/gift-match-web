/**
 * Trang Khám phá Quà tặng Hằng ngày (/discover — M07).
 */

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { DiscoveryFeedView } from '@/features/catalog/components/DiscoveryFeedView';

/**
 * Khai báo SEO metadata cho trang Khám phá hằng ngày.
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
 * Trang Daily Discovery Feed (M07).
 *
 * @returns Trang Next.js bọc trong UserLayout với mục activeNav="discover".
 */
export default function DiscoverPage() {
  return (
    <UserLayout activeNav="discover">
      <DiscoveryFeedView />
    </UserLayout>
  );
}
