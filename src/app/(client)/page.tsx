import type { Metadata } from 'next';
import {
  FinalCtaSection,
  GiftCrmTimelineSection,
  HowItWorksShowcaseSection,
  LandingFooter,
  LandingHero,
  LandingPricingSection,
  WhyGiftMatchSection,
} from '@/features/landing/components';

/**
 * Khai báo metadata SEO cho trang giới thiệu công khai GiftMatch (/).
 *
 * @returns Metadata tiêu đề và mô tả của Landing Page.
 */
export function generateMetadata(): Metadata {
  return {
    title: {
      absolute: 'GiftMatch — Tặng gì bây giờ? Hỏi GiGi là có',
    },
    description:
      'Nền tảng gợi ý quà tặng có ý nghĩa cho người Việt. GiGi hiểu người nhận, nhắc lịch Âm/Dương tự động và tích Gift Coin đổi voucher thật.',
  };
}

/**
 * Trang Landing Page công khai (/) kết hợp Hero Mad-libs với các section Figma 121:2910.
 *
 * @returns Trang giới thiệu đầy đủ cho khách chưa đăng nhập.
 */
export default function LandingPage() {
  return (
    <div className="flex flex-col overflow-x-clip bg-gm-canvas font-sans">
      {/* 1. Header & Hero giữ lại từ bản hiện tại kèm mascot GiGi vẫy tay */}
      <LandingHero />

      {/* 2. Vì sao chọn GiftMatch (3 trụ cột cốt lõi — Figma 121:3013) */}
      <WhyGiftMatchSection />

      {/* 3. Quy trình 3 bước & 3 thẻ gợi ý quà ảnh thật (Figma 121:3043) */}
      <HowItWorksShowcaseSection />

      {/* 4. Gift CRM & Nhắc lịch tự động Âm/Dương (Figma 121:3111) */}
      <GiftCrmTimelineSection />

      {/* 5. Bảng giá thành viên FREE / PLUS / PRO (Figma 121:3178) */}
      <LandingPricingSection syncLivePlans />

      {/* 6. Final CTA Banner (Figma 121:3283) */}
      <FinalCtaSection />

      {/* 7. Footer 1 hàng tinh gọn (Figma 121:3319) */}
      <LandingFooter />
    </div>
  );
}
