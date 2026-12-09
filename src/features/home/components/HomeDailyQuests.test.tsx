import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { authReducer } from '@/features/auth/slices/authSlice';
import { luckySpinService } from '@/features/wallet/services/luckySpinService';
import { walletService } from '@/features/wallet/services/walletService';
import { luckySpinReducer } from '@/features/wallet/slices/luckySpinSlice';
import { walletReducer } from '@/features/wallet/slices/walletSlice';
import type { LuckySpinConfigResponseDto } from '@/features/wallet/types/luckySpin.types';
import type {
  CheckinStatusResponseDto,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import { HomeDailyQuests } from './HomeDailyQuests';

vi.mock(import('next/navigation'), () => ({
  useRouter: () => ({
    push: vi.fn<() => void>(),
    replace: vi.fn<() => void>(),
    back: vi.fn<() => void>(),
    forward: vi.fn<() => void>(),
    refresh: vi.fn<() => void>(),
    prefetch: vi.fn<() => void>(),
    bfcacheId: '',
  }),
}));

const buildStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      wallet: walletReducer,
      luckySpin: luckySpinReducer,
    },
  });

const MOCK_WALLET: WalletResponseDto = {
  userId: 7,
  coinBalance: 250,
  availableCoin: 250,
  lockedCoin: 0,
  totalCoin: 250,
  currentStreak: 4,
  lastCheckinDate: '2026-12-04',
  todayCheckedIn: false,
  todaySpinsLeft: 2,
  ledgers: [],
  deadLetterQueueCount: 0,
};

const MOCK_CHECKIN_STATUS: CheckinStatusResponseDto = {
  userId: 7,
  today: '2026-12-05',
  timezone: 'Asia/Ho_Chi_Minh',
  todayCheckedIn: false,
  lastCheckinDate: '2026-12-04',
  storedStreak: 4,
  currentStreak: 4,
  nextStreakDay: 5,
  streakBroken: false,
  todayRewardCoins: 20,
  rewardPolicy: {
    version: 2,
    baseCoins: 10,
    milestoneStreakDays: 7,
    milestoneCoins: 50,
    schedule: [
      { streakDay: 1, coins: 10 },
      { streakDay: 2, coins: 10 },
      { streakDay: 3, coins: 15 },
      { streakDay: 4, coins: 15 },
      { streakDay: 5, coins: 20 },
      { streakDay: 6, coins: 20 },
      { streakDay: 7, coins: 50 },
    ],
  },
  month: '2026-12',
  checkedInDates: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'],
  calendar: [
    {
      date: '2026-12-05',
      checkedIn: false,
      streakDay: null,
      coinsEarned: null,
    },
  ],
};

const MOCK_LUCKY_SPIN_CONFIG: LuckySpinConfigResponseDto = {
  configVersion: 3,
  name: 'Vòng quay GiftMatch',
  status: 'PUBLISHED',
  freeSpinEnabled: true,
  paidSpinEnabled: false,
  paidSpinCostCoin: 0,
  dailyPaidSpinLimit: null,
  weightsExposed: false,
  slots: [
    { slotId: 1, name: '+100 Xu', rewardType: 'COIN', coinAmount: 100, extraSpins: 0 },
    { slotId: 2, name: 'Voucher 50K', rewardType: 'VOUCHER', coinAmount: 0, extraSpins: 0 },
  ],
};

