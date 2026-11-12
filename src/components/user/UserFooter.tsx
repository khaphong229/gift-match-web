import { useTranslations } from 'next-intl';
import { GigiMark } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

// Standard User Footer for GiftMatch pages conforming to HTML mockups. / export const
export const UserFooter = (props: { className?: string }) => {
  const t = useTranslations('UserFooter');
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={`mt-auto shrink-0 border-t border-[#2C313E] bg-[#1C1F26] px-6 py-12 text-white sm:px-12 lg:px-28 ${
        props.className ?? ''
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 md:flex-row md:gap-16 lg:gap-20">
        {/* Brand Information Column */}
        <div className="flex max-w-sm flex-col gap-3.5">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-2xl font-bold tracking-[-0.02em] text-white no-underline"
          >
            <GigiMark size={32} />
            <span>
              Gift<span className="text-[#8FD3C7]">Match</span>
            </span>
          </Link>
          <p className="m-0 text-xs leading-relaxed text-[#A9AEB8] sm:text-[13px]">
            {t('brand_description')}
          </p>
        </div>

        {/* Links Navigation Columns */}
        <div className="grid w-full grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-14 md:w-auto">
          {/* Column 1: Sản phẩm */}
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-bold tracking-wide text-white">
              {t('section_products')}
            </span>
            <Link
              href="/dashboard/recipients/form"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_gift_matching')}
            </Link>
            <Link
              href="/dashboard/nguoi-nhan"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_gift_crm')}
            </Link>
            <Link
              href="/dashboard/calendar"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_reminders')}
            </Link>
            <Link
              href="/dashboard/price-scan"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_price_scan')}
            </Link>
          </div>

          {/* Column 2: Khám phá */}
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-bold tracking-wide text-white">
              {t('section_discover')}
            </span>
            <Link
              href="/dashboard/fortune/zodiac"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_zodiac')}
            </Link>
            <Link
              href="/dashboard/fortune/numerology"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_numerology')}
            </Link>
            <Link
              href="/dashboard/fortune/tarot"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_tarot')}
            </Link>
            <Link
              href="/dashboard/seasons"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_season_gifts')}
            </Link>
          </div>

          {/* Column 3: GiftMatch */}
          <div className="col-span-2 flex flex-col gap-2.5 sm:col-span-1">
            <span className="text-sm font-bold tracking-wide text-white">
              {t('section_company')}
            </span>
            <Link
              href="/dashboard/wallet"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_all_features')}
            </Link>
            <Link
              href="/enterprise"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_enterprise')}
            </Link>
            <Link
              href="/terms"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_terms')}
            </Link>
            <Link
              href="/privacy"
              className="text-sm font-medium text-[#A9AEB8] transition-colors hover:text-white"
            >
              {t('link_privacy')}
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Sub-bar */}
      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-[#2C313E] pt-6 text-xs text-[#8E94A0] sm:flex-row">
        <div suppressHydrationWarning>{t('copyright', { year: currentYear })}</div>
        <div>Made with ❤️ for Vietnam</div>
      </div>
    </footer>
  );
};
