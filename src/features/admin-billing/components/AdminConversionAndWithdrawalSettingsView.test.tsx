import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { adminBillingService } from '@/features/admin-billing/services/adminBillingService';
import { adminBillingReducer } from '@/features/admin-billing/slices/adminBillingSlice';
import { AdminConversionAndWithdrawalSettingsView } from './AdminConversionAndWithdrawalSettingsView';

const buildStore = () =>
  configureStore({
    reducer: {
      adminBilling: adminBillingReducer,
    },
  });

describe('Unified AdminConversionAndWithdrawalSettingsView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a single deduplicated form and syncs both conversion rule and withdrawal settings on save', async () => {
    vi.spyOn(adminBillingService, 'getCoinConversionRules').mockResolvedValue({
      latestVersion: 9,
      activeRule: {
        version: 9,
        enabled: true,
        coinUnit: 1,
        vndUnit: 1,
        roundingMode: 'FLOOR',
        minCoinAmount: 50,
        maxCoinAmount: 10_000,
        feeType: 'FLAT',
        flatFeeVnd: 0,
        feeBps: 0,
        minNetVnd: 1000,
        quoteTtlSeconds: 300,
        withdrawablePolicyEnabled: true,
        allowPromoCashout: true,
        allowedWithdrawableSources: ['DAILY_CHECKIN'],
        effectiveAt: '2026-11-27T10:02:22.000Z',
        expiresAt: null,
        changeReason: null,
        createdAt: '2026-11-27T10:02:22.000Z',
      },
      history: [],
    });

    vi.spyOn(adminBillingService, 'getWithdrawalSettings').mockResolvedValue({
      latestVersion: 4,
      activeSettings: {
        version: 4,
        enabled: true,
        minCoinAmount: 50,
        maxCoinAmount: 100_000,
        dailyMaxCoin: 500_000,
        dailyMaxCount: 10,
        cooldownSeconds: 0,
        autoRejectEnabled: true,
        pendingAutoRejectAfterHours: 72,
        withdrawablePolicyEnabled: true,
        allowPromoCashout: true,
        allowedWithdrawableSources: ['DAILY_CHECKIN'],
        changeReason: null,
        updatedAt: '2026-11-27T10:06:13.000Z',
      },
      history: [],
    });

    const createRuleSpy = vi
      .spyOn(adminBillingService, 'createCoinConversionRule')
      .mockResolvedValue({
        version: 10,
        enabled: true,
        coinUnit: 1,
        vndUnit: 1,
        roundingMode: 'FLOOR',
        minCoinAmount: 50,
        maxCoinAmount: 150_000,
        feeType: 'FLAT',
        flatFeeVnd: 0,
        feeBps: 0,
        minNetVnd: 1000,
        quoteTtlSeconds: 300,
        withdrawablePolicyEnabled: true,
        allowPromoCashout: true,
        allowedWithdrawableSources: ['DAILY_CHECKIN'],
        effectiveAt: '2026-11-27T10:25:00.000Z',
        expiresAt: null,
        changeReason: 'Đồng bộ hạn mức mới',
        createdAt: '2026-11-27T10:25:00.000Z',
      });

    const updateSettingsSpy = vi
      .spyOn(adminBillingService, 'updateWithdrawalSettings')
      .mockResolvedValue({
        version: 5,
        enabled: true,
        minCoinAmount: 50,
        maxCoinAmount: 150_000,
        dailyMaxCoin: 500_000,
        dailyMaxCount: 10,
        cooldownSeconds: 0,
        autoRejectEnabled: true,
        pendingAutoRejectAfterHours: 72,
        withdrawablePolicyEnabled: true,
        allowPromoCashout: true,
        allowedWithdrawableSources: ['DAILY_CHECKIN'],
        changeReason: 'Đồng bộ hạn mức mới',
        updatedAt: '2026-11-27T10:25:01.000Z',
      });

    const store = buildStore();
    const screen = await render(
      <Provider store={store}>
        <AdminConversionAndWithdrawalSettingsView />
      </Provider>,
    );

    // Wait for newer withdrawal settings maxCoinAmount (100000) to populate the single unified input
    const maxCoinInput = page.getByLabelText(/Xu tối đa \/ lệnh/u);
    await expect.element(maxCoinInput).toHaveValue(100_000);

    // Ensure duplicate inputs do not exist (only 1 min/max coin input and 0 legacy conv-min/max inputs)
    expect([
      screen.container.querySelectorAll('#wds-min-coin').length,
      screen.container.querySelectorAll('#wds-max-coin').length,
      screen.container.querySelectorAll('#conv-min-coin').length,
      screen.container.querySelectorAll('#conv-max-coin').length,
    ]).toStrictEqual([1, 1, 0, 0]);

    await maxCoinInput.fill('150000');
    await page.getByLabelText('Lý do thay đổi (nhật ký kiểm toán)').fill('Đồng bộ hạn mức mới');
    await page.getByRole('button', { name: 'Lưu quy tắc quy đổi mới' }).click();

    await vi.waitFor(() => {
      expect(updateSettingsSpy).toHaveBeenCalledOnce();
    });

    expect(createRuleSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedVersion: 9,
        coinUnit: 1,
        vndUnit: 1,
        minCoinAmount: 50,
        maxCoinAmount: 150_000,
        withdrawablePolicyEnabled: true,
        allowPromoCashout: true,
        changeReason: 'Đồng bộ hạn mức mới',
      }),
    );
    expect(updateSettingsSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedVersion: 4,
        minCoinAmount: 50,
        maxCoinAmount: 150_000,
        dailyMaxCoin: 500_000,
        withdrawablePolicyEnabled: true,
        allowPromoCashout: true,
        changeReason: 'Đồng bộ hạn mức mới',
      }),
    );
  });

  it('defaults all withdrawal and conversion mode checkboxes to enabled when no active records exist', async () => {
    vi.spyOn(adminBillingService, 'getCoinConversionRules').mockResolvedValue({
      latestVersion: 0,
      activeRule: null,
      history: [],
    });
    vi.spyOn(adminBillingService, 'getWithdrawalSettings').mockResolvedValue({
      latestVersion: 0,
      activeSettings: null,
      history: [],
    });

    const store = buildStore();
    await render(
      <Provider store={store}>
        <AdminConversionAndWithdrawalSettingsView />
      </Provider>,
    );

    await expect.element(page.getByLabelText('Mở tính năng rút tiền từ xu')).toBeChecked();
    await expect.element(page.getByLabelText('Bật tự động từ chối đơn treo quá hạn')).toBeChecked();
    await expect.element(page.getByLabelText('Chỉ cho rút từ nguồn xu hợp lệ')).toBeChecked();
    await expect
      .element(
        page.getByLabelText(
          'Cho phép rút xu khuyến mãi (Điểm danh, Vòng quay, Xem video, Xem sản phẩm)',
        ),
      )
      .toBeChecked();
    await expect.element(page.getByLabelText('Thay thế quy tắc mở hiện hành')).toBeChecked();
  });
});
