import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import messages from '@/locales/vi.json';
import { TOAST_VIEWPORT_ID, Toast, ToastViewport } from './Toast';

describe('Toast & ToastViewport', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('portals and stacks multiple open toasts inside ToastViewport', async () => {
    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ToastViewport />
        <Toast
          isOpen
          variant="success"
          title="Hoàn tất thao tác xóa"
          message="Voucher đã được lưu trữ an toàn."
          autoHideMs={null}
        />
        <Toast
          isOpen
          variant="warning"
          title="Xung đột phiên bản"
          message="Dữ liệu mới nhất đã được tải lại."
          autoHideMs={null}
        />
      </NextIntlClientProvider>,
    );

    const viewport = document.querySelector(`#${TOAST_VIEWPORT_ID}`);
    expect(viewport).not.toBeNull();
    expect(viewport?.querySelectorAll('output').length).toBe(2);
    await expect.element(page.getByText('Hoàn tất thao tác xóa')).toBeInTheDocument();
    await expect.element(page.getByText('Xung đột phiên bản')).toBeInTheDocument();
  });

  it('auto-dismisses after autoHideMs and triggers onClose', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn<() => void>();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ToastViewport />
        <Toast
          isOpen
          variant="success"
          title="Đã lưu"
          message="Cập nhật thành công."
          autoHideMs={2500}
          onClose={onClose}
        />
      </NextIntlClientProvider>,
    );

    vi.advanceTimersByTime(2499);
    expect(onClose).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('forwards action button and close button clicks', async () => {
    const onActionClick = vi.fn<() => void>();
    const onClose = vi.fn<() => void>();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ToastViewport />
        <Toast
          isOpen
          variant="error"
          title="Lỗi tải dữ liệu"
          message="Không thể kết nối máy chủ."
          actionLabel="Thử lại"
          autoHideMs={null}
          onActionClick={onActionClick}
          onClose={onClose}
        />
      </NextIntlClientProvider>,
    );

    await page.getByRole('button', { name: 'Thử lại' }).click();
    expect(onActionClick).toHaveBeenCalledOnce();

    await page.getByRole('button', { name: messages.CommonUI.cancel }).click();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('stays open when autoHideMs is null', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn<() => void>();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <ToastViewport />
        <Toast
          isOpen
          variant="error"
          title="Không có quyền truy cập"
          message="Cần quyền Admin."
          autoHideMs={null}
          onClose={onClose}
        />
      </NextIntlClientProvider>,
    );

    vi.advanceTimersByTime(15_000);
    expect(onClose).not.toHaveBeenCalled();
    await expect.element(page.getByText('Không có quyền truy cập')).toBeInTheDocument();
  });
});
