'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Badge, Button, Card, InlineAlert } from '@/components/ui';
import {
  clearLuckySpinFeedback,
  dismissLuckySpinRewardModal,
  executeLuckySpin,
  fetchLuckySpinConfig,
  finalizeLuckySpinReveal,
  setLuckySpinModalView,
} from '@/features/wallet/slices/luckySpinSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type { LuckySpinPublicSlotDto } from '@/features/wallet/types/luckySpin.types';
import { resolveNumericUserId } from '@/features/wallet/types/luckySpin.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { LuckySpinRewardModal } from './lucky-spin/LuckySpinRewardModal';
import { LuckySpinSvgWheel } from './lucky-spin/LuckySpinSvgWheel';

const INLINE_SPIN_DURATION_MS = 4000;

const FALLBACK_WHEEL_SLOTS: readonly LuckySpinPublicSlotDto[] = [
  { slotId: 1, name: '+10 Xu', rewardType: 'COIN', coinAmount: 10, extraSpins: 0 },
  { slotId: 2, name: '+20 Xu', rewardType: 'COIN', coinAmount: 20, extraSpins: 0 },
  {
    slotId: 3,
    name: 'Voucher 50K',
    rewardType: 'VOUCHER',
    coinAmount: 0,
    extraSpins: 0,
    voucherCampaignCode: '50K',
  },
  { slotId: 4, name: 'Chúc may mắn', rewardType: 'EMPTY', coinAmount: 0, extraSpins: 0 },
  { slotId: 5, name: '+50 Xu', rewardType: 'COIN', coinAmount: 50, extraSpins: 0 },
  { slotId: 6, name: '+1 Lượt quay', rewardType: 'EXTRA_SPIN', coinAmount: 0, extraSpins: 1 },
  {
    slotId: 7,
    name: 'Voucher 20K',
    rewardType: 'VOUCHER',
    coinAmount: 0,
    extraSpins: 0,
    voucherCampaignCode: '20K',
  },
  { slotId: 8, name: '+100 Xu', rewardType: 'COIN', coinAmount: 100, extraSpins: 0 },
];

/**
 * Renders the inline Lucky Spin card in the right column of `/vi-xu` (Figma `11:2703`),
 * allowing users to spin directly without opening a modal while keeping history modal access.
 *
 * @param props - Fallback remaining spins from wallet overview, modal visibility flag, and history modal opener.
 * @returns Interactive inline Lucky Spin card with 4-second wheel animation and reward modal.
 */
