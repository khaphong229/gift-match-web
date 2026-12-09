'use client';

/**
 * UserHeader — Thanh điều hướng trên cùng của trang người dùng (Figma: `UserHeader`).
 *
 * Logo GigiMark · menu chính ở giữa · số xu, chuông thông báo và avatar tài khoản bên phải.
 * Dưới `lg` menu chính chuyển vào drawer mở bằng nút menu.
 */

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { GigiMark } from '@/components/icons';
import { Button, CoinBadge, IconButton } from '@/components/ui';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchMySubscription } from '@/features/billing/slices/billingSlice';
import { NotificationDetailModal } from '@/features/notification/components/NotificationDetailModal';
import { NotificationSettingsModal } from '@/features/notification/components/NotificationSettingsModal';
import {
  closeSettingsModal,
  fetchNotifications,
  fetchNotificationSettings,
  markAllAsReadThunk,
  markAsReadThunk,
  openSettingsModal,
  updateNotificationSettingsThunk,
} from '@/features/notification/slices/notificationSlice';
import type { NotificationItem, NotificationSettings } from '@/features/notification/types';
import { BankAccountsManagerModal } from '@/features/wallet/components/withdrawal/BankAccountsManagerModal';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { resolveAvatarUrl } from '@/utils/UserAvatar';
import type { UserHeaderAccount } from './UserAccountMenu';
import { UserAccountMenu } from './UserAccountMenu';
import { UserMobileDrawer } from './UserMobileDrawer';
import type { UserNavItem, UserNavSection } from './userNav';
import { isUserNavItemActive, USER_NAV_ITEMS } from './userNav';
import { UserNotificationsMenu } from './UserNotificationsMenu';
import { USER_SHELL_WIDTH_CLASS } from './UserPageContainer';

/** Chu kỳ kiểm tra thông báo mới */
const NOTIFICATION_POLL_MS = 15_000;

type OpenMenu = 'notifications' | 'account' | 'mobile' | null;

/**
 * Tải dữ liệu tài khoản cho header (thông báo định kỳ, số dư ví, gói đang dùng) và ghép thành thông tin hiển thị.
 *
 * @param options - Số xu trang đã có sẵn (nếu có) và ID người dùng.
 * @param options.coinBalance - Số xu trang truyền vào, bỏ qua việc tải ví khi có.
 * @param options.userId - ID người dùng dùng để tải thông báo.
 * @returns Tài khoản hiển thị (null khi chưa đăng nhập) và số xu.
 */
const useHeaderAccount = (options: { coinBalance?: number; userId?: number }) => {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAuth();
  const walletAvailableCoin = useAppSelector((state) => state.wallet.wallet?.availableCoin);
  const walletOverviewStatus = useAppSelector((state) => state.wallet.overviewStatus);
  const billingSubscription = useAppSelector((state) => state.billing.mySubscription);
  const billingStatus = useAppSelector((state) => state.billing.status);
  const { userId } = options;
  const shouldFetchWallet =
    isAuthenticated &&
    options.coinBalance === undefined &&
    walletAvailableCoin === undefined &&
    walletOverviewStatus === 'idle';
  const shouldFetchSubscription =
    isAuthenticated && !billingSubscription && billingStatus === 'idle';

  // Tải thông báo ngay và kiểm tra lại định kỳ để cập nhật số chưa đọc
  useEffect(() => {
    let pollTimer: ReturnType<typeof setInterval> | undefined;
    if (isAuthenticated && userId !== undefined) {
      void dispatch(fetchNotifications({ userId }));
      pollTimer = setInterval(() => {
        void dispatch(fetchNotifications({ userId }));
      }, NOTIFICATION_POLL_MS);
    }
    return () => {
      clearInterval(pollTimer);
    };
  }, [dispatch, isAuthenticated, userId]);

  useEffect(() => {
    if (shouldFetchWallet) {
      void dispatch(fetchWalletOverview());
    }
  }, [dispatch, shouldFetchWallet]);

  useEffect(() => {
    if (shouldFetchSubscription) {
      void dispatch(fetchMySubscription());
    }
  }, [dispatch, shouldFetchSubscription]);

  const tier =
    billingSubscription?.entitlement?.tier ?? billingSubscription?.tier ?? user?.tier ?? 'FREE';
  const account: UserHeaderAccount | null =
    isAuthenticated && user
      ? {
          name: user.name,
          email: user.email,
          initials: user.initials,
          avatarUrl: resolveAvatarUrl(user),
          tier,
        }
      : null;
  const coinBalance = options.coinBalance ?? walletAvailableCoin ?? user?.coinBalance ?? 0;

  return { account, coinBalance };
};

/**
 * Header trang người dùng.
 *
 * @param props - Mục menu đang chọn, số xu (nếu trang đã có sẵn) và class bổ sung.
 * @returns Header kèm các modal tài khoản.
 */
