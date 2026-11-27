'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { AppIcon, ArrowLeftIcon, SettingsIcon, SparkleIcon, UsersIcon } from '@/components/icons';
import { CoinBadge } from '@/components/ui/CoinBadge';
import { InitialsAvatar } from '@/components/ui/InitialsAvatar';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { BankAccountsManagerModal } from '@/features/wallet/components/withdrawal/BankAccountsManagerModal';

/* oxlint-disable eslint/no-empty-function */
const emptySubscribe = () => () => {};

/**
 * Renders the authenticated user's GiftMatch profile summary and account shortcuts.
 *
 * @returns Client account profile card and quick navigation links.
 */
export const AccountProfileView = () => {
  const t = useTranslations('AccountProfile');
  const auth = useAuth();
  const [bankAccountsModalOpen, setBankAccountsModalOpen] = useState(false);
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const currentUser = isMounted ? auth.user : null;
  const displayName = currentUser?.name ?? t('guest_name');
  const displayEmail = currentUser?.email ?? '';
  const initials = currentUser?.initials ?? 'GM';
  const tier = currentUser?.tier ?? 'FREE';
  const coinBalance = currentUser?.coinBalance ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 py-4">
      <Link
        href="/trang-chu"
        className="inline-flex h-9.5 items-center gap-1.5 self-start rounded-full border border-[#E2DED6] bg-white pr-3.5 pl-2.5 text-sm font-semibold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
      >
        <ArrowLeftIcon size={17} />
        <span>{t('action_home')}</span>
      </Link>

      <div>
        <span className="text-xs font-bold tracking-[0.12em] text-[#0E7C6B] uppercase">
          {t('eyebrow')}
        </span>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-3xl">
          {t('title')}
        </h1>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-[#DAD6CE] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <InitialsAvatar initials={initials} size="lg" bgColor="#0E7C6B" textColor="#FFFFFF" />
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-extrabold text-[#1C1F26]">{displayName}</h2>
            {displayEmail.length > 0 && <p className="text-sm text-[#5B6170]">{displayEmail}</p>}
            <span
              className={`mt-1 inline-flex self-start rounded-full px-2.5 py-0.5 text-xs font-bold ${
                tier === 'PRO' ? 'bg-[#E2F1EE] text-[#0E7C6B]' : 'bg-[#FBF0D9] text-[#7A5300]'
              }`}
            >
              {tier === 'PRO' ? t('tier_pro') : t('tier_free')}
            </span>
          </div>
        </div>

        <CoinBadge amount={coinBalance} href="/vi-xu" size="md" />
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/goi-cao-cap"
          className="flex flex-col gap-2 rounded-2xl border border-[#DAD6CE] bg-white p-5 transition-colors hover:border-[#0E7C6B]/50 hover:bg-[#F7F5F0]"
        >
          <SparkleIcon size={20} className="text-[#E0A334]" />
          <h3 className="text-base font-bold text-[#1C1F26]">{t('action_premium_title')}</h3>
          <p className="text-xs leading-relaxed text-[#5B6170]">{t('action_premium_desc')}</p>
        </Link>

        <button
          type="button"
          onClick={() => {
            setBankAccountsModalOpen(true);
          }}
          className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-[#DAD6CE] bg-white p-5 text-left transition-colors hover:border-[#0E7C6B]/50 hover:bg-[#F7F5F0]"
        >
          <AppIcon name="wallet" size={20} className="text-[#0E7C6B]" />
          <h3 className="text-base font-bold text-[#1C1F26]">{t('action_bank_accounts_title')}</h3>
          <p className="text-xs leading-relaxed text-[#5B6170]">{t('action_bank_accounts_desc')}</p>
        </button>

        <Link
          href="/quan-ly-goi"
          className="flex flex-col gap-2 rounded-2xl border border-[#DAD6CE] bg-white p-5 transition-colors hover:border-[#0E7C6B]/50 hover:bg-[#F7F5F0]"
        >
          <SettingsIcon size={20} className="text-[#0E7C6B]" />
          <h3 className="text-base font-bold text-[#1C1F26]">{t('action_subscription_title')}</h3>
          <p className="text-xs leading-relaxed text-[#5B6170]">{t('action_subscription_desc')}</p>
        </Link>

        <Link
          href="/nguoi-nhan"
          className="flex flex-col gap-2 rounded-2xl border border-[#DAD6CE] bg-white p-5 transition-colors hover:border-[#0E7C6B]/50 hover:bg-[#F7F5F0]"
        >
          <UsersIcon size={20} className="text-[#0E7C6B]" />
          <h3 className="text-base font-bold text-[#1C1F26]">{t('action_recipients_title')}</h3>
          <p className="text-xs leading-relaxed text-[#5B6170]">{t('action_recipients_desc')}</p>
        </Link>
      </section>

      <BankAccountsManagerModal
        isOpen={bankAccountsModalOpen}
        onClose={() => {
          setBankAccountsModalOpen(false);
        }}
      />
    </div>
  );
};
