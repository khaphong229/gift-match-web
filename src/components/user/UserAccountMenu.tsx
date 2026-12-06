'use client';

/**
 * UserAccountMenu — Avatar trên header kèm menu tài khoản (hồ sơ, gói, ngân hàng, đăng xuất).
 */

import Link from 'next/link';
import type { AppIconName } from '@/components/icons';
import { AppIcon } from '@/components/icons';
import { Badge, InitialsAvatar } from '@/components/ui';
import { useCloseOnOutsidePointer } from './useCloseOnOutsidePointer';

export type UserHeaderAccount = {
  name: string;
  email?: string;
  initials: string;
  tier: string;
  avatarUrl?: string | null;
};

const ACCOUNT_LINKS: { href: string; label: string; icon: AppIconName }[] = [
  { href: '/tai-khoan', label: 'Hồ sơ tài khoản', icon: 'user' },
  { href: '/goi-cao-cap', label: 'Gói cao cấp', icon: 'crown' },
  { href: '/nguoi-nhan', label: 'Quản lý người nhận', icon: 'users' },
  { href: '/lich', label: 'Lịch sự kiện', icon: 'calendar' },
  { href: '/danh-sach-uoc', label: 'Danh sách mong muốn', icon: 'heart' },
  { href: '/vi-xu', label: 'Ví xu quà tặng', icon: 'coin' },
];

const MENU_ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-gm-ink transition-colors hover:bg-gm-canvas';

/**
 * Avatar người dùng và menu tài khoản thả xuống.
 *
 * @param props - Thông tin tài khoản, quyền admin, trạng thái mở và các hành động.
 * @returns Nút avatar kèm menu.
 */
export const UserAccountMenu = (props: {
  account: UserHeaderAccount;
  isAdmin?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onOpenBankAccounts: () => void;
  onLogout: () => void;
}) => {
  const containerRef = useCloseOnOutsidePointer({ isOpen: props.isOpen, onClose: props.onClose });

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={props.onToggle}
        aria-label="Menu tài khoản"
        aria-expanded={props.isOpen}
        className="flex cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-gm-primary/40 focus-visible:outline-none"
      >
        <InitialsAvatar
          initials={props.account.initials}
          imageUrl={props.account.avatarUrl}
          size="md"
          bgColor="var(--color-gm-primary-soft)"
          textColor="var(--color-gm-primary-ink)"
          alt={props.account.name}
          className="size-9! border-gm-primary/30! font-semibold!"
        />
      </button>

      {props.isOpen && (
        <div className="absolute right-0 z-50 mt-3 w-64 rounded-gm-card border border-gm-outline bg-gm-surface p-3 shadow-gm-modal">
          <div className="flex flex-col items-start gap-1 border-b border-gm-outline px-3 pb-3">
            <p className="w-full truncate text-sm font-semibold text-gm-ink">
              {props.account.name}
            </p>
            {props.account.email && (
              <p className="w-full truncate text-xs text-gm-ink-muted">{props.account.email}</p>
            )}
            <Badge variant="warning">{props.account.tier}</Badge>
          </div>

          <nav aria-label="Tài khoản" className="my-2 flex flex-col gap-0.5">
            {ACCOUNT_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={props.onClose}
                className={MENU_ITEM_CLASS}
              >
                <AppIcon name={link.icon} size={16} className="text-gm-ink-muted" />
                {link.label}
              </Link>
            ))}
            <button type="button" onClick={props.onOpenBankAccounts} className={MENU_ITEM_CLASS}>
              <AppIcon name="wallet" size={16} className="text-gm-ink-muted" />
              Tài khoản ngân hàng
            </button>
            {props.isAdmin && (
              <Link href="/admin" onClick={props.onClose} className={MENU_ITEM_CLASS}>
                <AppIcon name="settings" size={16} className="text-gm-primary-ink" />
                Trang quản trị
              </Link>
            )}
          </nav>

          <div className="border-t border-gm-outline pt-2">
            <button
              type="button"
              onClick={props.onLogout}
              className={`${MENU_ITEM_CLASS} text-gm-error! hover:bg-gm-error-soft!`}
            >
              <AppIcon name="logout" size={16} />
              Đăng xuất
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
