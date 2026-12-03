/**
 * Trang Chi tiết sản phẩm & Click Affiliate (/products/[id] — M03).
 */

import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { ProductDetailView } from '@/features/catalog/components/ProductDetailView';
import { CATALOG_TEXT } from '@/features/catalog/utils/catalogText';

/**
 * Khai báo SEO metadata cho trang Chi tiết sản phẩm.
 *
 * @returns Metadata đã quốc tế hóa.
 */
export function generateMetadata(): Metadata {
  return {
    title: CATALOG_TEXT.ProductDetailPage.meta_title,
    description: CATALOG_TEXT.ProductDetailPage.meta_description,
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
