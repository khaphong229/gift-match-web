'use client';

import { useTranslations } from 'next-intl';
import { CalendarIcon, GiftIcon, HeartIcon, UsersIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';
import type { UserNavSection } from './UserHeader';

// Mobile Bottom Navigation bar displayed on screens below md breakpoint. / export const
export const UserBottomNav = (props: { activeNav?: UserNavSection; className?: string }) => {
  const t = useTranslations('UserBottomNav');
  const { activeNav } = props;

  return (
    <nav
      aria-label="Mobile Navigation"
      className={`fixed right-0 bottom-0 left-0 z-40 flex items-center justify-around border-t border-[#E2DED6] bg-white px-2 py-1 shadow-[0_-4px_16px_rgba(28,31,38,0.06)] lg:hidden ${
        props.className ?? ''
      }`}
    >
      {/* 1. Recipients */}
      <Link
        href="/dashboard/recipients"
        className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          activeNav === 'recipients' ? 'text-[#0E7C6B]' : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <UsersIcon size={20} strokeWidth={activeNav === 'recipients' ? 2.5 : 2} />
        <span>{t('recipients')}</span>
      </Link>

      {/* 2. Calendar */}
      <Link
        href="/dashboard/calendar"
        className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          activeNav === 'calendar' ? 'text-[#0E7C6B]' : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <CalendarIcon size={20} strokeWidth={activeNav === 'calendar' ? 2.5 : 2} />
        <span>{t('calendar')}</span>
      </Link>

      {/* 3. Center CTA: Gift Matching */}
      <Link
        href="/dashboard/recipients/form"
        className="-mt-5 flex flex-col items-center"
        aria-label={t('gift')}
      >
        <div className="flex h-13 w-13 items-center justify-center rounded-full border-3 border-white bg-[#0E7C6B] text-white shadow-[0_6px_20px_rgba(14,124,107,0.35)] transition-transform active:scale-95">
          <GiftIcon size={24} strokeWidth={2.4} />
        </div>
        <span className="mt-1 text-[11px] font-bold text-[#0E7C6B]">{t('gift')}</span>
      </Link>

      {/* 4. Wishlist */}
      <Link
        href="/dashboard/wishlist"
        className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          activeNav === 'wishlist' ? 'text-[#0E7C6B]' : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <HeartIcon size={20} strokeWidth={activeNav === 'wishlist' ? 2.5 : 2} />
        <span>{t('wishlist')}</span>
      </Link>

      {/* 5. Coin Wallet */}
      <Link
        href="/dashboard/wallet"
        className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          activeNav === 'coin' ? 'text-[#0E7C6B]' : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <div className="flex h-5 w-5 items-center justify-center rounded-full border border-[#1C1F26] bg-[#F2B544] text-[10px] font-bold text-[#1C1F26]">
          C
        </div>
        <span>{t('coin')}</span>
      </Link>
    </nav>
  );
};
