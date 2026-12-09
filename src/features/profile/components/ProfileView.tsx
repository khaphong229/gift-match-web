'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Card, InitialsAvatar } from '@/components/ui';
import { UserPageHeader } from '@/components/user';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchMyProfile } from '@/features/auth/slices/authSlice';
import {
  fetchNotificationSettings,
  openSettingsModal,
} from '@/features/notification/slices/notificationSlice';
import { fetchRecipients } from '@/features/recipient/slices/recipientSlice';
import { BankAccountsManagerModal } from '@/features/wallet/components/withdrawal/BankAccountsManagerModal';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatTierLabel } from '../utils/profileFormatters';
import { ChangePasswordModal } from './ChangePasswordModal';
import { ProfilePersonalForm } from './ProfilePersonalForm';

const SIDEBAR_ITEM_CLASS =
  'group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-gm-ink-secondary transition-colors hover:bg-gm-canvas hover:text-gm-ink';

const SIDEBAR_ICON_CLASS = 'shrink-0 text-gm-ink-muted transition-colors group-hover:text-gm-ink';

/**
 * Trang "Tài khoản của tôi": thanh điều hướng tài khoản bên trái và form hồ sơ cá nhân bên phải.
 *
 * @returns Giao diện tài khoản khớp Figma.
 */
export const ProfileView = () => {
  const auth = useAuth();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const recipientCount = useAppSelector((state) => state.recipient.items.length);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  useEffect(() => {
    void dispatch(fetchMyProfile());
    void dispatch(fetchRecipients());
  }, [dispatch]);

  const { user } = auth;
  if (!user) {
    return null;
  }

  const handleOpenNotificationSettings = () => {
    void dispatch(fetchNotificationSettings());
    dispatch(openSettingsModal());
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <UserPageHeader title="Tài khoản của tôi" />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Left Sidebar */}
        <Card radius="lg" padding="md" className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <InitialsAvatar
              initials={user.initials}
              imageUrl={user.avatarUrl}
              alt={user.name}
              size="md"
              bgColor="#FDE8E1"
              textColor="#D95D4C"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-gm-ink">{user.name}</p>
              <div className="mt-1">
                <Badge variant={user.tier === 'FREE' ? 'neutral' : 'success'}>
                  Gói {formatTierLabel(user.tier)}
                </Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/vi-xu"
              className="flex items-center gap-1.5 rounded-xl border border-gm-outline bg-gm-canvas px-3 py-2 text-xs font-semibold text-gm-ink transition-colors hover:border-gm-primary/50 hover:text-gm-primary-ink"
            >
              <AppIcon name="coin" size={14} className="shrink-0 text-gm-coin-ink" />
              <span className="truncate">{user.coinBalance.toLocaleString('vi-VN')} xu</span>
            </Link>
            <Link
              href="/nguoi-nhan"
              className="flex items-center gap-1.5 rounded-xl border border-gm-outline bg-gm-canvas px-3 py-2 text-xs font-semibold text-gm-ink transition-colors hover:border-gm-primary/50 hover:text-gm-primary-ink"
            >
              <AppIcon name="users" size={14} className="shrink-0 text-gm-primary" />
              <span className="truncate">{recipientCount} người nhận</span>
            </Link>
          </div>

          <nav
            aria-label="Điều hướng tài khoản"
            className="flex flex-col gap-1 border-t border-gm-outline pt-3"
          >
            <Link
              href="/tai-khoan"
              aria-current="page"
              className="flex items-center gap-3 rounded-xl bg-gm-primary-soft px-3.5 py-2.5 text-sm font-semibold text-gm-primary-ink"
            >
              <AppIcon name="user" size={18} className="shrink-0 text-gm-primary-ink" />
              <span>Thông tin cá nhân</span>
            </Link>

            {/* Backend chỉ cho đăng nhập bằng mật khẩu với tài khoản provider email */}
            {user.provider === 'email' ? (
              <button
                type="button"
                onClick={() => {
                  setIsChangePasswordOpen(true);
                }}
                className={SIDEBAR_ITEM_CLASS}
              >
                <AppIcon name="lock" size={18} className={SIDEBAR_ICON_CLASS} />
                <span>Đổi mật khẩu</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleOpenNotificationSettings}
              className={SIDEBAR_ITEM_CLASS}
            >
              <AppIcon name="bell" size={18} className={SIDEBAR_ICON_CLASS} />
              <span>Cài đặt thông báo</span>
            </button>

            <Link href="/quan-ly-goi" className={SIDEBAR_ITEM_CLASS}>
              <AppIcon name="crown" size={18} className={SIDEBAR_ICON_CLASS} />
              <span>Quản lý gói thành viên</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setIsBankModalOpen(true);
              }}
              className={SIDEBAR_ITEM_CLASS}
            >
              <AppIcon name="wallet" size={18} className={SIDEBAR_ICON_CLASS} />
              <span>Tài khoản ngân hàng</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsLogoutConfirmOpen(true);
              }}
              className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-gm-error transition-colors hover:bg-gm-error-soft"
            >
              <AppIcon name="logout" size={18} className="shrink-0 text-gm-error" />
              <span>Đăng xuất</span>
            </button>
          </nav>
        </Card>

        {/* Right Personal Profile Card */}
        <Card as="section" radius="lg" padding="lg" className="flex flex-col gap-5">
          <h2 className="text-[22px] leading-snug font-bold tracking-tight text-gm-ink">
            Hồ sơ cá nhân
          </h2>
          <ProfilePersonalForm key={user.id} user={user} redirectOnSave={false} />
        </Card>
      </div>

      <BankAccountsManagerModal
        isOpen={isBankModalOpen}
        onClose={() => {
          setIsBankModalOpen(false);
        }}
      />
      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => {
          setIsChangePasswordOpen(false);
        }}
      />
      <LogoutConfirmDialog
        isOpen={isLogoutConfirmOpen}
        onConfirm={() => {
          setIsLogoutConfirmOpen(false);
          auth.logout();
          router.push('/dang-nhap');
        }}
        onCancel={() => {
          setIsLogoutConfirmOpen(false);
        }}
      />
    </div>
  );
};
