'use client';

import { useTranslations } from 'next-intl';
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
    return 'bg-white/20 text-white';
  }
  if (variant === 'warning') {
    return 'bg-[#F2B544]/20 text-[#F2B544]';
  }
  return 'bg-[#202530] text-[#A6ABB8]';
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
        props.active
          ? 'bg-[#0E7C6B] text-white shadow-[0_4px_16px_rgba(14,124,107,0.35)]'
          : 'text-[#A6ABB8] hover:bg-[#202530] hover:text-white'
      }`}
    >
      <div className="flex items-center gap-3">
        <Icon
          size={20}
          strokeWidth={props.active ? 2.4 : 2}
          className={`shrink-0 transition-colors ${
            props.active ? 'text-white' : 'text-[#878D9F] group-hover:text-white'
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
            ? 'bg-[#1C222D] text-white ring-1 ring-[#0E7C6B]/40'
            : 'text-[#A6ABB8] hover:bg-[#202530] hover:text-white'
        }`}
      >
        <div className="flex items-center gap-3">
          <Icon
            size={20}
            strokeWidth={props.hasActiveChild ? 2.3 : 2}
            className={`shrink-0 transition-colors ${
              props.hasActiveChild ? 'text-[#34D399]' : 'text-[#878D9F] group-hover:text-white'
            }`}
          />
          <span>{props.group.label}</span>
        </div>

        <ChevronDownIcon
          size={16}
          className={`shrink-0 transition-transform duration-200 ${
            props.expanded ? 'rotate-180 text-white' : 'text-[#6F768A] group-hover:text-white'
          }`}
        />
      </button>

      {props.expanded && (
        <div className="mt-1 ml-5 flex flex-col gap-1 border-l border-[#2A2E39] pl-3">
          {props.group.children.map((sub) => {
            const subActive = isNavHrefActive(props.pathname, sub.href);

            return (
              <Link
                key={sub.href}
                href={sub.href}
                onClick={props.onClose}
                className={`group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition-all ${
                  subActive
                    ? 'bg-[#0E7C6B] text-white shadow-[0_4px_14px_rgba(14,124,107,0.32)]'
                    : 'text-[#A6ABB8] hover:bg-[#202530] hover:text-white'
                }`}
              >
                <AppIcon
                  name={sub.iconName}
                  size={16}
                  strokeWidth={subActive ? 2.3 : 1.9}
                  className={`shrink-0 transition-colors ${
                    subActive ? 'text-white' : 'text-[#878D9F] group-hover:text-white'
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
  const t = useTranslations('AdminLayout');

  const paymentsGroup: GroupNavItem = {
    kind: 'group',
    groupId: 'payments',
    label: t('nav_payments'),
    icon: WalletNavIcon,
    children: [
      { label: t('billing_nav_banks'), href: '/admin/banks', iconName: 'home' },
      { label: t('billing_nav_plans'), href: '/admin/subscription-plans', iconName: 'star' },
      { label: t('billing_nav_payments'), href: '/admin/payments', iconName: 'wallet' },
      {
        label: t('billing_nav_conversion'),
        href: '/admin/withdrawal-settings',
        iconName: 'compare',
      },
      { label: t('billing_nav_withdrawals'), href: '/admin/withdrawals', iconName: 'check' },
    ],
  };

  const campaignsGroup: GroupNavItem = {
    kind: 'group',
    groupId: 'campaigns',
    label: t('nav_campaigns'),
    icon: CoinIcon,
    children: [
      { label: t('billing_nav_videos'), href: '/admin/reward-videos', iconName: 'play' },
      { label: t('billing_nav_lucky_spin'), href: '/admin/lucky-spin', iconName: 'wheel' },
      { label: t('billing_nav_vouchers'), href: '/admin/vouchers', iconName: 'tag' },
      { label: t('billing_nav_wallets'), href: '/admin/wallets', iconName: 'package' },
      { label: t('billing_nav_referrals'), href: '/admin/referrals', iconName: 'share' },
      { label: t('billing_nav_coin_settings'), href: '/admin/coin-settings', iconName: 'settings' },
    ],
  };

  const navEntries: SidebarNavEntry[] = [
    {
      kind: 'link',
      label: t('nav_dashboard'),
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
      label: t('nav_products'),
      href: '/admin/products',
      icon: GiftIcon,
      badge: '1.2k',
      badgeVariant: 'primary',
    },
    {
      kind: 'link',
      label: t('nav_users'),
      href: '/admin/users',
      icon: UsersIcon,
      badge: t('badge_new'),
      badgeVariant: 'warning',
    },
    paymentsGroup,
    campaignsGroup,
    {
      kind: 'link',
      label: t('nav_settings'),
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
    <div className="flex h-full flex-col justify-between p-5 text-white">
      <div
        className="min-h-0 flex-1 overflow-y-auto pr-1"
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#2A2E39 transparent' }}
      >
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
              aria-label={t('close_sidebar_aria')}
            >
              <CloseIcon size={18} />
            </button>
          )}
        </div>

        {/* Section Label */}
        <div className="mt-5 px-3 text-[11px] font-bold tracking-wider text-[#6F768A] uppercase">
          {t('section_main')}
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
      <div className="border-t border-[#2A2E39] pt-4">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl border border-[#2A2E39] bg-[#1A1E26] px-3.5 py-2.5 text-xs font-semibold text-[#A6ABB8] transition-all hover:border-[#0E7C6B]/40 hover:bg-[#202530] hover:text-white"
        >
          <div className="flex items-center gap-2">
            <ArrowLeftIcon size={16} />
            <span>{t('back_to_client')}</span>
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
          aria-label={t('close_menu_aria')}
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
