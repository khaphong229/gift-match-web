import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { authApi } from '@/features/auth/services/authApi';
import { ApiError } from '@/libs/AxiosClient';
import messages from '@/locales/vi.json';
import { ForgotPasswordCard } from './ForgotPasswordCard';

describe('ForgotPasswordCard component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders heading, email field and submit button', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ForgotPasswordCard />
      </NextIntlClientProvider>,
    );

    await expect.element(page.getByText('GiGi xác nhận').first()).toBeVisible();
    await expect.element(page.getByText('Quên mật khẩu').first()).toBeVisible();
    await expect.element(page.getByPlaceholder('Nhập email của bạn')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Xác nhận' })).toBeVisible();
  });

  it('shows validation error when email is empty', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ForgotPasswordCard />
      </NextIntlClientProvider>,
    );

    const submitBtn = page.getByRole('button', { name: 'Xác nhận' });
    await submitBtn.click();

    await expect.element(page.getByText('Vui lòng nhập email')).toBeVisible();
  });

  it('shows validation error when email format is invalid', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ForgotPasswordCard />
      </NextIntlClientProvider>,
    );

    const input = page.getByPlaceholder('Nhập email của bạn');
    const submitBtn = page.getByRole('button', { name: 'Xác nhận' });

    await input.fill('not-an-email');
    await submitBtn.click();

    await expect.element(page.getByText('Email không đúng định dạng')).toBeVisible();
  });

  it('submits successfully and displays success message', async () => {
    const forgotSpy = vi.spyOn(authApi, 'forgotPassword').mockResolvedValueOnce();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ForgotPasswordCard />
      </NextIntlClientProvider>,
    );

    const input = page.getByPlaceholder('Nhập email của bạn');
    const submitBtn = page.getByRole('button', { name: 'Xác nhận' });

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

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ForgotPasswordCard />
      </NextIntlClientProvider>,
    );

    const input = page.getByPlaceholder('Nhập email của bạn');
    const submitBtn = page.getByRole('button', { name: 'Xác nhận' });

    await input.fill('nonexistent@example.com');
    await submitBtn.click();

    await expect.element(page.getByText('Không tìm thấy tài khoản với email này')).toBeVisible();
  });
});
