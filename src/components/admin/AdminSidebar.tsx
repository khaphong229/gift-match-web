'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { AppIconName } from '@/components/icons';
import {
  AppIcon,
  ArrowLeftIcon,
  ChevronDownIcon,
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

type IconComponentProps = {
  size?: number | string;
  className?: string;
  strokeWidth?: number;
};

type NavGroupId = 'payments' | 'campaigns';

type SubNavItem = {
  label: string;
  href: string;
  iconName: AppIconName;
};

type LeafNavItem = {
  kind: 'link';
  label: string;
  href: string;
  icon: (props: IconComponentProps) => React.ReactNode;
  badge?: string;
  badgeVariant?: 'primary' | 'warning' | 'neutral';
};

type GroupNavItem = {
  kind: 'group';
  groupId: NavGroupId;
  label: string;
  icon: (props: IconComponentProps) => React.ReactNode;
  children: SubNavItem[];
};

type SidebarNavEntry = LeafNavItem | GroupNavItem;

const WalletNavIcon = (props: IconComponentProps) => (
  <AppIcon
    name="wallet"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

/**
 * Resolves badge color classes for top-level sidebar items.
 *
 * @param active - Whether the item is currently active.
 * @param variant - Optional badge tone variant.
 * @returns Tailwind class string for the badge pill.
 */
const getBadgeClasses = (active: boolean, variant?: 'primary' | 'warning' | 'neutral'): string => {
  if (active) {
    return 'bg-[#EF6B5B] text-white';
  }
  if (variant === 'warning') {
    return 'bg-[#FDF3D8] text-[#7A5300]';
  }
  return 'bg-[#F3EFE6] text-[#7D828A]';
};

/**
 * Checks whether the current pathname matches a sidebar navigation route.
 *
 * @param pathname - Current Next.js pathname.
 * @param href - Target navigation item href.
 * @returns `true` when the item should be highlighted active.
 */
const isNavHrefActive = (pathname: string, href: string): boolean => {
  if (href === '/admin') {
    return pathname === '/admin';
  }
  if (href === '/admin/withdrawal-settings') {
    return pathname === '/admin/withdrawal-settings' || pathname === '/admin/coin-conversion-rules';
  }
  if (href === '/admin/wallets') {
    return pathname === '/admin/wallets' || pathname === '/admin/wallet/ledger';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
};

/**
 * Determines which expandable sidebar group owns the current pathname, if any.
 *
 * @param groups - Configured expandable navigation groups.
 * @param pathname - Current Next.js pathname.
 * @returns Matching `NavGroupId` or `null`.
 */
const resolveActiveGroupId = (groups: GroupNavItem[], pathname: string): NavGroupId | null => {
  for (const group of groups) {
    if (group.children.some((child) => isNavHrefActive(pathname, child.href))) {
      return group.groupId;
    }
  }
  return null;
};

/**
 * Renders a standard top-level navigation link in the Admin sidebar.
 *
 * @param props - Leaf navigation item descriptor, active state, and optional mobile close handler.
 * @returns Styled sidebar link element.
 */
const SidebarLeafLink = (props: { item: LeafNavItem; active: boolean; onClose?: () => void }) => {
  const Icon = props.item.icon;

  return (
    <Link
      href={props.item.href}
      onClick={props.onClose}
      className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
        props.active ? 'bg-[#FDE8E1] text-[#D95D4C]' : 'text-[#23272D] hover:bg-[#FCF9F2]'
      }`}
    >
      <div className="flex items-center gap-3">
        <Icon
          size={20}
          strokeWidth={props.active ? 2.4 : 2}
          className={`shrink-0 transition-colors ${
            props.active ? 'text-[#D95D4C]' : 'text-[#7D828A] group-hover:text-[#23272D]'
          }`}
        />
        <span>{props.item.label}</span>
      </div>

      {props.item.badge && (
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${getBadgeClasses(
            props.active,
            props.item.badgeVariant,
          )}`}
        >
          {props.item.badge}
        </span>
      )}
    </Link>
  );
};

/**
 * Renders an expandable sidebar group (`Thanh toán & Gói cước` or `Chiến dịch & Gift Coin`) with synchronized icons and active pills.
 *
 * @param props - Group definition, current pathname, expand state, active-child indicator, and handlers.
 * @returns Collapsible group button and nested child links.
 */
