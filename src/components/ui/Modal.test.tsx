import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import messages from '@/locales/vi.json';
import { Modal } from './Modal';

describe('Modal component', () => {
  describe('Visibility and scroll lock', () => {
    it('omits dialog markup when closed', async () => {
      await render(
        <NextIntlClientProvider locale="vi" messages={messages}>
          <Modal isOpen={false} onClose={vi.fn<() => void>()} title="Tiêu đề ẩn">
            <p>Nội dung ẩn</p>
          </Modal>
        </NextIntlClientProvider>,
      );

      expect(page.getByRole('dialog').elements()).toHaveLength(0);
    });

    it('renders dialog content, locks body scroll when open, and restores overflow on close', async () => {
      document.body.style.overflow = 'auto';
      const onClose = vi.fn<() => void>();

      const screen = await render(
        <NextIntlClientProvider locale="vi" messages={messages}>
          <Modal
            isOpen
            onClose={onClose}
            title="Vòng quay may mắn"
            subtitle="Thử vận may cùng GiGi"
            surface="navy"
            size="fullscreen"
            footer={<div>Chân trang vòng quay</div>}
          >
            <div>Nội dung vòng quay</div>
          </Modal>
        </NextIntlClientProvider>,
      );

      const dialog = page.getByRole('dialog');

      await expect.element(dialog).toBeVisible();
      await expect.element(dialog).toHaveAttribute('aria-modal', 'true');
      await expect.element(page.getByText('Vòng quay may mắn')).toBeVisible();
      await expect.element(page.getByText('Thử vận may cùng GiGi')).toBeVisible();
      await expect.element(page.getByText('Chân trang vòng quay')).toBeVisible();
      expect(document.body.style.overflow).toBe('hidden');

      await screen.rerender(
        <NextIntlClientProvider locale="vi" messages={messages}>
          <Modal isOpen={false} onClose={onClose} title="Vòng quay may mắn">
            <div>Nội dung vòng quay</div>
          </Modal>
        </NextIntlClientProvider>,
      );

      expect(document.body.style.overflow).toBe('auto');
    });
  });

  describe('Dismissal and multi-step navigation', () => {
    it('invokes onClose on Escape key press and close button click', async () => {
      const onClose = vi.fn<() => void>();

      await render(
        <NextIntlClientProvider locale="vi" messages={messages}>
          <Modal isOpen onClose={onClose} closeOnBackdrop={false} title="Xác nhận rút tiền">
            <p>Kiểm tra thông tin tài khoản nhận</p>
          </Modal>
        </NextIntlClientProvider>,
      );

      await userEvent.keyboard('{Escape}');

      expect(onClose).toHaveBeenCalledOnce();

      await page.getByRole('button', { name: 'Đóng' }).click();

      expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('invokes onClose when clicking backdrop overlay by default', async () => {
      const onClose = vi.fn<() => void>();

      await render(
        <NextIntlClientProvider locale="vi" messages={messages}>
          <Modal isOpen onClose={onClose} title="Đổi voucher">
            <p>Nội dung đổi thưởng</p>
          </Modal>
        </NextIntlClientProvider>,
      );

      await page.getByRole('button', { name: 'Đóng' }).first().click({ force: true });

      expect(onClose).toHaveBeenCalledOnce();
    });

    it('renders step back button beside title and triggers onBack without closing modal', async () => {
      const onClose = vi.fn<() => void>();
      const onBack = vi.fn<() => void>();

      await render(
        <NextIntlClientProvider locale="vi" messages={messages}>
          <Modal
            isOpen
            onClose={onClose}
            onBack={onBack}
            backLabel="Bước trước"
            title="Bước 2: Xác nhận OTP"
          >
            <p>Nhập mã xác nhận</p>
          </Modal>
        </NextIntlClientProvider>,
      );

      const backBtn = page.getByRole('button', { name: 'Bước trước' });
      await expect.element(backBtn).toBeVisible();
      await backBtn.click();

      expect(onBack).toHaveBeenCalledOnce();
      expect(onClose).not.toHaveBeenCalled();
    });
  });
});
