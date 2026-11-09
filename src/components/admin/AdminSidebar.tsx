'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeftIcon,
  CloseIcon,
  CoinIcon,
  GiftIcon,
  GigiMark,
  SettingsIcon,
  SparkleIcon,
  UsersIcon,
} from '@/components/icons';

type AdminSidebarProps = {
  isOpen?: boolean;
  onClose?: () => void;
};

type NavItem = {
  label: string;
  href: string;
  icon: typeof SparkleIcon;
  badge?: string;
  badgeVariant?: 'primary' | 'warning' | 'neutral';
};

const navItems: NavItem[] = [
  {
    label: 'Bảng điều khiển',
    href: '/admin',
    icon: SparkleIcon,
  },
  {
    label: 'Quản lý sản phẩm & Quà',
    href: '/admin/products',
    icon: GiftIcon,
    badge: '1.2k',
    badgeVariant: 'primary',
  },
  {
    label: 'Quản lý người dùng',
    href: '/admin/users',
    icon: UsersIcon,
    badge: 'Mới',
    badgeVariant: 'warning',
  },
  {
    label: 'Chiến dịch & Voucher',
    href: '/admin/campaigns',
    icon: CoinIcon,
  },
  {
    label: 'Cấu hình hệ thống',
    href: '/admin/settings',
    icon: SettingsIcon,
  },
];

const getBadgeClasses = (active: boolean, variant?: 'primary' | 'warning' | 'neutral'): string => {
  if (active) {
    return 'bg-white/20 text-white';
  }
  if (variant === 'warning') {
    return 'bg-[#F2B544]/20 text-[#F2B544]';
  }
  return 'bg-[#202530] text-[#A6ABB8]';
};

/**
 * Shared sidebar navigation component for Admin portal.
 *
 * @param props - Component properties controlling mobile drawer state.
 * @returns Responsive admin sidebar element.
 */
export const AdminSidebar = (props: AdminSidebarProps) => {
  const pathname = usePathname();

  const isCurrentActive = (href: string) => {
    if (href === '/admin') {
      return pathname === '/admin';
    }
    return pathname.startsWith(href);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5 text-white">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-[#2A2E39] pb-5">
          <Link href="/admin" className="flex items-center gap-3">
            <GigiMark size={38} />
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight text-white">GiftMatch</span>
              <span className="text-[10px] font-extrabold tracking-widest text-[#F2B544] uppercase">
                Admin Portal
              </span>
            </div>
          </Link>

          {/* Close button for mobile */}
          {props.onClose && (
            <button
              type="button"
              onClick={props.onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A6ABB8] hover:bg-[#202530] hover:text-white lg:hidden"
              aria-label="Đóng thanh điều hướng"
            >
              <CloseIcon size={18} />
            </button>
          )}
        </div>

        {/* Section Label */}
        <div className="mt-6 px-3 text-[11px] font-bold tracking-wider text-[#6F768A] uppercase">
          Quản lý chính
        </div>

        {/* Navigation items */}
        <nav aria-label="Admin Navigation" className="mt-3 flex flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isCurrentActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={props.onClose}
                className={`group flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#0E7C6B] text-white shadow-[0_4px_16px_rgba(14,124,107,0.35)]'
                    : 'text-[#A6ABB8] hover:bg-[#202530] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.4 : 2}
                    className={`transition-colors ${
                      active ? 'text-white' : 'text-[#878D9F] group-hover:text-white'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${getBadgeClasses(
                      active,
                      item.badgeVariant,
                    )}`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer link: Return to public client */}
      <div className="border-t border-[#2A2E39] pt-5">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl border border-[#2A2E39] bg-[#1A1E26] px-3.5 py-2.5 text-xs font-semibold text-[#A6ABB8] transition-all hover:border-[#0E7C6B]/40 hover:bg-[#202530] hover:text-white"
        >
          <div className="flex items-center gap-2">
            <ArrowLeftIcon size={16} />
            <span>Về trang người dùng</span>
          </div>
          <span className="rounded bg-[#2A2E39] px-1.5 py-0.5 text-[10px] text-[#A6ABB8]">
            Client
          </span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Fixed width) */}
      <aside className="hidden w-68 shrink-0 border-r border-[#2A2E39] bg-[#13161C] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {props.isOpen && (
        <button
          type="button"
          onClick={props.onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity lg:hidden"
          aria-label="Đóng menu điều hướng"
        />
      )}

      {/* Mobile Drawer Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 transform bg-[#13161C] shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
          props.isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};
