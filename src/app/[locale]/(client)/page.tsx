import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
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

type LandingPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: LandingPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({
    locale,
    namespace: 'LandingPage',
  });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

// Public Landing page for unauthenticated visitors.
// Conforms 100% to Main-xepf.html specification.
export default async function LandingPage(props: LandingPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  return (
    <div className="flex flex-col overflow-x-hidden bg-[#1C1F26] font-sans">
      {/* 1. Hero Section with Top Header & Mad-libs Selector */}
      <LandingHero />

      {/* 2. 3-Tier Gift Matching Section */}
      <ThreeTierMatchingSection />

      {/* 3. Gift Card Personalized Greeting Preview */}
      <div className="bg-[#F7F5F0] pb-12">
        <GiftCardPreviewSection />
      </div>

      {/* 4. Astrological Destiny & Weekly Horoscope */}
      <FateDiscoverySection />

      {/* 5. Gift CRM Dossiers & Reminder Stepper */}
      <GiftCrmTimelineSection />

      {/* 6. Smart Price & Quality Teardown */}
      <div className="bg-[#F7F5F0] pb-10">
        <SmartPriceScanSection />
      </div>

      {/* 7. Final Call to Action Banner */}
      <FinalCtaSection />

      {/* 8. Full Dark Footer */}
      <LandingFooter />
    </div>
  );
}
