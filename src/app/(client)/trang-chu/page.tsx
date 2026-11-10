/**
 * Trang Chủ Người Dùng (/trang-chu) sau khi đăng nhập.
 *
 * Khớp 100% đặc tả giao diện và trải nghiệm từ docs/user/V1-Home.html.
 */

import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import {
  HomeBentoGrid,
  HomeDailyQuests,
  HomeHeroBanner,
  HomeTrendingGifts,
  HomeUpcomingOccasions,
} from '@/features/home/components';

export const metadata: Metadata = {
  title: 'Trang chủ | GiftMatch',
  description: 'Trợ lý gợi ý quà tặng thông minh chuẩn ý, lịch nhắc sự kiện và ví xu quà tặng.',
};

export default function TrangChuPage() {
  return (
    <UserLayout activeNav="gift">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-8 lg:px-12">
        {/* 1. Hero Banner: Chào mừng, Ô tìm kiếm và Phím tắt người thân */}
        <HomeHeroBanner />

        {/* 2. Bento Grid 5 ô tính năng cốt lõi */}
        <HomeBentoGrid />

        {/* 3. Dòng sự kiện sắp tới cần chuẩn bị quà */}
        <HomeUpcomingOccasions />

        {/* 4. Feed gợi ý quà tặng thịnh hành */}
        <HomeTrendingGifts />

        {/* 5. Nhiệm vụ nhận xu & Vòng quay may mắn */}
        <HomeDailyQuests />
      </div>
    </UserLayout>
  );
}
