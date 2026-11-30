import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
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

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('LandingPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

// Public Landing page for unauthenticated visitors.
// Conforms 100% to Main-xepf.html specification.
export default function LandingPage() {
  return (
    <div className="flex flex-col overflow-x-hidden bg-[#23272D] font-sans">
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