export const WalletInlineLuckySpinCard = (props: {
  fallbackTodaySpinsLeft: number;
  isLuckySpinModalOpen: boolean;
  onOpenHistoryModal: () => void;
}) => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const spinTimerRef = useRef<number | null>(null);

  const walletUserId = useAppSelector((state) => state.wallet.wallet?.userId);
  const authUserId = useAppSelector((state) => state.auth.user?.id);
  const resolvedUserId = resolveNumericUserId({ walletUserId, authUserId });

  const config = useAppSelector((state) => state.luckySpin.config);
  const configStatus = useAppSelector((state) => state.luckySpin.configStatus);
  const spinStatus = useAppSelector((state) => state.luckySpin.spinStatus);
  const isWheelAnimating = useAppSelector((state) => state.luckySpin.isWheelAnimating);
  const wheelRotationDeg = useAppSelector((state) => state.luckySpin.wheelRotationDeg);
  const lastSpinResult = useAppSelector((state) => state.luckySpin.lastSpinResult);
  const isRewardModalOpen = useAppSelector((state) => state.luckySpin.isRewardModalOpen);
  const spinError = useAppSelector((state) => state.luckySpin.spinError);
  const todayQuota = useAppSelector((state) => state.luckySpin.todayQuota);

  useEffect(() => {
    if (configStatus === 'idle') {
      void dispatch(fetchLuckySpinConfig());
    }
  }, [configStatus, dispatch]);

  useEffect(
    () => () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
        spinTimerRef.current = null;
      }
    },
    [],
  );

  const spinsLeft = todayQuota?.remainingFreeSpinsToday ?? props.fallbackTodaySpinsLeft;
  const slots = config && config.slots.length > 0 ? config.slots : FALLBACK_WHEEL_SLOTS;
  const isFreeSpinEnabled = config ? config.freeSpinEnabled : true;
  const isBusy = spinStatus === 'loading' || isWheelAnimating;
  const canSpin = resolvedUserId !== null && isFreeSpinEnabled && spinsLeft > 0 && !isBusy;

  const handleInlineSpin = async () => {
    if (!canSpin || resolvedUserId === null) {
      return;
    }

    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }

    const action = await dispatch(
      executeLuckySpin({
        userId: resolvedUserId,
        mode: 'FREE',
      }),
    );

    if (action.meta.requestStatus === 'fulfilled') {
      spinTimerRef.current = window.setTimeout(() => {
        spinTimerRef.current = null;
        void dispatch(finalizeLuckySpinReveal());
        void dispatch(fetchWalletOverview());
      }, INLINE_SPIN_DURATION_MS);
    }
  };

  const handleOpenHistory = () => {
    dispatch(setLuckySpinModalView('history'));
    props.onOpenHistoryModal();
  };

  const handleCloseRewardModal = () => {
    dispatch(dismissLuckySpinRewardModal());
  };

  const handleOpenVoucherVault = () => {
    dispatch(dismissLuckySpinRewardModal());
    dispatch(clearLuckySpinFeedback());
    router.push('/doi-voucher?tab=vault&source=LUCKY_SPIN');
  };

  const inlineRewardResult =
    !props.isLuckySpinModalOpen && isRewardModalOpen && !isWheelAnimating ? lastSpinResult : null;

  return (
    <>
      <Card
        radius="lg"
        padding="lg"
        className="flex h-full flex-col items-center justify-between gap-3.5 text-center"
      >
        <div className="flex flex-col items-center gap-2">
          <h2 className="text-[22px] leading-7 font-bold text-gm-ink">Vòng quay may mắn</h2>
          <Badge
            variant={spinsLeft > 0 ? 'success' : 'neutral'}
            className="border border-gm-outline"
          >
            {spinsLeft > 0 ? `Còn ${spinsLeft} lượt quay miễn phí` : 'Hết lượt miễn phí hôm nay'}
          </Badge>
        </div>

        <div className="w-full max-w-[260px]">
          <LuckySpinSvgWheel
            slots={slots}
            rotationDeg={wheelRotationDeg}
            isAnimating={isWheelAnimating}
            canQuickSpin={canSpin}
            onQuickSpin={() => {
              void handleInlineSpin();
            }}
          />
        </div>

        {!props.isLuckySpinModalOpen && spinError && (
          <InlineAlert
            variant="warning"
            message={spinError}
            onClose={() => {
              dispatch(clearLuckySpinFeedback());
            }}
            className="w-full text-left"
          />
        )}

        <div className="flex w-full flex-col items-center gap-2">
          <Button
            variant="primary"
            size="md"
            className="h-12 px-7"
            isLoading={spinStatus === 'loading'}
            disabled={!canSpin}
            onClick={() => {
              void handleInlineSpin();
            }}
          >
            {spinsLeft > 0 ? 'Quay ngay (Miễn phí)' : 'Hết lượt hôm nay'}
          </Button>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleOpenHistory}
            className="inline-flex min-h-9 cursor-pointer items-center rounded-full px-3 py-1.5 text-xs font-semibold text-gm-ink-muted transition-colors hover:bg-gm-canvas hover:text-gm-primary-ink disabled:cursor-not-allowed disabled:opacity-60"
          >
            Lịch sử vòng quay
          </button>
        </div>
      </Card>

      <LuckySpinRewardModal
        result={inlineRewardResult}
        onClose={handleCloseRewardModal}
        onOpenVouchers={handleOpenVoucherVault}
      />
    </>
  );
};
