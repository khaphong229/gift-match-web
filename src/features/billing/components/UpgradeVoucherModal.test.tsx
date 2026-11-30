import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { SubscriptionPlanDto } from '@/features/billing/types';
import messages from '@/locales/vi.json';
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
  it('allows skipping voucher entry directly via the skip button', async () => {
    const onSkip = vi.fn<() => void>();
    const onContinue = vi.fn<(couponCode: string) => void>();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <UpgradeVoucherModal
          isOpen
          plan={mockYearlyPlan}
          isSubmitting={false}
          submittingAction={null}
          isVoucherLoading={false}
          voucherPreview={null}
          voucherErrorMessage={null}
          checkoutErrorCode={null}
          checkoutErrorMessage={null}
          onClose={vi.fn<() => void>()}
          onPreviewVoucher={vi
            .fn<(couponCode: string) => Promise<boolean>>()
            .mockResolvedValue(true)}
          onClearVoucher={vi.fn<() => void>()}
          onDismissCheckoutError={vi.fn<() => void>()}
          onSkip={onSkip}
          onContinue={onContinue}
          onGoManageSubscription={vi.fn<() => void>()}
        />
      </NextIntlClientProvider>,
    );

    await expect
      .element(page.getByRole('heading', { name: messages.Billing.voucher_modal_title }))
      .toBeVisible();
    await expect.element(page.getByText(mockYearlyPlan.name)).toBeVisible();

    const continueBtn = page.getByRole('button', {
      name: messages.Billing.voucher_modal_continue_btn,
    });
    await expect.element(continueBtn).toBeDisabled();

    await page.getByRole('button', { name: messages.Billing.voucher_modal_skip_btn }).click();

    expect(onSkip).toHaveBeenCalledOnce();
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('validates entered voucher code and continues to QR checkout', async () => {
    const onPreviewVoucher = vi
      .fn<(couponCode: string) => Promise<boolean>>()
      .mockResolvedValue(true);
    const onContinue = vi.fn<(couponCode: string) => void>();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <UpgradeVoucherModal
          isOpen
          plan={mockYearlyPlan}
          isSubmitting={false}
          submittingAction={null}
          isVoucherLoading={false}
          voucherPreview={null}
          voucherErrorMessage={null}
          checkoutErrorCode={null}
          checkoutErrorMessage={null}
          onClose={vi.fn<() => void>()}
          onPreviewVoucher={onPreviewVoucher}
          onClearVoucher={vi.fn<() => void>()}
          onDismissCheckoutError={vi.fn<() => void>()}
          onSkip={vi.fn<() => void>()}
          onContinue={onContinue}
          onGoManageSubscription={vi.fn<() => void>()}
        />
      </NextIntlClientProvider>,
    );

    const input = page.getByRole('textbox', { name: messages.Billing.coupon_label });
    await input.fill('  vip10  ');

    const continueBtn = page.getByRole('button', {
      name: messages.Billing.voucher_modal_continue_btn,
    });
    await expect.element(continueBtn).toBeEnabled();
    await continueBtn.click();

    expect(onPreviewVoucher).toHaveBeenCalledWith('VIP10');
    expect(onContinue).toHaveBeenCalledWith('VIP10');
  });
});
