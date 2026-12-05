/**
 * Trang Quản trị Kho sản phẩm, CSV Import, Tag/Ý nghĩa, Feed Discovery & Thống kê Affiliate (/admin/products).
 */

import { AdminCatalogWorkspace } from '@/features/catalog/components/admin/AdminCatalogWorkspace';

/**
 * Trang Quản trị Catalog & Discovery (M03, M07, ADM04).
 *
 * @param props - Tham số truy vấn URL chứa tab cần mở.
 * @returns Không gian quản trị 5 Tab.
 */
export default async function AdminProductsPage(props: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = (await props.searchParams) ?? {};
  const rawTab = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;

  return <AdminCatalogWorkspace initialTab={rawTab} />;
}
