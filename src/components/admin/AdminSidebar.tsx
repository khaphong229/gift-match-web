'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { AppIconName } from '@/components/icons';
import {
  AppIcon,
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
  onLogout?: () => void;
  adminName?: string;
  adminInitials?: string;
  adminRoleLabel?: string;
  adminAvatarUrl?: string | null;
};

type IconComponentProps = {
  size?: number | string;
  className?: string;
  strokeWidth?: number;
};

type NavGroupId = 'catalog' | 'payments' | 'campaigns';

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

const HomeNavIcon = (props: IconComponentProps) => (
  <AppIcon
    name="home"
    size={props.size}
    className={props.className}
    strokeWidth={props.strokeWidth}
  />
);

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
      aria-current={props.active ? 'page' : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm leading-snug transition-colors ${
        props.active
          ? 'bg-gm-surface-muted font-semibold text-gm-ink'
          : 'font-medium text-gm-ink-secondary hover:bg-[#F7F5F0] hover:text-gm-ink'
      }`}
    >
      <Icon
        size={19}
        strokeWidth={props.active ? 2.3 : 2}
        className={`shrink-0 transition-colors ${
          props.active ? 'text-gm-primary' : 'text-gm-ink-muted group-hover:text-gm-ink'
        }`}
      />
      <span className="min-w-0">{props.item.label}</span>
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
        className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm leading-snug transition-colors hover:bg-[#F7F5F0] ${
          props.hasActiveChild
            ? 'font-semibold text-gm-ink'
            : 'font-medium text-gm-ink-secondary hover:text-gm-ink'
        }`}
      >
        <Icon
          size={19}
          strokeWidth={props.hasActiveChild ? 2.3 : 2}
          className={`shrink-0 transition-colors ${
            props.hasActiveChild ? 'text-gm-primary' : 'text-gm-ink-muted group-hover:text-gm-ink'
          }`}
        />
        <span className="min-w-0 flex-1">{props.group.label}</span>
        <ChevronDownIcon
          size={16}
          className={`shrink-0 text-gm-ink-muted transition-transform duration-200 ${
            props.expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      <div
        inert={!props.expanded}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          props.expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="flex flex-col gap-0.5 pt-0.5 pl-4">
            {props.group.children.map((sub) => {
              const subActive = isNavHrefActive(props.pathname, sub.href);

              return (
                <Link
                  key={sub.href}
                  href={sub.href}
                  onClick={props.onClose}
                  aria-current={subActive ? 'page' : undefined}
                  className={`group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] leading-snug transition-colors ${
                    subActive
                      ? 'bg-gm-surface-muted font-semibold text-gm-ink'
                      : 'font-medium text-gm-ink-muted hover:bg-[#F7F5F0] hover:text-gm-ink'
                  }`}
                >
                  <AppIcon
                    name={sub.iconName}
                    size={16}
                    strokeWidth={subActive ? 2.3 : 1.9}
                    className={`shrink-0 transition-colors ${
                      subActive ? 'text-gm-primary' : 'text-gm-ink-muted group-hover:text-gm-ink'
                    }`}
                  />
                  <span className="min-w-0">{sub.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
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
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const adminName = props.adminName ?? 'Admin Master';
  const adminInitials = (props.adminInitials ?? 'AD').toUpperCase().slice(0, 3);
  const adminRoleLabel = props.adminRoleLabel ?? 'Quản trị viên';
  const avatarUrl =
    props.adminAvatarUrl && props.adminAvatarUrl !== failedAvatarUrl ? props.adminAvatarUrl : null;

  const catalogGroup: GroupNavItem = {
    kind: 'group',
    groupId: 'catalog',
    label: 'Quản lý sản phẩm & Quà',
    icon: GiftIcon,
    children: [
      { label: 'Sản phẩm & Quà', href: '/admin/products', iconName: 'gift' },
      { label: 'Tag & Ý nghĩa quà', href: '/admin/tags-meanings', iconName: 'tag' },
      { label: 'Feed Trang chủ', href: '/admin/discovery', iconName: 'sparkle' },
      { label: 'Thống kê Affiliate', href: '/admin/affiliate-stats', iconName: 'chart' },
    ],
  };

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
      icon: HomeNavIcon,
    },
    {
      kind: 'link',
      label: 'Gợi ý & AI Matching',
      href: '/admin/matching',
      icon: SparkleIcon,
    },
    catalogGroup,
    {
      kind: 'link',
      label: 'Quản lý người dùng',
      href: '/admin/users',
      icon: UsersIcon,
    },
    paymentsGroup,
    campaignsGroup,
    {
      kind: 'link',
      label: 'Cấu hình hệ thống',
      href: '/admin/notification-logs',
      icon: SettingsIcon,
    },
  ];

  const activeGroupId = resolveActiveGroupId(
    [catalogGroup, paymentsGroup, campaignsGroup],
    pathname,
  );

  const [manualOpen, setManualOpen] = useState<{
    basePath: string;
    catalog?: boolean;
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
        catalog: sameRoute ? prev.catalog : activeGroupId === 'catalog',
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
        <nav aria-label="Admin Navigation" className="mt-2.5 flex flex-col gap-0.5 pb-3">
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

      {/* Footer Admin Profile Card (Figma 15:154) */}
      <div className="shrink-0 pt-3">
        <div className="mb-3 h-px w-full bg-gm-outline" />
        <div className="flex items-center justify-between gap-2 rounded-xl border border-gm-outline bg-gm-canvas p-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gm-primary bg-gm-primary-soft text-xs leading-[18px] font-bold text-gm-primary-ink">
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={adminName}
                  width={32}
                  height={32}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    setFailedAvatarUrl(avatarUrl);
                  }}
                  className="size-full object-cover"
                />
              ) : (
                <span>{adminInitials}</span>
              )}
            </div>
            <div className="min-w-0 leading-[18px]">
              <p className="truncate text-xs font-bold text-gm-ink">{adminName}</p>
              <p className="truncate text-xs font-semibold text-gm-ink-muted">{adminRoleLabel}</p>
            </div>
          </div>

          {props.onLogout && (
            <button
              type="button"
              onClick={props.onLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gm-ink-muted transition-colors hover:bg-gm-error-soft hover:text-gm-error"
            >
              <AppIcon name="logout" size={16} />
            </button>
          )}
        </div>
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
