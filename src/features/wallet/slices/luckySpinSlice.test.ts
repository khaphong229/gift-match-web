import { describe, expect, it } from 'vitest';
import { setUser } from '@/features/auth/slices/authSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  ExecuteLuckySpinResponseDto,
  LuckySpinConfigResponseDto,
  LuckySpinHistoryResponseDto,
  LuckySpinPublicSlotDto,
} from '@/features/wallet/types/luckySpin.types';
import {
  calculateWheelTargetRotation,
  resolveLuckySpinErrorCode,
  resolveNumericUserId,
} from '@/features/wallet/types/luckySpin.types';
import type { WalletResponseDto } from '@/features/wallet/types/wallet.types';
import { makeStore } from '@/stores/store';
import {
  clearLuckySpinFeedback,
  dismissLuckySpinRewardModal,
  executeLuckySpin,
  fetchLuckySpinConfig,
  fetchLuckySpinHistory,
  finalizeLuckySpinReveal,
  luckySpinReducer,
  resetLuckySpinState,
  revealLuckySpinResult,
  setLuckySpinHistoryFilters,
  setLuckySpinModalView,
} from './luckySpinSlice';

const eightSlots: LuckySpinPublicSlotDto[] = [
  { slotId: 1, name: '+10 Coin', rewardType: 'COIN', coinAmount: 10, extraSpins: 0 },
  { slotId: 2, name: '20K Voucher', rewardType: 'VOUCHER', coinAmount: 0, extraSpins: 0 },
  { slotId: 3, name: '+5 Coin', rewardType: 'COIN', coinAmount: 5, extraSpins: 0 },
  { slotId: 4, name: '+1 lượt quay', rewardType: 'EXTRA_SPIN', coinAmount: 0, extraSpins: 1 },
  { slotId: 5, name: '+30 Coin', rewardType: 'COIN', coinAmount: 30, extraSpins: 0 },
  { slotId: 6, name: 'Chúc may mắn', rewardType: 'EMPTY', coinAmount: 0, extraSpins: 0 },
  { slotId: 7, name: '+15 Coin', rewardType: 'COIN', coinAmount: 15, extraSpins: 0 },
  { slotId: 8, name: '50K Voucher', rewardType: 'VOUCHER', coinAmount: 0, extraSpins: 0 },
];

const sampleConfig: LuckySpinConfigResponseDto = {
  configVersion: 2,
  name: 'Vòng quay GiftMatch',
  status: 'ACTIVE',
  freeSpinEnabled: true,
  paidSpinEnabled: true,
  paidSpinCostCoin: 30,
  dailyPaidSpinLimit: 3,
  weightsExposed: false,
  slots: eightSlots,
};

const sampleSpinOutcome: ExecuteLuckySpinResponseDto = {
  spinLogId: 701,
  userId: 42,
  mode: 'PAID',
  configVersion: 2,
  spinDate: '2026-11-14',
  rewardId: 5,
  rewardName: '+30 Coin',
  rewardType: 'COIN',
  paidCostCoin: 30,
  coinsWon: 50,
  netCoinDelta: 20,
  extraSpinsWon: 0,
  coinBalance: 1270,
  lockedCoin: 0,
  availableCoin: 1270,
  dailyFreeSpinsTotal: 1,
  usedFreeSpinsToday: 1,
  remainingFreeSpinsToday: 0,
  debitLedgerId: 88,
  rewardLedgerId: 89,
};

const sampleWallet: WalletResponseDto = {
  userId: 42,
  coinBalance: 1250,
  availableCoin: 1250,
  lockedCoin: 0,
  totalCoin: 1250,
  currentStreak: 4,
  lastCheckinDate: '2026-11-14',
  todayCheckedIn: true,
  todaySpinsLeft: 1,
  ledgers: [],
  deadLetterQueueCount: 0,
};

