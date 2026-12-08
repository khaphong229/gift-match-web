/**
 * Trang Chủ Người Dùng (/trang-chu) sau khi đăng nhập.
 *
 * Bố cục đồng bộ với Figma `Home / Trang chủ & Khám phá`:
 * Hero -> Nhiệm vụ hôm nay -> Sự kiện sắp tới -> Quà tặng xu hướng -> Quà theo dịp lễ -> Ý nghĩa hôm nay.
 */

import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import {
  HomeDailyQuests,
  HomeHeroBanner,
  HomeOccasionGifts,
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
      <div className="mx-auto flex w-full max-w-[1344px] flex-col gap-9 px-4 py-7 sm:px-6 lg:px-8">
        {/* 1. Hero Banner: Chào mừng, Ô tìm kiếm và Phím tắt người thân */}
        <HomeHeroBanner />

        {/* 2. Nhiệm vụ nhận xu & Vòng quay may mắn (2 card tách biệt) */}
        <HomeDailyQuests />

        {/* 3. Dòng sự kiện sắp tới cần chuẩn bị quà (3 card tách biệt) */}
        <HomeUpcomingOccasions />

        {/* 4. Feed gợi ý quà tặng thịnh hành */}
        <HomeTrendingGifts />

        {/* 5. Quà theo dịp lễ (2x3 editorial calendar cards) */}
        <HomeOccasionGifts />

        {/* 6. Lời nhắc ý nghĩa cuối trang */}
        <aside className="flex flex-col gap-1.5 rounded-gm-card bg-gm-primary-soft/75 px-6 py-5">
          <span className="text-xs font-semibold text-gm-primary-ink">Ý nghĩa hôm nay</span>
          <p className="font-serif text-[13px] leading-5 text-gm-ink italic">
            “Món quà nhỏ trao đúng lúc luôn ấm áp hơn những điều xa hoa.”
          </p>
        </aside>
      </div>
    </UserLayout>
  );
}
