import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { ToastViewport } from '@/components/ui';
import { authApi } from '@/features/auth/services/authApi';
import { ApiError } from '@/libs/AxiosClient';
import { ForgotPasswordCard } from './ForgotPasswordCard';

describe('ForgotPasswordCard component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders heading, email field and submit button', async () => {
    await render(<ForgotPasswordCard />);

    await expect.element(page.getByText('Quên mật khẩu').first()).toBeVisible();
    await expect.element(page.getByPlaceholder('Nhập email của bạn')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Gửi liên kết khôi phục' }))
      .toBeVisible();
  });

  it('shows validation error when email is empty', async () => {
    await render(<ForgotPasswordCard />);

    const submitBtn = page.getByRole('button', { name: 'Gửi liên kết khôi phục' });
    await submitBtn.click();

    await expect.element(page.getByText('Vui lòng nhập email')).toBeVisible();
  });

  it('shows validation error when email format is invalid', async () => {
    await render(<ForgotPasswordCard />);

    const input = page.getByPlaceholder('Nhập email của bạn');
    const submitBtn = page.getByRole('button', { name: 'Gửi liên kết khôi phục' });

    await input.fill('not-an-email');
    await submitBtn.click();

    await expect.element(page.getByText('Email không đúng định dạng')).toBeVisible();
  });

  it('submits successfully and shows a success toast', async () => {
    const forgotSpy = vi.spyOn(authApi, 'forgotPassword').mockResolvedValueOnce();

    await render(
      <>
        <ForgotPasswordCard />
        <ToastViewport />
      </>,
    );

    const input = page.getByPlaceholder('Nhập email của bạn');
    const submitBtn = page.getByRole('button', { name: 'Gửi liên kết khôi phục' });

    await input.fill('user@example.com');
    await submitBtn.click();

    expect(forgotSpy).toHaveBeenCalledWith({
      email: 'user@example.com',
    });

    await expect
      .element(
        page
          .getByText(
            'Yêu cầu đặt lại mật khẩu đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư.',
          )
          .first(),
      )
      .toBeVisible();
    await expect.element(page.getByRole('button', { name: /Gửi lại sau \d+s/u })).toBeDisabled();
  });

  it('displays server error message when API fails', async () => {
    vi.spyOn(authApi, 'forgotPassword').mockRejectedValueOnce(
      new ApiError('Not Found', {
        status: 404,
        details: {
          message: 'Không tìm thấy tài khoản với email này',
        },
      }),
    );

    await render(<ForgotPasswordCard />);

    const input = page.getByPlaceholder('Nhập email của bạn');
    const submitBtn = page.getByRole('button', { name: 'Gửi liên kết khôi phục' });

    await input.fill('nonexistent@example.com');
    await submitBtn.click();

    await expect.element(page.getByText('Không tìm thấy tài khoản với email này')).toBeVisible();
  });
});
