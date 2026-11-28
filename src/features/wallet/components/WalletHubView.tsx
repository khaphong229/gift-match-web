'use client';

import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Toast } from '@/components/ui';
import { UserLayout } from '@/components/user';
import {
  CLIENT_BILLING_CONTAINER_CLASS,
  CLIENT_BILLING_EYEBROW_CLASS,
  CLIENT_BILLING_PAGE_TITLE_CLASS,
} from '@/features/billing/constants/clientLayout';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import { fetchMyVouchers } from '@/features/wallet/slices/referralVoucherSlice';
import {
  clearWalletFeedback,
  fetchCheckinStatus,
  fetchWalletLedger,
  fetchWalletOverview,
  setCheckinSelectedMonth,
  setLedgerFilters,
  submitDailyCheckin,
} from '@/features/wallet/slices/walletSlice';
import { fetchConversionRate } from '@/features/wallet/slices/withdrawalSlice';
import type {
  CheckinStatusResponseDto,
  WalletLedgerFiltersState,
  WalletModalType,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { parseWalletModalParam } from '@/validations/WalletValidation';
import { DailyCheckinCalendarModal } from './DailyCheckinCalendarModal';
import { GiftSwipeModal } from './earn-media/GiftSwipeModal';
import { ShortVideoCoinModal } from './earn-media/ShortVideoCoinModal';
import { LuckySpinModal } from './lucky-spin/LuckySpinModal';
import { ReferralModal } from './referral-voucher/ReferralModal';
import { VoucherExchangeModal } from './referral-voucher/VoucherExchangeModal';
import { VoucherVaultModal } from './referral-voucher/VoucherVaultModal';
import { WalletBalanceHeroCard } from './WalletBalanceHeroCard';
import { WalletLedgerModal } from './WalletLedgerModal';
import { WalletQuestCardsGrid } from './WalletQuestCardsGrid';
import { CoinWithdrawalModal } from './withdrawal/CoinWithdrawalModal';

/**
 * Computes derived balance display numbers from an optional wallet response.
 *
 * @param wallet - Wallet overview DTO or `null`.
 * @returns Available, locked, total, and spin quota display metrics.
 */
const resolveBalanceMetrics = (wallet: WalletResponseDto | null) => {
  const availableCoin = wallet?.availableCoin;
  const resolvedAvailableCoin = availableCoin ?? 0;
  const todaySpinsLeft = wallet?.todaySpinsLeft ?? 0;

  return {
    availableCoin,
    resolvedAvailableCoin,
    todaySpinsLeft,
  };
};

/**
 * Computes derived daily streak display values from optional wallet and check-in responses.
 *
 * @param wallet - Wallet overview DTO or `null`.
 * @param checkinStatus - Check-in status DTO or `null`.
 * @returns Normalized streak flags and reward numbers.
 */
const resolveStreakMetrics = (
  wallet: WalletResponseDto | null,
  checkinStatus: CheckinStatusResponseDto | null,
) => {
  const todayCheckedIn = checkinStatus?.todayCheckedIn ?? wallet?.todayCheckedIn ?? false;
  const currentStreak = checkinStatus?.currentStreak ?? wallet?.currentStreak ?? 0;
  const nextStreakDay = checkinStatus?.nextStreakDay ?? currentStreak + 1;
  const streakBroken = checkinStatus?.streakBroken ?? false;
  const todayRewardCoins = checkinStatus?.todayRewardCoins ?? 0;

  return {
    todayCheckedIn,
    currentStreak,
    nextStreakDay,
    streakBroken,
    todayRewardCoins,
  };
};

/**
 * Renders transient feedback alerts for wallet sync errors and daily check-in outcomes.
 *
 * @param props - Error/toast messages and retry/dismiss callbacks.
 * @returns Stack of active `InlineAlert` banners, or `null` when idle.
 */
const WalletFeedbackBanners = (props: {
  overviewError: string | null;
  checkinSubmitError: string | null;
  lastCheckinCoinsEarned: number | null;
  alreadyCheckedInNotice: boolean;
  onRetryOverview: () => void;
  onDismiss: () => void;
}) => {
  const t = useTranslations('Wallet');

  const hasAnyBanner =
    Boolean(props.overviewError) ||
    Boolean(props.checkinSubmitError) ||
    props.lastCheckinCoinsEarned !== null ||
    props.alreadyCheckedInNotice;

  if (!hasAnyBanner) {
    return null;
  }

  return (
    <>
      <Toast
        isOpen={Boolean(props.overviewError)}
        variant="error"
        title={t('overview_error_title')}
        message={props.overviewError ?? ''}
        onActionClick={props.onRetryOverview}
        onClose={props.onDismiss}
      />

      <Toast
        isOpen={props.lastCheckinCoinsEarned !== null}
        variant="success"
        title={t('checkin_success_title')}
        message={
          props.lastCheckinCoinsEarned === null
            ? ''
            : t('checkin_success_desc', {
                coins: formatCoinAmount(props.lastCheckinCoinsEarned),
              })
        }
        onClose={props.onDismiss}
      />

      <Toast
        isOpen={props.alreadyCheckedInNotice}
        variant="info"
        title={t('checkin_already_title')}
        message={t('checkin_already_desc')}
        onClose={props.onDismiss}
      />

      <Toast
        isOpen={Boolean(props.checkinSubmitError)}
        variant="error"
        title={t('checkin_error_title')}
        message={props.checkinSubmitError ?? ''}
        onClose={props.onDismiss}
      />
    </>
  );
};

/**
 * Coordinates the three modal families mounted on `/vi-xu` (`checkin`, `ledger`, and M10 extension slots).
 *
 * @param props - Active modal slug, fallback streak values, action handlers, and close callback.
 * @returns Modal coordinator fragment connected to the Redux wallet slice.
 */
const WalletModalCoordinator = (props: {
  activeModal: WalletModalType | null;
  availableCoin: number;
  voucherVaultSource: string | null;
  todaySpinsLeft: number;
  fallbackCurrentStreak: number;
  fallbackTodayCheckedIn: boolean;
  isSubmittingCheckin: boolean;
  onCheckin: () => void;
  onSwitchModal: (slug: WalletModalType) => void;
  onClose: () => void;
}) => {
  const dispatch = useAppDispatch();

  const checkinStatus = useAppSelector((state) => state.wallet.checkinStatus);
  const checkinFetchStatus = useAppSelector((state) => state.wallet.checkinFetchStatus);
  const checkinFetchError = useAppSelector((state) => state.wallet.checkinFetchError);
  const checkinSelectedMonth = useAppSelector((state) => state.wallet.checkinSelectedMonth);

  const ledgerItems = useAppSelector((state) => state.wallet.ledgerItems);
  const ledgerPage = useAppSelector((state) => state.wallet.ledgerPage);
  const ledgerTotalPages = useAppSelector((state) => state.wallet.ledgerTotalPages);
  const ledgerTotal = useAppSelector((state) => state.wallet.ledgerTotal);
  const ledgerHasNextPage = useAppSelector((state) => state.wallet.ledgerHasNextPage);
  const ledgerStatus = useAppSelector((state) => state.wallet.ledgerStatus);
  const ledgerError = useAppSelector((state) => state.wallet.ledgerError);
  const ledgerFilters = useAppSelector((state) => state.wallet.ledgerFilters);

  const handleUpdateLedgerFilters = (next: Partial<WalletLedgerFiltersState>) => {
    dispatch(setLedgerFilters(next));
  };

  return (
    <>
      <DailyCheckinCalendarModal
        isOpen={props.activeModal === 'checkin'}
        selectedMonth={checkinSelectedMonth}
        checkinStatus={checkinStatus}
        fallbackCurrentStreak={props.fallbackCurrentStreak}
        fallbackTodayCheckedIn={props.fallbackTodayCheckedIn}
        isLoadingCalendar={checkinFetchStatus === 'loading'}
        calendarError={checkinFetchError}
        isSubmittingCheckin={props.isSubmittingCheckin}
        onSelectMonth={(month) => {
          dispatch(setCheckinSelectedMonth(month));
        }}
        onRetryLoad={() => {
          void dispatch(fetchCheckinStatus({ month: checkinSelectedMonth }));
        }}
        onDismissError={() => {
          dispatch(clearWalletFeedback());
        }}
        onCheckin={props.onCheckin}
        onClose={props.onClose}
      />

      <WalletLedgerModal
        isOpen={props.activeModal === 'ledger'}
        items={ledgerItems}
        page={ledgerPage}
        totalPages={ledgerTotalPages}
        total={ledgerTotal}
        hasNextPage={ledgerHasNextPage}
        filters={ledgerFilters}
        isLoading={ledgerStatus === 'loading'}
        errorMessage={ledgerError}
        onUpdateFilters={handleUpdateLedgerFilters}
        onRetry={() => {
          void dispatch(fetchWalletLedger(ledgerFilters));
        }}
        onDismissError={() => {
          dispatch(clearWalletFeedback());
        }}
        onClose={props.onClose}
      />

      <LuckySpinModal
        isOpen={props.activeModal === 'lucky-spin'}
        availableCoin={props.availableCoin}
        fallbackTodaySpinsLeft={props.todaySpinsLeft}
        onClose={props.onClose}
      />

      <GiftSwipeModal isOpen={props.activeModal === 'swipe'} onClose={props.onClose} />

      <ShortVideoCoinModal isOpen={props.activeModal === 'video'} onClose={props.onClose} />

      <ReferralModal isOpen={props.activeModal === 'referral'} onClose={props.onClose} />

      <VoucherExchangeModal
        isOpen={props.activeModal === 'vouchers'}
        availableCoin={props.availableCoin}
        onOpenVoucherVault={() => {
          props.onSwitchModal('voucher-vault');
        }}
        onClose={props.onClose}
      />

      <VoucherVaultModal
        isOpen={props.activeModal === 'voucher-vault'}
        availableCoin={props.availableCoin}
        initialSource={props.voucherVaultSource}
        onOpenVoucherExchange={() => {
          props.onSwitchModal('vouchers');
        }}
        onOpenLuckySpin={() => {
          props.onSwitchModal('lucky-spin');
        }}
        onClose={props.onClose}
      />

      <CoinWithdrawalModal
        isOpen={props.activeModal === 'withdrawal'}
        availableCoin={props.availableCoin}
        onClose={props.onClose}
      />
    </>
  );
};

/**
 * Central client hub for `/vi-xu` coordinating real-time Gift Coin balances in `UserLayout`,
 * daily streak check-in, recent ledger summary, and URL-driven modals (`?modal=<slug>`).
 *
 * @returns Complete Gift Coin Wallet Hub wrapped in `UserLayout`.
 */
export const WalletHubView = () => {
  const t = useTranslations('Wallet');
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const openedFromHubRef = useRef(false);

  const wallet = useAppSelector((state) => state.wallet.wallet);
  const overviewStatus = useAppSelector((state) => state.wallet.overviewStatus);
  const overviewError = useAppSelector((state) => state.wallet.overviewError);
  const checkinStatus = useAppSelector((state) => state.wallet.checkinStatus);
  const checkinSelectedMonth = useAppSelector((state) => state.wallet.checkinSelectedMonth);
  const checkinSubmitStatus = useAppSelector((state) => state.wallet.checkinSubmitStatus);
  const checkinSubmitError = useAppSelector((state) => state.wallet.checkinSubmitError);
  const lastCheckinCoinsEarned = useAppSelector((state) => state.wallet.lastCheckinCoinsEarned);
  const alreadyCheckedInNotice = useAppSelector((state) => state.wallet.alreadyCheckedInNotice);
  const ledgerFilters = useAppSelector((state) => state.wallet.ledgerFilters);
  const myVouchersSummary = useAppSelector((state) => state.referralVoucher.myVouchersSummary);
  const myVouchersMeta = useAppSelector((state) => state.referralVoucher.myVouchersMeta);
  const conversionRate = useAppSelector((state) => state.withdrawal.conversionRate);
  const rateStatus = useAppSelector((state) => state.withdrawal.rateStatus);

  const activeModal = parseWalletModalParam(searchParams.get('modal'));
  const voucherVaultSource = searchParams.get('source');

  useEffect(() => {
    void dispatch(fetchWalletOverview());
    void dispatch(fetchConversionRate());
    void dispatch(fetchCheckinStatus());
    void dispatch(fetchMyVouchers({ page: 1, limit: 1 }));
  }, [dispatch]);

  useEffect(() => {
    if (activeModal === 'checkin') {
      void dispatch(fetchCheckinStatus({ month: checkinSelectedMonth }));
    }
  }, [activeModal, checkinSelectedMonth, dispatch]);

  useEffect(() => {
    if (activeModal === 'ledger') {
      void dispatch(fetchWalletLedger(ledgerFilters));
    }
  }, [activeModal, dispatch, ledgerFilters]);

  useEffect(() => {
    // Đóng bằng nút Back trình duyệt: lịch sử đã lùi, không cần router.back() lần nữa
    if (activeModal === null) {
      openedFromHubRef.current = false;
    }
  }, [activeModal]);

  const handleOpenModal = (slug: WalletModalType) => {
    openedFromHubRef.current = true;
    router.push(`/vi-xu?modal=${slug}`, { scroll: false });
  };

  const handleSwitchModal = (slug: WalletModalType) => {
    router.replace(`/vi-xu?modal=${slug}`, { scroll: false });
  };

  const handleCloseModal = () => {
    // Mở từ hub thì lùi lịch sử (đồng bộ nút Back trình duyệt); vào thẳng URL sâu thì thay thế về /vi-xu
    if (openedFromHubRef.current) {
      openedFromHubRef.current = false;
      router.back();
      return;
    }
    router.replace('/vi-xu', { scroll: false });
  };

  const handleRefreshHub = () => {
    void dispatch(fetchWalletOverview());
    void dispatch(fetchConversionRate());
    void dispatch(fetchCheckinStatus({ month: checkinSelectedMonth }));
  };

  const handleDailyCheckin = async () => {
    await dispatch(submitDailyCheckin());
    void dispatch(fetchWalletOverview());
    void dispatch(fetchCheckinStatus({ month: checkinSelectedMonth }));
    if (activeModal === 'ledger') {
      void dispatch(fetchWalletLedger(ledgerFilters));
    }
  };

  const balances = resolveBalanceMetrics(wallet);
  const streak = resolveStreakMetrics(wallet, checkinStatus);
  const isInitialLoading = overviewStatus === 'loading' && wallet === null;
  const isLoadingConversionRate = rateStatus === 'loading' && conversionRate === null;
  const isSubmittingCheckin = checkinSubmitStatus === 'loading';

  const ownedVoucherCount = myVouchersSummary?.totalAll ?? myVouchersMeta.total;

  return (
    <UserLayout activeNav="coin" coinBalance={balances.availableCoin}>
      <div className={`${CLIENT_BILLING_CONTAINER_CLASS} pb-20`}>
        <div>
          <span className={CLIENT_BILLING_EYEBROW_CLASS}>{t('hub_eyebrow')}</span>
          <h1 className={CLIENT_BILLING_PAGE_TITLE_CLASS}>{t('hub_title')}</h1>
          <p className="mt-1.5 text-base font-medium text-[#5B6170] sm:text-lg">
            {t('hub_subtitle')}
          </p>
        </div>

        <WalletFeedbackBanners
          overviewError={overviewError}
          checkinSubmitError={checkinSubmitError}
          lastCheckinCoinsEarned={lastCheckinCoinsEarned}
          alreadyCheckedInNotice={alreadyCheckedInNotice}
          onRetryOverview={handleRefreshHub}
          onDismiss={() => {
            dispatch(clearWalletFeedback());
          }}
        />

        <WalletBalanceHeroCard
          availableCoin={balances.resolvedAvailableCoin}
          isLoading={isInitialLoading}
          conversionRate={conversionRate}
          isLoadingConversionRate={isLoadingConversionRate}
          ownedVoucherCount={ownedVoucherCount}
          onNavigateExchangeVoucher={() => {
            handleOpenModal('vouchers');
          }}
          onNavigateVoucherVault={() => {
            handleOpenModal('voucher-vault');
          }}
          onOpenModal={handleOpenModal}
        />

        <WalletQuestCardsGrid
          currentStreak={streak.currentStreak}
          nextStreakDay={streak.nextStreakDay}
          todayCheckedIn={streak.todayCheckedIn}
          streakBroken={streak.streakBroken}
          todayRewardCoins={streak.todayRewardCoins}
          rewardPolicy={checkinStatus?.rewardPolicy ?? null}
          todaySpinsLeft={balances.todaySpinsLeft}
          isSubmittingCheckin={isSubmittingCheckin}
          onCheckin={() => {
            void handleDailyCheckin();
          }}
          onOpenModal={handleOpenModal}
        />
      </div>

      <WalletModalCoordinator
        activeModal={activeModal}
        availableCoin={balances.resolvedAvailableCoin}
        voucherVaultSource={voucherVaultSource}
        todaySpinsLeft={balances.todaySpinsLeft}
        fallbackCurrentStreak={streak.currentStreak}
        fallbackTodayCheckedIn={streak.todayCheckedIn}
        isSubmittingCheckin={isSubmittingCheckin}
        onCheckin={() => {
          void handleDailyCheckin();
        }}
        onSwitchModal={handleSwitchModal}
        onClose={handleCloseModal}
      />
    </UserLayout>
  );
};
