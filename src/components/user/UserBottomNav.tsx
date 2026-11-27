'use client';

import Link from 'next/link';
import { CalendarIcon, GiftIcon, HeartIcon, UsersIcon } from '@/components/icons';
import type { UserNavSection } from './UserHeader';

type UserBottomNavProps = {
  activeNav?: UserNavSection;
  className?: string;
};

/**
 * Mobile Bottom Navigation bar displayed on mobile screens below the lg breakpoint.
 *
 * @param props - Component parameters including active section identifier.
 * @returns Responsive bottom tab bar element.
 */
export const UserBottomNav = (props: UserBottomNavProps) => {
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
        href="/nguoi-nhan"
        className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          activeNav === 'recipients' ? 'text-[#0E7C6B]' : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <UsersIcon size={20} strokeWidth={activeNav === 'recipients' ? 2.5 : 2} />
        <span>Người nhận</span>
      </Link>

      {/* 2. Calendar */}
      <Link
        href="/lich"
        className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          activeNav === 'calendar' ? 'text-[#0E7C6B]' : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <CalendarIcon size={20} strokeWidth={activeNav === 'calendar' ? 2.5 : 2} />
        <span>Lịch sự kiện</span>
      </Link>

      {/* 3. Center CTA: Gift Matching */}
      <Link
        href="/goi-y-qua"
        className="-mt-5 flex flex-col items-center"
        aria-label="Gợi ý quà tặng"
      >
        <div className="flex h-13 w-13 items-center justify-center rounded-full border-3 border-white bg-[#0E7C6B] text-white shadow-[0_6px_20px_rgba(14,124,107,0.35)] transition-transform active:scale-95">
          <GiftIcon size={24} strokeWidth={2.4} />
        </div>
        <span className="mt-1 text-[11px] font-bold text-[#0E7C6B]">Gợi ý quà</span>
      </Link>

      {/* 4. Wishlist */}
      <Link
        href="/danh-sach-uoc"
        className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          activeNav === 'wishlist' ? 'text-[#0E7C6B]' : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <HeartIcon size={20} strokeWidth={activeNav === 'wishlist' ? 2.5 : 2} />
        <span>Muốn nhận</span>
      </Link>

      {/* 5. Coin Wallet */}
      <Link
        href="/vi-xu"
        className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          activeNav === 'coin' ? 'text-[#0E7C6B]' : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <div className="flex h-5 w-5 items-center justify-center rounded-full border border-[#1C1F26] bg-[#F2B544] text-[10px] font-bold text-[#1C1F26]">
          C
        </div>
        <span>Ví xu</span>
      </Link>
    </nav>
  );
};
