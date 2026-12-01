import { useTranslations } from 'next-intl';
import { GigiMark } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

// Dark theme footer for the unauthenticated landing page matching Main-xepf.html.
export const LandingFooter = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');

  return (
    <footer
      id="business"
      className={`border-t border-[#ECE6DA] bg-white text-[#23272D] ${props.className ?? ''}`}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-6 py-12 sm:px-12 md:flex-row md:items-start md:justify-between lg:px-20 lg:py-16">
        {/* Brand Information */}
        <div className="flex max-w-[360px] flex-col gap-3">
          <div className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#23272D]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] p-1">
              <GigiMark size={28} />
            </div>
            <span>
              Gift<span className="text-[#EF6B5B]">Match</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#7D828A] sm:text-sm">
            {t('footer_brand_desc')}
          </p>
        </div>

        {/* Navigation Link Columns */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-14">
          {/* Column 1: Sản phẩm */}
          <div className="flex flex-col gap-3">
            <b className="text-sm font-bold tracking-wider text-[#23272D] uppercase">
              {t('footer_col_products')}
            </b>
            <Link
              href="#features"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_matching')}
            </Link>
            <Link
              href="#crm"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_crm')}
            </Link>
            <Link
              href="#crm"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_calendar')}
            </Link>
            <Link
              href="#price-scan"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_pricescan')}
            </Link>
          </div>

          {/* Column 2: Khám phá */}
          <div className="flex flex-col gap-3">
            <b className="text-sm font-bold tracking-wider text-[#23272D] uppercase">
              {t('footer_col_discovery')}
            </b>
            <Link
              href="#fate"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_zodiac')}
            </Link>
            <Link
              href="#fate"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_numerology')}
            </Link>
            <Link
              href="#fate"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_tarot')}
            </Link>
            <Link
              href="#features"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_season')}
            </Link>
          </div>

          {/* Column 3: GiftMatch */}
          <div className="flex flex-col gap-3">
            <b className="text-sm font-bold tracking-wider text-[#23272D] uppercase">
              {t('footer_col_company')}
            </b>
            <Link
              href="#features"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_all_features')}
            </Link>
            <Link
              href="#business"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_enterprise')}
            </Link>
            <Link
              href="/terms"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_terms')}
            </Link>
            <Link
              href="/privacy"
              className="text-sm font-semibold text-[#7D828A] no-underline transition-colors hover:text-[#EF6B5B]"
            >
              {t('footer_link_privacy')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
