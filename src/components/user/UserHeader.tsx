'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  AppIcon,
  BellIcon,
  CalendarIcon,
  CloseIcon,
  CoinIcon,
  GigiMark,
  HeartIcon,
  SearchIcon,
  SettingsIcon,
  SparkleIcon,
  UserIcon,
  UsersIcon,
} from '@/components/icons';
import { CoinBadge } from '@/components/ui/CoinBadge';
import { InitialsAvatar } from '@/components/ui/InitialsAvatar';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { AuthNotification, AuthUser } from '@/features/auth/types';
import { fetchMySubscription } from '@/features/billing/slices/billingSlice';
import { BankAccountsManagerModal } from '@/features/wallet/components/withdrawal/BankAccountsManagerModal';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

export type UserNavSection = 'gift' | 'recipients' | 'calendar' | 'wishlist' | 'coin';

type NavItemConfig = {
  id: UserNavSection;
  label: string;
  href: string;
};

const navItems: NavItemConfig[] = [
  { id: 'gift', label: 'Gợi ý quà', href: '/goi-y-qua' },
  { id: 'recipients', label: 'Người nhận quà', href: '/nguoi-nhan' },
  { id: 'calendar', label: 'Lịch sự kiện', href: '/lich' },
  { id: 'wishlist', label: 'Danh sách ước', href: '/danh-sach-uoc' },
  { id: 'coin', label: 'Ví xu thưởng', href: '/vi-xu' },
];

