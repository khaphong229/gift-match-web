/**
 * Component HomeDailyQuests: Mục nhiệm vụ điểm danh tích xu và vòng quay may mắn trên trang chủ,
 * kết nối trực tiếp với API Ví Xu (`GET /wallet`, `GET /wallet/checkin/status`, `POST /wallet/checkin`)
 * và Vòng quay may mắn (`GET /wallet/lucky-spin/config`, `LuckySpinModal`).
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Toast } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import { LuckySpinModal } from '@/features/wallet/components/lucky-spin/LuckySpinModal';
import { fetchLuckySpinConfig } from '@/features/wallet/slices/luckySpinSlice';
import {
  clearWalletFeedback,
  fetchCheckinStatus,
  fetchWalletOverview,
  submitDailyCheckin,
} from '@/features/wallet/slices/walletSlice';
import type { LuckySpinConfigResponseDto } from '@/features/wallet/types/luckySpin.types';
import type {
  CheckinRewardScheduleItemDto,
  CheckinStatusResponseDto,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

const DEFAULT_STREAK_TOTAL_DAYS = 7;

const DEFAULT_STREAK_SLOTS: readonly CheckinRewardScheduleItemDto[] = [
  { streakDay: 1, coins: 10 },
  { streakDay: 2, coins: 10 },
  { streakDay: 3, coins: 15 },
  { streakDay: 4, coins: 15 },
  { streakDay: 5, coins: 20 },
  { streakDay: 6, coins: 20 },
  { streakDay: 7, coins: 50 },
];

type CheckinCardViewModel = {
  currentStreak: number;
  todayCheckedIn: boolean;
  milestoneDays: number;
  milestoneCoins: number;
  todayRewardCoins: number;
  streakSlots: readonly CheckinRewardScheduleItemDto[];
  streakLabel: string;
};

/**
 * Extracts normalized streak schedule and milestone rewards from the server check-in policy.
 *
 * @param policy - Optional check-in reward policy from `GET /wallet/checkin/status`.
 * @returns Normalized schedule array, milestone day count, milestone coin reward, and base coins.
 */
const resolveCheckinPolicyMetrics = (policy: CheckinStatusResponseDto['rewardPolicy'] | null) => {
  const streakSlots = policy && policy.schedule.length > 0 ? policy.schedule : DEFAULT_STREAK_SLOTS;
  const fallbackDays = streakSlots.length > 0 ? streakSlots.length : DEFAULT_STREAK_TOTAL_DAYS;
  const milestoneDays = Math.max(1, policy?.milestoneStreakDays ?? fallbackDays);
  const lastSlotCoins = streakSlots.at(-1)?.coins ?? 50;
  const milestoneCoins = policy?.milestoneCoins ?? lastSlotCoins;
  const baseCoins = policy?.baseCoins ?? streakSlots[0]?.coins ?? 10;

  return {
    streakSlots,
    milestoneDays,
    milestoneCoins,
    baseCoins,
  };
};

/**
 * Derives display metrics for the Daily Check-in home card from wallet and check-in API responses.
 *
 * @param wallet - Latest `GET /wallet` payload or `null`.
 * @param checkinStatus - Latest `GET /wallet/checkin/status` payload or `null`.
 * @returns Normalized streak progress, reward values, and dot schedule.
 */
const resolveCheckinCardModel = (
  wallet: WalletResponseDto | null,
  checkinStatus: CheckinStatusResponseDto | null,
): CheckinCardViewModel => {
  const { streakSlots, milestoneDays, milestoneCoins, baseCoins } = resolveCheckinPolicyMetrics(
    checkinStatus?.rewardPolicy ?? null,
  );
  const currentStreak = checkinStatus?.currentStreak ?? wallet?.currentStreak ?? 0;
  const todayCheckedIn = checkinStatus?.todayCheckedIn ?? wallet?.todayCheckedIn ?? false;
  const rawTodayReward = checkinStatus?.todayRewardCoins ?? 0;
  const todayRewardCoins = rawTodayReward > 0 ? rawTodayReward : baseCoins;
  const streakLabel =
    currentStreak > milestoneDays
      ? `Chuỗi ${currentStreak} ngày`
      : `Chuỗi ${currentStreak}/${milestoneDays} ngày`;

  return {
    currentStreak,
    todayCheckedIn,
    milestoneDays,
    milestoneCoins,
    todayRewardCoins,
    streakSlots,
    streakLabel,
  };
};

