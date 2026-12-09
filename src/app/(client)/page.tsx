import type { Metadata } from 'next';
import { JsonLd } from '@/components/ui';
import {
  FinalCtaSection,
  GiftCrmTimelineSection,
  HowItWorksShowcaseSection,
  LandingFooter,
  LandingHero,
  LandingPricingSection,
  WhyGiftMatchSection,
} from '@/features/landing/components';
import { getBaseUrl } from '@/utils/Helpers';
import { buildPageMetadata, SITE_NAME } from '@/utils/Seo';

const LANDING_TITLE = 'GiftMatch — Tặng gì bây giờ? Hỏi GiGi là có';

const LANDING_DESCRIPTION =
  'Nền tảng gợi ý quà tặng có ý nghĩa cho người Việt. GiGi hiểu người nhận, nhắc lịch Âm/Dương tự động và tích Gift Coin đổi voucher thật.';

/**
 * Khai báo metadata SEO cho trang giới thiệu công khai GiftMatch (/).
 *
 * @returns Metadata tiêu đề, mô tả, canonical và Open Graph của Landing Page.
 */
export function generateMetadata(): Metadata {
  return {
    ...buildPageMetadata({ title: LANDING_TITLE, description: LANDING_DESCRIPTION, path: '/' }),
    title: { absolute: LANDING_TITLE },
  };
}

/**
 * Dữ liệu có cấu trúc cho trang chủ: thương hiệu GiftMatch và website.
 *
 * @returns Đồ thị schema.org gồm Organization và WebSite.
 */
const buildLandingJsonLd = () => {
  const baseUrl = getBaseUrl();

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${baseUrl}/#organization`,
        name: SITE_NAME,
        url: baseUrl,
        logo: `${baseUrl}/apple-touch-icon.png`,
      },
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        name: SITE_NAME,
        url: baseUrl,
        inLanguage: 'vi-VN',
        description: LANDING_DESCRIPTION,
        publisher: { '@id': `${baseUrl}/#organization` },
      },
    ],
  };
};

/**
 * Trang Landing Page công khai (/) kết hợp Hero Mad-libs với các section Figma 121:2910.
 *
 * @returns Trang giới thiệu đầy đủ cho khách chưa đăng nhập.
 */
export default function LandingPage() {
  return (
    <div className="flex flex-col overflow-x-clip bg-gm-canvas font-sans">
      <JsonLd data={buildLandingJsonLd()} />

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
