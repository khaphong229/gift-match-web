import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { AdminCreateLuckySpinWheelInput } from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { AdminLuckySpinCreateWheelModal } from './AdminLuckySpinCreateWheelModal';

const renderCreateWheelModal = async () => {
  const onSubmit = vi.fn<(input: AdminCreateLuckySpinWheelInput) => void>();
  const screen = await render(
    <AdminLuckySpinCreateWheelModal
      isOpen
      baseWheel={null}
      activeVouchers={[]}
      isSubmitting={false}
      error={null}
      onClose={vi.fn<() => void>()}
      onSubmit={onSubmit}
    />,
  );
  return { screen, onSubmit };
};

describe('Create lucky spin wheel modal', () => {
  it('omits paid-spin and daily-free-spin inputs and explains subscription plan free-spin policy', async () => {
    const { screen } = await renderCreateWheelModal();
    const bodyText = screen.container.ownerDocument.body.textContent ?? '';

    await expect
      .element(
        page.getByText(
          'Chỉ cho phép quay bằng lượt miễn phí (không dùng xu để quay). Số lượt miễn phí/ngày đã được cấu hình tại Gói đăng ký (Free / Cao cấp).',
        ),
      )
      .toBeVisible();
    expect(bodyText).not.toContain('Giá lượt quay trả xu');
    expect(bodyText).not.toContain('Giới hạn lượt trả xu/ngày');
    expect(bodyText).not.toContain('Cho phép mua thêm lượt bằng xu');
    expect(bodyText).not.toContain('Lượt quay miễn phí/ngày');
    expect(bodyText).not.toContain('AdminBilling.');
  });

  it('submits wheel payload with freeSpinEnabled and exposeWeightsPublicly only', async () => {
    const { onSubmit } = await renderCreateWheelModal();

    await page.getByLabelText(`Tên chiến dịch vòng quay *`).fill('Vòng quay Giáng Sinh');
    await page.getByLabelText(`Tên ô phần thưởng #1`).fill('Thưởng 10 xu');
    await page.getByLabelText(`Tỉ lệ rơi (%) #1`).fill('100');
    await page.getByRole('button', { name: 'Tạo vòng quay' }).click();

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