describe(calculateWheelTargetRotation, () => {
  describe('8-slot SVG wheel geometry', () => {
    it('stops slot 0 directly at 0 degrees mod 360 after 5 full revolutions', () => {
      const targetDeg = calculateWheelTargetRotation(0, eightSlots, 1);

      expect(targetDeg).toBe(1800);
      expect(targetDeg % 360).toBe(0);
    });

    it('aligns every winning slot center beneath the 12 oclock pointer', () => {
      let currentDeg = 0;
      const landedOffsets: number[] = [];
      const spinDeltas: number[] = [];

      for (const [index, slot] of eightSlots.entries()) {
        const nextDeg = calculateWheelTargetRotation(currentDeg, eightSlots, slot.slotId);
        const slotInitialCenterDeg = index * 45;
        landedOffsets.push((slotInitialCenterDeg + nextDeg) % 360);
        spinDeltas.push(nextDeg - currentDeg);
        currentDeg = nextDeg;
      }

      expect(landedOffsets).toStrictEqual([0, 0, 0, 0, 0, 0, 0, 0]);
      expect(Math.min(...spinDeltas)).toBeGreaterThanOrEqual(1800);
    });

    it('falls back to 5 full forward revolutions when slots are empty or slotId is unknown', () => {
      expect(calculateWheelTargetRotation(360, [], 999)).toBe(2160);
      expect(calculateWheelTargetRotation(360, eightSlots, 999)).toBe(2160);
    });
  });
});

describe('luckySpin helper resolvers', () => {
  describe(resolveNumericUserId, () => {
    it('prefers walletUserId and parses numeric string authUserId when needed', () => {
      expect(resolveNumericUserId({ walletUserId: 42, authUserId: '99' })).toBe(42);
      expect(resolveNumericUserId({ walletUserId: null, authUserId: '77' })).toBe(77);
      expect(resolveNumericUserId({ walletUserId: null, authUserId: 'abc' })).toBeNull();
    });
  });

  describe(resolveLuckySpinErrorCode, () => {
    it('detects known SVC-5 error codes from errorCode or message text', () => {
      expect(
        resolveLuckySpinErrorCode({
          status: 403,
          errorCode: 'DAILY_FREE_SPIN_QUOTA_EXCEEDED',
          message: 'Quota reached',
        }),
      ).toBe('DAILY_FREE_SPIN_QUOTA_EXCEEDED');

      expect(
        resolveLuckySpinErrorCode({
          status: 422,
          errorCode: 'UNPROCESSABLE_ENTITY',
          message: 'LUCKY_SPIN_CONFIG_INVALID_WEIGHTS: sum is 0',
        }),
      ).toBe('LUCKY_SPIN_CONFIG_INVALID_WEIGHTS');
    });
  });
});

const createSpinReadyStore = () => {
  const store = makeStore();

  store.dispatch(
    setUser({
      id: 42,
      email: 'user@giftmatch.vn',
      name: 'Thu Minh',
      initials: 'TM',
      coinBalance: 1250,
      tier: 'FREE',
      notificationsCount: 0,
    }),
  );
  store.dispatch({
    type: fetchWalletOverview.fulfilled.type,
    payload: sampleWallet,
  });
  store.dispatch({
    type: fetchLuckySpinConfig.fulfilled.type,
    payload: sampleConfig,
  });
  store.dispatch({
    type: executeLuckySpin.fulfilled.type,
    payload: sampleSpinOutcome,
  });

  return store;
};

