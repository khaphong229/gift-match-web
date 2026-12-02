/**
 * Alias tiếng Việt cho trang Chi tiết sản phẩm (/kho-qua/[id] -> chung ProductDetailView với /products/[id]).
 */

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { ProductDetailView } from '@/features/catalog/components/ProductDetailView';

/**
 * Khai báo SEO metadata cho alias /kho-qua/[id].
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
 * Trang Chi tiết sản phẩm (đường dẫn tiếng Việt).
 *
 * @param props - Tham số tuyến đường chứa id sản phẩm.
 * @returns Trang Chi tiết sản phẩm bọc trong UserLayout.
 */
export default async function KhoQuaChiTietPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return (
    <UserLayout activeNav="products">
      <ProductDetailView productId={id} />
    </UserLayout>
  );
}