/**
 * Builds a live reward subtitle for the Lucky Spin home card from active wheel slots.
 *
 * @param config - Active `GET /wallet/lucky-spin/config` response or `null`.
 * @returns Localized Vietnamese description reflecting actual configured wheel prizes.
 */
const buildLuckySpinSubtitle = (config: LuckySpinConfigResponseDto | null): string => {
  if (!config || config.slots.length === 0) {
    return 'Nhận voucher ưu đãi hoặc xu thưởng hấp dẫn mỗi ngày';
  }

  let hasVoucher = false;
  let maxCoinAmount = 0;

  for (const slot of config.slots) {
    if (slot.rewardType === 'VOUCHER') {
      hasVoucher = true;
    }
    if (slot.rewardType === 'COIN' && slot.coinAmount > maxCoinAmount) {
      maxCoinAmount = slot.coinAmount;
    }
  }

  if (hasVoucher && maxCoinAmount > 0) {
    return `Nhận voucher ưu đãi hoặc xu thưởng lên tới ${formatCoinAmount(maxCoinAmount)} xu`;
  }
  if (maxCoinAmount > 0) {
    return `Quay thưởng mỗi ngày nhận lên tới ${formatCoinAmount(maxCoinAmount)} xu vào ví`;
  }
  if (hasVoucher) {
    return 'Quay thưởng mỗi ngày săn voucher ưu đãi hấp dẫn';
  }

  return 'Nhận voucher ưu đãi hoặc xu thưởng hấp dẫn mỗi ngày';
};

/**
 * Renders the Daily Check-in quest card on `/trang-chu` with live streak progress and one-click check-in.
 *
 * @param props - Derived check-in view model, loading/submitting states, and check-in handler.
 * @returns Daily check-in home quest card.
 */
