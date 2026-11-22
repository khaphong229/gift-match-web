import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { AdminCreateLuckySpinWheelInput } from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import messages from '@/locales/vi.json';
import { AdminLuckySpinCreateWheelModal } from './AdminLuckySpinCreateWheelModal';

const renderCreateWheelModal = async () => {
  const onSubmit = vi.fn<(input: AdminCreateLuckySpinWheelInput) => void>();
  const screen = await render(
    <NextIntlClientProvider locale="vi" messages={messages}>
      <AdminLuckySpinCreateWheelModal
        isOpen
        baseWheel={null}
        activeVouchers={[]}
        isSubmitting={false}
        error={null}
        onClose={vi.fn<() => void>()}
        onSubmit={onSubmit}
      />
    </NextIntlClientProvider>,
  );
  return { screen, onSubmit };
};

describe('Create lucky spin wheel modal', () => {
  it('omits paid-spin and daily-free-spin inputs and explains subscription plan free-spin policy', async () => {
    const { screen } = await renderCreateWheelModal();
    const bodyText = screen.container.ownerDocument.body.textContent ?? '';

    await expect
      .element(page.getByText(messages.AdminBilling.spin_free_only_plan_note))
      .toBeVisible();
    expect(bodyText).not.toContain('Giá lượt quay trả xu');
    expect(bodyText).not.toContain('Giới hạn lượt trả xu/ngày');
    expect(bodyText).not.toContain('Cho phép mua thêm lượt bằng xu');
    expect(bodyText).not.toContain('Lượt quay miễn phí/ngày');
    expect(bodyText).not.toContain('AdminBilling.');
  });

  it('submits wheel payload with freeSpinEnabled and exposeWeightsPublicly only', async () => {
    const { onSubmit } = await renderCreateWheelModal();

    await page
      .getByLabelText(`${messages.AdminBilling.spin_field_wheel_name} *`)
      .fill('Vòng quay Giáng Sinh');
    await page
      .getByLabelText(`${messages.AdminBilling.spin_slot_field_name} #1`)
      .fill('Thưởng 10 xu');
    await page.getByLabelText(`${messages.AdminBilling.spin_wheels_field_pct} #1`).fill('100');
    await page
      .getByRole('button', { name: messages.AdminBilling.spin_wheels_create_submit })
      .click();

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Vòng quay Giáng Sinh',
      freeSpinEnabled: true,
      exposeWeightsPublicly: true,
      changeReason: undefined,
      slots: [
        {
          name: 'Thưởng 10 xu',
          rewardType: 'COIN',
          probabilityPct: 100,
          coinAmount: 10,
          extraSpins: 0,
          voucherId: null,
          sortOrder: 1,
          isActive: true,
        },
      ],
    });
  });
});
