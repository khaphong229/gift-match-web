import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { MyWishlistView } from '@/features/wishlist/components/MyWishlistView';

export function generateMetadata(): Metadata {
  return {
    title: 'Danh sách mong muốn — GiftMatch',
    description: 'Lưu lại những món quà bạn muốn được tặng và chia sẻ link cho bạn bè, người thân.',
  };
}

export default function WishlistPage() {
  return (
    <UserLayout activeNav="wishlist">
      <div className="mx-auto flex w-full max-w-[1344px] flex-col gap-8 px-4 py-6 pb-20 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#23272D] sm:text-3xl">
            Danh sách quà mong muốn
          </h1>
          <p className="mt-1 max-w-2xl text-sm font-medium text-[#7D828A] sm:text-base">
            Những món bạn muốn được tặng. Bật chia sẻ để bạn bè, người thân biết nên tặng gì.
          </p>
        </div>

        <MyWishlistView />
      </div>
    </UserLayout>
  );
}
