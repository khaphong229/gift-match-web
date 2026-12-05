import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { TOAST_VIEWPORT_ID, Toast, ToastViewport, toast } from './Toast';

describe('Toast & ToastViewport', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('portals and stacks multiple open toasts inside ToastViewport', async () => {
    await render(
      <>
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
      </>,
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
      <>
        <ToastViewport />
        <Toast
          isOpen
          variant="success"
          title="Đã lưu"
          message="Cập nhật thành công."
          autoHideMs={2500}
          onClose={onClose}
        />
      </>,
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
      <>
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
      </>,
    );

    await page.getByRole('button', { name: 'Thử lại' }).click();
    expect(onActionClick).toHaveBeenCalledOnce();

    await page.getByRole('button', { name: 'Đóng thông báo' }).click();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('stays open when autoHideMs is null', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn<() => void>();

    await render(
      <>
        <ToastViewport />
        <Toast
          isOpen
          variant="error"
          title="Không có quyền truy cập"
          message="Cần quyền Admin."
          autoHideMs={null}
          onClose={onClose}
        />
      </>,
    );

    vi.advanceTimersByTime(15_000);
    expect(onClose).not.toHaveBeenCalled();
    await expect.element(page.getByText('Không có quyền truy cập')).toBeInTheDocument();
  });

  describe('Imperative toast', () => {
    it('shows a toast and dismisses it via toast.dismiss', async () => {
      await render(<ToastViewport />);

      const id = toast.success('Đã gửi lời mời', { message: 'Người nhận sẽ nhận email.' });

      await expect.element(page.getByText('Đã gửi lời mời')).toBeInTheDocument();
      await expect.element(page.getByText('Người nhận sẽ nhận email.')).toBeInTheDocument();

      toast.dismiss(id);

      await expect.element(page.getByText('Đã gửi lời mời')).not.toBeInTheDocument();
    });

    it('keeps at most three toasts visible', async () => {
      await render(<ToastViewport />);

      toast.info('Thông báo 1', { autoHideMs: null });
      toast.info('Thông báo 2', { autoHideMs: null });
      toast.info('Thông báo 3', { autoHideMs: null });
      toast.info('Thông báo 4', { autoHideMs: null });

      await expect.element(page.getByText('Thông báo 4')).toBeInTheDocument();
      await expect.element(page.getByText('Thông báo 1')).not.toBeInTheDocument();
    });

    it('runs the action callback and closes the toast', async () => {
      const onActionClick = vi.fn<() => void>();
      await render(<ToastViewport />);

      toast.reward('Nhận 50 xu', { actionLabel: 'Xem ví', onActionClick, autoHideMs: null });
      await page.getByRole('button', { name: 'Xem ví' }).click();

      expect(onActionClick).toHaveBeenCalledOnce();
      await expect.element(page.getByText('Nhận 50 xu')).not.toBeInTheDocument();
    });
  });
});