export const UserHeader = (props: {
  activeNav?: UserNavSection;
  coinBalance?: number;
  className?: string;
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAdmin, logout } = useAuth();
  const notifications = useAppSelector((state) => state.notification.items);
  const unreadCount = useAppSelector((state) => state.notification.unreadCount);
  const notificationSettings = useAppSelector((state) => state.notification.settings);
  const isSettingsModalOpen = useAppSelector((state) => state.notification.isSettingsModalOpen);
  const settingsStatus = useAppSelector((state) => state.notification.settingsStatus);

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [isBankAccountsOpen, setIsBankAccountsOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<NotificationItem | null>(null);

  const userId = user?.id ? Number(user.id) : undefined;
  const { account, coinBalance } = useHeaderAccount({
    coinBalance: props.coinBalance,
    userId,
  });

  const isItemActive = (item: UserNavItem) =>
    isUserNavItemActive({ item, pathname, activeNav: props.activeNav });

  const toggleMenu = (menu: Exclude<OpenMenu, null>) => {
    setOpenMenu(openMenu === menu ? null : menu);
  };

  const closeMenu = () => {
    setOpenMenu(null);
  };

  const handleNotificationClick = (item: NotificationItem) => {
    if (!item.isRead) {
      void dispatch(markAsReadThunk({ id: item.id, userId }));
    }
    closeMenu();
    setSelectedNotification(item);
  };

  const handleOpenNotificationSettings = () => {
    void dispatch(fetchNotificationSettings());
    dispatch(openSettingsModal());
  };

  const handleSaveNotificationSettings = async (draft: Partial<NotificationSettings>) => {
    await dispatch(updateNotificationSettingsThunk(draft)).unwrap();
  };

  const handleOpenBankAccounts = () => {
    closeMenu();
    setIsBankAccountsOpen(true);
  };

  const handleRequestLogout = () => {
    closeMenu();
    setIsLogoutConfirmOpen(true);
  };

  const handleLogout = () => {
    setIsLogoutConfirmOpen(false);
    logout();
    router.push('/dang-nhap');
  };

  return (
    <>
      <div
        className={`sticky top-0 z-30 border-b border-gm-outline bg-gm-surface ${props.className ?? ''}`}
      >
        <header
          className={`relative flex h-16 items-center justify-between gap-4 ${USER_SHELL_WIDTH_CLASS}`}
        >
          <Link
            href={account ? '/trang-chu' : '/'}
            className="flex shrink-0 items-center gap-2.5 text-lg font-bold text-gm-ink select-none"
          >
            <GigiMark size={32} className="shrink-0" />
            GiftMatch
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
            {USER_NAV_ITEMS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isItemActive(item) ? 'page' : undefined}
                className={`rounded-full px-3.5 py-2 text-sm whitespace-nowrap transition-colors ${
                  isItemActive(item)
                    ? 'font-bold text-gm-primary-ink'
                    : 'font-semibold text-gm-ink-secondary hover:text-gm-ink'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {account ? (
              <>
                <CoinBadge
                  amount={`${coinBalance.toLocaleString('vi-VN')} xu`}
                  href="/vi-xu"
                  size="sm"
                  aria-label={`Ví xu: ${coinBalance.toLocaleString('vi-VN')} xu`}
                  className="hidden sm:inline-flex"
                />
                <UserNotificationsMenu
                  items={notifications}
                  unreadCount={unreadCount}
                  isOpen={openMenu === 'notifications'}
                  onToggle={() => {
                    toggleMenu('notifications');
                  }}
                  onClose={closeMenu}
                  onItemClick={handleNotificationClick}
                  onReadAll={() => {
                    void dispatch(markAllAsReadThunk(userId));
                  }}
                  onOpenSettings={handleOpenNotificationSettings}
                />
                <UserAccountMenu
                  account={account}
                  isAdmin={isAdmin}
                  isOpen={openMenu === 'account'}
                  onToggle={() => {
                    toggleMenu('account');
                  }}
                  onClose={closeMenu}
                  onOpenBankAccounts={handleOpenBankAccounts}
                  onLogout={handleRequestLogout}
                />
              </>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button variant="outline" size="sm" href="/dang-nhap">
                  Đăng nhập
                </Button>
                <Button variant="primary" size="sm" href="/dang-ky">
                  Đăng ký
                </Button>
              </div>
            )}

            <IconButton
              icon={openMenu === 'mobile' ? 'x' : 'menu'}
              label={openMenu === 'mobile' ? 'Đóng menu' : 'Mở menu'}
              onClick={() => {
                toggleMenu('mobile');
              }}
              className="size-9! rounded-full! lg:hidden"
            />
          </div>

          {openMenu === 'mobile' && (
            <UserMobileDrawer
              account={account}
              isAdmin={isAdmin}
              coinBalance={coinBalance}
              isItemActive={isItemActive}
              onClose={closeMenu}
              onOpenBankAccounts={handleOpenBankAccounts}
              onLogout={handleRequestLogout}
            />
          )}
        </header>
      </div>

      <LogoutConfirmDialog
        isOpen={isLogoutConfirmOpen}
        onConfirm={handleLogout}
        onCancel={() => {
          setIsLogoutConfirmOpen(false);
        }}
      />

      <BankAccountsManagerModal
        isOpen={isBankAccountsOpen}
        onClose={() => {
          setIsBankAccountsOpen(false);
        }}
      />

      <NotificationSettingsModal
        isOpen={isSettingsModalOpen}
        settings={notificationSettings}
        isLoading={settingsStatus === 'loading'}
        userId={userId}
        userEmail={user?.email}
        onClose={() => {
          dispatch(closeSettingsModal());
        }}
        onSave={handleSaveNotificationSettings}
      />
      <NotificationDetailModal
        notification={selectedNotification}
        onClose={() => {
          setSelectedNotification(null);
        }}
      />
    </>
  );
};
