'use client';

/**
 * Popup Vòng Quay May Mắn (`LuckySpinModal`) mở trực tiếp trên `/vi-xu?modal=lucky-spin`
 * trong `Modal` (`surface="navy"`, `size="lg"`), tích hợp chuyển đổi sang `LuckySpinHistoryPanel`
 * ngay trên cùng hộp thoại qua nút `onBack` và đồng bộ số dư trễ 4 giây giữ bất ngờ.
 */

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { AppIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, InlineAlert, Modal } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import {
  clearLuckySpinFeedback,
  executeLuckySpin,
  fetchLuckySpinConfig,
  fetchLuckySpinHistory,
  finalizeLuckySpinReveal,
  setLuckySpinHistoryFilters,
  setLuckySpinModalView,
} from '@/features/wallet/slices/luckySpinSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  ExecuteLuckySpinResponseDto,
  LuckySpinConfigResponseDto,
  LuckySpinErrorCode,
  LuckySpinHistoryFiltersState,
  LuckySpinHistoryItemDto,
  LuckySpinMode,
  LuckySpinTodayQuotaDto,
} from '@/features/wallet/types/luckySpin.types';
import { resolveNumericUserId } from '@/features/wallet/types/luckySpin.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { LuckySpinHistoryFooter, LuckySpinHistoryPanel } from './LuckySpinHistoryPanel';
import { LuckySpinSvgWheel } from './LuckySpinSvgWheel';

const SPIN_ANIMATION_DURATION_MS = 4000;

const STAR_COORDINATES: readonly { cx: number; cy: number; r: number; opacity: number }[] = [
  { cx: 52, cy: 48, r: 1.2, opacity: 0.7 },
  { cx: 138, cy: 96, r: 1.4, opacity: 0.4 },
  { cx: 248, cy: 42, r: 1, opacity: 0.8 },
  { cx: 418, cy: 68, r: 1.4, opacity: 0.5 },
  { cx: 540, cy: 52, r: 1, opacity: 0.75 },
  { cx: 74, cy: 210, r: 1.3, opacity: 0.6 },
  { cx: 568, cy: 196, r: 1.2, opacity: 0.5 },
  { cx: 44, cy: 368, r: 1, opacity: 0.4 },
  { cx: 582, cy: 352, r: 1.4, opacity: 0.7 },
  { cx: 112, cy: 510, r: 1.1, opacity: 0.45 },
  { cx: 512, cy: 498, r: 1.2, opacity: 0.55 },
];

/**
 * Renders the decorative starry night sky backdrop inspired by `Lucky-Spin-bj0p.html`.
 *
 * @returns Non-interactive SVG background overlay.
 */
const StarryBackdropSvg = () => (
  <svg
    viewBox="0 0 620 620"
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full"
  >
    {STAR_COORDINATES.map((star, idx) => (
      <circle
        key={`star-${idx}`}
        cx={star.cx}
        cy={star.cy}
        r={star.r}
        fill="#FFFFFF"
        opacity={star.opacity}
      />
    ))}
    <circle cx={310} cy={270} r={220} fill="#F2B544" opacity={0.06} />
  </svg>
);

/**
 * Renders the top status pills showing current available coins, remaining free spins, and paid limit.
 *
 * @param props - Available coin count, remaining free spins, and optional paid spin limit counters.
 * @returns Row of status pills above the wheel.
 */
const WheelTopStatusRow = (props: {
  availableCoin: number;
  remainingFreeSpins: number;
  dailyPaidSpinLimit: number | null;
  usedPaidSpinsToday: number;
}) => {
  const t = useTranslations('Wallet');

  const remainingPaid =
    props.dailyPaidSpinLimit === null
      ? null
      : Math.max(0, props.dailyPaidSpinLimit - props.usedPaidSpinsToday);

  return (
    <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5">
      <CoinBadge amount={props.availableCoin} size="md" />

      <span className="inline-flex h-10.5 items-center gap-1.5 rounded-full bg-[#F2B544] px-4 text-sm font-extrabold text-[#1C1F26] shadow-xs">
        <AppIcon name="star" size={15} strokeWidth={2.4} />
        <span>{t('spin_free_pill', { count: props.remainingFreeSpins })}</span>
      </span>

      {props.dailyPaidSpinLimit !== null && remainingPaid !== null && (
        <span className="inline-flex h-10.5 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 text-xs font-bold text-[#C9D1E8]">
          <AppIcon name="coin" size={14} className="text-[#F2B544]" />
          <span>
            {t('spin_paid_limit_pill', {
              remaining: remainingPaid,
              limit: props.dailyPaidSpinLimit,
            })}
          </span>
        </span>
      )}
    </div>
  );
};

