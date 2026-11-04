import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EmptyState, ProductCard } from '@/components/ui';
import { UserLayout } from '@/components/user';
import { Link } from '@/libs/I18nNavigation';

type WishlistPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: WishlistPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'WishlistPage' });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function WishlistPage(props: WishlistPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'WishlistPage' });

  const wishlistItems = [
    {
      id: 'w1',
      title: 'Hộp Quà Trà Hoa Thảo Mộc Tự Nhiên & Mật Ong Rừng',
      price: 345_000,
      originalPrice: 420_000,
      discountPercent: 18,
      matchScore: 9.6,
      meaningQuote: '“Thanh lọc cơ thể, gửi gắm lời chúc bình an và sức khỏe dồi dào.”',
      merchantName: 'Shopee Mall',
      deliveryBadge: 'Freeship Xtra',
      recipientName: 'Mẹ yêu',
      isWishlisted: true,
      bgIndex: 0,
    },
    {
      id: 'w2',
      title: 'Nến Thơm Tinh Dầu Cao Cấp Mùi Gỗ Trầm & Hoa Oải Hương',
      price: 289_000,
      originalPrice: 350_000,
      discountPercent: 17,
      matchScore: 9.4,
      meaningQuote: '“Ánh sáng ấm áp xua tan căng thẳng sau ngày dài làm việc.”',
      merchantName: 'TikTok Shop',
      deliveryBadge: 'Giao 2h',
      recipientName: 'Người yêu',
      isWishlisted: true,
      bgIndex: 1,
    },
  ];

  return (
    <UserLayout activeNav="wishlist">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-6 pb-20 sm:px-6">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-3xl">
            {t('title')}
          </h1>
          <p className="mt-1 max-w-2xl text-sm font-medium text-[#5B6170] sm:text-base">
            {t('subtitle')}
          </p>
        </div>

        {wishlistItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {wishlistItems.map((item) => (
              <ProductCard
                key={item.id}
                id={item.id}
                title={item.title}
                price={item.price}
                originalPrice={item.originalPrice}
                discountPercent={item.discountPercent}
                matchScore={item.matchScore}
                meaningQuote={item.meaningQuote}
                merchantName={item.merchantName}
                deliveryBadge={item.deliveryBadge}
                recipientName={item.recipientName}
                isWishlisted={item.isWishlisted}
                bgIndex={item.bgIndex}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t('empty_title')}
            description={t('empty_desc')}
            actionLabel={t('explore_button')}
            extraContent={
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-full bg-[#0E7C6B] px-6 py-3 font-bold text-white shadow-md hover:bg-[#0A5F52]"
              >
                {t('explore_button')}
              </Link>
            }
          />
        )}
      </div>
    </UserLayout>
  );
}
