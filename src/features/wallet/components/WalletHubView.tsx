'use client';

import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { FeatureIconName } from '@/components/icons';
import { FeatureIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal } from '@/components/ui';
import { UserLayout } from '@/components/user';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import {
  clearWalletFeedback,
  fetchCheckinStatus,
  fetchWalletLedger,
  fetchWalletOverview,
  setCheckinSelectedMonth,
  setLedgerFilters,
  submitDailyCheckin,
} from '@/features/wallet/slices/walletSlice';
import type {
  CheckinStatusResponseDto,
  WalletLedgerFiltersState,
  WalletModalType,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { parseWalletModalParam } from '@/validations/WalletValidation';
import { DailyCheckinCalendarModal } from './DailyCheckinCalendarModal';
import { ShortVideoCoinModal } from './earn-media/ShortVideoCoinModal';
import { SwipeProductCoinModal } from './earn-media/SwipeProductCoinModal';
import { LuckySpinModal } from './lucky-spin/LuckySpinModal';
import { ReferralModal } from './referral-voucher/ReferralModal';
import { VoucherExchangeModal } from './referral-voucher/VoucherExchangeModal';
import { WalletBalanceHeroCard } from './WalletBalanceHeroCard';
import { WalletLedgerModal, WalletRecentLedgerSection } from './WalletLedgerModal';
import { WalletQuestCardsGrid } from './WalletQuestCardsGrid';

type ExtensionModalSlug = Exclude<
  WalletModalType,
  'checkin' | 'ledger' | 'lucky-spin' | 'swipe' | 'video' | 'referral' | 'vouchers'
>;

/**
 * Checks whether the active modal slug belongs to one of the remaining M10 extension slots.
 *
 * @param modal - Validated modal slug or `null`.
 * @returns `true` when `modal` is a non-null M10 extension modal slug.
 */
const isExtensionModalSlug = (modal: WalletModalType | null): modal is ExtensionModalSlug =>
  modal === 'withdrawal';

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
 * Renders the M10 extension modal slot (`referral`, `vouchers`, `withdrawal`)
 * so subsequent M10 feature branches can plug dedicated modals into `/vi-xu?modal=<slug>` without creating pages.
 *
 * @param props - Active extension slug and close handler.
 * @returns Kit Modal placeholder for the requested M10 module.
 */
const WalletExtensionSlotModal = (props: {
  slug: ExtensionModalSlug | null;
  onClose: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (!props.slug) {
    return null;
  }

  const slotMeta: Record<ExtensionModalSlug, { icon: FeatureIconName; title: string }> = {
    withdrawal: { icon: 'coin', title: t('slot_withdrawal_title') },
  };

  const currentMeta = slotMeta[props.slug];

  return (
    <Modal
      isOpen
      onClose={props.onClose}
      size="md"
      title={currentMeta.title}
      footer={
        <div className="flex justify-end">
          <Button variant="primary" size="md" onClick={props.onClose}>
            {t('slot_close_action')}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FBF0D9]">
          <FeatureIcon name={currentMeta.icon} size={42} />
        </div>

        <Badge variant="primary">{t('slot_modal_badge')}</Badge>

        <p className="max-w-md text-sm leading-relaxed font-medium text-[#5B6170]">
          {t('slot_modal_desc', { slug: props.slug })}
        </p>
      </div>
    </Modal>
  );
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
    <div className="flex flex-col gap-3">
      {props.overviewError && (
        <InlineAlert
          variant="error"
          title={t('overview_error_title')}
          message={props.overviewError}
          onActionClick={props.onRetryOverview}
          onClose={props.onDismiss}
        />
      )}

      {props.lastCheckinCoinsEarned !== null && (
        <InlineAlert
          variant="success"
          title={t('checkin_success_title')}
          message={t('checkin_success_desc', {
            coins: formatCoinAmount(props.lastCheckinCoinsEarned),
          })}
          onClose={props.onDismiss}
        />
      )}

      {props.alreadyCheckedInNotice && (
        <InlineAlert
          variant="info"
          title={t('checkin_already_title')}
          message={t('checkin_already_desc')}
          onClose={props.onDismiss}
        />
      )}

      {props.checkinSubmitError && (
        <InlineAlert
          variant="error"
          title={t('checkin_error_title')}
          message={props.checkinSubmitError}
          onClose={props.onDismiss}
        />
      )}
    </div>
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
  todaySpinsLeft: number;
  fallbackCurrentStreak: number;
  fallbackTodayCheckedIn: boolean;
  isSubmittingCheckin: boolean;
  onCheckin: () => void;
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
        onClose={props.onClose}
      />

      <LuckySpinModal
        isOpen={props.activeModal === 'lucky-spin'}
        availableCoin={props.availableCoin}
        fallbackTodaySpinsLeft={props.todaySpinsLeft}
        onClose={props.onClose}
      />

      <SwipeProductCoinModal
        isOpen={props.activeModal === 'swipe'}
        availableCoin={props.availableCoin}
        onClose={props.onClose}
      />

      <ShortVideoCoinModal
        isOpen={props.activeModal === 'video'}
        availableCoin={props.availableCoin}
        onClose={props.onClose}
      />

      <ReferralModal isOpen={props.activeModal === 'referral'} onClose={props.onClose} />

      <VoucherExchangeModal
        isOpen={props.activeModal === 'vouchers'}
        availableCoin={props.availableCoin}
        onClose={props.onClose}
      />

      <WalletExtensionSlotModal
        slug={isExtensionModalSlug(props.activeModal) ? props.activeModal : null}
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

  const activeModal = parseWalletModalParam(searchParams.get('modal'));

  useEffect(() => {
    void dispatch(fetchWalletOverview());
    void dispatch(fetchCheckinStatus());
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
  const isSubmittingCheckin = checkinSubmitStatus === 'loading';

  return (
    <UserLayout activeNav="coin" coinBalance={balances.availableCoin}>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-7 px-4 py-6 pb-20 sm:px-6">
        <div>
          <span className="text-xs font-extrabold tracking-widest text-[#0E7C6B] uppercase">
            {t('hub_eyebrow')}
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-3xl">
            {t('hub_title')}
          </h1>
          <p className="mt-1 text-sm font-medium text-[#5B6170] sm:text-base">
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

        <WalletRecentLedgerSection
          ledgers={wallet?.ledgers ?? []}
          isLoading={isInitialLoading}
          todayCheckedIn={streak.todayCheckedIn}
          onQuickCheckin={() => {
            void handleDailyCheckin();
          }}
          onOpenFullLedger={() => {
            handleOpenModal('ledger');
          }}
        />
      </div>

      <WalletModalCoordinator
        activeModal={activeModal}
        availableCoin={balances.resolvedAvailableCoin}
        todaySpinsLeft={balances.todaySpinsLeft}
        fallbackCurrentStreak={streak.currentStreak}
        fallbackTodayCheckedIn={streak.todayCheckedIn}
        isSubmittingCheckin={isSubmittingCheckin}
        onCheckin={() => {
          void handleDailyCheckin();
        }}
        onClose={handleCloseModal}
      />
    </UserLayout>
  );
};
