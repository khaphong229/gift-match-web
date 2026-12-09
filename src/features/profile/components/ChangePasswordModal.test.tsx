import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { toast } from '@/components/ui';
import { authApi } from '@/features/auth/services/authApi';
import { ApiError } from '@/libs/AxiosClient';
import { ChangePasswordModal } from './ChangePasswordModal';

const fillPasswordForm = async (values: {
  oldPassword: string;
  password: string;
  confirmPassword: string;
}) => {
  await page.getByLabelText('Mật khẩu hiện tại').fill(values.oldPassword);
  await page.getByLabelText('Mật khẩu mới', { exact: true }).fill(values.password);
  await page.getByLabelText('Xác nhận mật khẩu mới').fill(values.confirmPassword);
};

describe(ChangePasswordModal, () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('shows validation errors without calling the API when fields are empty', async () => {
    const changeSpy = vi.spyOn(authApi, 'changePassword');
    await render(<ChangePasswordModal isOpen onClose={vi.fn<() => void>()} />);

    await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();

    await expect.element(page.getByText('Vui lòng nhập mật khẩu hiện tại')).toBeVisible();
    expect(changeSpy).not.toHaveBeenCalled();
  });

  it('sends both passwords, shows a toast and closes on success', async () => {
    const changeSpy = vi.spyOn(authApi, 'changePassword').mockResolvedValueOnce();
    const toastSpy = vi.spyOn(toast, 'success');
    const onClose = vi.fn<() => void>();
    await render(<ChangePasswordModal isOpen onClose={onClose} />);

    await fillPasswordForm({
      oldPassword: 'oldSecret1',
      password: 'newSecret123',
      confirmPassword: 'newSecret123',
    });
    await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();

    await vi.waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });

    expect(changeSpy).toHaveBeenCalledWith({ oldPassword: 'oldSecret1', password: 'newSecret123' });
    expect(toastSpy).toHaveBeenCalledWith('Đã đổi mật khẩu', {
      message: 'Các thiết bị khác đã được đăng xuất.',
    });
  });

  it('marks the current password field when the backend rejects it', async () => {
    vi.spyOn(authApi, 'changePassword').mockRejectedValueOnce(
      new ApiError('incorrectOldPassword', {
        status: 422,
        details: { oldPassword: 'incorrectOldPassword' },
      }),
    );
    const onClose = vi.fn<() => void>();
    await render(<ChangePasswordModal isOpen onClose={onClose} />);

    await fillPasswordForm({
      oldPassword: 'wrongSecret1',
      password: 'newSecret123',
      confirmPassword: 'newSecret123',
    });
    await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();

    await expect.element(page.getByText('Mật khẩu hiện tại không đúng')).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
  });
});
