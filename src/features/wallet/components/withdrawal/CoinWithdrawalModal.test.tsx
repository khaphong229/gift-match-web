import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { ToastViewport } from '@/components/ui';
import { withdrawalService } from '@/features/wallet/services/withdrawalService';
import type { ConversionRateResponseDto } from '@/features/wallet/types/withdrawal.types';
import { makeStore } from '@/stores/store';
import { CoinWithdrawalModal } from './CoinWithdrawalModal';

const SAMPLE_RATE: ConversionRateResponseDto = {
  userId: 42,
  version: 1,
  rateVersion: 1,
  effectiveAt: '2026-01-01T00:00:00.000Z',
  expiresAt: null,
  enabled: false,
  coinUnit: 1,
  vndUnit: 1000,
  roundingMode: 'FLOOR',
  minCoinAmount: 50,
  maxCoinAmount: 10_000,
  feeType: 'FLAT',
  flatFeeVnd: 0,
  feeBps: 0,
  minNetVnd: 10_000,
  quoteTtlSeconds: 300,
  withdrawablePolicyEnabled: false,
  allowedWithdrawableSources: [],
  nonCashoutPromoSources: ['DAILY_CHECKIN_REWARD'],
  availableCoin: 10,
  lockedCoin: 0,
  totalCoin: 10,
  withdrawableCoinBalance: 0,
  withdrawalEligible: false,
  withdrawalBlockedReason: 'WITHDRAWABLE_POLICY_NOT_ENABLED',
  rule: {
    version: 1,
    coinUnit: 1,
    vndUnit: 1000,
    roundingMode: 'FLOOR',
    minCoinAmount: 50,
    maxCoinAmount: 10_000,
    feeType: 'FLAT',
    flatFeeVnd: 0,
    feeBps: 0,
    minNetVnd: 10_000,
    quoteTtlSeconds: 300,
    effectiveAt: '2026-01-01T00:00:00.000Z',
    expiresAt: null,
  },
};

const setupEmptyWithdrawalMocks = () => {
  vi.spyOn(withdrawalService, 'getConversionRate').mockResolvedValue(SAMPLE_RATE);
  vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValue({
    userId: 42,
    activeCount: 0,
    maxAllowedActiveAccounts: 3,
    items: [],
  });
  vi.spyOn(withdrawalService, 'getSupportedBanks').mockResolvedValue([]);
  vi.spyOn(withdrawalService, 'getWithdrawals').mockResolvedValue({
    items: [],
    meta: {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
  });
};

const renderWithdrawalModal = async () => {
  const store = makeStore();
  await render(
    <Provider store={store}>
      <ToastViewport />
      <CoinWithdrawalModal isOpen availableCoin={10} onClose={vi.fn<() => void>()} />
    </Provider>,
  );
};

describe(CoinWithdrawalModal, () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders underline tabs and two-column conversion calculator without duplicate header balance', async () => {
    setupEmptyWithdrawalMocks();
    await renderWithdrawalModal();

    await expect
      .element(page.getByRole('tablist', { name: 'Các mục rút thưởng Ví Gift Coin' }))
      .toBeVisible();
    await expect
      .element(page.getByRole('tab', { name: 'Quy đổi & rút tiền', selected: true }))
      .toBeVisible();
    await expect.element(page.getByText('Tỷ giá: 1 xu = 1.000đ')).toBeVisible();
    await expect.element(page.getByText('Được phép rút', { exact: true })).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Tính tiền thực nhận' })).toBeDisabled();
  });

  it('switches across bank and history tabs with single add-bank cta and clean empty history state', async () => {
    setupEmptyWithdrawalMocks();
    await renderWithdrawalModal();

    await page.getByRole('tab', { name: 'Ngân hàng nhận tiền' }).click();
    await expect.element(page.getByText('Được phép rút', { exact: true })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Thêm ngân hàng' })).toBeVisible();

    await page.getByRole('tab', { name: 'Lịch sử rút tiền' }).click();
    await expect
      .element(page.getByRole('button', { name: 'Lọc trạng thái đơn rút' }))
      .toBeVisible();
    await expect.element(page.getByText('Chưa có yêu cầu rút tiền nào')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Quay lại Ví Gift Coin' }))
      .not.toBeInTheDocument();
  });
});
