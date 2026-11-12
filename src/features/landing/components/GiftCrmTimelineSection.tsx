'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ArrowRightIcon, CheckIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

type RecipientKey = 'lan' | 'minh' | 'me';

// Gift CRM & Smart Reminder Timeline Section.
// Exact replication of Main-xepf.html's T-14 to T-0 planning stepper and recipient dossiers.
export const GiftCrmTimelineSection = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');
  const [activeRecipient, setActiveRecipient] = useState<RecipientKey>('lan');

  return (
    <div id="crm" className={`relative bg-[#F7F5F0] text-[#1C1F26] ${props.className ?? ''}`}>
      {/* Slanted Transition from Dark Navy to Off-White */}
      <div
        aria-hidden="true"
        className="relative -mt-1 h-[60px] w-full overflow-hidden bg-[#F7F5F0] sm:h-[100px]"
      >
        <svg
          width="1440"
          height="110"
          viewBox="0 0 1440 110"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <path d="M0 0 H1440 V90 L0 20 Z" fill="#14213D" />
        </svg>
      </div>

      <section className="mx-auto max-w-[1440px] px-6 py-12 sm:px-12 lg:px-20 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Heading & 3 Feature Bullets */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <span className="text-xs font-bold tracking-[0.12em] text-[#0A5F52] uppercase sm:text-sm">
              {t('crm_tag')}
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#1C1F26] sm:text-4xl lg:text-[52px] lg:leading-[54px]">
              {t('crm_title')}
            </h2>
            <p className="text-sm leading-relaxed font-medium text-[#5B6170] sm:text-base">
              {t('crm_desc')}
            </p>

            {/* 3 Cards */}
            <div className="mt-2 flex flex-col gap-2.5">
              <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect
                    x="10"
                    y="14"
                    width="44"
                    height="40"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M10 26h44V22a8 8 0 0 0-8-8H18a8 8 0 0 0-8 8Z"
                    fill="#D9573D"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M22 9v9M42 9v9"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M32 47c-7-5-8-10-4.5-12 2-1 3.5 0 4.5 1.5 1-1.5 2.5-2.5 4.5-1.5 3.5 2 2.5 7-4.5 12Z"
                    fill="#F2B544"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="text-sm font-bold text-[#1C1F26] sm:text-base">
                  {t('crm_feature_1')}
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
                <svg
                  width="34"
                  height="34"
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
                    fill="#ECEEFB"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="24"
                    cy="29"
                    r="7"
                    fill="#F2B544"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M14 46c1-6 5-9 10-9s9 3 10 9"
                    fill="#F2B544"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="42"
                    cy="27"
                    r="5"
                    fill="#8FD3C7"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M35 40c1-4 3.5-6 7-6s6 2 7 6"
                    fill="#8FD3C7"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M38 46h12"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
                <span className="text-sm font-bold text-[#1C1F26] sm:text-base">
                  {t('crm_feature_2')}
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect
                    x="8"
                    y="16"
                    width="48"
                    height="34"
                    rx="6"
                    fill="#ECEEFB"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d="M8 18l24 18 24-18"
                    fill="none"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="46"
                    cy="44"
                    r="8"
                    fill="#F2B544"
                    stroke="#1C1F26"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path d="M46 40v8M42 44h8" stroke="#1C1F26" strokeWidth="2" />
                </svg>
                <span className="text-sm font-bold text-[#1C1F26] sm:text-base">
                  {t('crm_feature_3')}
                </span>
              </div>
            </div>

            {/* Action Button */}
            <div className="pt-2">
              <Link
                href="/dang-ky"
                className="inline-flex h-13 items-center gap-2 rounded-full bg-[#0E7C6B] px-7 text-sm font-bold text-white no-underline transition-transform hover:scale-105"
              >
                <span>{t('crm_cta')}</span>
                <ArrowRightIcon size={16} />
              </Link>
            </div>
          </div>

          {/* Right Column: Timeline Card Preview with Stepper */}
          <div className="relative lg:col-span-7">
            {/* Soft Green Backdrop Layer */}
            <div className="absolute top-6 -right-3 -bottom-3 left-6 rounded-[34px] bg-[#0E7C6B]/15" />

            {/* Main Interactive Card */}
            <div className="relative flex flex-col gap-4 rounded-[34px] bg-white p-6 shadow-[0_30px_70px_rgba(10,60,50,0.18)] sm:p-7">
              {/* Recipient Profile Selector Tabs */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveRecipient('lan');
                  }}
                  className={`inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-xs font-bold transition-all sm:text-sm ${
                    activeRecipient === 'lan'
                      ? 'bg-[#14213D] text-white shadow-sm'
                      : 'bg-[#F7F5F0] text-[#1C1F26] hover:bg-[#EFECE6]'
                  }`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#4F5BD5] text-[10px] font-bold text-white ring-2 ring-white">
                    LN
                  </span>
                  <span>{t('crm_tab_lan')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveRecipient('minh');
                  }}
                  className={`inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-xs font-bold transition-all sm:text-sm ${
                    activeRecipient === 'minh'
                      ? 'bg-[#14213D] text-white shadow-sm'
                      : 'bg-[#F7F5F0] text-[#1C1F26] hover:bg-[#EFECE6]'
                  }`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0E7C6B] text-[10px] font-bold text-white ring-2 ring-white">
                    MI
                  </span>
                  <span>{t('crm_tab_minh')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveRecipient('me');
                  }}
                  className={`inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-xs font-bold transition-all sm:text-sm ${
                    activeRecipient === 'me'
                      ? 'bg-[#14213D] text-white shadow-sm'
                      : 'bg-[#F7F5F0] text-[#1C1F26] hover:bg-[#EFECE6]'
                  }`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F2B544] text-[10px] font-bold text-[#1C1F26] ring-2 ring-white">
                    MẸ
                  </span>
                  <span>{t('crm_tab_me')}</span>
                </button>
              </div>

              {/* Event Header Banner */}
              <div className="flex items-center gap-4 rounded-2xl bg-[#14213D] p-4 text-white sm:p-5">
                {/* 3 Days Circle Badge */}
                <div className="flex h-18 w-18 shrink-0 flex-col items-center justify-center rounded-full bg-[#F2B544] text-[#1C1F26] sm:h-20 sm:w-20">
                  <span className="text-2xl leading-none font-extrabold sm:text-3xl">
                    {t('crm_countdown_days')}
                  </span>
                  <span className="text-[10px] font-bold tracking-wider">
                    {t('crm_countdown_unit')}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold tracking-[0.12em] text-[#F2B544] uppercase sm:text-xs">
                    {t('crm_event_title')}
                  </div>
                  <div className="truncate text-lg font-bold sm:text-xl">
                    {t('crm_event_recipient')}
                  </div>
                  <div className="truncate text-xs text-[#DCE2F5] sm:text-sm">
                    {t('crm_event_notes')}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xl font-bold sm:text-2xl">4/5</div>
                  <div className="text-[11px] text-[#DCE2F5] sm:text-xs">
                    {t('crm_event_progress')}
                  </div>
                </div>
              </div>

              {/* Stepper Timeline List */}
              <div className="flex flex-col pt-1">
                {/* Step T-14 */}
                <div className="relative flex items-start gap-3.5 pb-4">
                  <span className="absolute top-7 bottom-0 left-3.5 w-0.5 bg-[#0E7C6B]" />
                  <div className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#0E7C6B] text-white">
                    <CheckIcon size={14} />
                  </div>
                  <div className="flex flex-1 items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-[#1C1F26]">
                        {t('crm_step_t14_title')}
                      </div>
                      <div className="text-xs font-semibold text-[#5B6170]">
                        {t('crm_step_t14_desc')}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#5B6170]">T-14</span>
                  </div>
                </div>

                {/* Step T-7 */}
                <div className="relative flex items-start gap-3.5 pb-4">
                  <span className="absolute top-7 bottom-0 left-3.5 w-0.5 bg-[#0E7C6B]" />
                  <div className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#0E7C6B] text-white">
                    <CheckIcon size={14} />
                  </div>
                  <div className="flex flex-1 items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-[#1C1F26]">
                        {t('crm_step_t7_title')}
                      </div>
                      <div className="text-xs font-semibold text-[#5B6170]">
                        {t('crm_step_t7_desc')}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#5B6170]">T-7</span>
                  </div>
                </div>

                {/* Step T-3 (Active) */}
                <div className="relative flex items-start gap-3.5 pb-4">
                  <span className="absolute top-7 bottom-0 left-3.5 w-0.5 bg-[#E2DED6]" />
                  <div className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#F2B544] ring-4 ring-[#F2B544]/25" />
                  <div className="flex flex-1 items-center justify-between rounded-xl bg-[#FBF0D9] p-2.5">
                    <div>
                      <div className="text-sm font-bold text-[#1C1F26]">
                        {t('crm_step_t3_title')}
                      </div>
                      <div className="text-xs font-semibold text-[#5B6170]">
                        {t('crm_step_t3_desc')}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#5B6170]">T-3</span>
                  </div>
                </div>

                {/* Step T-1 */}
                <div className="relative flex items-start gap-3.5 pb-4">
                  <span className="absolute top-7 bottom-0 left-3.5 w-0.5 bg-[#E2DED6]" />
                  <div className="relative z-10 h-7 w-7 rounded-full border-2 border-[#DAD6CE] bg-white" />
                  <div className="flex flex-1 items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-[#5B6170]">
                        {t('crm_step_t1_title')}
                      </div>
                      <div className="text-xs font-semibold text-[#5B6170]">
                        {t('crm_step_t1_desc')}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#5B6170]">T-1</span>
                  </div>
                </div>

                {/* Step T-0 */}
                <div className="relative flex items-start gap-3.5">
                  <div className="relative z-10 h-7 w-7 rounded-full border-2 border-[#DAD6CE] bg-white" />
                  <div className="flex flex-1 items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-[#5B6170]">
                        {t('crm_step_t0_title')}
                      </div>
                      <div className="text-xs font-semibold text-[#5B6170]">
                        {t('crm_step_t0_desc')}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#5B6170]">T-0</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Live Notification Toast */}
            <div className="absolute -top-4 -right-4 z-20 hidden items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_20px_44px_rgba(28,31,38,0.18)] sm:flex">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E7C6B] text-white">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
              </span>
              <div>
                <div className="text-sm font-bold text-[#1C1F26]">{t('crm_toast_title')}</div>
                <div className="text-xs font-semibold text-[#5B6170]">{t('crm_toast_desc')}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
