import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { MyWishlistView } from '@/features/wishlist/components/MyWishlistView';

export function generateMetadata(): Metadata {
  return {
    title: 'Danh sách ước — GiftMatch',
    description: 'Lưu lại những món quà bạn muốn được tặng và chia sẻ link cho bạn bè, người thân.',
  };
}

export default function WishlistPage() {
  return (
    <UserLayout activeNav="wishlist">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 pb-20 sm:px-6">
        <MyWishlistView />
      </div>
    </UserLayout>
  );
}