const DailyCheckinHomeCard = (props: {
  model: CheckinCardViewModel;
  isInitialLoading: boolean;
  isSubmitting: boolean;
  onCheckin: () => void;
}) => (
  <div className="flex flex-col justify-between gap-5 rounded-[24px] border border-[#ECE6DA] bg-white px-6 py-5 shadow-[0_2px_10px_rgba(35,39,45,0.03)]">
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FDE8E1] text-[#EF6B5B]">
          <AppIcon name="fire" size={22} strokeWidth={1.9} />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-extrabold text-[#23272D]">Điểm danh mỗi ngày</h3>
          <p className="mt-0.5 text-sm font-medium text-[#7D828A]">
            {`Giữ chuỗi ${props.model.milestoneDays} ngày nhận rương quà ${formatCoinAmount(props.model.milestoneCoins)} xu`}
          </p>
        </div>
      </div>

      {props.isInitialLoading ? (
        <span
          aria-hidden="true"
          className="h-7 w-16 shrink-0 animate-pulse rounded-full bg-[#F3EFE6]"
        />
      ) : (
        <span className="shrink-0 rounded-full bg-[#F3EFE6] px-3.5 py-1.5 text-xs font-bold text-[#4B5058]">
          {`+${formatCoinAmount(props.model.todayRewardCoins)} Xu`}
        </span>
      )}
    </div>

    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5" aria-label={props.model.streakLabel}>
          {props.model.streakSlots.map((slot) => {
            const isCompleted =
              !props.isInitialLoading && slot.streakDay <= props.model.currentStreak;
            return (
              <span
                key={slot.streakDay}
                title={`Ngày ${slot.streakDay}: +${formatCoinAmount(slot.coins)} xu`}
                className={`h-2.5 w-2.5 rounded-full transition-colors ${
                  isCompleted ? 'bg-[#EF6B5B]' : 'bg-[#EFEAE0]'
                }`}
              />
            );
          })}
        </div>
        <span className="text-sm font-bold text-[#23272D]">
          {props.isInitialLoading ? 'Đang tải chuỗi...' : props.model.streakLabel}
        </span>
      </div>

      {props.model.todayCheckedIn ? (
        <Link
          href="/vi-xu?modal=checkin"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#FDE8E1] px-4 text-xs font-bold text-[#D95D4C] transition-colors hover:bg-[#FAD6CB]"
        >
          <AppIcon name="check" size={14} strokeWidth={2.4} />
          <span>Đã nhận hôm nay</span>
        </Link>
      ) : (
        <button
          type="button"
          disabled={props.isInitialLoading || props.isSubmitting}
          onClick={props.onCheckin}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#EF6B5B] bg-[#EF6B5B] px-4 text-xs font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all duration-150 hover:bg-[#D95D4C] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{props.isSubmitting ? 'Đang điểm danh...' : 'Điểm danh ngay'}</span>
        </button>
      )}
    </div>
  </div>
);

/**
 * Renders the Lucky Spin quest card on `/trang-chu` with live free spin quota and modal trigger.
 *
 * @param props - Active wheel config, remaining free spins, loading state, and spin modal opener.
 * @returns Lucky spin home quest card.
 */
const LuckySpinHomeCard = (props: {
  config: LuckySpinConfigResponseDto | null;
  remainingFreeSpins: number;
  isInitialLoading: boolean;
  onOpenSpinModal: () => void;
}) => {
  const isFreeSpinDisabled = props.config !== null && !props.config.freeSpinEnabled;
  const subtitle = buildLuckySpinSubtitle(props.config);

  let badgeLabel = `${props.remainingFreeSpins} lượt miễn phí`;
  if (isFreeSpinDisabled) {
    badgeLabel = 'Tạm đóng';
  }

  let footerNote = 'Làm mới lượt miễn phí mỗi ngày';
  if (isFreeSpinDisabled) {
    footerNote = 'Vòng quay miễn phí đang tạm bảo trì';
  } else if (
    props.remainingFreeSpins === 0 &&
    props.config?.paidSpinEnabled &&
    props.config.paidSpinCostCoin > 0
  ) {
    footerNote = `Quay thêm chỉ ${formatCoinAmount(props.config.paidSpinCostCoin)} xu/lượt`;
  }

  return (
    <div className="flex flex-col justify-between gap-5 rounded-[24px] border border-[#ECE6DA] bg-white px-6 py-5 shadow-[0_2px_10px_rgba(35,39,45,0.03)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FDE8E1] text-[#EF6B5B]">
            <AppIcon name="wheel" size={22} strokeWidth={1.9} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-[#23272D]">Vòng quay may mắn</h3>
            <p className="mt-0.5 text-sm font-medium text-[#7D828A]">{subtitle}</p>
          </div>
        </div>

        {props.isInitialLoading ? (
          <span
            aria-hidden="true"
            className="h-7 w-24 shrink-0 animate-pulse rounded-full bg-[#F3EFE6]"
          />
        ) : (
          <span className="shrink-0 rounded-full bg-[#F3EFE6] px-3.5 py-1.5 text-xs font-bold text-[#4B5058]">
            {badgeLabel}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium text-[#7D828A]">{footerNote}</span>

        <button
          type="button"
          onClick={props.onOpenSpinModal}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#EF6B5B] bg-[#EF6B5B] px-5 text-sm font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all duration-150 hover:bg-[#D95D4C] active:scale-[0.98]"
        >
          <span>Quay ngay</span>
          <AppIcon name="arrow-right" size={15} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
};

/**
 * Renders the daily check-in streak and lucky spin quest cards on the home dashboard,
 * backed by live `GET /wallet`, `GET /wallet/checkin/status`, `POST /wallet/checkin`,
 * and `GET /wallet/lucky-spin/config` API calls.
 *
 * @param props - Optional additional container classes.
 * @returns Two-column daily quests section with inline check-in feedback and Lucky Spin modal.
 */
export const HomeDailyQuests = (props: { className?: string }) => {
  const dispatch = useAppDispatch();

  const wallet = useAppSelector((state) => state.wallet.wallet);
  const overviewStatus = useAppSelector((state) => state.wallet.overviewStatus);
  const checkinStatus = useAppSelector((state) => state.wallet.checkinStatus);
  const checkinFetchStatus = useAppSelector((state) => state.wallet.checkinFetchStatus);
  const checkinSubmitStatus = useAppSelector((state) => state.wallet.checkinSubmitStatus);
  const checkinSubmitError = useAppSelector((state) => state.wallet.checkinSubmitError);
  const lastCheckinCoinsEarned = useAppSelector((state) => state.wallet.lastCheckinCoinsEarned);
  const alreadyCheckedInNotice = useAppSelector((state) => state.wallet.alreadyCheckedInNotice);

  const luckySpinConfig = useAppSelector((state) => state.luckySpin.config);
  const luckySpinTodayQuota = useAppSelector((state) => state.luckySpin.todayQuota);

  const [isSpinModalOpen, setIsSpinModalOpen] = useState(false);
  const [hasTriggeredCheckinHere, setHasTriggeredCheckinHere] = useState(false);

  useEffect(() => {
    void dispatch(fetchWalletOverview());
    void dispatch(fetchCheckinStatus());
    void dispatch(fetchLuckySpinConfig());
  }, [dispatch]);

  const handleDailyCheckin = async () => {
    setHasTriggeredCheckinHere(true);
    await dispatch(submitDailyCheckin());
    void dispatch(fetchWalletOverview());
    void dispatch(fetchCheckinStatus());
  };

  const handleDismissFeedback = () => {
    setHasTriggeredCheckinHere(false);
    dispatch(clearWalletFeedback());
  };

  const checkinModel = resolveCheckinCardModel(wallet, checkinStatus);
  const isInitialCheckinLoading =
    (checkinFetchStatus === 'loading' || overviewStatus === 'loading') &&
    checkinStatus === null &&
    wallet === null;
  const isInitialSpinLoading = overviewStatus === 'loading' && wallet === null;

  const availableCoin = wallet?.availableCoin ?? 0;
  const remainingFreeSpins =
    wallet?.todaySpinsLeft ?? luckySpinTodayQuota?.remainingFreeSpinsToday ?? 0;

  return (
    <>
      <section className={`grid grid-cols-1 gap-5 md:grid-cols-2 ${props.className ?? ''}`}>
        <DailyCheckinHomeCard
          model={checkinModel}
          isInitialLoading={isInitialCheckinLoading}
          isSubmitting={checkinSubmitStatus === 'loading'}
          onCheckin={() => {
            void handleDailyCheckin();
          }}
        />

        <LuckySpinHomeCard
          config={luckySpinConfig}
          remainingFreeSpins={remainingFreeSpins}
          isInitialLoading={isInitialSpinLoading}
          onOpenSpinModal={() => {
            setIsSpinModalOpen(true);
          }}
        />
      </section>

      <Toast
        isOpen={hasTriggeredCheckinHere && lastCheckinCoinsEarned !== null}
        variant="success"
        title="Điểm danh thành công!"
        message={
          lastCheckinCoinsEarned === null
            ? ''
            : `Bạn vừa nhận +${formatCoinAmount(lastCheckinCoinsEarned)} Xu vào số dư khả dụng.`
        }
        onClose={handleDismissFeedback}
      />

      <Toast
        isOpen={hasTriggeredCheckinHere && alreadyCheckedInNotice}
        variant="info"
        title="Bạn đã điểm danh hôm nay"
        message="Quay lại vào ngày mai để tiếp tục nối dài chuỗi ngày nhận thưởng nhé!"
        onClose={handleDismissFeedback}
      />

      <Toast
        isOpen={hasTriggeredCheckinHere && Boolean(checkinSubmitError)}
        variant="error"
        title="Chưa thể điểm danh"
        message={checkinSubmitError ?? ''}
        onClose={handleDismissFeedback}
      />

      <LuckySpinModal
        isOpen={isSpinModalOpen}
        availableCoin={availableCoin}
        fallbackTodaySpinsLeft={remainingFreeSpins}
        onClose={() => {
          setIsSpinModalOpen(false);
        }}
      />
    </>
  );
};