/**
 * Renders contextual error or policy guidance alerts mapped from `SVC-5` business error codes.
 *
 * @param props - Active error message, matched domain error code, upgrade navigation handler, and dismiss callback.
 * @returns Localized `InlineAlert`, or `null` when no error is active.
 */
const LuckySpinErrorBanner = (props: {
  errorMessage: string | null;
  errorCode: LuckySpinErrorCode | null;
  onNavigateUpgrade: () => void;
  onDismiss: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (!props.errorMessage && !props.errorCode) {
    return null;
  }

  if (props.errorCode === 'DAILY_FREE_SPIN_QUOTA_EXCEEDED') {
    return (
      <InlineAlert
        variant="warning"
        title={t('spin_err_title')}
        message={t('spin_err_free_quota_exceeded')}
        actionLabel={t('spin_err_upgrade_cta')}
        onActionClick={props.onNavigateUpgrade}
        onClose={props.onDismiss}
      />
    );
  }

  if (props.errorCode === 'INSUFFICIENT_COIN_BALANCE') {
    return (
      <InlineAlert
        variant="warning"
        title={t('spin_err_title')}
        message={t('spin_err_insufficient_coins')}
        actionLabel={t('spin_err_upgrade_cta')}
        onActionClick={props.onNavigateUpgrade}
        onClose={props.onDismiss}
      />
    );
  }

  if (props.errorCode === 'PAID_SPIN_POLICY_NOT_ENABLED') {
    return (
      <InlineAlert
        variant="info"
        title={t('spin_err_title')}
        message={t('spin_err_paid_not_enabled')}
        onClose={props.onDismiss}
      />
    );
  }

  if (props.errorCode === 'DAILY_PAID_SPIN_LIMIT_EXCEEDED') {
    return (
      <InlineAlert
        variant="warning"
        title={t('spin_err_title')}
        message={t('spin_err_paid_limit_exceeded')}
        onClose={props.onDismiss}
      />
    );
  }

  if (props.errorCode === 'LUCKY_SPIN_CONFIG_INVALID_WEIGHTS') {
    return (
      <InlineAlert
        variant="warning"
        title={t('spin_err_title')}
        message={t('spin_err_invalid_weights')}
        onClose={props.onDismiss}
      />
    );
  }

  return (
    <InlineAlert
      variant="error"
      title={t('spin_err_title')}
      message={props.errorMessage ?? t('spin_err_invalid_weights')}
      onClose={props.onDismiss}
    />
  );
};

/**
 * Renders the celebration banner once the 4-second spin animation finishes and reveals `lastSpinResult`.
 *
 * @param props - Revealed spin outcome and dismiss handler.
 * @returns Outcome summary card with `GigiMascot`.
 */
const SpinResultCelebrationCard = (props: {
  result: ExecuteLuckySpinResponseDto;
  onDismiss: () => void;
}) => {
  const t = useTranslations('Wallet');
  const isNoPrize = props.result.rewardType === 'EMPTY' || props.result.rewardType === 'NONE';
  const mascotVariant = isNoPrize ? 'default' : 'happy';

  let detailLine = t('spin_result_empty_desc');
  if (props.result.rewardType === 'COIN' && props.result.coinsWon > 0) {
    detailLine = t('spin_result_coin_desc', { coins: formatCoinAmount(props.result.coinsWon) });
  } else if (props.result.rewardType === 'EXTRA_SPIN' && props.result.extraSpinsWon > 0) {
    detailLine = t('spin_result_extra_spin_desc', { spins: props.result.extraSpinsWon });
  } else if (props.result.rewardType === 'VOUCHER') {
    const voucherCode = props.result.voucherReward?.maskedCode ?? props.result.rewardName;
    detailLine = t('spin_result_voucher_desc', { code: voucherCode });
  }

  return (
    <div className="relative z-10 flex items-center gap-3.5 rounded-2xl border border-[#F2B544]/45 bg-white/10 p-4 backdrop-blur-xs">
      <GigiMascot variant={mascotVariant} size={58} className="shrink-0" />

      <div className="min-w-0 flex-1">
        <span className="text-[11px] font-extrabold tracking-widest text-[#F2B544] uppercase">
          {isNoPrize ? t('spin_result_empty_eyebrow') : t('spin_result_win_eyebrow')}
        </span>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <p className="text-base font-extrabold text-white">{props.result.rewardName}</p>
          {props.result.coinsWon > 0 && (
            <CoinBadge amount={props.result.coinsWon} size="sm" showPlus />
          )}
        </div>
        <p className="mt-1 text-xs font-medium text-[#C9D1E8]">{detailLine}</p>
        {props.result.voucherReward?.validUntil && (
          <p className="mt-0.5 text-[11px] font-semibold text-[#8FD3C7]">
            {t('spin_result_voucher_expiry', {
              date: formatDateTimeVi(props.result.voucherReward.validUntil),
            })}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={props.onDismiss}
        aria-label="Dismiss"
        className="shrink-0 cursor-pointer rounded-full bg-white/10 p-1.5 text-white/75 transition-colors hover:bg-white/20 hover:text-white"
      >
        <AppIcon name="x" size={14} />
      </button>
    </div>
  );
};

/**
 * Renders the Free Spin and Paid Extra Spin action buttons beneath the wheel.
 *
 * @param props - Policy flags, coin cost, remaining free spins, busy flag, and click handlers.
 * @returns Dual spin CTA buttons matching `Lucky-Spin-bj0p.html`.
 */
const SpinActionButtonsPanel = (props: {
  freeSpinEnabled: boolean;
  paidSpinEnabled: boolean;
  paidSpinCostCoin: number;
  remainingFreeSpins: number;
  canSpinFree: boolean;
  canSpinPaid: boolean;
  isBusy: boolean;
  onSpinFree: () => void;
  onSpinPaid: () => void;
}) => {
  const t = useTranslations('Wallet');

  let freeLabel = t('spin_btn_free_exhausted');
  if (props.isBusy) {
    freeLabel = t('spin_btn_spinning');
  } else if (props.remainingFreeSpins > 0) {
    freeLabel = t('spin_btn_free', { count: props.remainingFreeSpins });
  }

  const paidLabel = props.isBusy
    ? t('spin_btn_spinning')
    : t('spin_btn_paid', { cost: formatCoinAmount(props.paidSpinCostCoin) });

  return (
    <div className="relative z-10 flex w-full flex-col gap-2.5 sm:flex-row">
      {props.freeSpinEnabled && (
        <Button
          variant="accent"
          size="lg"
          fullWidth
          disabled={!props.canSpinFree || props.isBusy}
          leftIcon={<AppIcon name="star" size={18} />}
          onClick={props.onSpinFree}
          className="shadow-[0_10px_24px_rgba(242,181,68,0.3)]"
        >
          {freeLabel}
        </Button>
      )}

      {props.paidSpinEnabled && (
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          disabled={!props.canSpinPaid || props.isBusy}
          leftIcon={<AppIcon name="coin" size={18} className="text-[#7A5300]" />}
          onClick={props.onSpinPaid}
        >
          {paidLabel}
        </Button>
      )}
    </div>
  );
};

/**
 * Renders the compact recent spins card at the bottom of the wheel screen (`VỪA QUAY GẦN ĐÂY`).
 *
 * @param props - Up to 3 latest spin history items, total count, and callback to open full history.
 * @returns Translucent recent spins box.
 */
const RecentSpinsMiniCard = (props: {
  items: readonly LuckySpinHistoryItemDto[];
  total: number;
  isDisabled: boolean;
  onOpenHistory: () => void;
}) => {
  const t = useTranslations('Wallet');
  const recentThree = props.items.slice(0, 3);

  return (
    <div className="relative z-10 flex w-full flex-col gap-2.5 rounded-[18px] border border-white/10 bg-white/6 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold tracking-wider text-[#C9D1E8] uppercase">
          {t('spin_recent_heading')}
        </span>

        <button
          type="button"
          disabled={props.isDisabled}
          onClick={props.onOpenHistory}
          className="cursor-pointer text-xs font-bold text-[#F2B544] transition-opacity hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t('spin_recent_view_all', { total: props.total })}
        </button>
      </div>

      {recentThree.length === 0 ? (
        <p className="text-xs font-medium text-[#C9D1E8]/80">{t('spin_recent_empty')}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {recentThree.map((entry) => (
            <div
              key={entry.spinLogId}
              className="flex items-center justify-between gap-3 text-xs text-[#C9D1E8]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Badge variant={entry.mode === 'FREE' ? 'primary' : 'warning'}>
                  {entry.mode === 'FREE'
                    ? t('spin_filter_mode_free')
                    : `−${formatCoinAmount(entry.paidCostCoin)}`}
                </Badge>
                <span className="truncate font-bold text-white">{entry.rewardName}</span>
              </div>
              <span className="shrink-0 text-[11px] text-[#C9D1E8]/80">
                {formatDateTimeVi(entry.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

type WheelSpinAvailability = {
  remainingFreeSpins: number;
  usedPaidSpinsToday: number;
  isBusy: boolean;
  canSpinFree: boolean;
  canSpinPaid: boolean;
  canQuickSpin: boolean;
};

/**
 * Computes free/paid spin button eligibility and busy state from config, quota, and balance.
 *
 * @param options - Active wheel config, daily quota, fallback spins, balance, and busy flags.
 * @returns Derived spin availability flags and quota counters.
 */
const resolveWheelSpinAvailability = (options: {
  config: LuckySpinConfigResponseDto;
  todayQuota: LuckySpinTodayQuotaDto | null;
  fallbackTodaySpinsLeft: number;
  availableCoin: number;
  isSubmittingSpin: boolean;
  isWheelAnimating: boolean;
}): WheelSpinAvailability => {
  const remainingFreeSpins =
    options.todayQuota?.remainingFreeSpinsToday ?? options.fallbackTodaySpinsLeft;
  const usedPaidSpinsToday = options.todayQuota?.usedPaidSpinsToday ?? 0;
  const isPaidLimitReached =
    options.config.dailyPaidSpinLimit !== null &&
    usedPaidSpinsToday >= options.config.dailyPaidSpinLimit;
  const isBusy = options.isSubmittingSpin || options.isWheelAnimating;
  const canSpinFree = options.config.freeSpinEnabled && remainingFreeSpins > 0;
  const canSpinPaid =
    options.config.paidSpinEnabled &&
    !isPaidLimitReached &&
    options.availableCoin >= options.config.paidSpinCostCoin;

  return {
    remainingFreeSpins,
    usedPaidSpinsToday,
    isBusy,
    canSpinFree,
    canSpinPaid,
    canQuickSpin: (canSpinFree || canSpinPaid) && !isBusy,
  };
};

/**
 * Renders the primary wheel screen body (handling initial loading, empty/invalid config, or live wheel).
 *
 * @param props - Config state, balance/quota metrics, spin state, and interaction callbacks.
 * @returns Wheel view content inside `LuckySpinModal`.
 */
const LuckySpinWheelScreen = (props: {
  config: LuckySpinConfigResponseDto | null;
  isLoadingConfig: boolean;
  configErrorCode: LuckySpinErrorCode | null;
  availableCoin: number;
  todayQuota: LuckySpinTodayQuotaDto | null;
  fallbackTodaySpinsLeft: number;
  rotationDeg: number;
  isWheelAnimating: boolean;
  isSubmittingSpin: boolean;
  lastSpinResult: ExecuteLuckySpinResponseDto | null;
  spinError: string | null;
  spinErrorCode: LuckySpinErrorCode | null;
  historyItems: readonly LuckySpinHistoryItemDto[];
  historyTotal: number;
  onReloadConfig: () => void;
  onSpin: (mode: LuckySpinMode) => void;
  onNavigateUpgrade: () => void;
  onDismissFeedback: () => void;
  onOpenHistory: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (props.isLoadingConfig && !props.config) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <div className="h-64 w-64 animate-pulse rounded-full border-4 border-[#F2B544]/40 bg-white/8" />
        <p className="text-sm font-bold text-[#C9D1E8]">{t('spin_config_loading')}</p>
      </div>
    );
  }

  if (
    !props.config ||
    props.config.slots.length === 0 ||
    props.configErrorCode === 'LUCKY_SPIN_CONFIG_INVALID_WEIGHTS'
  ) {
    const emptyDescription =
      props.configErrorCode === 'LUCKY_SPIN_CONFIG_INVALID_WEIGHTS'
        ? t('spin_err_invalid_weights')
        : t('spin_config_empty_desc');

    return (
      <div className="py-4">
        <EmptyState
          title={t('spin_config_empty_title')}
          description={emptyDescription}
          mascotVariant="thinking"
          mascotSize={130}
          actionLabel={t('spin_reload_action')}
          onActionClick={props.onReloadConfig}
        />
      </div>
    );
  }

  const availability = resolveWheelSpinAvailability({
    config: props.config,
    todayQuota: props.todayQuota,
    fallbackTodaySpinsLeft: props.fallbackTodaySpinsLeft,
    availableCoin: props.availableCoin,
    isSubmittingSpin: props.isSubmittingSpin,
    isWheelAnimating: props.isWheelAnimating,
  });

  const handleQuickSpin = () => {
    if (availability.canSpinFree) {
      props.onSpin('FREE');
      return;
    }
    if (availability.canSpinPaid) {
      props.onSpin('PAID');
    }
  };

  return (
    <div className="relative flex flex-col gap-4">
      <StarryBackdropSvg />

      <WheelTopStatusRow
        availableCoin={props.availableCoin}
        remainingFreeSpins={availability.remainingFreeSpins}
        dailyPaidSpinLimit={props.config.dailyPaidSpinLimit}
        usedPaidSpinsToday={availability.usedPaidSpinsToday}
      />

      <LuckySpinSvgWheel
        slots={props.config.slots}
        rotationDeg={props.rotationDeg}
        isAnimating={props.isWheelAnimating}
        canQuickSpin={availability.canQuickSpin}
        onQuickSpin={handleQuickSpin}
      />

      <SpinActionButtonsPanel
        freeSpinEnabled={props.config.freeSpinEnabled}
        paidSpinEnabled={props.config.paidSpinEnabled}
        paidSpinCostCoin={props.config.paidSpinCostCoin}
        remainingFreeSpins={availability.remainingFreeSpins}
        canSpinFree={availability.canSpinFree}
        canSpinPaid={availability.canSpinPaid}
        isBusy={availability.isBusy}
        onSpinFree={() => {
          props.onSpin('FREE');
        }}
        onSpinPaid={() => {
          props.onSpin('PAID');
        }}
      />

      <LuckySpinErrorBanner
        errorMessage={props.spinError}
        errorCode={props.spinErrorCode}
        onNavigateUpgrade={props.onNavigateUpgrade}
        onDismiss={props.onDismissFeedback}
      />

      {props.lastSpinResult && !props.isWheelAnimating && (
        <SpinResultCelebrationCard
          result={props.lastSpinResult}
          onDismiss={props.onDismissFeedback}
        />
      )}

      <RecentSpinsMiniCard
        items={props.historyItems}
        total={props.historyTotal}
        isDisabled={availability.isBusy}
        onOpenHistory={props.onOpenHistory}
      />
    </div>
  );
};

/**
 * Coordinates the Lucky Spin modal (`surface="navy"`, `size="lg"`) mounted on `/vi-xu?modal=lucky-spin`.
 * Supports seamless `onBack` switching between the wheel and `LuckySpinHistoryPanel` and enforces
 * 4-second delayed balance updates on Header while guaranteeing immediate sync on modal close.
 *
 * @param props - Visibility flag, current available coin balance, fallback spin quota, and close handler.
 * @returns Connected `LuckySpinModal` component.
 */
export const LuckySpinModal = (props: {
  isOpen: boolean;
  availableCoin: number;
  fallbackTodaySpinsLeft: number;
  onClose: () => void;
}) => {
  const t = useTranslations('Wallet');
  const router = useRouter();
  const dispatch = useAppDispatch();

  const spinTimerRef = useRef<number | null>(null);
  const hasSpunInSessionRef = useRef(false);

  const walletUserId = useAppSelector((state) => state.wallet.wallet?.userId);
  const authUserId = useAppSelector((state) => state.auth.user?.id);
  const resolvedUserId = resolveNumericUserId({ walletUserId, authUserId });

  const activeView = useAppSelector((state) => state.luckySpin.activeView);
  const config = useAppSelector((state) => state.luckySpin.config);
  const configStatus = useAppSelector((state) => state.luckySpin.configStatus);
  const configErrorCode = useAppSelector((state) => state.luckySpin.configErrorCode);
  const spinStatus = useAppSelector((state) => state.luckySpin.spinStatus);
  const isWheelAnimating = useAppSelector((state) => state.luckySpin.isWheelAnimating);
  const wheelRotationDeg = useAppSelector((state) => state.luckySpin.wheelRotationDeg);
  const lastSpinResult = useAppSelector((state) => state.luckySpin.lastSpinResult);
  const spinError = useAppSelector((state) => state.luckySpin.spinError);
  const spinErrorCode = useAppSelector((state) => state.luckySpin.spinErrorCode);

  const todayQuota = useAppSelector((state) => state.luckySpin.todayQuota);
  const historyItems = useAppSelector((state) => state.luckySpin.historyItems);
  const historyPage = useAppSelector((state) => state.luckySpin.historyPage);
  const historyTotalPages = useAppSelector((state) => state.luckySpin.historyTotalPages);
  const historyTotal = useAppSelector((state) => state.luckySpin.historyTotal);
  const historyStatus = useAppSelector((state) => state.luckySpin.historyStatus);
  const historyError = useAppSelector((state) => state.luckySpin.historyError);
  const historyFilters = useAppSelector((state) => state.luckySpin.historyFilters);

  const buildHistoryQuery = (userId: number) => ({
    userId,
    page: historyFilters.page,
    limit: historyFilters.limit,
    ...(historyFilters.mode === 'ALL' ? {} : { mode: historyFilters.mode }),
    ...(historyFilters.rewardType === 'ALL' ? {} : { rewardType: historyFilters.rewardType }),
    ...(historyFilters.fromDate.length > 0 ? { fromDate: historyFilters.fromDate } : {}),
    ...(historyFilters.toDate.length > 0 ? { toDate: historyFilters.toDate } : {}),
  });

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(setLuckySpinModalView('wheel'));
    void dispatch(fetchLuckySpinConfig());
  }, [props.isOpen, dispatch]);

  useEffect(() => {
    if (!props.isOpen || resolvedUserId === null) {
      return;
    }

    void dispatch(
      fetchLuckySpinHistory({
        userId: resolvedUserId,
        page: historyFilters.page,
        limit: historyFilters.limit,
        ...(historyFilters.mode === 'ALL' ? {} : { mode: historyFilters.mode }),
        ...(historyFilters.rewardType === 'ALL' ? {} : { rewardType: historyFilters.rewardType }),
        ...(historyFilters.fromDate.length > 0 ? { fromDate: historyFilters.fromDate } : {}),
        ...(historyFilters.toDate.length > 0 ? { toDate: historyFilters.toDate } : {}),
      }),
    );
  }, [
    props.isOpen,
    resolvedUserId,
    historyFilters.page,
    historyFilters.limit,
    historyFilters.mode,
    historyFilters.rewardType,
    historyFilters.fromDate,
    historyFilters.toDate,
    dispatch,
  ]);

  useEffect(() => {
    if (props.isOpen) {
      return;
    }

    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }

    void dispatch(finalizeLuckySpinReveal());
    if (hasSpunInSessionRef.current) {
      hasSpunInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }
  }, [props.isOpen, dispatch]);

  useEffect(
    () => () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
        spinTimerRef.current = null;
      }
    },
    [],
  );

  const handleCloseModal = () => {
    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }

    void dispatch(finalizeLuckySpinReveal());
    if (hasSpunInSessionRef.current) {
      hasSpunInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }

    props.onClose();
  };

  const handleExecuteSpin = async (mode: LuckySpinMode) => {
    if (resolvedUserId === null || isWheelAnimating || spinStatus === 'loading') {
      return;
    }

    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }

    const action = await dispatch(
      executeLuckySpin({
        userId: resolvedUserId,
        mode,
      }),
    );

    if (action.meta.requestStatus === 'fulfilled') {
      hasSpunInSessionRef.current = true;
      spinTimerRef.current = window.setTimeout(() => {
        spinTimerRef.current = null;
        void dispatch(finalizeLuckySpinReveal());
      }, SPIN_ANIMATION_DURATION_MS);
    }
  };

  const handleUpdateHistoryFilters = (next: Partial<LuckySpinHistoryFiltersState>) => {
    dispatch(setLuckySpinHistoryFilters(next));
  };

  const isHistoryView = activeView === 'history';
  const isBusy = spinStatus === 'loading' || isWheelAnimating;

  const headerHistoryTrigger = isHistoryView ? undefined : (
    <button
      type="button"
      disabled={isBusy}
      onClick={() => {
        dispatch(setLuckySpinModalView('history'));
      }}
      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <AppIcon name="clock" size={14} className="text-[#F2B544]" />
      <span>{t('spin_open_history_btn')}</span>
    </button>
  );

  const modalSubtitle = isHistoryView ? (
    t('spin_history_subtitle')
  ) : (
    <span className="text-xs font-extrabold tracking-[0.16em] text-[#F2B544]">
      {t('spin_modal_eyebrow')}
    </span>
  );

  const modalFooter = isHistoryView ? (
    <LuckySpinHistoryFooter
      page={historyPage}
      totalPages={historyTotalPages}
      total={historyTotal}
      isLoading={historyStatus === 'loading'}
      onChangePage={(nextPage) => {
        handleUpdateHistoryFilters({ page: nextPage });
      }}
    />
  ) : undefined;

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={handleCloseModal}
      onBack={
        isHistoryView
          ? () => {
              dispatch(setLuckySpinModalView('wheel'));
            }
          : undefined
      }
      backLabel={isHistoryView ? t('spin_back_to_wheel') : undefined}
      headerExtra={headerHistoryTrigger}
      surface="navy"
      size="lg"
      closeOnBackdrop={!isWheelAnimating}
      title={isHistoryView ? t('spin_history_title') : t('spin_modal_title')}
      subtitle={modalSubtitle}
      footer={modalFooter}
    >
      {isHistoryView ? (
        <LuckySpinHistoryPanel
          todayQuota={todayQuota}
          dailyPaidSpinLimit={config?.dailyPaidSpinLimit ?? null}
          items={historyItems}
          filters={historyFilters}
          isLoading={historyStatus === 'loading'}
          errorMessage={historyError}
          onUpdateFilters={handleUpdateHistoryFilters}
          onRetry={() => {
            if (resolvedUserId !== null) {
              void dispatch(fetchLuckySpinHistory(buildHistoryQuery(resolvedUserId)));
            }
          }}
          onBackToWheel={() => {
            dispatch(setLuckySpinModalView('wheel'));
          }}
        />
      ) : (
        <LuckySpinWheelScreen
          config={config}
          isLoadingConfig={configStatus === 'loading'}
          configErrorCode={configErrorCode}
          availableCoin={props.availableCoin}
          todayQuota={todayQuota}
          fallbackTodaySpinsLeft={props.fallbackTodaySpinsLeft}
          rotationDeg={wheelRotationDeg}
          isWheelAnimating={isWheelAnimating}
          isSubmittingSpin={spinStatus === 'loading'}
          lastSpinResult={lastSpinResult}
          spinError={spinError}
          spinErrorCode={spinErrorCode}
          historyItems={historyItems}
          historyTotal={historyTotal}
          onReloadConfig={() => {
            void dispatch(fetchLuckySpinConfig());
          }}
          onSpin={(mode) => {
            void handleExecuteSpin(mode);
          }}
          onNavigateUpgrade={() => {
            handleCloseModal();
            router.push('/goi-cao-cap');
          }}
          onDismissFeedback={() => {
            dispatch(clearLuckySpinFeedback());
          }}
          onOpenHistory={() => {
            dispatch(setLuckySpinModalView('history'));
          }}
        />
      )}
    </Modal>
  );
};