const SidebarExpandableGroup = (props: {
  group: GroupNavItem;
  pathname: string;
  expanded: boolean;
  hasActiveChild: boolean;
  onToggle: () => void;
  onClose?: () => void;
}) => {
  const Icon = props.group.icon;

  return (
    <div>
      <button
        type="button"
        aria-expanded={props.expanded}
        onClick={props.onToggle}
        className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-all ${
          props.hasActiveChild
            ? 'bg-[#FDE8E1]/60 text-[#D95D4C] ring-1 ring-[#EF6B5B]/30'
            : 'text-[#23272D] hover:bg-[#FCF9F2]'
        }`}
      >
        <div className="flex items-center gap-3">
          <Icon
            size={20}
            strokeWidth={props.hasActiveChild ? 2.3 : 2}
            className={`shrink-0 transition-colors ${
              props.hasActiveChild ? 'text-[#EF6B5B]' : 'text-[#7D828A] group-hover:text-[#23272D]'
            }`}
          />
          <span>{props.group.label}</span>
        </div>

        <ChevronDownIcon
          size={16}
          className={`shrink-0 transition-transform duration-200 ${
            props.expanded
              ? 'rotate-180 text-[#23272D]'
              : 'text-[#7D828A] group-hover:text-[#23272D]'
          }`}
        />
      </button>

      {props.expanded && (
        <div className="mt-1 ml-5 flex flex-col gap-1 border-l border-[#ECE6DA] pl-3">
          {props.group.children.map((sub) => {
            const subActive = isNavHrefActive(props.pathname, sub.href);

            return (
              <Link
                key={sub.href}
                href={sub.href}
                onClick={props.onClose}
                className={`group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition-all ${
                  subActive
                    ? 'bg-[#FDE8E1] text-[#D95D4C]'
                    : 'text-[#7D828A] hover:bg-[#FCF9F2] hover:text-[#23272D]'
                }`}
              >
                <AppIcon
                  name={sub.iconName}
                  size={16}
                  strokeWidth={subActive ? 2.3 : 1.9}
                  className={`shrink-0 transition-colors ${
                    subActive ? 'text-[#D95D4C]' : 'text-[#7D828A] group-hover:text-[#23272D]'
                  }`}
                />
                <span>{sub.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

/**
 * Shared sidebar navigation component for Admin portal.
 *
 * @param props - Component properties controlling mobile drawer state.
 * @returns Responsive admin sidebar element.
 */
export const AdminSidebar = (props: AdminSidebarProps) => {
  const pathname = usePathname();

  const paymentsGroup: GroupNavItem = {
    kind: 'group',
    groupId: 'payments',
    label: 'Thanh toán & Gói cước',
    icon: WalletNavIcon,
    children: [
      { label: 'Ngân hàng hỗ trợ', href: '/admin/banks', iconName: 'home' },
      {
        label: 'Gói đăng ký Pro',
        href: '/admin/subscription-plans',
        iconName: 'star',
      },
      {
        label: 'Giao dịch gói cước',
        href: '/admin/payments',
        iconName: 'wallet',
      },
      {
        label: 'Quy đổi & hạn mức rút',
        href: '/admin/withdrawal-settings',
        iconName: 'compare',
      },
      {
        label: 'Duyệt rút tiền',
        href: '/admin/withdrawals',
        iconName: 'check',
      },
    ],
  };

  const campaignsGroup: GroupNavItem = {
    kind: 'group',
    groupId: 'campaigns',
    label: 'Chiến dịch & Gift Coin',
    icon: CoinIcon,
    children: [
      {
        label: 'Video nhận xu',
        href: '/admin/reward-videos',
        iconName: 'play',
      },
      {
        label: 'Vòng quay may mắn',
        href: '/admin/lucky-spin',
        iconName: 'wheel',
      },
      {
        label: 'Kho voucher',
        href: '/admin/vouchers',
        iconName: 'tag',
      },
      {
        label: 'Ví xu & sổ cái',
        href: '/admin/wallets',
        iconName: 'package',
      },
      {
        label: 'Theo dõi giới thiệu',
        href: '/admin/referrals',
        iconName: 'share',
      },
      {
        label: 'Cấu hình thưởng mời bạn',
        href: '/admin/coin-settings',
        iconName: 'settings',
      },
    ],
  };

  const navEntries: SidebarNavEntry[] = [
    {
      kind: 'link',
      label: 'Bảng điều khiển',
      href: '/admin',
      icon: SparkleIcon,
    },
    {
      kind: 'link',
      label: 'Gợi ý & AI Matching',
      href: '/admin/matching',
      icon: SparkleIcon,
      badge: 'SVC-3',
      badgeVariant: 'primary',
    },
    {
      kind: 'link',
      label: 'Quản lý sản phẩm & Quà',
      href: '/admin/products',
      icon: GiftIcon,
      badge: '1.2k',
      badgeVariant: 'primary',
    },
    {
      kind: 'link',
      label: 'Quản lý người dùng',
      href: '/admin/users',
      icon: UsersIcon,
      badge: 'Mới',
      badgeVariant: 'warning',
    },
    paymentsGroup,
    campaignsGroup,
    {
      kind: 'link',
      label: 'Cấu hình hệ thống',
      href: '/admin/settings',
      icon: SettingsIcon,
    },
  ];

  const activeGroupId = resolveActiveGroupId([paymentsGroup, campaignsGroup], pathname);

  const [manualOpen, setManualOpen] = useState<{
    basePath: string;
    payments?: boolean;
    campaigns?: boolean;
  }>({ basePath: '' });

  const isGroupExpanded = (groupId: NavGroupId): boolean => {
    if (manualOpen.basePath === pathname && typeof manualOpen[groupId] === 'boolean') {
      return manualOpen[groupId];
    }
    return activeGroupId === groupId;
  };

  const handleToggleGroup = (groupId: NavGroupId) => {
    const currentlyExpanded = isGroupExpanded(groupId);
    setManualOpen((prev) => {
      const sameRoute = prev.basePath === pathname;
      return {
        basePath: pathname,
        payments: sameRoute ? prev.payments : activeGroupId === 'payments',
        campaigns: sameRoute ? prev.campaigns : activeGroupId === 'campaigns',
        [groupId]: !currentlyExpanded,
      };
    });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5 text-[#23272D]">
      <div
        className="min-h-0 flex-1 overflow-y-auto pr-1"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#ECE6DA transparent',
        }}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-[#ECE6DA] pb-5">
          <Link href="/admin" className="flex items-center gap-3">
            <GigiMark size={38} />
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight text-[#23272D]">GiftMatch</span>
              <span className="text-[10px] font-extrabold tracking-widest text-[#EF6B5B] uppercase">
                Admin Portal
              </span>
            </div>
          </Link>

          {/* Close button for mobile */}
          {props.onClose && (
            <button
              type="button"
              onClick={props.onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7D828A] hover:bg-[#FCF9F2] hover:text-[#23272D] lg:hidden"
              aria-label="Đóng thanh điều hướng"
            >
              <CloseIcon size={18} />
            </button>
          )}
        </div>

        {/* Section Label */}
        <div className="mt-5 px-3 text-[11px] font-bold tracking-wider text-[#7D828A] uppercase">
          Quản lý chính
        </div>

        {/* Synchronized Navigation items */}
        <nav aria-label="Admin Navigation" className="mt-2.5 flex flex-col gap-1 pb-3">
          {navEntries.map((entry) => {
            if (entry.kind === 'group') {
              return (
                <SidebarExpandableGroup
                  key={entry.groupId}
                  group={entry}
                  pathname={pathname}
                  expanded={isGroupExpanded(entry.groupId)}
                  hasActiveChild={activeGroupId === entry.groupId}
                  onToggle={() => {
                    handleToggleGroup(entry.groupId);
                  }}
                  onClose={props.onClose}
                />
              );
            }

            return (
              <SidebarLeafLink
                key={entry.href}
                item={entry}
                active={isNavHrefActive(pathname, entry.href)}
                onClose={props.onClose}
              />
            );
          })}
        </nav>
      </div>

      {/* Footer link: Return to public client */}
      <div className="border-t border-[#ECE6DA] pt-4">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2.5 text-xs font-semibold text-[#23272D] transition-all hover:border-[#EF6B5B] hover:bg-[#FDE8E1]/50 hover:text-[#EF6B5B]"
        >
          <div className="flex items-center gap-2">
            <ArrowLeftIcon size={16} />
            <span>Về trang người dùng</span>
          </div>
          <span className="rounded bg-[#F3EFE6] px-1.5 py-0.5 text-[10px] text-[#7D828A]">
            Client
          </span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Fixed width) */}
      <aside className="hidden w-68 shrink-0 border-r border-[#ECE6DA] bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {props.isOpen && (
        <button
          type="button"
          onClick={props.onClose}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity lg:hidden"
          aria-label="Đóng menu điều hướng"
        />
      )}

      {/* Mobile Drawer Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 transform border-r border-[#ECE6DA] bg-white shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
          props.isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};
