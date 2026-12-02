/**
 * Alias tiếng Việt cho trang Kho quà tặng (/kho-qua -> chung ProductCatalogView với /products).
 */

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { ProductCatalogView } from '@/features/catalog/components/ProductCatalogView';

const pickFirst = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

/**
 * Khai báo SEO metadata cho alias /kho-qua.
 *
 * @returns Metadata đã quốc tế hóa.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('CatalogPage');
  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Trang Kho quà tặng (đường dẫn tiếng Việt).
 *
 * @param props - Tham số truy vấn URL từ Next.js App Router.
 * @returns Trang Next.js bọc trong UserLayout.
 */
export default async function KhoQuaPage(props: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = (await props.searchParams) ?? {};
  const rawMaxPrice = pickFirst(sp.maxPrice);
  const initialMaxPrice = rawMaxPrice && Number(rawMaxPrice) > 0 ? Number(rawMaxPrice) : undefined;

  return (
    <UserLayout activeNav="products">
      <ProductCatalogView
        initialQ={pickFirst(sp.q)}
        initialMeaning={pickFirst(sp.meaning)}
        initialTag={pickFirst(sp.tag)}
        initialMerchant={pickFirst(sp.merchantSource)}
        initialMaxPrice={initialMaxPrice}
        initialSort={pickFirst(sp.sort)}
      />
    </UserLayout>
  );
}
