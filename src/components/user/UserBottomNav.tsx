'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { AppIconName } from '@/components/icons';
import { AppIcon } from '@/components/icons';
import type { UserNavSection } from './userNav';

type UserBottomNavProps = {
  activeNav?: UserNavSection;
  className?: string;
};

type BottomNavTabItem = {
  section: Exclude<UserNavSection, 'gift' | 'discover' | 'products'>;
  href: string;
  label: string;
  icon: AppIconName;
};

const LEFT_TABS: BottomNavTabItem[] = [
  { section: 'recipients', href: '/nguoi-nhan', label: 'Người nhận', icon: 'users' },
  { section: 'calendar', href: '/lich', label: 'Lịch', icon: 'calendar' },
];

const RIGHT_TABS: BottomNavTabItem[] = [
  { section: 'wishlist', href: '/danh-sach-uoc', label: 'Wishlist', icon: 'heart' },
  { section: 'coin', href: '/vi-xu', label: 'Ví xu', icon: 'coin' },
];

const BottomNavTabLink = (props: { item: BottomNavTabItem; isActive: boolean }) => (
  <Link
    href={props.item.href}
    aria-current={props.isActive ? 'page' : undefined}
    className={`flex min-w-0 flex-col items-center justify-end gap-1 rounded-xl px-1 py-1 text-center text-[11px] leading-4 font-semibold whitespace-nowrap transition-colors ${
      props.isActive ? 'text-gm-primary' : 'text-gm-ink-muted hover:text-gm-ink'
    }`}
  >
    <span className="flex size-5.5 shrink-0 items-center justify-center">
      <AppIcon name={props.item.icon} size={20} strokeWidth={props.isActive ? 2.4 : 2} />
    </span>
    <span className="max-w-full truncate">{props.item.label}</span>
  </Link>
);

const isProductDetailRoute = (pathname: string | null): boolean =>
  Boolean(pathname && /^\/(?:kho-qua|products)\/[^/]+$/u.test(pathname));

const inferBottomNavFromPath = (pathname: string | null): UserNavSection | undefined => {
  if (!pathname) {
    return undefined;
  }
  if (pathname.startsWith('/nguoi-nhan')) {
    return 'recipients';
  }
  if (pathname.startsWith('/lich') || pathname.startsWith('/calendar')) {
    return 'calendar';
  }
  if (pathname.startsWith('/goi-y-qua')) {
    return 'gift';
  }
  if (pathname.startsWith('/danh-sach-uoc')) {
    return 'wishlist';
  }
  if (
    pathname.startsWith('/vi-xu') ||
    pathname.startsWith('/doi-voucher') ||
    pathname.startsWith('/kho-voucher')
  ) {
    return 'coin';
  }
  return undefined;
};

/**
 * Mobile Bottom Navigation bar displayed on mobile screens below the lg breakpoint.
 *
 * @param props - Component parameters including active section identifier.
 * @returns Responsive bottom tab bar element.
 */
export const UserBottomNav = (props: UserBottomNavProps) => {
  const pathname = usePathname();
  if (isProductDetailRoute(pathname)) {
    return null;
  }

  const activeNav = props.activeNav ?? inferBottomNavFromPath(pathname);
  const isGiftActive = activeNav === 'gift';

  return (
    <nav
      aria-label="Mobile Navigation"
      className={`fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 items-end border-t border-gm-outline bg-gm-surface px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(35,39,45,0.06)] lg:hidden ${
        props.className ?? ''
      }`}
    >
      {LEFT_TABS.map((item) => (
        <BottomNavTabLink key={item.section} item={item} isActive={activeNav === item.section} />
      ))}

      {/* 3. Center CTA: Gift Matching */}
      <Link
        href="/goi-y-qua"
        aria-label="Gợi ý quà tặng"
        aria-current={isGiftActive ? 'page' : undefined}
        className="group flex min-w-0 flex-col items-center justify-end gap-1 px-1 py-1 text-center text-[11px] leading-4 whitespace-nowrap"
      >
        <span
          className={`-mt-6.5 flex size-12 shrink-0 items-center justify-center rounded-full border-[3px] border-gm-surface bg-gm-primary text-white shadow-[0_6px_18px_rgba(239,107,91,0.32)] transition-transform group-active:scale-95 ${
            isGiftActive ? 'ring-2 ring-gm-primary/25' : ''
          }`}
        >
          <AppIcon name="gift" size={22} strokeWidth={2.2} />
        </span>
        <span
          className={`max-w-full truncate text-gm-primary transition-colors ${
            isGiftActive ? 'font-bold' : 'font-semibold'
          }`}
        >
          Gợi ý
        </span>
      </Link>

      {RIGHT_TABS.map((item) => (
        <BottomNavTabLink key={item.section} item={item} isActive={activeNav === item.section} />
      ))}
    </nav>
  );
};
