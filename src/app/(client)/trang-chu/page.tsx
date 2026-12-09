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
  title: 'Trang chủ',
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
      <div className="flex w-full flex-col gap-7 lg:gap-8">
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
          <HomeHeroBanner className="lg:col-span-2" />
          <HomeDailyQuests className="lg:col-span-1" />
        </div>

        <HomeUpcomingOccasions />

        <HomeTrendingGifts />

        <HomeDiscoveryCollections />

        <HomeOccasionGifts />

        <HomeTodaysMeaningBanner />
      </div>
    </UserLayout>
  );
}