const UserNotificationsDropdown = (props: {
  notifications: AuthNotification[];
  isOpen: boolean;
  onToggle: () => void;
  onReadAll: () => void;
}) => {
  const unreadCount = props.notifications.filter((item) => !item.isRead).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={props.onToggle}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DAD6CE] bg-white text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
        aria-label="Thông báo người dùng"
      >
        <BellIcon size={19} />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-[#E5484D] ring-2 ring-white" />
        )}
      </button>

      {props.isOpen && (
        <div className="absolute right-0 z-50 mt-3 w-80 rounded-2xl border border-[#DAD6CE] bg-white p-4 shadow-2xl sm:w-92">
          <div className="flex items-center justify-between border-b border-[#E2DED6] pb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-[#1C1F26]">Thông báo</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#E2F1EE] px-2 py-0.5 text-[10px] font-extrabold text-[#0E7C6B]">
                  {unreadCount} mới
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={props.onReadAll}
                className="text-xs font-semibold text-[#0E7C6B] hover:underline"
              >
                Đã đọc tất cả
              </button>
            )}
          </div>

          <div className="mt-3 flex max-h-72 flex-col gap-2.5 overflow-y-auto">
            {props.notifications.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl p-3 text-left transition-colors ${
                  item.isRead ? 'bg-transparent' : 'bg-[#F7F5F0]'
                }`}
              >
                <p className="text-xs font-bold text-[#1C1F26]">{item.title}</p>
                <p className="mt-0.5 text-xs text-[#5B6170]">{item.message}</p>
                <span className="mt-1 block text-[10px] font-medium text-[#7C8293]">
                  {item.createdAt}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 border-t border-[#E2DED6] pt-2.5 text-center">
            <Link
              href="/thong-bao"
              onClick={props.onToggle}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E7C6B] hover:underline"
            >
              <span>Xem tất cả thông báo</span>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

const UserProfileDropdown = (props: {
  user: AuthUser;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onOpenBankAccounts: () => void;
  onLogout: () => void;
}) => (
  <div className="relative">
    <button
      type="button"
      onClick={props.onToggle}
      className="flex items-center gap-2 rounded-full border border-[#DAD6CE] bg-[#F7F5F0] py-1 pr-3 pl-1.5 transition-all hover:border-[#0E7C6B]/40 hover:bg-[#EFECE6] active:scale-98"
      aria-label="Menu tài khoản cá nhân"
    >
      <InitialsAvatar
        initials={props.user.initials}
        size="sm"
        bgColor="#0E7C6B"
        textColor="#FFFFFF"
      />
      <div className="hidden flex-col text-left sm:flex">
        <span className="max-w-[130px] truncate text-xs font-black text-[#1C1F26] sm:max-w-[170px]">
          {props.user.name}
        </span>
        <span className="text-[10px] font-bold text-[#0E7C6B]">{props.user.tier}</span>
      </div>
      <svg
        className={`text-[#7C8293] transition-transform ${props.isOpen ? 'rotate-180' : ''}`}
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>

    {props.isOpen && (
      <div className="absolute right-0 z-50 mt-3 w-64 rounded-2xl border border-[#DAD6CE] bg-white p-3 shadow-2xl">
        <div className="border-b border-[#E2DED6] px-3 pb-3">
          <p className="text-sm font-black text-[#1C1F26]">{props.user.name}</p>
          <p className="truncate text-xs text-[#7C8293]">{props.user.email}</p>
          <span className="mt-1.5 inline-block rounded-full bg-[#FBF0D9] px-2 py-0.5 text-[10px] font-extrabold text-[#E0A334]">
            {props.user.tier}
          </span>
        </div>

        <div className="my-2 flex flex-col gap-1 text-sm font-semibold text-[#1C1F26]">
          <Link
            href="/dashboard/user-profile"
            onClick={props.onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[#F7F5F0]"
          >
            <UserIcon size={16} />
            <span>Hồ sơ tài khoản</span>
          </Link>
          <Link
            href="/goi-cao-cap"
            onClick={props.onClose}
            className="flex items-center justify-between rounded-xl px-3 py-2 transition-colors hover:bg-[#F7F5F0]"
          >
            <span className="flex items-center gap-3">
              <SparkleIcon size={16} className="text-[#E0A334]" />
              <span>Gói cao cấp</span>
            </span>
            {props.user.tier === 'FREE' && (
              <span className="rounded-full bg-[#FBF0D9] px-2 py-0.5 text-[10px] font-extrabold text-[#7A5300]">
                PRO
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={props.onOpenBankAccounts}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[#F7F5F0]"
          >
            <AppIcon name="wallet" size={16} className="text-[#0E7C6B]" />
            <span>Tài khoản ngân hàng</span>
          </button>
          <Link
            href="/nguoi-nhan"
            onClick={props.onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[#F7F5F0]"
          >
            <UsersIcon size={16} />
            <span>Quản lý người nhận</span>
          </Link>
          <Link
            href="/lich"
            onClick={props.onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[#F7F5F0]"
          >
            <CalendarIcon size={16} />
            <span>Lịch sự kiện</span>
          </Link>
          <Link
            href="/danh-sach-uoc"
            onClick={props.onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[#F7F5F0]"
          >
            <HeartIcon size={16} />
            <span>Danh sách mong muốn</span>
          </Link>
          <Link
            href="/vi-xu"
            onClick={props.onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[#F7F5F0]"
          >
            <CoinIcon size={16} />
            <span>Ví xu quà tặng</span>
          </Link>
          <Link
            href="/thong-bao"
            onClick={props.onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[#F7F5F0]"
          >
            <BellIcon size={16} />
            <span>Trung tâm thông báo</span>
          </Link>
          <Link
            href="/admin"
            onClick={props.onClose}
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-[#0E7C6B] transition-colors hover:bg-[#E2F1EE]"
          >
            <SettingsIcon size={16} />
            <span>Trang Quản trị Admin</span>
          </Link>
        </div>

        <div className="border-t border-[#E2DED6] pt-2">
          <button
            type="button"
            onClick={props.onLogout}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-[#E5484D] transition-colors hover:bg-[#FEECEC]"
          >
            <span>Đăng xuất tài khoản</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </div>
    )}
  </div>
);

type UserHeaderProps = {
  activeNav?: UserNavSection;
  coinBalance?: number;
  hasUnreadNotification?: boolean;
  userInitials?: string;
  className?: string;
  onSearchClick?: () => void;
};

/**
 * Renders the responsive mobile navigation drawer inside `UserHeader`.
 *
 * @param props - Auth state, user summary, active nav resolver, and drawer action callbacks.
 * @returns Mobile dropdown menu drawer.
 */
const UserHeaderMobileDrawer = (props: {
  isAuthenticated: boolean;
  displayUser: { initials: string; name: string; tier: string } | null;
  coinBalance: number;
  effectiveTier: string;
  pathname: string;
  isCurrentActive: (item: NavItemConfig) => boolean;
  onClose: () => void;
  onOpenBankAccounts: () => void;
  onLogout: () => void;
}) => (
  <div className="absolute top-[76px] right-0 left-0 z-50 flex flex-col gap-2 border-b border-[#E2DED6] bg-white p-5 shadow-2xl xl:hidden">
    {props.isAuthenticated && props.displayUser && (
      <div className="flex items-center justify-between rounded-2xl bg-[#F7F5F0] p-3">
        <div className="flex items-center gap-3">
          <InitialsAvatar
            initials={props.displayUser.initials}
            size="sm"
            bgColor="#0E7C6B"
            textColor="#FFFFFF"
          />
          <div>
            <p className="text-sm font-bold text-[#1C1F26]">{props.displayUser.name}</p>
            <p className="text-xs text-[#7C8293]">{props.displayUser.tier}</p>
          </div>
        </div>
        <CoinBadge amount={props.coinBalance} href="/vi-xu" />
      </div>
    )}

    <div className="mt-2 flex flex-col gap-1">
      {navItems.map((item) => {
        const active = props.isCurrentActive(item);
        return (
          <Link
            key={item.id}
            href={item.href}
            onClick={props.onClose}
            className={`rounded-xl px-4 py-3 text-base font-semibold transition-colors ${
              active ? 'bg-[#E2F1EE] text-[#0E7C6B]' : 'text-[#1C1F26] hover:bg-[#F7F5F0]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
      {props.isAuthenticated && (
        <>
          <Link
            href="/goi-cao-cap"
            onClick={props.onClose}
            className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold transition-colors ${
              props.pathname.startsWith('/goi-cao-cap')
                ? 'bg-[#E2F1EE] text-[#0E7C6B]'
                : 'text-[#1C1F26] hover:bg-[#F7F5F0]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <SparkleIcon size={18} className="text-[#E0A334]" />
              <span>Gói cao cấp</span>
            </span>
            {props.effectiveTier === 'FREE' && (
              <span className="rounded-full bg-[#FBF0D9] px-2.5 py-0.5 text-xs font-extrabold text-[#7A5300]">
                PRO
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={props.onOpenBankAccounts}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-4 py-3 text-left text-base font-semibold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
          >
            <AppIcon name="wallet" size={18} className="text-[#0E7C6B]" />
            <span>Tài khoản ngân hàng</span>
          </button>
        </>
      )}
    </div>

    <div className="mt-2 border-t border-[#E2DED6] pt-3">
      {props.isAuthenticated ? (
        <button
          type="button"
          onClick={props.onLogout}
          className="w-full rounded-xl bg-[#FEECEC] py-2.5 text-center text-sm font-bold text-[#E5484D]"
        >
          Đăng xuất tài khoản
        </button>
      ) : (
        <div className="flex flex-col gap-2">
          <Link
            href="/dang-nhap"
            onClick={props.onClose}
            className="rounded-xl bg-[#0E7C6B] py-2.5 text-center text-sm font-bold text-white shadow-sm"
          >
            Đăng nhập
          </Link>
          <Link
            href="/dang-ky"
            onClick={props.onClose}
            className="rounded-xl border border-[#DAD6CE] py-2 text-center text-sm font-bold text-[#1C1F26]"
          >
            Đăng ký
          </Link>
        </div>
      )}
    </div>
  </div>
);

/**
 * Standard User Header for GiftMatch client pages supporting both authenticated
 * and guest states with mock auth simulation for seamless team development.
 *
 * @param props - Component parameters including active navigation section.
 * @returns Responsive client portal header bar.
 */
export const UserHeader = (props: UserHeaderProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, notifications, logout, readAllNotifications } = useAuth();
  const walletAvailableCoin = useAppSelector((state) => state.wallet.wallet?.availableCoin);
  const walletOverviewStatus = useAppSelector((state) => state.wallet.overviewStatus);
  const billingSubscription = useAppSelector((state) => state.billing.mySubscription);
  const billingStatus = useAppSelector((state) => state.billing.status);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [bankAccountsModalOpen, setBankAccountsModalOpen] = useState(false);

  useEffect(() => {
    if (
      isAuthenticated &&
      props.coinBalance === undefined &&
      walletAvailableCoin === undefined &&
      walletOverviewStatus === 'idle'
    ) {
      void dispatch(fetchWalletOverview());
    }
  }, [dispatch, isAuthenticated, props.coinBalance, walletAvailableCoin, walletOverviewStatus]);

  useEffect(() => {
    if (isAuthenticated && !billingSubscription && billingStatus === 'idle') {
      void dispatch(fetchMySubscription());
    }
  }, [billingStatus, billingSubscription, dispatch, isAuthenticated]);

  const effectiveTier =
    billingSubscription?.entitlement?.tier ?? billingSubscription?.tier ?? user?.tier ?? 'FREE';
  const displayUser = user
    ? {
        ...user,
        tier: effectiveTier,
        subscriptionTier: effectiveTier,
      }
    : null;

  const coinBalance = props.coinBalance ?? walletAvailableCoin ?? user?.coinBalance ?? 0;

  const isCurrentActive = (item: NavItemConfig) => {
    if (props.activeNav) {
      return props.activeNav === item.id;
    }
    if (item.href === '/trang-chu') {
      return pathname === '/trang-chu' || pathname === '/';
    }
    if (item.id === 'calendar') {
      return pathname.startsWith('/lich') || pathname.startsWith('/calendar');
    }
    return pathname.startsWith(item.href);
  };

  const handleLogout = () => {
    logout();
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
    router.push('/dang-nhap');
  };

  const handleOpenBankAccountsModal = () => {
    setProfileDropdownOpen(false);
    setNotificationsOpen(false);
    setMobileMenuOpen(false);
    setBankAccountsModalOpen(true);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-30 flex h-[76px] shrink-0 items-center justify-between gap-4 border-b border-[#E2DED6] bg-white/95 px-4 backdrop-blur-md sm:px-8 lg:px-12 ${
          props.className ?? ''
        }`}
      >
        {/* 1. Brand Logo */}
        <div className="flex items-center gap-6">
          <Link
            href={isAuthenticated ? '/trang-chu' : '/'}
            className="flex shrink-0 items-center gap-2.5 text-[22px] font-black tracking-tight text-[#1C1F26] no-underline select-none"
          >
            <GigiMark size={36} className="shrink-0" />
            <span>
              Gift<span className="text-[#0E7C6B]">Match</span>
            </span>
          </Link>

          {/* 2. Desktop Navigation Links */}
          <nav aria-label="Main Navigation" className="hidden items-center gap-1 xl:flex">
            {navItems.map((item) => {
              const active = isCurrentActive(item);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#E2F1EE] text-[#0E7C6B]'
                      : 'text-[#5B6170] hover:bg-[#F7F5F0] hover:text-[#1C1F26]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* 3. Center Search Input */}
        <div className="hidden max-w-xs flex-1 lg:block">
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#7C8293]">
              <SearchIcon size={16} />
            </div>
            <input
              type="text"
              readOnly
              onClick={props.onSearchClick}
              placeholder="Tìm kiếm gợi ý quà, người nhận..."
              className="h-10 w-full cursor-pointer rounded-full border border-[#DAD6CE] bg-[#F7F5F0] pr-4 pl-9 text-xs font-medium text-[#1C1F26] placeholder-[#7C8293] transition-colors hover:border-[#0E7C6B]/50 hover:bg-[#EFECE6] focus:outline-hidden"
            />
          </div>
        </div>

        {/* 4. Right Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {isAuthenticated && displayUser ? (
            <>
              <CoinBadge amount={coinBalance} href="/vi-xu" />

              <UserNotificationsDropdown
                notifications={notifications}
                isOpen={notificationsOpen}
                onToggle={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setProfileDropdownOpen(false);
                }}
                onReadAll={readAllNotifications}
              />

              <UserProfileDropdown
                user={displayUser}
                isOpen={profileDropdownOpen}
                onToggle={() => {
                  setProfileDropdownOpen(!profileDropdownOpen);
                  setNotificationsOpen(false);
                }}
                onClose={() => {
                  setProfileDropdownOpen(false);
                }}
                onOpenBankAccounts={handleOpenBankAccountsModal}
                onLogout={handleLogout}
              />

              {/* Nút Đăng xuất nhanh trên Header Desktop */}
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất tài khoản"
                className="hidden items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-white px-3 py-1.5 text-xs font-bold text-[#E5484D] shadow-2xs transition-colors hover:border-[#E5484D]/40 hover:bg-[#FEECEC] md:inline-flex"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/dang-nhap"
                className="rounded-full px-3 py-1.5 text-sm font-bold text-[#1C1F26] hover:bg-[#F7F5F0]"
              >
                Đăng nhập
              </Link>
              <Link
                href="/dang-ky"
                className="rounded-full bg-[#0E7C6B] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0A5F52]"
              >
                Đăng ký
              </Link>
            </div>
          )}

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(!mobileMenuOpen);
            }}
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DAD6CE] bg-white text-[#1C1F26] xl:hidden"
          >
            {mobileMenuOpen ? (
              <CloseIcon size={18} />
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Drawer Dropdown */}
        {mobileMenuOpen && (
          <UserHeaderMobileDrawer
            isAuthenticated={isAuthenticated}
            displayUser={displayUser}
            coinBalance={coinBalance}
            effectiveTier={effectiveTier}
            pathname={pathname}
            isCurrentActive={isCurrentActive}
            onClose={() => {
              setMobileMenuOpen(false);
            }}
            onOpenBankAccounts={handleOpenBankAccountsModal}
            onLogout={handleLogout}
          />
        )}
      </header>

      <BankAccountsManagerModal
        isOpen={bankAccountsModalOpen}
        onClose={() => {
          setBankAccountsModalOpen(false);
        }}
      />
    </>
  );
};
