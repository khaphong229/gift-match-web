/**
 * Trang Chi tiết sản phẩm & Click Affiliate (/products/[id] — M03).
 */

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { ProductDetailView } from '@/features/catalog/components/ProductDetailView';

/**
 * Khai báo SEO metadata cho trang Chi tiết sản phẩm.
 *
 * @returns Metadata đã quốc tế hóa.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ProductDetailPage');
  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Trang Chi tiết sản phẩm nhận id động từ App Router.
 *
 * @param props - Tham số tuyến đường chứa id sản phẩm.
 * @returns Trang Chi tiết sản phẩm bọc trong UserLayout.
 */
export default async function ProductDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return (
    <UserLayout activeNav="products">
      <ProductDetailView productId={id} />
    </UserLayout>
  );
}
