'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { SparkleIcon } from '@/components/icons';
import { HeroMadlibsBox } from './HeroMadlibsBox';
import { LandingHeader } from './LandingHeader';

// Hero section for the unauthenticated landing page.
// Exact replication of Main-xepf.html hero with emerald background,
// decorative curved geometry, Mad-libs selector, and floating GiGi mascot cards.
export const LandingHero = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');

  return (
    <section
      className={`relative min-h-[820px] overflow-hidden bg-[#FCF9F2] text-[#23272D] ${
        props.className ?? ''
      }`}
    >
      {/* Background Decorative SVG Graphic */}
      <svg
        width="1440"
        height="900"
        viewBox="0 0 1440 900"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-80"
      >
        <circle cx="1180" cy="330" r="290" fill="#FDE8E1" opacity=".6" />
        <circle cx="1260" cy="160" r="70" fill="#FDF3D8" />
        <circle cx="900" cy="700" r="40" fill="#F3EFE6" />
        <path d="M-40 760 C 200 640 360 820 620 700" fill="none" stroke="#ECE6DA" strokeWidth="2" />
        <path
          d="M760 90 C 900 40 1000 140 1120 80"
          fill="none"
          stroke="#EF6B5B"
          strokeWidth="2"
          strokeDasharray="6 8"
          opacity=".45"
        />
      </svg>

      {/* Top Navigation */}
      <LandingHeader />

      {/* Main Hero Container */}
      <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-6 pt-10 pb-20 lg:grid-cols-12 lg:px-16 lg:pt-14">
        {/* Left Column: Heading & Mad-libs */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* Pill Badge */}
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#ECE6DA] bg-[#FDE8E1] px-3.5 py-1.5 text-xs font-bold text-[#D95D4C] sm:text-[13px]">
            <SparkleIcon size={14} className="text-[#EF6B5B]" />
            <span>{t('hero_badge')}</span>
          </div>

          {/* Large Hero Headline */}
          <h1 className="text-4xl font-extrabold tracking-tight text-[#23272D] sm:text-6xl sm:leading-[1.08] lg:text-[72px] lg:leading-[76px]">
            {t('hero_title_1')}
            <br />
            <span className="text-[#EF6B5B]">{t('hero_title_2')}</span>
            {t('hero_title_3')}
          </h1>

          {/* Subtitle */}
          <p className="max-w-[580px] text-base leading-relaxed font-medium text-[#7D828A] sm:text-lg sm:leading-8">
            {t('hero_subtitle')}
          </p>

          {/* Interactive Mad-libs Query Box */}
          <HeroMadlibsBox />
        </div>

        {/* Right Column: GiGi Mascot with Floating Cards */}
        <div className="relative flex justify-center lg:col-span-5">
          <div className="relative h-[480px] w-full max-w-[460px] sm:h-[580px]">
            {/* GiGi Mascot Main Image */}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 transition-transform duration-500 hover:scale-105">
              <Image
                src="/assets/gigi-default.svg"
                alt="GiGi – trợ lý tặng quà"
                width={340}
                height={340}
                priority
                className="h-64 w-64 sm:h-[340px] sm:w-[340px]"
              />
            </div>

            {/* Floating Card 1: Top Notification (Butter Yellow) */}
            <div className="absolute top-2 right-2 rounded-[18px_18px_18px_4px] border border-[#ECE6DA] bg-[#FDF3D8] px-4 py-2.5 text-sm font-bold text-[#23272D] shadow-[0_12px_30px_rgba(35,39,45,0.10)] sm:right-6 sm:text-[15px]">
              {t('floating_reminder')}
            </div>

            {/* Floating Card 2: Left Match Score Card */}
            <div className="absolute top-[280px] left-0 flex w-[300px] items-center gap-3.5 rounded-[22px] border border-[#ECE6DA] bg-white p-3.5 shadow-[0_18px_40px_rgba(35,39,45,0.10)] transition-transform hover:-translate-y-1 sm:top-[330px] sm:w-[330px] sm:p-4">
              <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[14px] bg-[#FDE8E1]">
                <svg
                  width="38"
                  height="38"
                  viewBox="0 0 100 100"
                  fill="none"
                  stroke="#23272D"
                  strokeWidth="2.2"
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
                <div className="truncate text-sm font-bold text-[#23272D]">
                  {t('floating_product_title')}
                </div>
                <div className="text-xs font-semibold text-[#7D828A] sm:text-[13px]">
                  {t('floating_product_meta')}
                </div>
              </div>

              {/* Circular Match Gauge */}
              <div
                aria-label="Độ phù hợp 9.4 trên 10"
                className="relative h-[68px] w-[68px] shrink-0"
              >
                <svg width="68" height="68" viewBox="0 0 70 70" aria-hidden="true">
                  <circle
                    cx="35.0"
                    cy="35.0"
                    r="27.0"
                    fill="#FFFFFF"
                    stroke="#F3EFE6"
                    strokeWidth="10"
                  />
                  <circle
                    cx="35.0"
                    cy="35.0"
                    r="27.0"
                    fill="none"
                    stroke="#EF6B5B"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray="169.6"
                    strokeDashoffset="10.2"
                    transform="rotate(-90 35.0 35.0)"
                  />
                  <circle
                    cx="35.0"
                    cy="35.0"
                    r="33.0"
                    fill="none"
                    stroke="#ECE6DA"
                    strokeWidth="1.5"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg leading-none font-bold text-[#23272D]">
                    {t('floating_match_score')}
                  </span>
                  <span className="text-[9px] font-bold text-[#7D828A]">
                    {t('floating_match_label')}
                  </span>
                </div>
              </div>
            </div>

            {/* Floating Card 3: Bottom Astrological Pill */}
            <div className="absolute right-0 bottom-2 flex items-center gap-2.5 rounded-[18px] border border-[#ECE6DA] bg-white px-4 py-3 text-[#23272D] shadow-[0_12px_30px_rgba(35,39,45,0.10)] sm:right-4">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#EF6B5B"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="shrink-0"
              >
                <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z" />
              </svg>
              <span className="text-xs font-bold sm:text-sm">{t('floating_astrology')}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
