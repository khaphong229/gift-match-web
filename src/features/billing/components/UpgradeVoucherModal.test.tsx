import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { SubscriptionPlanDto } from '@/features/billing/types';
import { UpgradeVoucherModal } from './UpgradeVoucherModal';

const mockYearlyPlan: SubscriptionPlanDto = {
  id: 3,
  code: 'PRO_YEARLY',
  tier: 'PRO',
  name: 'Gói GiftMatch VIP Pro (Năm)',
  description: 'Mở khóa 100 hồ sơ người nhận & tặng 1000 Coin',
  price: 999_000,
  currency: 'VND',
  billingCycleDays: 365,
  features: {
    maxRecipients: 100,
    dailyFreeSpins: 5,
    bonusCoins: 1000,
    adFree: true,
    aiDeepInsights: true,
    prioritySupport: true,
  },
};

describe(UpgradeVoucherModal, () => {
  it('allows continuing without entering a voucher code and hides the skip button', async () => {
    const onContinue = vi.fn<(couponCode?: string) => void>();
    const onPreviewVoucher = vi
      .fn<(couponCode: string) => Promise<boolean>>()
      .mockResolvedValue(true);

    await render(
      <UpgradeVoucherModal
        isOpen
        plan={mockYearlyPlan}
        isSubmitting={false}
        isVoucherLoading={false}
        voucherPreview={null}
        voucherErrorMessage={null}
        checkoutErrorCode={null}
        checkoutErrorMessage={null}
        onClose={vi.fn<() => void>()}
        onPreviewVoucher={onPreviewVoucher}
        onClearVoucher={vi.fn<() => void>()}
        onDismissCheckoutError={vi.fn<() => void>()}
        onContinue={onContinue}
        onGoManageSubscription={vi.fn<() => void>()}
      />,
    );

    await expect.element(page.getByRole('heading', { name: 'Nhập mã giảm giá' })).toBeVisible();
    await expect.element(page.getByText(mockYearlyPlan.name)).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Bỏ qua' })).not.toBeInTheDocument();

    const continueBtn = page.getByRole('button', {
      name: 'Tiếp tục',
    });
    await expect.element(continueBtn).toBeEnabled();

    await continueBtn.click();
    expect(onPreviewVoucher).not.toHaveBeenCalled();
    expect(onContinue).toHaveBeenCalledExactlyOnceWith();
  });

  it('validates entered voucher code and continues to QR checkout', async () => {
    const onPreviewVoucher = vi
      .fn<(couponCode: string) => Promise<boolean>>()
      .mockResolvedValue(true);
    const onContinue = vi.fn<(couponCode?: string) => void>();

    await render(
      <UpgradeVoucherModal
        isOpen
        plan={mockYearlyPlan}
        isSubmitting={false}
        isVoucherLoading={false}
        voucherPreview={null}
        voucherErrorMessage={null}
        checkoutErrorCode={null}
        checkoutErrorMessage={null}
        onClose={vi.fn<() => void>()}
        onPreviewVoucher={onPreviewVoucher}
        onClearVoucher={vi.fn<() => void>()}
        onDismissCheckoutError={vi.fn<() => void>()}
        onContinue={onContinue}
        onGoManageSubscription={vi.fn<() => void>()}
      />,
    );

    const input = page.getByRole('textbox', { name: 'Mã giảm giá' });
    await input.fill('  vip10  ');

    const continueBtn = page.getByRole('button', {
      name: 'Tiếp tục',
    });
    await expect.element(continueBtn).toBeEnabled();
    await continueBtn.click();

    expect(onPreviewVoucher).toHaveBeenCalledWith('VIP10');
    expect(onContinue).toHaveBeenCalledWith('VIP10');
  });
});
