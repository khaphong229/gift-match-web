'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { BellIcon, CloseIcon, GigiMark, SearchIcon } from '@/components/icons';
import { CoinBadge } from '@/components/ui/CoinBadge';
import { InitialsAvatar } from '@/components/ui/InitialsAvatar';
import { Link } from '@/libs/I18nNavigation';

export type UserNavSection = 'gift' | 'recipients' | 'calendar' | 'wishlist' | 'coin';

// Standard User Header for GiftMatch user-facing pages conforming to HTML mocks. / export const
export const UserHeader = (props: {
  activeNav?: UserNavSection;
  coinBalance?: number;
  hasUnreadNotification?: boolean;
  userInitials?: string;
  className?: string;
  onSearchClick?: () => void;
}) => {
  const t = useTranslations('UserHeader');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { activeNav } = props;
  const coinBalance = props.coinBalance ?? 1250;
  const hasUnread = props.hasUnreadNotification ?? true;
  const userInitials = props.userInitials ?? 'VN';

  const navItems: { id: UserNavSection; label: string; href: string }[] = [
    { id: 'gift', label: t('nav_gift'), href: '/dashboard/recipients/form' },
    { id: 'recipients', label: t('nav_recipients'), href: '/dashboard/recipients' },
    { id: 'calendar', label: t('nav_calendar'), href: '/dashboard/calendar' },
    { id: 'wishlist', label: t('nav_wishlist'), href: '/dashboard/wishlist' },
    { id: 'coin', label: t('nav_coin'), href: '/dashboard/wallet' },
  ];

  return (
    <header
      className={`sticky top-0 z-30 flex h-[76px] shrink-0 items-center gap-5 border-b border-[#E2DED6] bg-white px-6 sm:px-12 ${
        props.className ?? ''
      }`}
    >
      {/* Brand Logo */}
      <Link
        href="/dashboard"
        aria-label={t('home_label')}
        className="flex shrink-0 items-center gap-2.5 text-[21px] font-bold tracking-[-0.02em] text-[#1C1F26] no-underline select-none"
      >
        <GigiMark size={34} className="shrink-0" />
        <span>
          Gift<span className="text-[#0E7C6B]">Match</span>
        </span>
      </Link>

      {/* Desktop Main Navigation */}
      <nav aria-label={t('home_label')} className="hidden items-center gap-1 lg:flex">
        {navItems.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`rounded-full px-4 py-2 text-[15px] font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-[#E2F1EE] text-[#0A5F52]'
                  : 'text-[#5B6170] hover:bg-[#F7F5F0] hover:text-[#1C1F26]'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex-1" />

      {/* Search Trigger Button */}
      <div className="hidden md:block">
        <Link
          href="/dashboard/match"
          onClick={props.onSearchClick}
          className="flex h-10.5 w-[220px] items-center gap-2 rounded-full bg-[#F7F5F0] px-4 text-sm font-medium text-[#5B6170] transition-colors hover:bg-[#EFECE6]"
        >
          <SearchIcon size={17} className="shrink-0 text-[#5B6170]" />
          <span className="truncate">{t('search_placeholder')}</span>
        </Link>
      </div>

      {/* Gift Coin Pill */}
      <CoinBadge amount={coinBalance} href="/dashboard/wallet" aria-label={t('wallet_aria')} />

      {/* Notifications Button */}
      <Link
        href="/dashboard/notifications"
        aria-label={t('notifications_aria')}
        className="relative inline-flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-full bg-[#F7F5F0] text-[#1C1F26] transition-colors hover:bg-[#EFECE6]"
      >
        <BellIcon size={19} />
        {hasUnread && (
          <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#D9573D] ring-2 ring-white" />
        )}
      </Link>

      {/* User Avatar */}
      <Link
        href="/dashboard/user-profile"
        aria-label={t('profile_aria')}
        className="shrink-0 transition-transform active:scale-95"
      >
        <InitialsAvatar initials={userInitials} size="md" bgColor="#4F5BD5" textColor="#FFFFFF" />
      </Link>

      {/* Mobile Menu Hamburger */}
      <button
        type="button"
        onClick={() => {
          setMobileMenuOpen(!mobileMenuOpen);
        }}
        aria-label={mobileMenuOpen ? t('mobile_menu_close') : t('mobile_menu_open')}
        className="inline-flex h-10.5 w-10.5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F7F5F0] text-[#1C1F26] lg:hidden"
      >
        {mobileMenuOpen ? (
          <CloseIcon size={20} />
        ) : (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="18" x2="20" y2="18" />
          </svg>
        )}
      </button>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <div className="absolute top-[76px] right-0 left-0 z-50 flex flex-col gap-2 border-b border-[#E2DED6] bg-white p-5 shadow-xl lg:hidden">
          <Link
            href="/dashboard/match"
            onClick={() => {
              setMobileMenuOpen(false);
            }}
            className="mb-2 flex h-11 items-center gap-2.5 rounded-full bg-[#F7F5F0] px-4 text-sm font-medium text-[#5B6170]"
          >
            <SearchIcon size={18} />
            <span>{t('search_placeholder')}</span>
          </Link>
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
                className={`rounded-2xl px-4 py-3 text-base font-semibold transition-colors ${
                  isActive ? 'bg-[#E2F1EE] text-[#0A5F52]' : 'text-[#1C1F26] hover:bg-[#F7F5F0]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};
