'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { FeatureIconName } from '@/components/icons';
import { AppIcon, EditIcon, FeatureIcon } from '@/components/icons';
import { Badge, InitialsAvatar } from '@/components/ui';
import { formatUserDate, formatUserGender } from '@/features/admin-users/utils/userFormatters';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchMyProfile } from '@/features/auth/slices/authSlice';
import { SubscriptionManageModal } from '@/features/billing/components';
import { fetchRecipients } from '@/features/recipient/slices/recipientSlice';
import { BankAccountsManagerModal } from '@/features/wallet/components/withdrawal/BankAccountsManagerModal';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatJoinedLabel, formatTierLabel, maskPhone } from '../utils/profileFormatters';
import { PROFILE_CARD_CLASS, ProfileCard, ProfileInfoRow } from './ProfileCard';

const EDIT_PATH = '/tai-khoan/chinh-sua';

const ACCOUNT_ROW_CLASS =
  'flex w-full cursor-pointer items-center gap-3.5 border-b border-[#EFECE6] py-3 text-left text-[15px] font-semibold text-gm-ink transition-colors last:border-b-0 hover:text-gm-primary-ink';

const StatCard = (props: { icon: FeatureIconName; value: string; label: string; href: string }) => (
  <Link
    href={props.href}
    className="flex items-center gap-3 rounded-[22px] bg-white p-4 shadow-[0_8px_24px_rgba(28,31,38,0.05)] transition-transform hover:-translate-y-0.5 sm:p-[18px]"
  >
    <FeatureIcon name={props.icon} size={44} className="shrink-0" />
    <div className="min-w-0">
      <div className="truncate text-2xl font-bold text-gm-ink">{props.value}</div>
      <div className="text-[13px] text-gm-ink-muted">{props.label}</div>
    </div>
  </Link>
);

/**
 * Trang "Tài khoản của tôi": thông tin hồ sơ, số liệu nhanh và các thao tác tài khoản.
 *
 * @returns Giao diện xem hồ sơ cá nhân.
 */
export const ProfileView = () => {
  const auth = useAuth();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const recipientCount = useAppSelector((state) => state.recipient.items.length);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    void dispatch(fetchMyProfile());
    void dispatch(fetchRecipients());
  }, [dispatch]);

  const { user } = auth;
  if (!user) {
    return null;
  }

  const metaParts = [user.email, maskPhone(user.phone), formatJoinedLabel(user.createdAt)].filter(
    (part) => part.length > 0,
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-[18px] px-4 py-6 sm:px-6 lg:py-9">
      <section
        className={`flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-[22px] ${PROFILE_CARD_CLASS} sm:p-7`}
      >
        <InitialsAvatar
          initials={user.initials}
          imageUrl={user.avatarUrl}
          alt={user.name}
          size="xl"
        />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[28px] leading-tight font-bold tracking-tight text-gm-ink sm:text-[32px]">
            {user.name}
          </h1>
          <p className="mt-1 text-sm break-all text-gm-ink-muted">{metaParts.join(' · ')}</p>
          <div className="mt-2.5">
            <Badge variant={user.tier === 'FREE' ? 'neutral' : 'success'}>
              Gói {formatTierLabel(user.tier)}
            </Badge>
          </div>
        </div>
        <Link
          href={EDIT_PATH}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-[#DAD6CE] bg-white px-4 text-sm font-bold text-gm-ink shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-colors hover:bg-gm-canvas sm:self-center"
        >
          <EditIcon size={16} />
          Sửa thông tin
        </Link>
      </section>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard
          icon="people"
          value={String(recipientCount)}
          label="Người nhận"
          href="/nguoi-nhan"
        />
        <StatCard
          icon="gift"
          value={formatTierLabel(user.tier)}
          label="Gói hiện tại"
          href="/goi-cao-cap"
        />
        <StatCard
          icon="coin"
          value={user.coinBalance.toLocaleString('vi-VN')}
          label="Gift Coin"
          href="/vi-xu"
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-2">
        <ProfileCard
          title="Thông tin cá nhân"
          action={
            <Link
              href={EDIT_PATH}
              className="text-[13px] font-bold text-gm-primary-ink hover:text-gm-ink"
            >
              Sửa
            </Link>
          }
        >
          <div>
            <ProfileInfoRow label="Họ tên đầy đủ" value={user.fullName ?? user.name} />
            <ProfileInfoRow
              label="Tên · Họ"
              value={[user.firstName, user.lastName].filter(Boolean).join(' · ') || '—'}
            />
            <ProfileInfoRow label="Giới tính" value={formatUserGender(user.gender)} />
            <ProfileInfoRow label="Ngày sinh" value={formatUserDate(user.birthDate)} />
            <ProfileInfoRow label="Số điện thoại" value={user.phone ?? '—'} />
            <ProfileInfoRow label="Email đăng nhập" value={user.email} />
          </div>
        </ProfileCard>

        <ProfileCard title="Tài khoản">
          <div>
            <button
              type="button"
              onClick={() => {
                setIsSubscriptionModalOpen(true);
              }}
              className={ACCOUNT_ROW_CLASS}
            >
              <AppIcon name="star" size={19} className="text-gm-primary" />
              <span className="flex-1">Gói & gia hạn</span>
              <AppIcon name="chevron-right" size={16} className="text-gm-ink-muted" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsBankModalOpen(true);
              }}
              className={ACCOUNT_ROW_CLASS}
            >
              <AppIcon name="wallet" size={19} className="text-gm-primary" />
              <span className="flex-1">Tài khoản ngân hàng</span>
              <AppIcon name="chevron-right" size={16} className="text-gm-ink-muted" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsLogoutConfirmOpen(true);
              }}
              className={ACCOUNT_ROW_CLASS}
            >
              <AppIcon name="logout" size={19} className="text-gm-ink-secondary" />
              <span className="flex-1">Đăng xuất</span>
              <AppIcon name="chevron-right" size={16} className="text-gm-ink-muted" />
            </button>
          </div>
        </ProfileCard>
      </div>

      <BankAccountsManagerModal
        isOpen={isBankModalOpen}
        onClose={() => {
          setIsBankModalOpen(false);
        }}
      />
      <SubscriptionManageModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => {
          setIsSubscriptionModalOpen(false);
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