describe(HomeDailyQuests, () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches live wallet, check-in status, and lucky spin config and submits daily check-in', async () => {
    const getWalletSpy = vi
      .spyOn(walletService, 'getWallet')
      .mockResolvedValueOnce(MOCK_WALLET)
      .mockResolvedValue({
        ...MOCK_WALLET,
        coinBalance: 270,
        availableCoin: 270,
        totalCoin: 270,
        currentStreak: 5,
        todayCheckedIn: true,
        lastCheckinDate: '2026-12-05',
      });
    const getCheckinStatusSpy = vi
      .spyOn(walletService, 'getCheckinStatus')
      .mockResolvedValueOnce(MOCK_CHECKIN_STATUS)
      .mockResolvedValue({
        ...MOCK_CHECKIN_STATUS,
        todayCheckedIn: true,
        currentStreak: 5,
        storedStreak: 5,
        nextStreakDay: 6,
        lastCheckinDate: '2026-12-05',
      });
    const getConfigSpy = vi
      .spyOn(luckySpinService, 'getConfig')
      .mockResolvedValue(MOCK_LUCKY_SPIN_CONFIG);
    const getHistorySpy = vi.spyOn(luckySpinService, 'getHistory').mockResolvedValue({
      userId: 7,
      todayQuota: {
        todayDate: '2026-12-05',
        baseDailyFreeSpins: 2,
        extraFreeSpinsWonToday: 0,
        totalDailyFreeSpins: 2,
        usedFreeSpinsToday: 0,
        remainingFreeSpinsToday: 2,
        usedPaidSpinsToday: 0,
      },
      items: [],
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    });

    const submitCheckinSpy = vi.spyOn(walletService, 'submitCheckin').mockResolvedValue({
      userId: 7,
      coinsEarned: 20,
      currentStreak: 5,
      coinBalance: 270,
      ledger: {
        id: 901,
        userId: 7,
        amount: 20,
        balanceAfter: 270,
        reasonCode: 'DAILY_CHECKIN',
        refId: 'checkin:7:2026-12-05',
        idempotencyKey: 'checkin:7:2026-12-05',
        createdAt: '2026-12-05T09:50:00.000Z',
      },
    });

    const store = buildStore();
    await render(
      <Provider store={store}>
        <HomeDailyQuests />
      </Provider>,
    );

    await expect.element(page.getByText('Chuỗi 4/7 ngày')).toBeVisible();
    await expect.element(page.getByText('+20 Xu')).toBeVisible();
    await expect.element(page.getByText('Giữ chuỗi 7 ngày nhận rương quà 50 xu')).toBeVisible();
    await expect.element(page.getByText('2 lượt miễn phí')).toBeVisible();
    await expect
      .element(page.getByText('Nhận voucher ưu đãi hoặc xu thưởng lên tới 100 xu'))
      .toBeVisible();

    expect(getWalletSpy).toHaveBeenCalledOnce();
    expect(getCheckinStatusSpy).toHaveBeenCalledOnce();
    expect(getConfigSpy).toHaveBeenCalledOnce();

    const checkinButton = page.getByRole('button', { name: 'Điểm danh ngay' });
    await checkinButton.click();

    expect(submitCheckinSpy).toHaveBeenCalledOnce();
    await expect.element(page.getByText('Chuỗi 5/7 ngày')).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'Đã nhận hôm nay' })).toBeVisible();

    const spinButton = page.getByRole('button', { name: 'Quay ngay' });
    await spinButton.click();

    await expect.element(page.getByRole('heading', { name: 'Lucky Spin' })).toBeVisible();
    expect(getHistorySpy).toHaveBeenCalledWith({
      userId: 7,
      page: 1,
      limit: 10,
    });
  });

  it('renders distinct pastel icon tiles with colored SVG feature icons for daily quests', async () => {
    vi.spyOn(walletService, 'getWallet').mockResolvedValue(MOCK_WALLET);
    vi.spyOn(walletService, 'getCheckinStatus').mockResolvedValue(MOCK_CHECKIN_STATUS);
    vi.spyOn(luckySpinService, 'getConfig').mockResolvedValue(MOCK_LUCKY_SPIN_CONFIG);

    const { container } = await render(
      <Provider store={buildStore()}>
        <HomeDailyQuests />
      </Provider>,
    );

    const questIconTiles = [...container.querySelectorAll('[data-slot="quest-card-icon"]')];
    expect(
      questIconTiles.map((tile) => ({
        hasSvg: tile.querySelector('svg') !== null,
        hasAmberTile: tile.className.includes('bg-[#FFF8E8]'),
        hasSkyTile: tile.className.includes('bg-[#EFF6FD]'),
      })),
    ).toStrictEqual([
      { hasSvg: true, hasAmberTile: true, hasSkyTile: false },
      { hasSvg: true, hasAmberTile: false, hasSkyTile: true },
    ]);
  });

  it('normalizes a 10-day milestone server policy to the 7-day streak display', async () => {
    vi.spyOn(walletService, 'getWallet').mockResolvedValue({
      ...MOCK_WALLET,
      currentStreak: 2,
      todayCheckedIn: true,
    });
    vi.spyOn(walletService, 'getCheckinStatus').mockResolvedValue({
      ...MOCK_CHECKIN_STATUS,
      todayCheckedIn: true,
      storedStreak: 2,
      currentStreak: 2,
      nextStreakDay: 3,
      todayRewardCoins: 10,
      rewardPolicy: {
        version: 'tiered-10d-v2',
        baseCoins: 10,
        milestoneStreakDays: 10,
        milestoneCoins: 20,
        schedule: [
          { streakDay: 1, coins: 10 },
          { streakDay: 2, coins: 10 },
          { streakDay: 3, coins: 10 },
          { streakDay: 4, coins: 10 },
          { streakDay: 5, coins: 10 },
          { streakDay: 6, coins: 10 },
          { streakDay: 7, coins: 10 },
        ],
      },
    });
    vi.spyOn(luckySpinService, 'getConfig').mockResolvedValue(MOCK_LUCKY_SPIN_CONFIG);

    const { container } = await render(
      <Provider store={buildStore()}>
        <HomeDailyQuests />
      </Provider>,
    );

    await expect.element(page.getByText('Chuỗi 2/7 ngày')).toBeVisible();
    await expect.element(page.getByText('Giữ chuỗi 7 ngày nhận rương quà 20 xu')).toBeVisible();

    const dots = [...container.querySelectorAll('[aria-label="Chuỗi 2/7 ngày"] > span')];
    expect(dots).toHaveLength(7);
    expect(dots.filter((dot) => dot.className.includes('bg-gm-primary'))).toHaveLength(2);
  });
});
