import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { AdminLuckySpinWheelDto } from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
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
      <AdminLuckySpinWheelsPanel
        publishedWheel={publishedWheel}
        draftWheels={[draftWheel]}
        maxDraftWheels={4}
        selectedVersion={1}
        onSelect={vi.fn<(configVersion: number) => void>()}
        onDelete={onDelete}
      />,
    );

    await page.getByRole('button', { name: 'Xóa vòng quay Vòng quay v1' }).click();
    expect(onDelete).toHaveBeenCalledWith(publishedWheel);

    await page.getByRole('button', { name: 'Xóa vòng quay Vòng quay nháp v2' }).click();
    expect(onDelete).toHaveBeenCalledWith(draftWheel);
  });

  it('shows published warning inside delete confirmation modal when deleting a published wheel', async () => {
    const onConfirm = vi.fn<() => void>();

    await render(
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
      />,
    );

    await expect
      .element(
        page.getByText(
          'Vòng quay này đang được xuất bản cho người dùng. Sau khi xóa, người dùng sẽ tạm thời chưa thể quay cho đến khi bạn xuất bản vòng quay khác.',
        ),
      )
      .toBeVisible();
    await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
