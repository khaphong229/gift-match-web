import type { Metadata } from 'next';
import {
  FateDiscoverySection,
  FinalCtaSection,
  GiftCardPreviewSection,
  GiftCrmTimelineSection,
  LandingFooter,
  LandingHero,
  SmartPriceScanSection,
  ThreeTierMatchingSection,
} from '@/features/landing/components';

export function generateMetadata(): Metadata {
  return {
    title: 'GiftMatch — Tặng gì bây giờ? Hỏi GiGi là có',
    description:
      'Nền tảng gợi ý quà tặng có ý nghĩa cho người Việt. GiGi hiểu người nhận, nhớ giùm mọi dịp, soi giá thay bạn.',
  };
}

// Public Landing page for unauthenticated visitors.
// Conforms 100% to Main-xepf.html specification.
export default function LandingPage() {
  return (
    <div className="flex flex-col overflow-x-hidden bg-[#FCF9F2] font-sans">
      {/* 1. Hero Section with Top Header & Mad-libs Selector */}
      <LandingHero />

      {/* 2. 3-Tier Gift Matching Section */}
      <ThreeTierMatchingSection />

      {/* 3. Gift Card Personalized Greeting Preview */}
      <div className="bg-[#FCF9F2] pb-12">
        <GiftCardPreviewSection />
      </div>

      {/* 4. Astrological Destiny & Weekly Horoscope */}
      <FateDiscoverySection />

      {/* 5. Gift CRM Dossiers & Reminder Stepper */}
      <GiftCrmTimelineSection />

      {/* 6. Smart Price & Quality Teardown */}
      <div className="bg-[#FCF9F2] pb-10">
        <SmartPriceScanSection />
      </div>

      {/* 7. Final Call to Action Banner */}
      <FinalCtaSection />

      {/* 8. Full Dark Footer */}
      <LandingFooter />
    </div>
  );
}
