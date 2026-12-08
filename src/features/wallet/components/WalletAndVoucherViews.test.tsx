import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { ToastViewport } from '@/components/ui';
import { luckySpinService } from '@/features/wallet/services/luckySpinService';
import { referralVoucherService } from '@/features/wallet/services/referralVoucherService';
import { walletService } from '@/features/wallet/services/walletService';
import { withdrawalService } from '@/features/wallet/services/withdrawalService';
import type { LuckySpinConfigResponseDto } from '@/features/wallet/types/luckySpin.types';
import type {
  MyVouchersResponseDto,
  PublicVouchersResponseDto,
} from '@/features/wallet/types/referralVoucher.types';
import type {
  CheckinStatusResponseDto,
  WalletResponseDto,
} from '@/features/wallet/types/wallet.types';
import { makeStore } from '@/stores/store';
import { VoucherCenterView } from './referral-voucher/VoucherCenterView';
import { WalletHubView } from './WalletHubView';

const { mockRouterReplace, mockRouterPush } = vi.hoisted(() => ({
  mockRouterReplace: vi.fn<(url: string, options?: { scroll?: boolean }) => void>(),
  mockRouterPush: vi.fn<(url: string, options?: { scroll?: boolean }) => void>(),
}));

let mockSearchParams = new URLSearchParams();

vi.mock(import('next/navigation'), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useRouter: () => ({
      push: mockRouterPush,
      replace: mockRouterReplace,
      back: vi.fn<() => void>(),
      forward: vi.fn<() => void>(),
      refresh: vi.fn<() => void>(),
      prefetch: vi.fn<() => void>(),
      bfcacheId: '',
    }),
    useSearchParams: () => new actual.ReadonlyURLSearchParams(mockSearchParams),
  };
});

const MOCK_WALLET: WalletResponseDto = {
  userId: 42,
  coinBalance: 1500,
  availableCoin: 1500,
  lockedCoin: 0,
  totalCoin: 1500,
  currentStreak: 3,
  lastCheckinDate: '2026-12-08',
  todayCheckedIn: false,
  todaySpinsLeft: 2,
  deadLetterQueueCount: 0,
  ledgers: [
    {
      id: 101,
      userId: 42,
      amount: 20,
      balanceAfter: 1500,
      reasonCode: 'DAILY_CHECKIN_REWARD',
      refId: null,
      idempotencyKey: null,
      createdAt: '2026-12-08T02:15:00.000Z',
    },
    {
      id: 100,
      userId: 42,
      amount: -200,
      balanceAfter: 1480,
      reasonCode: 'VOUCHER_REDEEM_DEBIT',
      refId: null,
      idempotencyKey: null,
      createdAt: '2026-12-07T10:30:00.000Z',
    },
  ],
};

