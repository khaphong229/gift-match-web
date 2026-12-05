import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState, ProductCard } from '@/components/ui';
import { UserLayout } from '@/components/user';

export function generateMetadata(): Metadata {
  return {
    title: 'Danh sách mong muốn — GiftMatch',
    description: 'Lưu lại các món quà bạn hoặc người thân yêu thích để mua vào dịp đặc biệt.',
  };
}

export default function WishlistPage() {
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
          <h1 className="text-2xl font-extrabold tracking-tight text-[#23272D] sm:text-3xl">
            Danh sách quà mong muốn
          </h1>
          <p className="mt-1 max-w-2xl text-sm font-medium text-[#7D828A] sm:text-base">
            Tập hợp những món quà bạn ưng ý nhất để sẵn sàng khi đến dịp.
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
            title="Danh sách wishlist đang trống"
            description="Bấm vào biểu tượng trái tim ở bất kỳ sản phẩm nào để lưu lại tại đây nhé!"
            actionLabel="Khám phá quà tặng"
            extraContent={
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-full bg-[#EF6B5B] px-6 py-3 font-bold text-white shadow-md hover:bg-[#D95D4C]"
              >
                Khám phá quà tặng
              </Link>
            }
          />
        )}
      </div>
    </UserLayout>
  );
}
