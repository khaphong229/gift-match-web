import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { authApi } from '@/features/auth/services/authApi';
import { ApiError } from '@/libs/AxiosClient';
import messages from '@/locales/vi.json';
import { PasswordChangeCard } from './PasswordChangeCard';

const { mockPush } = vi.hoisted(() => ({
  mockPush: vi.fn<(url: string) => void>(),
}));

vi.mock(import('next/navigation'), () => {
  class MockSearchParams extends URLSearchParams {
    override append(): void {
      void this.size;
    }

    override delete(): void {
      void this.size;
    }

    override set(): void {
      void this.size;
    }

    override sort(): void {
      void this.size;
    }
  }

  return {
    ReadonlyURLSearchParams: MockSearchParams,
    useRouter: () => ({
      bfcacheId: '',
      push: mockPush,
      replace: vi.fn<() => void>(),
      back: vi.fn<() => void>(),
      forward: vi.fn<() => void>(),
      refresh: vi.fn<() => void>(),
      prefetch: vi.fn<() => void>(),
    }),
    useSearchParams: () => new MockSearchParams(),
  };
});

describe('PasswordChangeCard component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays invalid link error when hash is missing', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <PasswordChangeCard defaultHash="" />
      </NextIntlClientProvider>,
    );

    await expect.element(page.getByText('Đường dẫn không hợp lệ')).toBeVisible();
  });

  it('displays expired link warning when expires timestamp is in the past', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <PasswordChangeCard defaultHash="valid-hash-xyz" defaultExpires="1000" currentTime={2000} />
      </NextIntlClientProvider>,
    );

    await expect
      .element(page.getByText('Liên kết này đã hết hạn, vui lòng yêu cầu gửi lại email khôi phục'))
      .toBeVisible();
  });

  it('renders password fields and submit button when link is valid', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <PasswordChangeCard
          defaultHash="valid-hash-xyz"
          defaultExpires="9999999999999"
          currentTime={1000}
        />
      </NextIntlClientProvider>,
    );

    await expect.element(page.getByText('Tạo mật khẩu mới').first()).toBeVisible();
    await expect.element(page.getByLabelText('Mật khẩu mới')).toBeVisible();
    await expect.element(page.getByLabelText('Xác nhận mật khẩu')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Đặt lại mật khẩu' })).toBeVisible();
  });

  it('shows validation warning when password has less than 6 characters', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <PasswordChangeCard defaultHash="valid-hash-xyz" />
      </NextIntlClientProvider>,
    );

    const passwordInput = page.getByLabelText('Mật khẩu mới');
    await passwordInput.fill('12345');

    await expect.element(page.getByText('Mật khẩu phải có tối thiểu 6 ký tự')).toBeVisible();
  });

  it('shows password mismatch indicator when confirmation does not match', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <PasswordChangeCard defaultHash="valid-hash-xyz" />
      </NextIntlClientProvider>,
    );

    const passwordInput = page.getByLabelText('Mật khẩu mới');
    const confirmInput = page.getByLabelText('Xác nhận mật khẩu');

    await passwordInput.fill('password123');
    await confirmInput.fill('different123');

    await expect.element(page.getByText('Mật khẩu xác nhận chưa khớp')).toBeVisible();
  });

  it('submits successfully and displays success message', async () => {
    const resetSpy = vi.spyOn(authApi, 'resetPassword').mockResolvedValueOnce();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <PasswordChangeCard defaultHash="valid-hash-xyz" />
      </NextIntlClientProvider>,
    );

    const passwordInput = page.getByLabelText('Mật khẩu mới');
    const confirmInput = page.getByLabelText('Xác nhận mật khẩu');
    const submitBtn = page.getByRole('button', { name: 'Đặt lại mật khẩu' });

    await passwordInput.fill('newSecret123');
    await confirmInput.fill('newSecret123');
    await submitBtn.click();

    expect(resetSpy).toHaveBeenCalledWith({
      password: 'newSecret123',
      hash: 'valid-hash-xyz',
    });

    await expect.element(page.getByText('Đặt lại mật khẩu thành công!').first()).toBeVisible();

    await vi.waitFor(
      () => {
        expect(mockPush).toHaveBeenCalledWith('/dang-nhap');
      },
      { timeout: 3000 },
    );
  });

  it('displays server error message when API returns 422 error', async () => {
    vi.spyOn(authApi, 'resetPassword').mockRejectedValueOnce(
      new ApiError('Validation Error', {
        status: 422,
        details: {
          errors: {
            hash: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn',
          },
        },
      }),
    );

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <PasswordChangeCard defaultHash="invalid-hash" />
      </NextIntlClientProvider>,
    );

    const passwordInput = page.getByLabelText('Mật khẩu mới');
    const confirmInput = page.getByLabelText('Xác nhận mật khẩu');
    const submitBtn = page.getByRole('button', { name: 'Đặt lại mật khẩu' });

    await passwordInput.fill('newSecret123');
    await confirmInput.fill('newSecret123');
    await submitBtn.click();

    await expect
      .element(page.getByText('Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn'))
      .toBeVisible();
  });
});
