'use client';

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
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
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

const NotificationNavIcon = (props: IconComponentProps) => (
  <AppIcon
    name="bell"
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
const SidebarLeafLink = (props: {
  item: LeafNavItem;
  active: boolean;
  collapsed?: boolean;
  onClose?: () => void;
}) => {
  const Icon = props.item.icon;

  return (
    <Link
      href={props.item.href}
      onClick={props.onClose}
      title={props.collapsed ? props.item.label : undefined}
      aria-label={props.collapsed ? props.item.label : undefined}
      aria-current={props.active ? 'page' : undefined}
      className={`group flex items-center rounded-xl py-2.5 text-sm leading-snug transition-colors ${
        props.collapsed ? 'justify-center px-0' : 'gap-3 px-3'
      } ${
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
      {!props.collapsed && <span className="min-w-0">{props.item.label}</span>}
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
  collapsed?: boolean;
  onToggle: () => void;
  onExpandFromCollapsed?: () => void;
  onClose?: () => void;
}) => {
  const Icon = props.group.icon;

  if (props.collapsed) {
    return (
      <button
        type="button"
        title={props.group.label}
        aria-label={props.group.label}
        onClick={props.onExpandFromCollapsed}
        className={`group flex w-full cursor-pointer items-center justify-center rounded-xl py-2.5 transition-colors hover:bg-[#F7F5F0] ${
          props.hasActiveChild ? 'bg-gm-surface-muted text-gm-ink' : 'text-gm-ink-secondary'
        }`}
      >
        <Icon
          size={19}
          strokeWidth={props.hasActiveChild ? 2.3 : 2}
          className={`shrink-0 transition-colors ${
            props.hasActiveChild ? 'text-gm-primary' : 'text-gm-ink-muted group-hover:text-gm-ink'
          }`}
        />
      </button>
    );
  }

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

const SidebarBrandHeader = (props: { collapsed: boolean; onClose?: () => void }) => {
  if (props.collapsed) {
    return (
      <div className="flex items-center justify-center border-b border-gm-outline pb-4">
        <Link href="/admin" title="GiftMatch Admin" aria-label="GiftMatch Admin">
          <GigiMark size={36} />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between border-b border-gm-outline pb-5">
      <Link href="/admin" className="flex items-center gap-3">
        <GigiMark size={38} />
        <div className="flex flex-col">
          <span className="text-lg font-black tracking-tight text-gm-ink">GiftMatch</span>
          <span className="text-[10px] font-extrabold tracking-widest text-gm-primary uppercase">
            Admin Portal
          </span>
        </div>
      </Link>

      {props.onClose && (
        <button
          type="button"
          onClick={props.onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gm-ink-muted hover:bg-gm-canvas hover:text-gm-ink lg:hidden"
          aria-label="Đóng thanh điều hướng"
        >
          <CloseIcon size={18} />
        </button>
      )}
    </div>
  );
};

const SidebarProfileFooter = (props: {
  collapsed: boolean;
  adminName: string;
  adminInitials: string;
  adminRoleLabel: string;
  avatarUrl: string | null;
  onAvatarError: (url: string) => void;
  onLogout?: () => void;
}) => {
  const avatarNode = (
    <div
      title={props.collapsed ? `${props.adminName} · ${props.adminRoleLabel}` : undefined}
      className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gm-primary bg-gm-primary-soft text-xs leading-[18px] font-bold text-gm-primary-ink"
    >
      {props.avatarUrl ? (
        // oxlint-disable-next-line nextjs/no-img-element
        <img
          src={props.avatarUrl}
          alt={props.adminName}
          width={32}
          height={32}
          referrerPolicy="no-referrer"
          onError={() => {
            if (props.avatarUrl) {
              props.onAvatarError(props.avatarUrl);
            }
          }}
          className="size-full object-cover"
        />
      ) : (
        <span>{props.adminInitials}</span>
      )}
    </div>
  );

  if (props.collapsed) {
    return (
      <div className="shrink-0 pt-3">
        <div className="mb-3 h-px w-full bg-gm-outline" />
        <div className="flex flex-col items-center gap-2 rounded-xl border border-gm-outline bg-gm-canvas p-2">
          {avatarNode}
          {props.onLogout && (
            <button
              type="button"
              onClick={props.onLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gm-ink-muted transition-colors hover:bg-gm-error-soft hover:text-gm-error"
            >
              <AppIcon name="logout" size={16} />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="shrink-0 pt-3">
      <div className="mb-3 h-px w-full bg-gm-outline" />
      <div className="flex items-center justify-between gap-2 rounded-xl border border-gm-outline bg-gm-canvas p-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {avatarNode}
          <div className="min-w-0 leading-[18px]">
            <p className="truncate text-xs font-bold text-gm-ink">{props.adminName}</p>
            <p className="truncate text-xs font-semibold text-gm-ink-muted">
              {props.adminRoleLabel}
            </p>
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
    {
      kind: 'link',
      label: 'Quản lý thông báo',
      href: '/admin/notification-logs',
      icon: NotificationNavIcon,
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

  const handleExpandGroupFromCollapsed = (groupId: NavGroupId) => {
    setManualOpen({
      basePath: pathname,
      catalog: groupId === 'catalog',
      payments: groupId === 'payments',
      campaigns: groupId === 'campaigns',
    });
    props.onToggleCollapse?.();
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <div
      className={`flex h-full flex-col justify-between text-gm-ink ${
        collapsed ? 'px-3 py-5' : 'p-5'
      }`}
    >
      <div
        className={`min-h-0 flex-1 overflow-y-auto ${collapsed ? '' : 'pr-1'}`}
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#ECE6DA transparent',
        }}
      >
        <SidebarBrandHeader collapsed={collapsed} onClose={props.onClose} />

        {!collapsed && (
          <div className="mt-5 px-3 text-[11px] font-bold tracking-wider text-gm-ink-muted uppercase">
            Quản lý chính
          </div>
        )}

        {/* Synchronized Navigation items */}
        <nav
          aria-label="Admin Navigation"
          className={`flex flex-col gap-0.5 pb-3 ${collapsed ? 'mt-3' : 'mt-2.5'}`}
        >
          {navEntries.map((entry) => {
            if (entry.kind === 'group') {
              return (
                <SidebarExpandableGroup
                  key={entry.groupId}
                  group={entry}
                  pathname={pathname}
                  expanded={isGroupExpanded(entry.groupId)}
                  hasActiveChild={activeGroupId === entry.groupId}
                  collapsed={collapsed}
                  onToggle={() => {
                    handleToggleGroup(entry.groupId);
                  }}
                  onExpandFromCollapsed={() => {
                    handleExpandGroupFromCollapsed(entry.groupId);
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
                collapsed={collapsed}
                onClose={props.onClose}
              />
            );
          })}
        </nav>
      </div>

      <SidebarProfileFooter
        collapsed={collapsed}
        adminName={adminName}
        adminInitials={adminInitials}
        adminRoleLabel={adminRoleLabel}
        avatarUrl={avatarUrl}
        onAvatarError={setFailedAvatarUrl}
        onLogout={props.onLogout}
      />
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Icon-rail collapsible width) */}
      <aside
        className={`hidden shrink-0 border-r border-gm-outline bg-gm-surface transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block ${
          props.isCollapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="sticky top-0 h-screen">
          {renderSidebarContent(Boolean(props.isCollapsed))}
          {props.onToggleCollapse && (
            <button
              type="button"
              onClick={props.onToggleCollapse}
              aria-label={
                props.isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'
              }
              title={props.isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              className="absolute top-1/2 -right-3.5 z-30 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-gm-outline bg-gm-surface text-gm-ink-muted shadow-gm-card-sm transition-colors hover:border-gm-primary hover:bg-gm-primary-soft hover:text-gm-primary-ink"
            >
              <AppIcon name={props.isCollapsed ? 'chevron-right' : 'chevron-left'} size={15} />
            </button>
          )}
          {props.onToggleCollapse && (
            <button
              type="button"
              onClick={props.onToggleCollapse}
              aria-label={
                props.isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'
              }
              title={props.isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              className="absolute top-1/2 -right-3.5 z-30 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-gm-outline bg-gm-surface text-gm-ink-muted shadow-gm-card-sm transition-colors hover:border-gm-primary hover:bg-gm-primary-soft hover:text-gm-primary-ink"
            >
              <AppIcon name={props.isCollapsed ? 'chevron-right' : 'chevron-left'} size={15} />
            </button>
          )}
        </div>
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
        className={`fixed inset-y-0 left-0 z-50 w-72 transform border-r border-gm-outline bg-gm-surface shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
          props.isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>
    </>
  );
};