const MOCK_CHECKIN_STATUS: CheckinStatusResponseDto = {
  userId: 42,
  today: '2026-12-08',
  timezone: 'Asia/Ho_Chi_Minh',
  todayCheckedIn: false,
  lastCheckinDate: '2026-12-07',
  storedStreak: 3,
  currentStreak: 3,
  nextStreakDay: 4,
  streakBroken: false,
  todayRewardCoins: 15,
  month: '2026-12',
  checkedInDates: ['2026-12-05', '2026-12-06', '2026-12-07'],
  calendar: [],
  rewardPolicy: {
    version: 1,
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
};

const MOCK_LUCKY_SPIN_CONFIG: LuckySpinConfigResponseDto = {
  configVersion: 1,
  name: 'Vòng quay GiftMatch',
  status: 'ACTIVE',
  freeSpinEnabled: true,
  paidSpinEnabled: false,
  paidSpinCostCoin: 50,
  dailyPaidSpinLimit: 0,
  weightsExposed: false,
  slots: [
    { slotId: 1, name: '+10 Xu', rewardType: 'COIN', coinAmount: 10, extraSpins: 0 },
    { slotId: 2, name: '+20 Xu', rewardType: 'COIN', coinAmount: 20, extraSpins: 0 },
    { slotId: 3, name: 'Voucher 50K', rewardType: 'VOUCHER', coinAmount: 0, extraSpins: 0 },
    { slotId: 4, name: 'Chúc may mắn', rewardType: 'EMPTY', coinAmount: 0, extraSpins: 0 },
  ],
};

const MOCK_PUBLIC_VOUCHERS: PublicVouchersResponseDto = {
  items: [
    {
      id: 'v-1',
      voucherId: 'v-1',
      codePrefix: 'GM50',
      title: 'Giảm 50K đơn quà tặng',
      description: 'Áp dụng cho đơn từ 300K',
      sourceType: 'INTERNAL',
      partnerName: null,
      costCoin: 500,
      availableQuantity: 15,
      totalQuantity: 50,
      maxPerUser: 2,
      validFrom: null,
      validUntil: '2026-12-31T16:59:00.000Z',
      benefit: 'Giảm trực tiếp 50.000đ',
      conditions: null,
      status: 'ACTIVE',
      inStock: true,
      isRedeemable: true,
      remainingQuotaForMe: 2,
    },
    {
      id: 'v-2',
      voucherId: 'v-2',
      codePrefix: 'PARTNER',
      title: 'Voucher Highlands 200K',
      description: 'Đổi tại cửa hàng đối tác',
      sourceType: 'THIRD_PARTY',
      partnerName: 'Highlands',
      costCoin: 3000,
      availableQuantity: 5,
      totalQuantity: 20,
      maxPerUser: 1,
      validFrom: null,
      validUntil: '2026-12-25T16:59:00.000Z',
      benefit: 'Phiếu mua hàng 200.000đ',
      conditions: null,
      status: 'ACTIVE',
      inStock: true,
      isRedeemable: true,
      remainingQuotaForMe: 1,
    },
  ],
  meta: {
    page: 1,
    limit: 12,
    total: 2,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  },
};

const MOCK_MY_VOUCHERS: MyVouchersResponseDto = {
  userId: 42,
  items: [
    {
      id: 'uv-1',
      userVoucherId: 'uv-1',
      redemptionId: 'red-1',
      voucherId: 'v-1',
      voucherCodeId: 'vc-1',
      userId: 42,
      codePrefix: 'GM50',
      title: 'Voucher Freeship GiftMatch',
      description: null,
      sourceType: 'INTERNAL',
      partnerName: null,
      costCoinPaid: 200,
      debitLedgerId: 100,
      maskedCode: 'GM50-****-8899',
      code: null,
      codeRevealed: false,
      benefit: 'Miễn phí vận chuyển',
      conditions: null,
      validFrom: null,
      validUntil: '2026-12-31T16:59:00.000Z',
      status: 'ISSUED',
      channel: 'WALLET_EXCHANGE',
      issuedAt: '2026-12-07T10:30:00.000Z',
      redeemedAt: null,
      idempotentReplay: false,
    },
  ],
  meta: {
    page: 1,
    limit: 12,
    total: 2,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  },
  summary: {
    totalAll: 2,
    exchangedCount: 1,
    rewardWonCount: 1,
    usableCount: 2,
    usedCount: 0,
    expiredCount: 0,
  },
};

describe('WalletHubView and VoucherCenterView', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    mockRouterPush.mockReset();
    mockRouterReplace.mockReset();
    mockSearchParams = new URLSearchParams();
  });

  it('renders the 2-column wallet hub with balance, 7 streak day tiles, recent transactions, inline wheel, and 3 bonus quests', async () => {
    vi.spyOn(walletService, 'getWallet').mockResolvedValue(MOCK_WALLET);
    vi.spyOn(walletService, 'getCheckinStatus').mockResolvedValue(MOCK_CHECKIN_STATUS);
    vi.spyOn(withdrawalService, 'getConversionRate').mockResolvedValue({
      userId: 42,
      version: 1,
      rateVersion: 1,
      effectiveAt: '2026-01-01T00:00:00.000Z',
      expiresAt: null,
      enabled: true,
      coinUnit: 1,
      vndUnit: 100,
      roundingMode: 'FLOOR',
      minCoinAmount: 500,
      maxCoinAmount: 50_000,
      feeType: 'FLAT',
      flatFeeVnd: 0,
      feeBps: 0,
      minNetVnd: 10_000,
      quoteTtlSeconds: 300,
      withdrawablePolicyEnabled: true,
      allowedWithdrawableSources: ['CHECKIN'],
      nonCashoutPromoSources: [],
      availableCoin: 1500,
      lockedCoin: 0,
      totalCoin: 1500,
      withdrawableCoinBalance: 1500,
      withdrawalEligible: true,
      withdrawalBlockedReason: null,
      rule: {
        version: 1,
        coinUnit: 1,
        vndUnit: 100,
        roundingMode: 'FLOOR',
        minCoinAmount: 500,
        maxCoinAmount: 50_000,
        feeType: 'FLAT',
        flatFeeVnd: 0,
        feeBps: 0,
        minNetVnd: 10_000,
        quoteTtlSeconds: 300,
        effectiveAt: '2026-01-01T00:00:00.000Z',
        expiresAt: null,
      },
    });
    vi.spyOn(luckySpinService, 'getConfig').mockResolvedValue(MOCK_LUCKY_SPIN_CONFIG);
    vi.spyOn(referralVoucherService, 'getMyVouchers').mockResolvedValue(MOCK_MY_VOUCHERS);

    const store = makeStore();

    await render(
      <Provider store={store}>
        <ToastViewport />
        <WalletHubView />
      </Provider>,
    );

    await expect
      .element(page.getByRole('heading', { name: 'Ví xu & Vòng quay may mắn' }))
      .toBeVisible();
    await expect.element(page.getByText('1.500 xu')).toBeVisible();
    await expect.element(page.getByText('≈ 150.000 VND')).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'Đổi voucher →' })).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'Kho voucher (2)' })).toBeVisible();

    await expect
      .element(page.getByRole('heading', { name: 'Chuỗi điểm danh tuần này (3/7 ngày)' }))
      .toBeVisible();
    await expect.element(page.getByText('Ngày 1', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Ngày 7', { exact: true })).toBeVisible();

    await expect
      .element(page.getByRole('heading', { name: 'Lịch sử giao dịch gần đây' }))
      .toBeVisible();
    await expect.element(page.getByText('Thưởng điểm danh hằng ngày')).toBeVisible();
    await expect.element(page.getByText('Đổi voucher ưu đãi')).toBeVisible();
    await expect.element(page.getByText('DAILY_CHECKIN_REWARD')).not.toBeInTheDocument();

    await expect
      .element(page.getByRole('heading', { name: 'Vòng quay may mắn', exact: true }))
      .toBeVisible();
    await expect.element(page.getByText('Còn 2 lượt quay miễn phí')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Quay ngay (Miễn phí)' })).toBeVisible();

    await expect
      .element(page.getByRole('heading', { name: 'Nhiệm vụ nhận thêm xu' }))
      .toBeVisible();
    await expect.element(page.getByText('Lướt quà nhận xu')).toBeVisible();
    await expect.element(page.getByText('Xem video nhận xu')).toBeVisible();
    await expect.element(page.getByText('Mời bạn bè nhận xu')).toBeVisible();
  });

  it('switches between the catalog and personal vault tabs and reveals an owned voucher code', async () => {
    vi.spyOn(walletService, 'getWallet').mockResolvedValue(MOCK_WALLET);
    vi.spyOn(referralVoucherService, 'getPublicVouchers').mockResolvedValue(MOCK_PUBLIC_VOUCHERS);
    vi.spyOn(referralVoucherService, 'getMyVouchers').mockResolvedValue(MOCK_MY_VOUCHERS);
    const revealSpy = vi.spyOn(referralVoucherService, 'revealOwnedVoucherCode').mockResolvedValue({
      voucherId: 'v-1',
      userVoucherId: 'uv-1',
      code: 'GM50-REAL-8899',
      maskedCode: 'GM50-****-8899',
      codeRevealed: true,
    });

    const store = makeStore();

    await render(
      <Provider store={store}>
        <ToastViewport />
        <VoucherCenterView />
      </Provider>,
    );

    await expect.element(page.getByRole('heading', { name: 'Đổi Voucher bằng Xu' })).toBeVisible();
    await expect.element(page.getByText('Số dư: 1.500 xu')).toBeVisible();
    await expect.element(page.getByText('Giảm 50K đơn quà tặng')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Đổi ngay (500 xu)' })).toBeEnabled();
    await expect.element(page.getByRole('button', { name: 'Thiếu xu' })).toBeDisabled();

    await page.getByRole('button', { name: 'Kho của tôi (2)' }).click();

    expect(mockRouterReplace).toHaveBeenCalledWith('/doi-voucher?tab=vault', { scroll: false });
    await expect.element(page.getByText('Voucher Freeship GiftMatch')).toBeVisible();
    await expect.element(page.getByText('GM50-****-8899')).toBeVisible();

    await page.getByRole('button', { name: 'Hiện mã & sao chép' }).click();

    await expect.element(page.getByText('GM50-REAL-8899')).toBeVisible();
    expect(revealSpy).toHaveBeenCalledWith({
      voucherId: 'v-1',
      userVoucherId: 'uv-1',
    });
  });
});
