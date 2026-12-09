/**
 * Alias tiếng Việt cho trang Kho quà tặng (/kho-qua -> chung ProductCatalogView với /products).
 */

import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { ProductCatalogView } from '@/features/catalog/components/ProductCatalogView';
import { CATALOG_TEXT } from '@/features/catalog/utils/catalogText';

const pickFirst = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

/**
 * Khai báo SEO metadata cho alias /kho-qua.
 *
 * @returns Metadata đã quốc tế hóa.
 */
export function generateMetadata(): Metadata {
  return {
    title: CATALOG_TEXT.CatalogPage.meta_title,
    description: CATALOG_TEXT.CatalogPage.meta_description,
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
  const rawMinPrice = pickFirst(sp.minPrice);
  const initialMinPrice = rawMinPrice && Number(rawMinPrice) > 0 ? Number(rawMinPrice) : undefined;
  const rawMaxPrice = pickFirst(sp.maxPrice);
  const initialMaxPrice = rawMaxPrice && Number(rawMaxPrice) > 0 ? Number(rawMaxPrice) : undefined;

  return (
    <UserLayout activeNav="products">
      <ProductCatalogView
        initialQ={pickFirst(sp.q)}
        initialMeaning={pickFirst(sp.meaning)}
        initialTag={pickFirst(sp.tag)}
        initialRecipient={pickFirst(sp.recipient)}
        initialAgeGroup={pickFirst(sp.ageGroup)}
        initialOccasion={pickFirst(sp.occasion)}
        initialProductType={pickFirst(sp.productType)}
        initialLocation={pickFirst(sp.location)}
        initialMerchant={pickFirst(sp.merchantSource)}
        initialMinPrice={initialMinPrice}
        initialMaxPrice={initialMaxPrice}
        initialSort={pickFirst(sp.sort)}
      />
    </UserLayout>
  );
}
