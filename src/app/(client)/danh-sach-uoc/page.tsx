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
      <MyWishlistView />
    </UserLayout>
  );
}
