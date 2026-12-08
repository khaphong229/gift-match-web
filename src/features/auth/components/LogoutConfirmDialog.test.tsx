import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import { LogoutConfirmDialog } from './LogoutConfirmDialog';

describe(LogoutConfirmDialog, () => {
  it('renders compact question heading, consequence copy, and focuses cancel button on open', async () => {
    await render(
      <LogoutConfirmDialog isOpen onConfirm={vi.fn<() => void>()} onCancel={vi.fn<() => void>()} />,
    );

    await expect
      .element(page.getByRole('heading', { level: 2, name: 'Đăng xuất khỏi tài khoản?' }))
      .toBeVisible();
    await expect.element(page.getByText(/Phiên đăng nhập hiện tại sẽ kết thúc/u)).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Huỷ' })).toHaveFocus();
    await expect.element(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
  });

  it('triggers onConfirm on logout click and onCancel on cancel button or Escape key', async () => {
    const onConfirm = vi.fn<() => void>();
    const onCancel = vi.fn<() => void>();

    await render(<LogoutConfirmDialog isOpen onConfirm={onConfirm} onCancel={onCancel} />);

    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    expect(onConfirm).toHaveBeenCalledOnce();

    await page.getByRole('button', { name: 'Huỷ' }).click();
    expect(onCancel).toHaveBeenCalledOnce();

    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
