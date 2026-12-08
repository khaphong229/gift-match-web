/**
 * Trang wishlist công khai `/w/[token]` (M08 — FR-15): xem không cần đăng nhập.
 */

import type { Metadata } from 'next';
import { UserHeader, UserPageContainer } from '@/components/user';
import { PublicWishlistView } from '@/features/wishlist/components/PublicWishlistView';

/**
 * Metadata trang công khai; không cho công cụ tìm kiếm lập chỉ mục link cá nhân.
 *
 * @returns Metadata của trang.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'Wishlist được chia sẻ — GiftMatch',
    description: 'Xem những món quà bạn bè của bạn đang mong muốn trên GiftMatch.',
    robots: { index: false, follow: false },
  };
}

/**
 * Trang wishlist công khai nhận token từ URL.
 *
 * @param props - Tham số tuyến đường chứa token chia sẻ.
 * @returns Trang wishlist công khai kèm thanh thương hiệu GiftMatch.
 */
export default async function PublicWishlistPage(props: { params: Promise<{ token: string }> }) {
  const { token } = await props.params;
  return (
    <div className="flex min-h-screen flex-col bg-gm-canvas font-sans text-gm-ink antialiased">
      <UserHeader />
      <main className="flex-1 pb-12">
        <UserPageContainer>
          <PublicWishlistView token={token} />
        </UserPageContainer>
      </main>
    </div>
  );
}
