import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { AdminConfirmDialog } from './AdminConfirmDialog';

describe(AdminConfirmDialog, () => {
  it('calls onConfirm and onCancel from the footer buttons', async () => {
    const onConfirm = vi.fn<() => void>();
    const onCancel = vi.fn<() => void>();
    await render(
      <AdminConfirmDialog
        isOpen
        title="Xoá voucher"
        description="Voucher sẽ bị xoá."
        confirmLabel="Xoá voucher"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    await expect.element(page.getByRole('heading', { name: 'Xoá voucher' })).toBeVisible();
    await page.getByRole('button', { name: 'Xoá voucher' }).click();
    expect(onConfirm).toHaveBeenCalledOnce();

    await page.getByRole('button', { name: 'Huỷ' }).click();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('ignores cancel while submitting', async () => {
    const onCancel = vi.fn<() => void>();
    await render(
      <AdminConfirmDialog
        isOpen
        isSubmitting
        title="Xoá voucher"
        confirmLabel="Xoá voucher"
        onConfirm={vi.fn<() => void>()}
        onCancel={onCancel}
      />,
    );

    await expect.element(page.getByRole('button', { name: 'Huỷ' })).toBeDisabled();
    await page.getByRole('button', { name: 'Đóng', exact: true }).first().click({ force: true });
    expect(onCancel).not.toHaveBeenCalled();
  });
});
