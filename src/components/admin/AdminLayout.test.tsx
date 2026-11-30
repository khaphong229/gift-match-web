import { NextIntlClientProvider } from 'next-intl';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import messages from '@/locales/vi.json';
import { makeStore } from '@/stores/store';
import { AdminHeader } from './AdminHeader';
import { AdminLayout } from './AdminLayout';
import { AdminSidebar } from './AdminSidebar';

vi.mock(import('next/navigation'), () => ({
  usePathname: () => '/admin',
  useRouter: () => ({
    back: () => {},
    bfcacheId: 'test',
    forward: () => {},
    prefetch: () => {},
    push: () => {},
    refresh: () => {},
    replace: () => {},
  }),
}));

describe('Admin layout components', () => {
  describe('Sidebar element', () => {
    it('renders brand identity and main navigation links including payments and campaigns', async () => {
      await render(
        <NextIntlClientProvider locale="vi" messages={messages}>
          <AdminSidebar />
        </NextIntlClientProvider>,
      );

      await expect.element(page.getByText('Bảng điều khiển').first()).toBeVisible();
      await expect.element(page.getByText('Quản lý sản phẩm & Quà').first()).toBeVisible();
      await expect.element(page.getByText('Quản lý người dùng').first()).toBeVisible();
      await expect.element(page.getByText('Thanh toán & Gói cước').first()).toBeVisible();
      await expect.element(page.getByText('Chiến dịch & Gift Coin').first()).toBeVisible();
      await expect.element(page.getByText('Về trang người dùng').first()).toBeVisible();
    });
  });

  describe('Header element', () => {
    it('renders portal title, quick search input and user initials', async () => {
      await render(
        <Provider store={makeStore()}>
          <AdminHeader title="Bảng điều khiển kiểm thử" subtitle="Mô tả kiểm thử" />
        </Provider>,
      );

      await expect.element(page.getByText('Bảng điều khiển kiểm thử')).toBeVisible();
      await expect.element(page.getByText('Mô tả kiểm thử')).toBeVisible();
      await expect.element(page.getByText('Admin Master')).toBeVisible();
    });
  });

  describe('Layout container', () => {
    it('wraps children inside sidebar and header layout', async () => {
      await render(
        <Provider store={makeStore()}>
          <NextIntlClientProvider locale="vi" messages={messages}>
            <AdminLayout title="Tiêu đề mẫu" skipAuthCheck>
              <div>Nội dung trang quản trị</div>
            </AdminLayout>
          </NextIntlClientProvider>
        </Provider>,
      );

      await expect.element(page.getByText('Nội dung trang quản trị')).toBeVisible();
      await expect.element(page.getByText('Tiêu đề mẫu')).toBeVisible();
    });
  });
});
