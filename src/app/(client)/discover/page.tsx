/**
 * Trang Khám phá Quà tặng Hằng ngày (/discover — M07).
 */

import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { DiscoveryFeedView } from '@/features/catalog/components/DiscoveryFeedView';
import { CATALOG_TEXT } from '@/features/catalog/utils/catalogText';

/**
 * Khai báo SEO metadata cho trang Khám phá hằng ngày.
 *
 * @returns Metadata đã quốc tế hóa.
 */
export function generateMetadata(): Metadata {
  return {
    title: CATALOG_TEXT.DiscoveryPage.meta_title,
    description: CATALOG_TEXT.DiscoveryPage.meta_description,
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
