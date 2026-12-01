import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { AdminLuckySpinWheelDto } from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import messages from '@/locales/vi.json';
import { AdminLuckySpinDeleteWheelModal } from './AdminLuckySpinModals';
import { AdminLuckySpinWheelsPanel } from './AdminLuckySpinWheelsPanel';

const makeWheel = (
  configVersion: number,
  name: string,
  status: 'PUBLISHED' | 'DRAFT',
): AdminLuckySpinWheelDto => ({
  id: configVersion,
  configVersion,
  name,
  status,
  dailyFreeSpins: 1,
  freeSpinEnabled: true,
  paidSpinEnabled: false,
  paidSpinCostCoin: 20,
  dailyPaidSpinLimit: 0,
  exposeWeightsPublicly: false,
  effectiveAt: null,
  publishedAt: null,
  changeReason: null,
  totalActiveWeight: 100,
  totalNormalizedPct: 100,
  slots: [],
  createdAt: null,
  updatedAt: null,
});

describe('Lucky spin wheel deletion UI', () => {
  it('renders delete buttons for both published and draft wheels in the wheel list', async () => {
    const publishedWheel = makeWheel(1, 'Vòng quay v1', 'PUBLISHED');
    const draftWheel = makeWheel(2, 'Vòng quay nháp v2', 'DRAFT');
    const onDelete = vi.fn<(wheel: AdminLuckySpinWheelDto) => void>();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <AdminLuckySpinWheelsPanel
          publishedWheel={publishedWheel}
          draftWheels={[draftWheel]}
          maxDraftWheels={4}
          selectedVersion={1}
          onSelect={vi.fn<(configVersion: number) => void>()}
          onDelete={onDelete}
        />
      </NextIntlClientProvider>,
    );

    await page.getByRole('button', { name: 'Xóa vòng quay Vòng quay v1' }).click();
    expect(onDelete).toHaveBeenCalledWith(publishedWheel);

    await page.getByRole('button', { name: 'Xóa vòng quay Vòng quay nháp v2' }).click();
    expect(onDelete).toHaveBeenCalledWith(draftWheel);
  });

  it('shows published warning inside delete confirmation modal when deleting a published wheel', async () => {
    const onConfirm = vi.fn<() => void>();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <AdminLuckySpinDeleteWheelModal
          isOpen
          wheelName="Vòng quay v1"
          configVersion={1}
          slotCount={4}
          isPublished
          isDeleting={false}
          error={null}
          onClose={vi.fn<() => void>()}
          onConfirm={onConfirm}
        />
      </NextIntlClientProvider>,
    );

    await expect
      .element(page.getByText(messages.AdminBilling.spin_wheels_delete_published_warning))
      .toBeVisible();
    await page
      .getByRole('button', { name: messages.AdminBilling.spin_wheels_delete_confirm })
      .click();
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
