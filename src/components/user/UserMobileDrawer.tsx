/**
 * UserMobileDrawer — Menu thả xuống của header trên màn hình nhỏ (dưới `lg`).
 */

import Link from 'next/link';
import { AppIcon } from '@/components/icons';
import { Button, CoinBadge, InitialsAvatar } from '@/components/ui';
import type { UserHeaderAccount } from './UserAccountMenu';
import type { UserNavItem } from './userNav';
import { USER_NAV_ITEMS } from './userNav';

/**
 * Drawer điều hướng mobile: thông tin tài khoản, menu chính và hành động đăng nhập/đăng xuất.
 *
 * @param props - Tài khoản (null khi chưa đăng nhập), số xu, cách xác định mục đang chọn và các hành động.
 * @returns Drawer điều hướng.
 */
export const UserMobileDrawer = (props: {
  account: UserHeaderAccount | null;
  isAdmin?: boolean;
  coinBalance: number;
  isItemActive: (item: UserNavItem) => boolean;
  onClose: () => void;
  onOpenBankAccounts: () => void;
  onLogout: () => void;
}) => (
  <>
    <div
      role="presentation"
      aria-hidden="true"
      onClick={props.onClose}
      className="fixed inset-x-0 top-16 bottom-0 z-40 bg-black/25 backdrop-blur-[1px] lg:hidden"
    />
    <div className="absolute inset-x-4 top-full z-50 mt-2 flex flex-col gap-2 rounded-gm-card border border-gm-outline bg-gm-surface p-4 shadow-gm-modal lg:hidden">
      {props.account && (
        <div className="flex items-center justify-between gap-3 rounded-gm-tile bg-gm-canvas p-3">
          <div className="flex min-w-0 items-center gap-3">
            <InitialsAvatar
              initials={props.account.initials}
              imageUrl={props.account.avatarUrl}
              size="md"
              bgColor="var(--color-gm-primary-soft)"
              textColor="var(--color-gm-primary-ink)"
              alt={props.account.name}
              className="border-0! font-semibold!"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gm-ink">{props.account.name}</p>
              <p className="text-xs text-gm-ink-muted">{props.account.tier}</p>
            </div>
          </div>
          <CoinBadge
            amount={`${props.coinBalance.toLocaleString('vi-VN')} xu`}
            href="/vi-xu"
            size="sm"
          />
        </div>
      )}

      <nav aria-label="Điều hướng chính" className="flex flex-col gap-0.5">
        {USER_NAV_ITEMS.map((item) => {
          const isActive = props.isItemActive(item);
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={props.onClose}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-base font-medium transition-colors ${
                isActive
                  ? 'bg-gm-primary-soft text-gm-primary-ink'
                  : 'text-gm-ink hover:bg-gm-canvas'
              }`}
            >
              <AppIcon
                name={item.icon}
                size={18}
                className={isActive ? 'shrink-0 text-gm-primary-ink' : 'shrink-0 text-gm-ink-muted'}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
        {props.account && (
          <button
            type="button"
            onClick={props.onOpenBankAccounts}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-4 py-3 text-left text-base font-medium text-gm-ink transition-colors hover:bg-gm-canvas"
          >
            <AppIcon name="wallet" size={18} className="text-gm-ink-muted" />
            Tài khoản ngân hàng
          </button>
        )}
        {props.isAdmin && (
          <Link
            href="/admin"
            onClick={props.onClose}
            className="flex items-center gap-2.5 rounded-xl px-4 py-3 text-base font-medium text-gm-ink transition-colors hover:bg-gm-canvas"
          >
            <AppIcon name="settings" size={18} className="text-gm-primary-ink" />
            Trang quản trị
          </Link>
        )}
      </nav>

      <div className="border-t border-gm-outline pt-3">
        {props.account ? (
          <Button
            variant="danger"
            fullWidth
            leftIcon={<AppIcon name="logout" size={16} />}
            onClick={props.onLogout}
          >
            Đăng xuất
          </Button>
        ) : (
          <div className="flex flex-col gap-2">
            <Button variant="primary" fullWidth href="/dang-nhap">
              Đăng nhập
            </Button>
            <Button variant="outline" fullWidth href="/dang-ky">
              Đăng ký
            </Button>
          </div>
        )}
      </div>
    </div>
  </>
);
