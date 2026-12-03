/**
 * Alias tiếng Việt cho trang Khám phá Quà tặng Hằng ngày (/kham-pha -> chung DiscoveryFeedView với /discover).
 */

import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { DiscoveryFeedView } from '@/features/catalog/components/DiscoveryFeedView';
import { CATALOG_TEXT } from '@/features/catalog/utils/catalogText';

/**
 * Khai báo SEO metadata cho alias /kham-pha.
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
