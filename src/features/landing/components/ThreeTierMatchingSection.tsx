import { useTranslations } from 'next-intl';
import { CheckIcon } from '@/components/icons';

// 3-Tier Gift Matching Section.
// Replicates Main-xepf.html's "GIFT MATCHING 3 TẦNG" section with
// smooth wave transitions and high-fidelity recommendation breakdown card.
export const ThreeTierMatchingSection = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');

  return (
    <div id="features" className={`relative bg-[#FCF9F2] ${props.className ?? ''}`}>
      {/* Content Container */}
      <section className="mx-auto max-w-[1440px] px-6 py-8 sm:px-12 lg:px-20 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left Column: 3 Tiers */}
          <div className="flex flex-col gap-4">
            <span className="text-xs font-bold tracking-[0.12em] text-[#EF6B5B] uppercase sm:text-sm">
              {t('tier_tag')}
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#23272D] sm:text-4xl sm:leading-tight lg:text-[44px] lg:leading-[48px]">
              {t('tier_title')}
            </h2>

            <div className="mt-2 flex flex-col gap-3.5">
              {/* Tier 1: Biết rõ */}
              <div className="flex items-center gap-3.5 rounded-[18px] bg-[#FDE8E1] p-3.5 sm:px-4 sm:py-3">
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect
                    x="8"
                    y="14"
                    width="48"
                    height="38"
                    rx="8"
                    fill="#FDE8E1"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="24"
                    cy="29"
                    r="7"
                    fill="#F2B544"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M14 46c1-6 5-9 10-9s9 3 10 9"
                    fill="#F2B544"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="42"
                    cy="27"
                    r="5"
                    fill="#FDE8E1"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M35 40c1-4 3.5-6 7-6s6 2 7 6"
                    fill="#FDE8E1"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M38 46h12"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
                <div className="text-sm leading-snug text-[#23272D] sm:text-base">
                  <b className="font-bold">{t('tier_1_badge')}</b> · {t('tier_1_desc')}
                </div>
              </div>

              {/* Tier 2: Biết ít */}
              <div className="flex items-center gap-3.5 rounded-[18px] bg-[#FDF3D8] p-3.5 sm:px-4 sm:py-3">
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect
                    x="12"
                    y="28"
                    width="40"
                    height="28"
                    rx="6"
                    fill="#FDE8E1"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <rect
                    x="9"
                    y="20"
                    width="46"
                    height="11"
                    rx="4"
                    fill="#EF6B5B"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <rect
                    x="29"
                    y="20"
                    width="6"
                    height="36"
                    fill="#F2B544"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M32 20c-4-9-15-10-13-3 1 3 7 4 13 3Zm0 0c4-9 15-10 13-3-1 3-7 4-13 3Z"
                    fill="#F2B544"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle cx="48" cy="10" r="3" fill="#EF6B5B" />
                  <path d="M14 10l1.5 3 3 1.5-3 1.5L14 19l-1.5-3-3-1.5 3-1.5Z" fill="#F2B544" />
                </svg>
                <div className="text-sm leading-snug text-[#23272D] sm:text-base">
                  <b className="font-bold">{t('tier_2_badge')}</b> · {t('tier_2_desc')}
                </div>
              </div>

              {/* Tier 3: Gần như không biết */}
              <div className="flex items-center gap-3.5 rounded-[18px] bg-[#FDE8E1] p-3.5 sm:px-4 sm:py-3">
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r="24"
                    fill="#23272D"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M40 18a14 14 0 1 0 6 22 11 11 0 0 1-6-22Z"
                    fill="#F2B544"
                    stroke="#23272D"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle cx="20" cy="22" r="1.8" fill="#FFFFFF" />
                  <circle cx="18" cy="40" r="1.4" fill="#FFFFFF" />
                  <path
                    d="M24 30l1.2 2.4 2.4 1.2-2.4 1.2L24 37l-1.2-2.4-2.4-1.2 2.4-1.2Z"
                    fill="#FDE8E1"
                  />
                </svg>
                <div className="text-sm leading-snug text-[#23272D] sm:text-base">
                  <b className="font-bold">{t('tier_3_badge')}</b> · {t('tier_3_desc')}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Recommendation Breakdown Card */}
          <div className="flex flex-col gap-4 rounded-[32px] bg-white p-6 shadow-[0_24px_60px_rgba(28,31,38,0.12)] sm:p-7">
            {/* Header info row */}
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="flex h-[96px] w-[96px] shrink-0 items-center justify-center rounded-[20px] bg-[#FDE8E1] sm:h-[110px] sm:w-[110px]">
                <svg
                  width="72"
                  height="72"
                  viewBox="0 0 100 100"
                  fill="none"
                  stroke="#23272D"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M30 60h40l-6 28H36Z" />
                  <path d="M50 60V36" />
                  <path d="M50 44c-12 0-18-8-18-18 10 0 18 6 18 18Z" />
                  <path d="M50 40c10 0 16-8 16-16-10 0-16 6-16 16Z" />
                </svg>
              </div>

              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-bold tracking-[0.1em] text-[#EF6B5B] uppercase sm:text-xs">
                  {t('match_card_badge')}
                </span>
                <div className="mt-1 text-lg leading-tight font-bold text-[#23272D] sm:text-[22px]">
                  {t('match_product_title')}
                </div>
                <div className="mt-1.5 text-xl font-extrabold text-[#23272D] sm:text-2xl">
                  {t('match_product_price')}
                </div>
              </div>

              {/* Large circular gauge */}
              <div
                aria-label="Độ phù hợp 9.4 trên 10"
                className="relative h-[90px] w-[90px] shrink-0 sm:h-[104px] sm:w-[104px]"
              >
                <svg width="100%" height="100%" viewBox="0 0 104 104" aria-hidden="true">
                  <circle
                    cx="52.0"
                    cy="52.0"
                    r="44.0"
                    fill="#FFFFFF"
                    stroke="#F3EFE6"
                    strokeWidth="10"
                  />
                  <circle
                    cx="52.0"
                    cy="52.0"
                    r="44.0"
                    fill="none"
                    stroke="#EF6B5B"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray="276.5"
                    strokeDashoffset="16.6"
                    transform="rotate(-90 52.0 52.0)"
                  />
                  <circle
                    cx="52.0"
                    cy="52.0"
                    r="50.0"
                    fill="none"
                    stroke="#ECE6DA"
                    strokeWidth="1.5"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl leading-none font-bold text-[#23272D] sm:text-3xl">
                    9.4
                  </span>
                  <span className="text-[10px] font-bold text-[#7D828A]">/10 PHÙ HỢP</span>
                </div>
              </div>
            </div>

            {/* Checkmark criteria list */}
            <div className="flex flex-col gap-2 pt-2">
              <div className="flex items-start gap-2.5">
                <CheckIcon size={16} className="mt-0.5 shrink-0 text-[#EF6B5B]" />
                <span className="text-xs leading-relaxed font-semibold text-[#23272D] sm:text-sm">
                  {t('match_check_1')}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckIcon size={16} className="mt-0.5 shrink-0 text-[#EF6B5B]" />
                <span className="text-xs leading-relaxed font-semibold text-[#23272D] sm:text-sm">
                  {t('match_check_2')}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckIcon size={16} className="mt-0.5 shrink-0 text-[#EF6B5B]" />
                <span className="text-xs leading-relaxed font-semibold text-[#23272D] sm:text-sm">
                  {t('match_check_3')}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckIcon size={16} className="mt-0.5 shrink-0 text-[#EF6B5B]" />
                <span className="text-xs leading-relaxed font-semibold text-[#23272D] sm:text-sm">
                  {t('match_check_4')}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckIcon size={16} className="mt-0.5 shrink-0 text-[#EF6B5B]" />
                <span className="text-xs leading-relaxed font-semibold text-[#23272D] sm:text-sm">
                  {t('match_check_5')}
                </span>
              </div>
            </div>

            {/* Emotional meaning callout pill */}
            <div className="rounded-2xl bg-[#FDE8E1] p-3 text-center text-sm font-semibold text-[#D95D4C] sm:p-3.5 sm:text-base">
              {t('match_quote')}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