describe('luckySpinSlice', () => {
  describe('navigation and filter reducers', () => {
    it('switches internal modal view and resets history page on filter change', () => {
      const initial = luckySpinReducer(undefined, resetLuckySpinState());
      const inHistory = luckySpinReducer(initial, setLuckySpinModalView('history'));
      expect(inHistory.activeView).toBe('history');

      const onPageThree = luckySpinReducer(inHistory, setLuckySpinHistoryFilters({ page: 3 }));
      expect(onPageThree.historyFilters.page).toBe(3);

      const filteredByPaid = luckySpinReducer(
        onPageThree,
        setLuckySpinHistoryFilters({ mode: 'PAID' }),
      );
      expect(filteredByPaid.historyFilters.mode).toBe('PAID');
      expect(filteredByPaid.historyFilters.page).toBe(1);
    });
  });

  describe('4-second delayed reveal and wallet synchronization', () => {
    it('holds pending outcome without mutating header or wallet balances during animation', () => {
      const store = createSpinReadyStore();
      const midSpinState = store.getState();

      expect(midSpinState.luckySpin.isWheelAnimating).toBeTruthy();
      expect(midSpinState.luckySpin.pendingSpinResult?.rewardId).toBe(5);
      expect(midSpinState.luckySpin.lastSpinResult).toBeNull();
      expect(midSpinState.wallet.wallet?.availableCoin).toBe(1250);
      expect(midSpinState.auth.user?.coinBalance).toBe(1250);
    });

    it('commits spin reward and quota after finalizeLuckySpinReveal completes', async () => {
      const store = createSpinReadyStore();
      await store.dispatch(finalizeLuckySpinReveal());

      const afterRevealState = store.getState();
      expect(afterRevealState.luckySpin.isWheelAnimating).toBeFalsy();
      expect(afterRevealState.luckySpin.pendingSpinResult).toBeNull();
      expect(afterRevealState.luckySpin.lastSpinResult?.coinsWon).toBe(50);
      expect(afterRevealState.luckySpin.todayQuota?.remainingFreeSpinsToday).toBe(0);
      expect(afterRevealState.luckySpin.todayQuota?.usedPaidSpinsToday).toBe(1);
    });

    it('opens reward modal on reveal and dismisses it while preserving lastSpinResult', () => {
      const base = luckySpinReducer(undefined, resetLuckySpinState());
      const withPending = luckySpinReducer(base, {
        type: executeLuckySpin.fulfilled.type,
        payload: sampleSpinOutcome,
      });
      expect(withPending.isRewardModalOpen).toBeFalsy();

      const revealed = luckySpinReducer(withPending, revealLuckySpinResult());
      expect(revealed.isRewardModalOpen).toBeTruthy();

      const dismissed = luckySpinReducer(revealed, dismissLuckySpinRewardModal());
      expect(dismissed.isRewardModalOpen).toBeFalsy();
      expect(dismissed.lastSpinResult?.spinLogId).toBe(701);
    });

    it('synchronizes availableCoin across walletSlice and authSlice on reveal', async () => {
      const store = createSpinReadyStore();
      await store.dispatch(finalizeLuckySpinReveal());

      const afterRevealState = store.getState();
      expect(afterRevealState.wallet.wallet?.availableCoin).toBe(1270);
      expect(afterRevealState.wallet.wallet?.todaySpinsLeft).toBe(0);
      expect(afterRevealState.auth.user?.coinBalance).toBe(1270);
    });

    it('clears lastSpinResult and error state on clearLuckySpinFeedback', () => {
      const base = luckySpinReducer(undefined, resetLuckySpinState());
      const withPending = luckySpinReducer(base, {
        type: executeLuckySpin.fulfilled.type,
        payload: sampleSpinOutcome,
      });
      const revealed = luckySpinReducer(withPending, revealLuckySpinResult());
      expect(revealed.lastSpinResult?.spinLogId).toBe(701);

      const cleared = luckySpinReducer(revealed, clearLuckySpinFeedback());
      expect(cleared.lastSpinResult).toBeNull();
      expect(cleared.spinError).toBeNull();
    });
  });

  describe('error codes and history pagination', () => {
    it('zeros remaining free spins on 403 DAILY_FREE_SPIN_QUOTA_EXCEEDED', () => {
      const historyPayload: LuckySpinHistoryResponseDto = {
        userId: 42,
        todayQuota: {
          todayDate: '2026-11-14',
          baseDailyFreeSpins: 1,
          extraFreeSpinsWonToday: 0,
          totalDailyFreeSpins: 1,
          usedFreeSpinsToday: 0,
          remainingFreeSpinsToday: 1,
          usedPaidSpinsToday: 0,
        },
        items: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
      };

      const withHistory = luckySpinReducer(undefined, {
        type: fetchLuckySpinHistory.fulfilled.type,
        payload: historyPayload,
      });
      expect(withHistory.todayQuota?.remainingFreeSpinsToday).toBe(1);

      const rejected = luckySpinReducer(withHistory, {
        type: executeLuckySpin.rejected.type,
        payload: {
          status: 403,
          errorCode: 'DAILY_FREE_SPIN_QUOTA_EXCEEDED',
          message: 'Daily free spin quota exceeded',
        },
        error: { message: 'Rejected' },
      });

      expect(rejected.spinErrorCode).toBe('DAILY_FREE_SPIN_QUOTA_EXCEEDED');
      expect(rejected.todayQuota?.remainingFreeSpinsToday).toBe(0);
    });
  });
});
