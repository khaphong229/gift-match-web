/**
 * Trang wishlist công khai `/w/[token]` (M08 — FR-15): xem không cần đăng nhập.
 */

import type { Metadata } from 'next';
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
 * @returns Trang wishlist công khai.
 */
export default async function PublicWishlistPage(props: { params: Promise<{ token: string }> }) {
  const { token } = await props.params;
  return (
    <main className="min-h-screen bg-[#FCF9F2]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
        <PublicWishlistView token={token} />
      </div>
    </main>
  );
}
