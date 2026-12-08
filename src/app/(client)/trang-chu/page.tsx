/**
 * Trang Chủ Người Dùng (/trang-chu) sau khi đăng nhập.
 *
 * Bố cục đồng bộ 1:1 với Figma `Home / Trang chủ & Khám phá` (10:2456):
 * Hero -> Nhiệm vụ hôm nay -> Sự kiện sắp tới -> Quà tặng xu hướng -> Khám phá theo bộ sưu tập -> Quà theo dịp lễ -> Ý nghĩa hôm nay.
 */

import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import {
  HomeDailyQuests,
  HomeDiscoveryCollections,
  HomeHeroBanner,
  HomeOccasionGifts,
  HomeTodaysMeaningBanner,
  HomeTrendingGifts,
  HomeUpcomingOccasions,
} from '@/features/home/components';

export const metadata: Metadata = {
  title: 'Trang chủ | GiftMatch',
  description: 'Trợ lý gợi ý quà tặng thông minh chuẩn ý, lịch nhắc sự kiện và ví xu quà tặng.',
};

/**
 * Trang chủ sau khi đăng nhập đã gộp phần Khám phá theo bộ sưu tập (M07).
 *
 * @returns Giao diện Trang chủ GiftMatch.
 */
export default function TrangChuPage() {
  return (
    <UserLayout>
      <div className="mx-auto flex w-full max-w-[1248px] flex-col gap-8 px-4 pt-7 pb-12 sm:px-6">
        <HomeHeroBanner />

        <HomeDailyQuests />

        <HomeUpcomingOccasions />

        <HomeTrendingGifts />

        <HomeDiscoveryCollections />

        <HomeOccasionGifts />

        <HomeTodaysMeaningBanner />
      </div>
    </UserLayout>
  );
}
