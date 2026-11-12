import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { ArrowRightIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

// Final Call To Action banner.
// Replicates Main-xepf.html's emerald finale with GiGi happy mascot and quick signup triggers.
export const FinalCtaSection = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');

  return (
    <div className={`relative bg-[#0E7C6B] text-white ${props.className ?? ''}`}>
      {/* Wave transition into final CTA */}
      <div
        aria-hidden="true"
        className="relative -mt-1 h-[70px] w-full overflow-hidden bg-[#0E7C6B] sm:h-[110px]"
      >
        <svg
          width="1440"
          height="120"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <path
            d="M0 0 H1440 V40 C1180 120 980 0 720 50 C460 100 260 10 0 70 Z"
            fill="#F7F5F0"
            transform="scale(-1 1) translate(-1440 0)"
          />
        </svg>
      </div>

      <section className="mx-auto max-w-[1440px] px-6 pt-4 pb-20 sm:px-12 lg:px-20 lg:pb-24">
        <div className="flex flex-col items-center justify-between gap-10 lg:flex-row lg:gap-14">
          {/* Left: Headline & Actions */}
          <div className="flex flex-1 flex-col gap-5 text-center lg:text-left">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-tight lg:text-[60px] lg:leading-[64px]">
              {t('final_cta_title')}
            </h2>
            <p className="text-base font-medium text-[#E2F1EE] sm:text-lg">
              {t('final_cta_subtitle')}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 lg:justify-start">
              <Link
                href="/dang-ky"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-[#DAD6CE] bg-[#F2B544] px-8 text-base font-bold text-[#1C1F26] no-underline shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-transform hover:scale-105"
              >
                <span>{t('final_cta_btn_primary')}</span>
                <ArrowRightIcon size={16} />
              </Link>
              <Link
                href="#features"
                className="inline-flex h-14 items-center justify-center rounded-full border border-[#DAD6CE] bg-white px-8 text-base font-bold text-[#1C1F26] no-underline shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-colors hover:bg-[#F7F5F0]"
              >
                <span>{t('final_cta_btn_secondary')}</span>
              </Link>
            </div>
          </div>

          {/* Right: Big Happy GiGi Mascot */}
          <div className="shrink-0 transition-transform duration-500 hover:scale-105">
            <Image
              src="/assets/gigi-happy.svg"
              alt="GiGi vui vẻ"
              width={260}
              height={260}
              className="h-48 w-48 sm:h-64 sm:w-64"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
