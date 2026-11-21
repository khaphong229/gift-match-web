import { describe, expect, it } from 'vitest';
import type {
  CheckinStatusResponseDto,
  CheckinSubmitResponseDto,
  WalletLedgerResponseDto,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import {
  clearWalletFeedback,
  fetchCheckinStatus,
  fetchWalletLedger,
  fetchWalletOverview,
  resetWalletState,
  setCheckinSelectedMonth,
  setLedgerFilters,
  submitDailyCheckin,
  walletReducer,
} from './walletSlice';

const mockWallet: WalletResponseDto = {
  userId: 42,
  coinBalance: 1200,
  availableCoin: 1200,
  lockedCoin: 100,
  totalCoin: 1300,
  currentStreak: 3,
  lastCheckinDate: '2026-11-13',
  todayCheckedIn: false,
  todaySpinsLeft: 2,
  ledgers: [
    {
      id: 10,
      userId: 42,
      amount: 15,
      balanceAfter: 1200,
      reasonCode: 'DAILY_CHECKIN',
      refId: 'chk_10',
      idempotencyKey: null,
      createdAt: '2026-11-13T01:00:00.000Z',
    },
  ],
  deadLetterQueueCount: 0,
};

const mockCheckinStatus: CheckinStatusResponseDto = {
  userId: 42,
  today: '2026-11-14',
  timezone: 'Asia/Ho_Chi_Minh',
  todayCheckedIn: false,
  lastCheckinDate: '2026-11-13',
  storedStreak: 3,
  currentStreak: 3,
  nextStreakDay: 4,
  streakBroken: false,
  todayRewardCoins: 20,
  rewardPolicy: {
    version: 1,
    baseCoins: 10,
    milestoneStreakDays: 7,
    milestoneCoins: 50,
    schedule: [
      { streakDay: 1, coins: 10 },
      { streakDay: 4, coins: 20 },
      { streakDay: 7, coins: 50 },
    ],
  },
  month: '2026-11',
  checkedInDates: ['2026-11-13'],
  calendar: [
    { date: '2026-11-13', checkedIn: true, streakDay: 3, coinsEarned: 15 },
    { date: '2026-11-14', checkedIn: false, streakDay: null, coinsEarned: null },
  ],
};

const sampleCheckinPayload: CheckinSubmitResponseDto = {
  userId: 42,
  coinsEarned: 20,
  currentStreak: 4,
  coinBalance: 1220,
  ledger: {
    id: 11,
    userId: 42,
    amount: 20,
    balanceAfter: 1220,
    reasonCode: 'DAILY_CHECKIN',
    refId: 'chk_11',
    idempotencyKey: null,
    createdAt: '2026-11-14T01:30:00.000Z',
  },
};

describe('walletSlice', () => {
  describe('synchronous reducers', () => {
    it('updates selected check-in month only when format is YYYY-MM', () => {
      const initial = walletReducer(undefined, resetWalletState());
      const updated = walletReducer(initial, setCheckinSelectedMonth('2026-09'));
      expect(updated.checkinSelectedMonth).toBe('2026-09');

      const ignored = walletReducer(updated, setCheckinSelectedMonth('2026-99'));
      expect(ignored.checkinSelectedMonth).toBe('2026-09');
    });

    it('resets ledger page to 1 when type or month filter changes', () => {
      const initial = walletReducer(undefined, resetWalletState());
      const onPageThree = walletReducer(initial, setLedgerFilters({ page: 3 }));
      expect(onPageThree.ledgerFilters.page).toBe(3);

      const afterTypeChange = walletReducer(onPageThree, setLedgerFilters({ type: 'CREDIT' }));
      expect(afterTypeChange.ledgerFilters.type).toBe('CREDIT');
      expect(afterTypeChange.ledgerFilters.page).toBe(1);
    });

    it('clears transient error and check-in banners on clearWalletFeedback', () => {
      const base = walletReducer(undefined, resetWalletState());
      const dirty = {
        ...base,
        overviewError: 'Network failure',
        lastCheckinCoinsEarned: 20,
        alreadyCheckedInNotice: true,
      };

      const cleaned = walletReducer(dirty, clearWalletFeedback());
      expect(cleaned.overviewError).toBeNull();
      expect(cleaned.lastCheckinCoinsEarned).toBeNull();
      expect(cleaned.alreadyCheckedInNotice).toBeFalsy();
    });
  });

  describe('wallet overview and check-in status thunks', () => {
    it('stores wallet overview payload on fetchWalletOverview.fulfilled', () => {
      const initial = walletReducer(undefined, resetWalletState());
      const state = walletReducer(initial, {
        type: fetchWalletOverview.fulfilled.type,
        payload: mockWallet,
      });

      expect(state.overviewStatus).toBe('succeeded');
      expect(state.wallet).toStrictEqual(mockWallet);
    });

    it('stores monthly calendar status on fetchCheckinStatus.fulfilled', () => {
      const initial = walletReducer(undefined, resetWalletState());
      const state = walletReducer(initial, {
        type: fetchCheckinStatus.fulfilled.type,
        payload: mockCheckinStatus,
      });

      expect(state.checkinFetchStatus).toBe('succeeded');
      expect(state.checkinSelectedMonth).toBe('2026-11');
      expect(state.checkinStatus?.todayRewardCoins).toBe(20);
    });
  });

  describe('submitDailyCheckin lifecycle', () => {
    it('updates wallet balances and prepends recent ledger entry on fulfilled', () => {
      const seeded = {
        ...walletReducer(undefined, resetWalletState()),
        wallet: mockWallet,
        checkinStatus: mockCheckinStatus,
      };

      const next = walletReducer(seeded, {
        type: submitDailyCheckin.fulfilled.type,
        payload: sampleCheckinPayload,
      });

      expect(next.lastCheckinCoinsEarned).toBe(20);
      expect(next.wallet?.availableCoin).toBe(1220);
      expect(next.wallet?.totalCoin).toBe(1320);
      expect(next.wallet?.currentStreak).toBe(4);
      expect(next.wallet?.ledgers[0]?.id).toBe(11);
    });

    it('marks today calendar cell as checked in with earned coins on fulfilled', () => {
      const seeded = {
        ...walletReducer(undefined, resetWalletState()),
        wallet: mockWallet,
        checkinStatus: mockCheckinStatus,
      };

      const next = walletReducer(seeded, {
        type: submitDailyCheckin.fulfilled.type,
        payload: sampleCheckinPayload,
      });

      const todayCell = next.checkinStatus?.calendar.find((cell) => cell.date === '2026-11-14');
      expect(next.wallet?.todayCheckedIn).toBeTruthy();
      expect(todayCell?.checkedIn).toBeTruthy();
      expect(todayCell?.coinsEarned).toBe(20);
    });

    it('marks todayCheckedIn true and sets friendly notice on 409 ALREADY_CHECKED_IN_TODAY', () => {
      const seeded = {
        ...walletReducer(undefined, resetWalletState()),
        wallet: mockWallet,
        checkinStatus: mockCheckinStatus,
      };

      const next = walletReducer(seeded, {
        type: submitDailyCheckin.rejected.type,
        payload: {
          status: 409,
          errorCode: 'ALREADY_CHECKED_IN_TODAY',
          message: 'Already checked in today',
        },
        error: { message: 'Rejected' },
      });

      expect(next.checkinSubmitStatus).toBe('succeeded');
      expect(next.checkinSubmitError).toBeNull();
      expect(next.alreadyCheckedInNotice).toBeTruthy();
      expect(next.wallet?.todayCheckedIn).toBeTruthy();
      expect(next.checkinStatus?.todayCheckedIn).toBeTruthy();
    });
  });

  describe('fetchWalletLedger pagination', () => {
    it('populates ledger items and pagination metadata on fetchWalletLedger.fulfilled', () => {
      const initial = walletReducer(undefined, resetWalletState());
      const payload: WalletLedgerResponseDto = {
        userId: 42,
        items: [
          {
            id: 99,
            userId: 42,
            type: 'CREDIT',
            amount: 20,
            balanceAfter: 1220,
            source: 'CHECKIN',
            reasonCode: 'DAILY_CHECKIN',
            refType: 'CHECKIN',
            refId: 'chk_11',
            description: 'Daily streak day 4',
            createdAt: '2026-11-14T01:30:00.000Z',
          },
        ],
        page: 2,
        pageSize: 10,
        total: 15,
        totalPages: 2,
        hasNextPage: false,
      };

      const state = walletReducer(initial, {
        type: fetchWalletLedger.fulfilled.type,
        payload,
      });

      expect(state.ledgerStatus).toBe('succeeded');
      expect(state.ledgerItems).toHaveLength(1);
      expect(state.ledgerPage).toBe(2);
      expect(state.ledgerTotal).toBe(15);
      expect(state.ledgerHasNextPage).toBeFalsy();
    });
  });
});
