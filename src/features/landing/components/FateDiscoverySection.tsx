'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

const ZODIAC_SIGNS = [
  'Bạch Dương',
  'Kim Ngưu',
  'Song Tử',
  'Cự Giải',
  'Sư Tử',
  'Xử Nữ',
  'Thiên Bình',
  'Bọ Cạp',
  'Nhân Mã',
  'Ma Kết',
  'Bảo Bình',
  'Song Ngư',
];

// Astrological Destiny Discovery section.
// Deep navy starfield atmosphere with weekly horoscope meters and gift recommendations.
export const FateDiscoverySection = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');

  const [activeTab, setActiveTab] = useState<'overview' | 'love' | 'career' | 'finance' | 'health'>(
    'overview',
  );
  const [selectedZodiac, setSelectedZodiac] = useState('Ma Kết');

  return (
    <div id="fate" className={`relative bg-[#14213D] text-white ${props.className ?? ''}`}>
      {/* Curved wave transition into dark navy */}
      <div
        aria-hidden="true"
        className="relative -mt-1 h-[70px] w-full overflow-hidden bg-[#14213D] sm:h-[110px]"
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

      {/* Main section */}
      <section className="relative mx-auto max-w-[1440px] overflow-hidden px-6 pt-6 pb-20 sm:px-12 lg:px-20">
        {/* Starfield SVG overlay */}
        <svg
          width="1440"
          height="760"
          viewBox="0 0 1440 760"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
        >
          <circle cx="337" cy="428" r="1.2" fill="#FFFFFF" opacity="0.4" />
          <circle cx="1300" cy="288" r="1" fill="#FFFFFF" opacity="0.25" />
          <circle cx="972" cy="524" r="0.8" fill="#FFFFFF" opacity="0.6" />
          <circle cx="1080" cy="241" r="0.8" fill="#FFFFFF" opacity="0.25" />
          <circle cx="296" cy="237" r="0.8" fill="#FFFFFF" opacity="0.6" />
          <circle cx="86" cy="447" r="1.2" fill="#FFFFFF" opacity="0.4" />
          <circle cx="1261" cy="452" r="0.8" fill="#FFFFFF" opacity="0.4" />
          <circle cx="181" cy="127" r="0.8" fill="#FFFFFF" opacity="0.4" />
          <circle cx="1260" cy="120" r="260" fill="#1A2A4D" />
        </svg>

        <div className="relative z-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left: Copy & Actions */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <span className="text-xs font-bold tracking-[0.12em] text-[#F2B544] uppercase sm:text-sm">
              {t('destiny_tag')}
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[52px] lg:leading-[54px]">
              {t('destiny_title')}
            </h2>
            <p className="text-sm leading-relaxed font-medium text-[#C9D1E8] sm:text-base">
              {t('destiny_desc')}
            </p>

            {/* Bullet list with gold dots */}
            <div className="mt-1 flex flex-col gap-2.5">
              <div className="flex items-center gap-3 text-sm font-semibold text-white sm:text-[15px]">
                <span className="h-2 w-2 rounded-full bg-[#F2B544]" />
                <span>{t('destiny_bullet_1')}</span>
              </div>
              <div className="flex items-center gap-3 text-sm font-semibold text-white sm:text-[15px]">
                <span className="h-2 w-2 rounded-full bg-[#F2B544]" />
                <span>{t('destiny_bullet_2')}</span>
              </div>
              <div className="flex items-center gap-3 text-sm font-semibold text-white sm:text-[15px]">
                <span className="h-2 w-2 rounded-full bg-[#F2B544]" />
                <span>{t('destiny_bullet_3')}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-3 flex flex-wrap gap-3">
              <Link
                href="/dang-ky"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#F2B544] px-6 text-sm font-bold text-[#1C1F26] no-underline transition-transform hover:scale-105"
              >
                <span>{t('destiny_cta_12')}</span>
                <ArrowRightIcon size={16} />
              </Link>
              <Link
                href="/dang-ky"
                className="inline-flex h-12 items-center rounded-full border-[1.5px] border-white/35 px-6 text-sm font-bold text-white no-underline transition-colors hover:bg-white/10"
              >
                <span>{t('destiny_cta_numerology')}</span>
              </Link>
            </div>
          </div>

          {/* Right: Zodiac Card */}
          <div className="lg:col-span-7">
            <div className="flex flex-col gap-4 rounded-[32px] border-[1.5px] border-[#F2B544]/60 bg-gradient-to-br from-[#505992] to-[#173989] p-6 shadow-[0_0_0_8px_rgba(242,181,68,0.08),0_30px_70px_rgba(0,0,0,0.4)] sm:p-7">
              {/* Header */}
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#F2B544] sm:h-16 sm:w-16">
                  <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true">
                    <line
                      x1="8"
                      y1="19"
                      x2="12"
                      y2="20"
                      stroke="#1C1F26"
                      strokeWidth="1.5"
                      opacity=".7"
                    />
                    <line
                      x1="12"
                      y1="20"
                      x2="23"
                      y2="16"
                      stroke="#1C1F26"
                      strokeWidth="1.5"
                      opacity=".7"
                    />
                    <line
                      x1="23"
                      y1="16"
                      x2="29"
                      y2="19"
                      stroke="#1C1F26"
                      strokeWidth="1.5"
                      opacity=".7"
                    />
                    <line
                      x1="29"
                      y1="19"
                      x2="29"
                      y2="24"
                      stroke="#1C1F26"
                      strokeWidth="1.5"
                      opacity=".7"
                    />
                    <circle cx="8" cy="19" r="3.6" fill="#1C1F26" />
                    <circle cx="12" cy="20" r="2.6" fill="#1C1F26" />
                    <circle cx="23" cy="16" r="3.6" fill="#1C1F26" />
                    <circle cx="29" cy="19" r="2.6" fill="#1C1F26" />
                    <circle cx="29" cy="24" r="3.6" fill="#1C1F26" />
                  </svg>
                </div>
                <div className="flex-1">
                  <div className="text-xl font-bold text-white sm:text-2xl">{selectedZodiac}</div>
                  <div className="text-xs font-semibold text-[#C9D1E8] sm:text-sm">
                    {t('zodiac_capricorn_date')}
                  </div>
                </div>
                <span className="rounded-full bg-[#8FD3C7]/20 px-3 py-1.5 text-xs font-bold text-[#8FD3C7]">
                  {t('zodiac_recipient_tag')}
                </span>
              </div>

              {/* Sub-tabs */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('overview');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'overview'
                      ? 'bg-[#F2B544] text-[#1C1F26]'
                      : 'bg-[#0F1A30]/55 text-[#C9D1E8] hover:bg-[#0F1A30]'
                  }`}
                >
                  {t('zodiac_tab_overview')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('love');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'love'
                      ? 'bg-[#F2B544] text-[#1C1F26]'
                      : 'bg-[#0F1A30]/55 text-[#C9D1E8] hover:bg-[#0F1A30]'
                  }`}
                >
                  {t('zodiac_tab_love')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('career');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'career'
                      ? 'bg-[#F2B544] text-[#1C1F26]'
                      : 'bg-[#0F1A30]/55 text-[#C9D1E8] hover:bg-[#0F1A30]'
                  }`}
                >
                  {t('zodiac_tab_career')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('finance');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'finance'
                      ? 'bg-[#F2B544] text-[#1C1F26]'
                      : 'bg-[#0F1A30]/55 text-[#C9D1E8] hover:bg-[#0F1A30]'
                  }`}
                >
                  {t('zodiac_tab_finance')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('health');
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    activeTab === 'health'
                      ? 'bg-[#F2B544] text-[#1C1F26]'
                      : 'bg-[#0F1A30]/55 text-[#C9D1E8] hover:bg-[#0F1A30]'
                  }`}
                >
                  {t('zodiac_tab_health')}
                </button>
              </div>

              {/* Weekly Highlight Quote */}
              <div className="text-lg leading-snug font-bold text-white sm:text-[22px]">
                {t('zodiac_quote')}
              </div>
              <p className="text-xs leading-relaxed text-[#C9D1E8] sm:text-sm">
                {t('zodiac_advice')}
              </p>

              {/* 4 Score Progress Indicators */}
              <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                <div className="rounded-xl bg-[#14213D] p-2.5">
                  <div className="text-xs font-bold text-[#C9D1E8]">{t('zodiac_tab_love')}</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full w-[60%] bg-[#8FD3C7]" />
                    </div>
                    <b className="text-sm font-bold text-white">3</b>
                  </div>
                </div>

                <div className="rounded-xl bg-[#14213D] p-2.5">
                  <div className="text-xs font-bold text-[#C9D1E8]">{t('zodiac_tab_career')}</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full w-[100%] bg-[#F2B544]" />
                    </div>
                    <b className="text-sm font-bold text-white">5</b>
                  </div>
                </div>

                <div className="rounded-xl bg-[#14213D] p-2.5">
                  <div className="text-xs font-bold text-[#C9D1E8]">{t('zodiac_tab_finance')}</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full w-[80%] bg-[#F2B544]" />
                    </div>
                    <b className="text-sm font-bold text-white">4</b>
                  </div>
                </div>

                <div className="rounded-xl bg-[#14213D] p-2.5">
                  <div className="text-xs font-bold text-[#C9D1E8]">{t('zodiac_tab_health')}</div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full w-[60%] bg-[#8FD3C7]" />
                    </div>
                    <b className="text-sm font-bold text-white">3</b>
                  </div>
                </div>
              </div>

              {/* GiGi Suggestion Callout */}
              <div className="flex items-start gap-3 rounded-[18px] bg-[#F2B544] p-3 text-[#1C1F26] sm:p-3.5">
                <span className="shrink-0 text-xs font-extrabold tracking-wider uppercase">
                  {t('zodiac_suggestion_tag')}
                </span>
                <span className="text-xs leading-relaxed font-semibold sm:text-sm">
                  {t('zodiac_suggestion_text')}
                </span>
              </div>

              {/* Link */}
              <Link
                href="/dang-ky"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F2B544] hover:underline sm:text-sm"
              >
                <span>{t('zodiac_read_full')}</span>
                <ArrowRightIcon size={14} />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom 12 Zodiac Pills */}
        <div className="relative z-10 mt-10 flex flex-wrap justify-between gap-1.5 sm:gap-2">
          {ZODIAC_SIGNS.map((sign) => {
            const isSelected = selectedZodiac === sign;
            return (
              <button
                key={sign}
                type="button"
                onClick={() => {
                  setSelectedZodiac(sign);
                }}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition-all sm:text-[13px] ${
                  isSelected
                    ? 'bg-[#F2B544] text-[#1C1F26] shadow-md'
                    : 'bg-white/6 text-[#C9D1E8] hover:bg-white/12'
                }`}
              >
                {sign}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
