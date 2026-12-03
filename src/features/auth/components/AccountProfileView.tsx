'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { AppIcon, ArrowLeftIcon, SettingsIcon, SparkleIcon, UsersIcon } from '@/components/icons';
import { CoinBadge } from '@/components/ui/CoinBadge';
import { InitialsAvatar } from '@/components/ui/InitialsAvatar';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { SubscriptionManageModal } from '@/features/billing/components';
import { BankAccountsManagerModal } from '@/features/wallet/components/withdrawal/BankAccountsManagerModal';

/* oxlint-disable eslint/no-empty-function */
const emptySubscribe = () => () => {};

/**
 * Renders the authenticated user's GiftMatch profile summary and account shortcuts.
 *
 * @returns Client account profile card and quick navigation links.
 */
export const AccountProfileView = () => {
  const auth = useAuth();
  const [bankAccountsModalOpen, setBankAccountsModalOpen] = useState(false);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const currentUser = isMounted ? auth.user : null;
  const displayName = currentUser?.name ?? 'Thành viên GiftMatch';
  const displayEmail = currentUser?.email ?? '';
  const initials = currentUser?.initials ?? 'GM';
  const tier = currentUser?.tier ?? 'FREE';
  const coinBalance = currentUser?.coinBalance ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-7 py-6">
      <Link
        href="/trang-chu"
        className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-[#ECE6DA] bg-white pr-4 pl-3 text-sm font-semibold text-[#23272D] transition-colors hover:bg-[#FCF9F2]"
      >
        <ArrowLeftIcon size={18} />
        <span>Về trang chủ</span>
      </Link>

      <div>
        <span className="text-xs font-extrabold tracking-[0.12em] text-[#EF6B5B] uppercase sm:text-[13px]">
          TÀI KHOẢN
        </span>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#23272D] sm:text-4xl">
          Hồ sơ tài khoản
        </h1>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] border border-[#ECE6DA] bg-white p-6 shadow-xs sm:p-7">
        <div className="flex items-center gap-5">
          <InitialsAvatar initials={initials} size="lg" bgColor="#EF6B5B" textColor="#FFFFFF" />
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-extrabold text-[#23272D] sm:text-2xl">{displayName}</h2>
            {displayEmail.length > 0 && (
              <p className="text-sm text-[#7D828A] sm:text-base">{displayEmail}</p>
            )}
            <span
              className={`mt-1 inline-flex self-start rounded-full px-3 py-0.5 text-xs font-bold ${
                tier === 'PRO' ? 'bg-[#FDE8E1] text-[#EF6B5B]' : 'bg-[#FDF3D8] text-[#7A5300]'
              }`}
            >
              {tier === 'PRO' ? 'Thành viên Premium' : 'Gói Miễn phí'}
            </span>
          </div>
        </div>

        <CoinBadge amount={coinBalance} href="/vi-xu" size="lg" />
      </section>

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/goi-cao-cap"
          className="flex min-w-0 flex-col gap-2.5 rounded-3xl border border-[#ECE6DA] bg-white p-6 transition-colors hover:border-[#EF6B5B]/50 hover:bg-[#FCF9F2]"
        >
          <SparkleIcon size={24} className="text-[#D95D4C]" />
          <h3 className="text-lg font-bold text-[#23272D]">Gói cao cấp</h3>
          <p className="text-sm leading-relaxed text-[#7D828A]">
            So sánh quyền lợi gói Miễn phí, Tháng và Năm.
          </p>
        </Link>

        <button
          type="button"
          onClick={() => {
            setBankAccountsModalOpen(true);
          }}
          className="flex min-w-0 cursor-pointer flex-col gap-2.5 rounded-3xl border border-[#ECE6DA] bg-white p-6 text-left transition-colors hover:border-[#EF6B5B]/50 hover:bg-[#FCF9F2]"
        >
          <AppIcon name="wallet" size={24} className="text-[#EF6B5B]" />
          <h3 className="text-lg font-bold text-[#23272D]">Tài khoản ngân hàng</h3>
          <p className="text-sm leading-relaxed text-[#7D828A]">
            Quản lý và thêm tài khoản ngân hàng thụ hưởng nhận tiền chi trả.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubscriptionModalOpen(true);
          }}
          className="flex min-w-0 cursor-pointer flex-col gap-2.5 rounded-3xl border border-[#ECE6DA] bg-white p-6 text-left transition-colors hover:border-[#EF6B5B]/50 hover:bg-[#FCF9F2]"
        >
          <SettingsIcon size={24} className="text-[#EF6B5B]" />
          <h3 className="text-lg font-bold text-[#23272D]">Quản lý gói & gia hạn</h3>
          <p className="text-sm leading-relaxed text-[#7D828A]">
            Kiểm tra trạng thái gói, gia hạn tự động và hóa đơn.
          </p>
        </button>

        <Link
          href="/nguoi-nhan"
          className="flex min-w-0 flex-col gap-2.5 rounded-3xl border border-[#ECE6DA] bg-white p-6 transition-colors hover:border-[#EF6B5B]/50 hover:bg-[#FCF9F2]"
        >
          <UsersIcon size={24} className="text-[#EF6B5B]" />
          <h3 className="text-lg font-bold text-[#23272D]">Người nhận quà</h3>
          <p className="text-sm leading-relaxed text-[#7D828A]">
            Quản lý hồ sơ và sở thích người nhận đã lưu.
          </p>
        </Link>
      </section>

      <BankAccountsManagerModal
        isOpen={bankAccountsModalOpen}
        onClose={() => {
          setBankAccountsModalOpen(false);
        }}
      />

      <SubscriptionManageModal
        isOpen={subscriptionModalOpen}
        onClose={() => {
          setSubscriptionModalOpen(false);
        }}
      />
    </div>
  );
};
