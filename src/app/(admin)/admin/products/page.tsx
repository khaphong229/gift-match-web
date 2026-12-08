/**
 * Trang Quản trị Sản phẩm & Quà (/admin/products — Figma Admin 03).
 */

import { redirect } from 'next/navigation';
import { AdminCatalogWorkspace } from '@/features/catalog/components/admin/AdminCatalogWorkspace';

/**
 * Trang Quản lý sản phẩm & Quà (M03) kèm điều hướng tương thích các đường dẫn `?tab=...` cũ.
 *
 * @param props - Tham số truy vấn URL tùy chọn.
 * @returns Màn hình Admin 03 chuẩn Figma.
 */
export default async function AdminProductsPage(props: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = (await props.searchParams) ?? {};
  const rawTab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;

  if (rawTab === 'taxonomy') {
    redirect('/admin/tags-meanings');
  }
  if (rawTab === 'feed') {
    redirect('/admin/discovery');
  }
  if (rawTab === 'affiliate') {
    redirect('/admin/affiliate-stats');
  }

  return <AdminCatalogWorkspace initialModal={rawTab === 'import' ? 'import' : undefined} />;
}
