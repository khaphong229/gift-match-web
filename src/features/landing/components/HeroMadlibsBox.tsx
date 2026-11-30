'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ArrowRightIcon, ChevronDownIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

const RECIPIENT_OPTIONS = ['Sếp', 'Mẹ', 'Người yêu', 'Bạn thân', 'Đồng nghiệp'];
const OCCASION_OPTIONS = ['Sinh nhật', 'Kỷ niệm', '20/10', 'Giáng sinh', 'Tân gia'];
const MEANING_OPTIONS = ['Biết ơn', 'Yêu thương', 'Chúc mừng', 'Khích lệ', 'Tinh tế'];
const BUDGET_OPTIONS = ['300 – 500K', '200 – 500K', '500K – 1Tr', 'Dưới 200K', 'Trên 1Tr'];

// Interactive Mad-libs style gift query box for the landing hero.
// Conforms faithfully to Main-xepf.html.
export const HeroMadlibsBox = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');

  const [recipient, setRecipient] = useState('Sếp');
  const [occasion, setOccasion] = useState('Sinh nhật');
  const [meaning, setMeaning] = useState('Biết ơn');
  const [budget, setBudget] = useState('300 – 500K');

  const [activeMenu, setActiveMenu] = useState<
    'recipient' | 'occasion' | 'meaning' | 'budget' | null
  >(null);

  const toggleMenu = (menu: 'recipient' | 'occasion' | 'meaning' | 'budget') => {
    setActiveMenu(activeMenu === menu ? null : menu);
  };

  return (
    <div
      className={`relative w-full max-w-[640px] rounded-[28px] border border-[#ECE6DA] bg-white p-6 shadow-[0_18px_40px_rgba(35,39,45,0.08)] sm:p-7 ${
        props.className ?? ''
      }`}
    >
      <div className="text-xl leading-[48px] font-bold text-[#23272D] sm:text-2xl sm:leading-[58px]">
        <span>{t('madlib_prefix')} </span>

        {/* Recipient Selector */}
        <span className="relative inline-block align-middle">
          <button
            type="button"
            aria-haspopup="listbox"
            onClick={() => {
              toggleMenu('recipient');
            }}
            className="inline-flex h-11.5 items-center gap-1.5 rounded-full bg-[#EF6B5B] px-3.5 pr-2.5 text-lg font-bold text-white shadow-sm transition-transform hover:scale-105 active:scale-95 sm:text-[21px]"
          >
            <span>{recipient}</span>
            <ChevronDownIcon size={16} className="text-white" />
          </button>
          {activeMenu === 'recipient' && (
            <div className="absolute top-full left-0 z-30 mt-2 flex flex-col gap-1 rounded-2xl border border-[#ECE6DA] bg-white p-2 shadow-xl">
              {RECIPIENT_OPTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setRecipient(item);
                    setActiveMenu(null);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-left text-sm font-semibold transition-colors ${
                    recipient === item
                      ? 'bg-[#FDE8E1] text-[#D95D4C]'
                      : 'text-[#23272D] hover:bg-[#FCF9F2]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </span>

        <span> {t('madlib_occasion')} </span>

        {/* Occasion Selector */}
        <span className="relative inline-block align-middle">
          <button
            type="button"
            aria-haspopup="listbox"
            onClick={() => {
              toggleMenu('occasion');
            }}
            className="inline-flex h-11.5 items-center gap-1.5 rounded-full bg-[#FDF3D8] px-3.5 pr-2.5 text-lg font-bold text-[#23272D] shadow-xs transition-transform hover:scale-105 active:scale-95 sm:text-[21px]"
          >
            <span>{occasion}</span>
            <ChevronDownIcon size={16} className="text-[#23272D]" />
          </button>
          {activeMenu === 'occasion' && (
            <div className="absolute top-full left-0 z-30 mt-2 flex flex-col gap-1 rounded-2xl border border-[#ECE6DA] bg-white p-2 shadow-xl">
              {OCCASION_OPTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setOccasion(item);
                    setActiveMenu(null);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-left text-sm font-semibold transition-colors ${
                    occasion === item
                      ? 'bg-[#FDF3D8] text-[#23272D]'
                      : 'text-[#23272D] hover:bg-[#FCF9F2]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </span>

        <span> {t('madlib_meaning')} </span>

        {/* Meaning Selector */}
        <span className="relative inline-block align-middle">
          <button
            type="button"
            aria-haspopup="listbox"
            onClick={() => {
              toggleMenu('meaning');
            }}
            className="inline-flex h-11.5 items-center gap-1.5 rounded-full bg-[#EF6B5B] px-3.5 pr-2.5 text-lg font-bold text-white shadow-sm transition-transform hover:scale-105 active:scale-95 sm:text-[21px]"
          >
            <span>{meaning}</span>
            <ChevronDownIcon size={16} className="text-white" />
          </button>
          {activeMenu === 'meaning' && (
            <div className="absolute top-full left-0 z-30 mt-2 flex flex-col gap-1 rounded-2xl border border-[#ECE6DA] bg-white p-2 shadow-xl">
              {MEANING_OPTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setMeaning(item);
                    setActiveMenu(null);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-left text-sm font-semibold transition-colors ${
                    meaning === item
                      ? 'bg-[#FDE8E1] text-[#D95D4C]'
                      : 'text-[#23272D] hover:bg-[#FCF9F2]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </span>

        <span> {t('madlib_budget')} </span>

        {/* Budget Selector */}
        <span className="relative inline-block align-middle">
          <button
            type="button"
            aria-haspopup="listbox"
            onClick={() => {
              toggleMenu('budget');
            }}
            className="inline-flex h-11.5 items-center gap-1.5 rounded-full bg-[#FDE8E1] px-3.5 pr-2.5 text-lg font-bold text-[#23272D] shadow-sm transition-transform hover:scale-105 active:scale-95 sm:text-[21px]"
          >
            <span>{budget}</span>
            <ChevronDownIcon size={16} className="text-[#23272D]" />
          </button>
          {activeMenu === 'budget' && (
            <div className="absolute top-full left-0 z-30 mt-2 flex flex-col gap-1 rounded-2xl border border-[#ECE6DA] bg-white p-2 shadow-xl">
              {BUDGET_OPTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setBudget(item);
                    setActiveMenu(null);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-left text-sm font-semibold transition-colors ${
                    budget === item
                      ? 'bg-[#FDE8E1] text-[#D95D4C]'
                      : 'text-[#23272D] hover:bg-[#FCF9F2]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </span>
      </div>

      {/* Action Row */}
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Link
          href="#features"
          className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-[#ECE6DA] bg-[#EF6B5B] px-8 text-[17px] font-bold text-white no-underline shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all hover:bg-[#D95D4C] hover:shadow-lg"
        >
          <span>{t('madlib_action')}</span>
          <ArrowRightIcon size={16} />
        </Link>
        <span className="text-sm font-bold text-[#7D828A]">{t('madlib_no_signup')}</span>
      </div>
    </div>
  );
};
