'use client';

/**
 * Popup Vòng Quay May Mắn (`LuckySpinModal`) mở trực tiếp trên `/vi-xu?modal=lucky-spin`
 * trong `Modal` (`surface="navy"`, `size="lg"`), tích hợp chuyển đổi sang `LuckySpinHistoryPanel`
 * ngay trên cùng hộp thoại qua nút `onBack` và đồng bộ số dư trễ 4 giây giữ bất ngờ.
 */

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { AppIcon, GigiMascot } from '@/components/icons';
import {
  Badge,
  Button,
  Chip,
  CoinBadge,
  EmptyState,
  IconButton,
  InlineAlert,
  Modal,
} from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import {
  clearLuckySpinErrors,
  clearLuckySpinFeedback,
  dismissLuckySpinRewardModal,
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
import { LuckySpinRewardModal } from './LuckySpinRewardModal';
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
 * Renders the decorative starry night sky backdrop behind the Lucky Spin wheel.
 *
 * @returns Non-interactive SVG background overlay.
 */
const StarryBackdropSvg = () => (
  <svg
    viewBox="0 0 620 620"
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full text-white"
  >
    {STAR_COORDINATES.map((star, idx) => (
      <circle
        key={`star-${idx}`}
        cx={star.cx}
        cy={star.cy}
        r={star.r}
        fill="currentColor"
        opacity={star.opacity}
      />
    ))}
  </svg>
);

/**
 * Renders the top status pills showing current available coins and remaining free spins.
 *
 * @param props - Available coin count and remaining free spins.
 * @returns Row of status pills above the wheel.
 */
const WheelTopStatusRow = (props: { availableCoin: number; remainingFreeSpins: number }) => (
  <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
    <CoinBadge amount={props.availableCoin} size="sm" className="h-9 px-3 text-xs" />

    <Chip
      tone="navy"
      icon={<AppIcon name="star" size={14} strokeWidth={2.4} />}
      className="h-9 border-gm-coin/45 px-3.5 font-semibold"
    >
      {`${props.remainingFreeSpins} lượt miễn phí`}
    </Chip>
  </div>
);

/**
 * Maps `SVC-5` lucky spin error codes to `InlineAlert` variant, message, and optional upgrade CTA.
 *
 * @param errorCode - Matched domain error code, or `null`.
 * @param errorMessage - Fallback error message from server, or `null`.
 * @returns Normalized alert config.
 */
const resolveLuckySpinAlertConfig = (
  errorCode: LuckySpinErrorCode | null,
  errorMessage: string | null,
): {
  variant: 'warning' | 'info' | 'error';
  message: string;
  showUpgradeAction: boolean;
} => {
  if (errorCode === 'DAILY_FREE_SPIN_QUOTA_EXCEEDED') {
    return {
      variant: 'warning',
      message:
        'Bạn đã dùng hết lượt quay miễn phí hôm nay. Nâng cấp gói Cao cấp để nhận thêm lượt quay mỗi ngày.',
      showUpgradeAction: true,
    };
  }

  if (errorCode === 'INSUFFICIENT_COIN_BALANCE') {
    return {
      variant: 'warning',
      message:
        'Số dư Gift Coin khả dụng không đủ cho lượt quay này. Hoàn thành nhiệm vụ trên Ví Xu để tích thêm xu.',
      showUpgradeAction: true,
    };
  }

  if (errorCode === 'PAID_SPIN_POLICY_NOT_ENABLED') {
    return {
      variant: 'info',
      message: 'Chính sách quay thêm bằng Gift Coin hiện đang tạm đóng trên hệ thống.',
      showUpgradeAction: false,
    };
  }

  if (errorCode === 'DAILY_PAID_SPIN_LIMIT_EXCEEDED') {
    return {
      variant: 'warning',
      message: 'Bạn đã đạt giới hạn số lượt quay bằng xu trong ngày hôm nay.',
      showUpgradeAction: false,
    };
  }

  if (errorCode === 'LUCKY_SPIN_CONFIG_INVALID_WEIGHTS') {
    return {
      variant: 'warning',
      message: 'Cấu hình tỷ lệ giải thưởng trên hệ thống đang được hiệu chỉnh.',
      showUpgradeAction: false,
    };
  }

  return {
    variant: 'error',
    message: errorMessage ?? 'Không thể thực hiện lượt quay lúc này.',
    showUpgradeAction: false,
  };
};

/**
 * Renders contextual inline error or policy guidance alerts mapped from `SVC-5` business error codes.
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
  if (!props.errorMessage && !props.errorCode) {
    return null;
  }

  const alertConfig = resolveLuckySpinAlertConfig(props.errorCode, props.errorMessage);

  return (
    <InlineAlert
      variant={alertConfig.variant}
      title="Chưa thể thực hiện lượt quay"
      message={alertConfig.message}
      actionLabel={alertConfig.showUpgradeAction ? 'Nâng cấp gói' : undefined}
      onActionClick={alertConfig.showUpgradeAction ? props.onNavigateUpgrade : undefined}
      onClose={props.onDismiss}
      className="relative z-10 w-full max-w-105"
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
  const isNoPrize = props.result.rewardType === 'EMPTY' || props.result.rewardType === 'NONE';
  const mascotVariant = isNoPrize ? 'default' : 'happy';

  let detailLine = 'Chưa trúng thưởng ở lượt này — GiGi chúc bạn may mắn ở lượt tiếp theo.';
  if (props.result.rewardType === 'COIN' && props.result.coinsWon > 0) {
    detailLine = `Đã cộng +${formatCoinAmount(props.result.coinsWon)} Gift Coin vào số dư khả dụng của bạn.`;
  } else if (props.result.rewardType === 'EXTRA_SPIN' && props.result.extraSpinsWon > 0) {
    detailLine = `Bạn được cộng thêm +${props.result.extraSpinsWon} lượt quay miễn phí trong hôm nay.`;
  } else if (props.result.rewardType === 'VOUCHER') {
    const voucherCode = props.result.voucherReward?.maskedCode ?? props.result.rewardName;
    detailLine = `Mã ưu đãi ${voucherCode} đã được lưu vào kho voucher của bạn.`;
  }

  return (
    <div className="relative z-10 flex w-full max-w-105 items-center gap-3 rounded-2xl border border-gm-coin/45 bg-white/10 p-3.5">
      <GigiMascot variant={mascotVariant} size={48} className="shrink-0" />

      <div className="min-w-0 flex-1">
        <span className="text-xs font-semibold text-gm-coin">
          {isNoPrize ? 'Kết quả lượt quay' : 'Chúc mừng bạn vừa trúng'}
        </span>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <p className="text-base font-semibold text-white">{props.result.rewardName}</p>
          {props.result.coinsWon > 0 && (
            <CoinBadge amount={props.result.coinsWon} size="sm" showPlus />
          )}
        </div>
        <p className="mt-1 text-xs font-medium text-gm-outline">{detailLine}</p>
        {props.result.voucherReward?.validUntil && (
          <p className="mt-0.5 text-xs font-semibold text-gm-primary-soft">
            {`Hạn dùng: ${formatDateTimeVi(props.result.voucherReward.validUntil)}`}
          </p>
        )}
      </div>

      <IconButton
        icon="x"
        label="Đóng"
        size="sm"
        onClick={props.onDismiss}
        className="border-white/15 bg-white/10 text-white/80 hover:border-white/30 hover:bg-white/20 hover:text-white"
      />
    </div>
  );
};

/**
 * Renders the Free Spin action button beneath the wheel.
 *
 * @param props - Policy flag, remaining free spins, busy flag, and click handler.
 * @returns Spin CTA button panel.
 */
const SpinActionButtonsPanel = (props: {
  freeSpinEnabled: boolean;
  remainingFreeSpins: number;
  canSpinFree: boolean;
  isBusy: boolean;
  onSpinFree: () => void;
}) => {
  let freeLabel = 'Đã hết lượt miễn phí hôm nay';
  if (props.isBusy) {
    freeLabel = 'Đang quay thưởng...';
  } else if (props.remainingFreeSpins > 0) {
    freeLabel = `Quay miễn phí (${props.remainingFreeSpins} lượt)`;
  }

  if (!props.freeSpinEnabled) {
    return null;
  }

  return (
    <div className="relative z-10 flex w-full max-w-105 flex-col gap-2 sm:flex-row">
      <Button
        variant="accent"
        size="md"
        fullWidth
        disabled={!props.canSpinFree || props.isBusy}
        leftIcon={<AppIcon name="star" size={16} />}
        onClick={props.onSpinFree}
      >
        {freeLabel}
      </Button>
    </div>
  );
};

/**
 * Renders the compact recent spins card at the bottom of the wheel screen.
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
  const recentThree = props.items.slice(0, 3);

  return (
    <div className="relative z-10 flex w-full max-w-105 flex-col gap-2 rounded-2xl border border-white/10 bg-white/6 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-gm-outline">Lượt quay gần đây của bạn</span>

        <Button
          variant="ghost"
          size="sm"
          disabled={props.isDisabled}
          onClick={props.onOpenHistory}
          className="h-auto px-2 py-1 text-gm-coin hover:bg-white/10 hover:text-gm-coin"
        >
          {`Xem tất cả (${props.total})`}
        </Button>
      </div>

      {recentThree.length === 0 ? (
        <p className="text-xs font-medium text-gm-outline/80">
          Chưa có lượt quay nào được ghi nhận — bấm quay ngay để mở thưởng đầu tiên.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {recentThree.map((entry) => (
            <div
              key={entry.spinLogId}
              className="flex items-center justify-between gap-3 text-xs text-gm-outline"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Badge variant={entry.mode === 'FREE' ? 'primary' : 'warning'}>
                  {entry.mode === 'FREE' ? 'Miễn phí' : `−${formatCoinAmount(entry.paidCostCoin)}`}
                </Badge>
                <span className="truncate font-semibold text-white">{entry.rewardName}</span>
              </div>
              <span className="shrink-0 text-xs text-gm-outline/80 tabular-nums">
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
  isBusy: boolean;
  canSpinFree: boolean;
  canQuickSpin: boolean;
};

/**
 * Computes free spin button eligibility and busy state from config and quota.
 *
 * @param options - Active wheel config, daily quota, fallback spins, and busy flags.
 * @returns Derived spin availability flags and quota counters.
 */
const resolveWheelSpinAvailability = (options: {
  config: LuckySpinConfigResponseDto;
  todayQuota: LuckySpinTodayQuotaDto | null;
  fallbackTodaySpinsLeft: number;
  isSubmittingSpin: boolean;
  isWheelAnimating: boolean;
}): WheelSpinAvailability => {
  const remainingFreeSpins =
    options.todayQuota?.remainingFreeSpinsToday ?? options.fallbackTodaySpinsLeft;
  const isBusy = options.isSubmittingSpin || options.isWheelAnimating;
  const canSpinFree = options.config.freeSpinEnabled && remainingFreeSpins > 0;

  return {
    remainingFreeSpins,
    isBusy,
    canSpinFree,
    canQuickSpin: canSpinFree && !isBusy,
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
  if (props.isLoadingConfig && !props.config) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
        <div className="h-56 w-56 animate-pulse rounded-full border-4 border-gm-coin/40 bg-white/8 motion-reduce:animate-none" />
        <p className="text-sm font-semibold text-gm-outline">Đang nạp cấu hình vòng quay...</p>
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
        ? 'Cấu hình tỷ lệ giải thưởng trên hệ thống đang được hiệu chỉnh.'
        : 'Hệ thống đang cập nhật cơ cấu giải thưởng mới.';

    return (
      <div className="py-4">
        <EmptyState
          title="Vòng quay đang tạm bảo trì"
          description={emptyDescription}
          mascotVariant="thinking"
          mascotSize={130}
          actionLabel="Tải lại vòng quay"
          onActionClick={props.onReloadConfig}
        />
      </div>
    );
  }

  const availability = resolveWheelSpinAvailability({
    config: props.config,
    todayQuota: props.todayQuota,
    fallbackTodaySpinsLeft: props.fallbackTodaySpinsLeft,
    isSubmittingSpin: props.isSubmittingSpin,
    isWheelAnimating: props.isWheelAnimating,
  });

  const handleQuickSpin = () => {
    if (availability.canSpinFree) {
      props.onSpin('FREE');
    }
  };

  return (
    <div className="relative flex flex-col items-center gap-3.5">
      <StarryBackdropSvg />

      <WheelTopStatusRow
        availableCoin={props.availableCoin}
        remainingFreeSpins={availability.remainingFreeSpins}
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
        remainingFreeSpins={availability.remainingFreeSpins}
        canSpinFree={availability.canSpinFree}
        isBusy={availability.isBusy}
        onSpinFree={() => {
          props.onSpin('FREE');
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
  const router = useRouter();
  const dispatch = useAppDispatch();

  const spinTimerRef = useRef<number | null>(null);
  const hasSpunInSessionRef = useRef(false);
  const wasOpenRef = useRef(false);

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
  const isRewardModalOpen = useAppSelector((state) => state.luckySpin.isRewardModalOpen);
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

    dispatch(dismissLuckySpinRewardModal());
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
      wasOpenRef.current = true;
      return;
    }

    if (!wasOpenRef.current) {
      return;
    }

    wasOpenRef.current = false;

    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }

    void dispatch(finalizeLuckySpinReveal());
    dispatch(dismissLuckySpinRewardModal());
    dispatch(setLuckySpinModalView('wheel'));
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
    wasOpenRef.current = false;

    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }

    void dispatch(finalizeLuckySpinReveal());
    dispatch(dismissLuckySpinRewardModal());
    dispatch(setLuckySpinModalView('wheel'));
    if (hasSpunInSessionRef.current) {
      hasSpunInSessionRef.current = false;
      void dispatch(fetchWalletOverview());
    }

    props.onClose();
  };

  const handleDismissRewardModal = () => {
    dispatch(dismissLuckySpinRewardModal());
  };

  const handleOpenVoucherWallet = () => {
    dispatch(dismissLuckySpinRewardModal());
    dispatch(clearLuckySpinFeedback());
    router.replace('/vi-xu?modal=voucher-vault&source=LUCKY_SPIN', { scroll: false });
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
    <Button
      variant="outline"
      size="sm"
      disabled={isBusy}
      leftIcon={<AppIcon name="clock" size={14} className="text-gm-coin" />}
      onClick={() => {
        dispatch(setLuckySpinModalView('history'));
      }}
      className="border-white/15 bg-white/10 text-white hover:bg-white/20"
    >
      Lịch sử quay
    </Button>
  );

  const modalSubtitle = isHistoryView ? (
    'Theo dõi hạn mức lượt quay hôm nay và chi tiết từng phần thưởng đã nhận.'
  ) : (
    <span className="text-xs font-semibold text-gm-coin">Quay thưởng mỗi ngày</span>
  );

  const modalFooter = isHistoryView ? (
    <LuckySpinHistoryFooter
      page={historyPage}
      totalPages={historyTotalPages}
      total={historyTotal}
      pageSize={historyFilters.limit}
      itemCount={historyItems.length}
      isLoading={historyStatus === 'loading'}
      onChangePage={(nextPage) => {
        handleUpdateHistoryFilters({ page: nextPage });
      }}
    />
  ) : undefined;

  const activeRewardModalResult =
    props.isOpen && isRewardModalOpen && !isWheelAnimating ? lastSpinResult : null;

  return (
    <>
      <Modal
        isOpen={props.isOpen}
        onClose={activeRewardModalResult ? handleDismissRewardModal : handleCloseModal}
        onBack={
          isHistoryView
            ? () => {
                dispatch(setLuckySpinModalView('wheel'));
              }
            : undefined
        }
        backLabel={isHistoryView ? 'Vòng quay' : undefined}
        headerExtra={headerHistoryTrigger}
        surface="navy"
        size={isHistoryView ? 'lg' : 'md'}
        closeOnBackdrop={!isWheelAnimating && !activeRewardModalResult}
        title={isHistoryView ? 'Lịch sử lượt quay của tôi' : 'Lucky Spin'}
        subtitle={modalSubtitle}
        footer={modalFooter}
      >
        {isHistoryView ? (
          <LuckySpinHistoryPanel
            todayQuota={todayQuota}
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
            onDismissError={() => {
              dispatch(clearLuckySpinErrors());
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

      <LuckySpinRewardModal
        result={activeRewardModalResult}
        onClose={handleDismissRewardModal}
        onOpenVouchers={handleOpenVoucherWallet}
      />
    </>
  );
};
