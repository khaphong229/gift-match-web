import { useTranslations } from 'next-intl';
import { ArrowRightIcon, CheckIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

// Smart Price Scan & Value Comparison section.
// Faithful reproduction of Main-xepf.html's side-by-side product teardown and cost breakdown.
export const SmartPriceScanSection = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');

  return (
    <section
      id="price-scan"
      className={`relative mx-auto max-w-[1440px] px-6 py-12 sm:px-12 lg:px-20 lg:py-16 ${
        props.className ?? ''
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold tracking-[0.12em] text-[#EF6B5B] uppercase sm:text-sm">
            {t('pricescan_tag')}
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-[#23272D] sm:text-4xl lg:text-[52px] lg:leading-[54px]">
            {t('pricescan_title')}
          </h2>
        </div>
        <p className="max-w-[420px] text-sm leading-relaxed font-medium text-[#7D828A] sm:text-base">
          {t('pricescan_desc')}
        </p>
      </div>

      {/* Side-by-Side Product Comparison */}
      <div className="relative mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-10">
        {/* Card A (Shopee Mall - Recommended) */}
        <div className="relative flex flex-col gap-3.5 rounded-[30px] bg-white p-5 shadow-[0_0_0_3px_#EF6B5B,0_24px_50px_rgba(10,60,50,0.16)] sm:p-6">
          {/* Product Illustration */}
          <div className="relative flex h-[190px] items-center justify-center rounded-[22px] bg-[#FDF3D8] sm:h-[210px]">
            <svg
              width="100"
              height="100"
              viewBox="0 0 100 100"
              fill="none"
              stroke="#23272D"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M24 44h44v14a22 22 0 0 1-44 0Z" />
              <path d="M68 50h6a8 8 0 0 1 0 16h-8" />
              <path d="M38 34c0-6 6-6 6-12M50 34c0-6 6-6 6-12" />
              <path d="M20 86h52" />
            </svg>
            <span className="absolute top-3.5 left-3.5 rounded-full bg-[#23272D] px-3 py-1 text-xs font-bold text-white">
              {t('pricescan_prod_a_badge')}
            </span>
            <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#EF6B5B] px-3 py-1 text-xs font-bold text-white">
              <CheckIcon size={13} />
              <span>{t('pricescan_prod_a_recommended')}</span>
            </span>
          </div>

          {/* Details */}
          <div className="flex items-end justify-between gap-3 pt-1">
            <div>
              <div className="text-base font-bold text-[#23272D] sm:text-lg">
                {t('pricescan_prod_a_title')}
              </div>
              <div className="text-xs font-semibold text-[#7D828A] sm:text-sm">
                {t('pricescan_prod_a_meta')}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-extrabold text-[#23272D] sm:text-3xl">
                {t('pricescan_prod_a_price')}
              </div>
              <div className="text-xs font-bold text-[#7D828A]">{t('pricescan_prod_a_unit')}</div>
            </div>
          </div>

          {/* Value Score Meter */}
          <div className="flex items-center gap-3 pt-1">
            <span className="text-xs font-bold text-[#7D828A] sm:text-sm">
              {t('pricescan_score_label')}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F3EFE6]">
              <div className="h-full w-[87%] rounded-full bg-[#EF6B5B]" />
            </div>
            <b className="text-base font-bold text-[#23272D] sm:text-lg">
              {t('pricescan_prod_a_score')}
            </b>
          </div>
        </div>

        {/* VS Badge in the Center */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 hidden h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#ECE6DA] bg-[#FDF3D8] text-xl font-black text-[#23272D] shadow-[0_0_0_8px_#FCF9F2,0_12px_26px_rgba(28,31,38,0.12)] md:flex">
          VS
        </div>

        {/* Card B (TikTok Shop) */}
        <div className="relative flex flex-col gap-3.5 rounded-[30px] bg-white p-5 shadow-[0_14px_34px_rgba(28,31,38,0.08)] sm:p-6">
          {/* Product Illustration */}
          <div className="relative flex h-[190px] items-center justify-center rounded-[22px] bg-[#F3EFE6] sm:h-[210px]">
            <svg
              width="100"
              height="100"
              viewBox="0 0 100 100"
              fill="none"
              stroke="#7D828A"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M24 44h44v14a22 22 0 0 1-44 0Z" />
              <path d="M68 50h6a8 8 0 0 1 0 16h-8" />
              <path d="M38 34c0-6 6-6 6-12M50 34c0-6 6-6 6-12" />
              <path d="M20 86h52" />
            </svg>
            <span className="absolute top-3.5 left-3.5 rounded-full bg-[#F3EFE6] px-3 py-1 text-xs font-bold text-[#23272D]">
              {t('pricescan_prod_b_badge')}
            </span>
          </div>

          {/* Details */}
          <div className="flex items-end justify-between gap-3 pt-1">
            <div>
              <div className="text-base font-bold text-[#23272D] sm:text-lg">
                {t('pricescan_prod_b_title')}
              </div>
              <div className="text-xs font-semibold text-[#7D828A] sm:text-sm">
                {t('pricescan_prod_b_meta')}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-extrabold text-[#23272D] sm:text-3xl">
                {t('pricescan_prod_b_price')}
              </div>
              <div className="text-xs font-bold text-[#7D828A]">{t('pricescan_prod_b_unit')}</div>
            </div>
          </div>

          {/* Value Score Meter */}
          <div className="flex items-center gap-3 pt-1">
            <span className="text-xs font-bold text-[#7D828A] sm:text-sm">
              {t('pricescan_score_label')}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F3EFE6]">
              <div className="h-full w-[72%] rounded-full bg-[#7D828A]" />
            </div>
            <b className="text-base font-bold text-[#23272D] sm:text-lg">
              {t('pricescan_prod_b_score')}
            </b>
          </div>
        </div>
      </div>

      {/* Breakdown Explanation Card */}
      <div className="mt-8 flex flex-col gap-5 rounded-[30px] bg-white p-6 shadow-[0_14px_34px_rgba(28,31,38,0.08)] sm:p-7">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div className="text-xl font-bold text-[#23272D] sm:text-2xl">
            {t('pricescan_diff_title')}
          </div>
          <span className="text-xs font-semibold text-[#7D828A] sm:text-sm">
            {t('pricescan_diff_subtitle')}
          </span>
        </div>

        {/* 3-Part Multi Segment Percentage Bar */}
        <div className="flex h-13 overflow-hidden rounded-2xl text-xs font-bold sm:text-sm">
          <div className="flex w-[55%] items-center justify-between bg-[#EF6B5B] px-4 text-white">
            <span className="truncate">{t('pricescan_bar_raw')}</span>
            <span className="text-base font-extrabold">55%</span>
          </div>
          <div className="flex w-[25%] items-center justify-between bg-[#FDF3D8] px-4 text-[#23272D]">
            <span className="truncate">{t('pricescan_bar_pack')}</span>
            <span className="text-base font-extrabold">25%</span>
          </div>
          <div className="flex w-[20%] items-center justify-between bg-[#FDE8E1] px-4 text-[#D95D4C]">
            <span className="truncate">{t('pricescan_bar_brand')}</span>
            <span className="text-base font-extrabold">20%</span>
          </div>
        </div>

        {/* User Sentiment Badges */}
        <div className="flex flex-wrap gap-2 pt-1">
          <span className="rounded-full bg-[#FDE8E1] px-3.5 py-2 text-xs font-bold text-[#D95D4C] sm:text-[13px]">
            {t('pricescan_quote_a1')}
          </span>
          <span className="rounded-full bg-[#FDE8E1] px-3.5 py-2 text-xs font-bold text-[#D95D4C] sm:text-[13px]">
            {t('pricescan_quote_a2')}
          </span>
          <span className="rounded-full bg-[#F3EFE6] px-3.5 py-2 text-xs font-bold text-[#7D828A] sm:text-[13px]">
            {t('pricescan_quote_b1')}
          </span>
          <span className="rounded-full bg-[#F3EFE6] px-3.5 py-2 text-xs font-bold text-[#7D828A] sm:text-[13px]">
            {t('pricescan_quote_b2')}
          </span>
        </div>

        {/* Conclusion Banner */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4 text-[#23272D] sm:flex-row sm:px-6 sm:py-4.5">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-[#FDF3D8] px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#7A5300] uppercase">
              {t('pricescan_conclusion_tag')}
            </span>
            <span className="text-base font-bold sm:text-lg">{t('pricescan_conclusion_text')}</span>
          </div>
          <Link
            href="/dang-ky"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#EF6B5B] px-5 text-sm font-bold text-white no-underline transition-colors hover:bg-[#D95D4C]"
          >
            <span>{t('pricescan_conclusion_cta')}</span>
            <ArrowRightIcon size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
};
