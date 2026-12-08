import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { makeStore } from '@/stores/store';
import { AdminHeader } from './AdminHeader';
import { AdminLayout } from './AdminLayout';
import { AdminPageHeader } from './AdminPageHeader';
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
    it('renders brand identity, navigation links, and admin profile footer card', async () => {
      const handleLogout = vi.fn<() => void>();
      await render(<AdminSidebar onLogout={handleLogout} />);

      await expect.element(page.getByText('Bảng điều khiển').first()).toBeVisible();
      await expect.element(page.getByText('Quản lý sản phẩm & Quà').first()).toBeVisible();
      await expect.element(page.getByText('Quản lý người dùng').first()).toBeVisible();
      await expect.element(page.getByText('Thanh toán & Gói cước').first()).toBeVisible();
      await expect.element(page.getByText('Chiến dịch & Gift Coin').first()).toBeVisible();
      await expect.element(page.getByText('Admin Master').first()).toBeVisible();
      await expect.element(page.getByText('Quản trị viên').first()).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Đăng xuất' }).first()).toBeVisible();
    });
  });

  describe('Header element', () => {
    it('renders Figma title, subtitle, AD avatar button, and opens popover on click', async () => {
      await render(
        <Provider store={makeStore()}>
          <AdminHeader title="Bảng điều khiển kiểm thử" subtitle="Mô tả kiểm thử" />
        </Provider>,
      );

      await expect.element(page.getByText('Bảng điều khiển kiểm thử')).toBeVisible();
      await expect.element(page.getByText('Mô tả kiểm thử')).toBeVisible();

      const avatarButton = page.getByRole('button', {
        name: 'Tài khoản quản trị (Admin Master)',
      });
      await expect.element(avatarButton).toBeVisible();
      await avatarButton.click();

      await expect.element(page.getByText('Admin Master')).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
    });
  });

  describe('Layout container', () => {
    it('renders AdminPageHeader inline without extra top AdminHeader bar', async () => {
      await render(
        <Provider store={makeStore()}>
          <AdminLayout skipAuthCheck>
            <AdminPageHeader
              title="Tiêu đề đồng bộ Figma"
              description="Mô tả đồng bộ"
              actions={<button type="button">Tạo mới</button>}
            />
            <div>Nội dung trang quản trị</div>
          </AdminLayout>
        </Provider>,
      );

      await expect.element(page.getByText('Nội dung trang quản trị')).toBeVisible();
      await expect
        .element(page.getByRole('heading', { name: 'Tiêu đề đồng bộ Figma' }))
        .toBeVisible();
      await expect.element(page.getByText('Mô tả đồng bộ')).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Tạo mới' })).toBeVisible();
      await expect.element(page.getByText('Admin Master').first()).toBeVisible();
      await expect
        .element(page.getByRole('button', { name: 'Tài khoản quản trị (Admin Master)' }))
        .not.toBeInTheDocument();
    });

    it('collapses desktop sidebar into an icon rail and expands it back', async () => {
      await render(
        <Provider store={makeStore()}>
          <AdminLayout skipAuthCheck>
            <div>Nội dung trang quản trị</div>
          </AdminLayout>
        </Provider>,
      );

      const collapseBtn = page.getByRole('button', { name: 'Thu gọn thanh điều hướng' }).first();
      await expect.element(collapseBtn).toBeVisible();
      await collapseBtn.click();

      const expandBtn = page.getByRole('button', { name: 'Mở rộng thanh điều hướng' });
      await expect.element(expandBtn).toBeVisible();
      await expect
        .element(page.getByRole('link', { name: 'Bảng điều khiển' }).first())
        .toBeVisible();

      await expect
        .element(page.getByRole('link', { name: 'Bảng điều khiển' }).first())
        .toBeVisible();

      await expandBtn.click();
      await expect.element(collapseBtn).toBeVisible();
    });
  });
});
