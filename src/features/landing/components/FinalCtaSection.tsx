import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { ArrowRightIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

// Final Call To Action banner.
// Replicates Main-xepf.html's emerald finale with GiGi happy mascot and quick signup triggers.
export const FinalCtaSection = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');

  return (
    <div className={`relative bg-[#FCF9F2] text-[#23272D] ${props.className ?? ''}`}>
      <section className="mx-auto max-w-[1440px] px-6 py-14 sm:px-12 lg:px-20 lg:py-20">
        <div className="flex flex-col items-center justify-between gap-10 rounded-[32px] border border-[#ECE6DA] bg-white p-8 shadow-[0_14px_34px_rgba(35,39,45,0.06)] sm:p-12 lg:flex-row lg:gap-14 lg:p-14">
          {/* Left: Headline & Actions */}
          <div className="flex flex-1 flex-col gap-5 text-center lg:text-left">
            <h2 className="text-3xl font-extrabold tracking-tight text-[#23272D] sm:text-5xl sm:leading-tight lg:text-[54px] lg:leading-[60px]">
              {t('final_cta_title')}
            </h2>
            <p className="text-base font-medium text-[#7D828A] sm:text-lg">
              {t('final_cta_subtitle')}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 lg:justify-start">
              <Link
                href="/dang-ky"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-8 text-base font-bold text-white no-underline shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-colors hover:bg-[#D95D4C]"
              >
                <span>{t('final_cta_btn_primary')}</span>
                <ArrowRightIcon size={16} />
              </Link>
              <Link
                href="#features"
                className="inline-flex h-14 items-center justify-center rounded-full border border-[#ECE6DA] bg-[#FDE8E1] px-8 text-base font-bold text-[#D95D4C] no-underline transition-colors hover:bg-[#FAD6CB]"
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
