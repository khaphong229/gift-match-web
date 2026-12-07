import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { adminBillingService } from '@/features/admin-billing/services/adminBillingService';
import { adminBillingReducer } from '@/features/admin-billing/slices/adminBillingSlice';
import { AdminBanksView } from './AdminBanksView';

const buildStore = () =>
  configureStore({
    reducer: {
      adminBilling: adminBillingReducer,
    },
  });

describe('Billing table UI modernization', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders only the main page title and icon-only table action buttons with tooltips', async () => {
    vi.spyOn(adminBillingService, 'getBanks').mockResolvedValue([
      {
        id: 1,
        bankBin: '970436',
        bankCode: 'VCB',
        bankName: 'Vietcombank',
        shortName: 'VCB',
        logoUrl: null,
        enabled: true,
        supportsWithdrawal: true,
        provider: 'VIETQR',
        source: 'MANUAL_ADMIN_ENTRY',
        displayOrder: 1,
        note: null,
        version: 2,
        updatedAt: '2026-11-28T02:00:00.000Z',
        deletedAt: null,
      },
    ]);

    const store = buildStore();
    const screen = await render(
      <Provider store={store}>
        <AdminBanksView />
      </Provider>,
    );

    const heading = page.getByRole('heading', {
      level: 1,
      name: 'Quản lý ngân hàng hỗ trợ',
    });
    await expect.element(heading).toBeVisible();

    const headerRow = screen.container.querySelector('h1')?.parentElement;
    expect(headerRow?.querySelector('p')).toBeNull();

    // Outside-table header buttons remain text buttons
    await expect
      .element(page.getByRole('button', { name: 'Thêm ngân hàng' }))
      .toHaveTextContent('Thêm ngân hàng');

    // Table action buttons are icon-only with aria-label and hover tooltip
    const toggleBtn = page.getByRole('button', { name: 'Tắt' });
    const editBtn = page.getByRole('button', { name: 'Chỉnh sửa' });
    const deleteBtn = page.getByRole('button', { name: 'Xóa' });

    await expect.element(toggleBtn).toBeVisible();
    await expect.element(toggleBtn).toHaveTextContent('');
    await expect.element(editBtn).toHaveTextContent('');
    await expect.element(deleteBtn).toHaveTextContent('');

    await editBtn.hover();
    await expect.element(page.getByRole('tooltip')).toHaveTextContent('Chỉnh sửa');

    // Shell uses full remaining content width without max-w cap, and table sits inside an overflow-x-auto wrapper
    const shellRoot = screen.container.firstElementChild;
    expect(shellRoot?.className).toContain('w-full');
    expect(shellRoot?.className).not.toContain('max-w-');

    const tableWrapper = screen.container.querySelector('table')?.parentElement;
    expect(tableWrapper?.className).toContain('overflow-x-auto');
  });

  it('displays bank logo in table, uploads logo with preview in add modal, and sends logoUrl in bulk import', async () => {
    vi.spyOn(adminBillingService, 'getBanks').mockResolvedValue([
      {
        id: 1,
        bankBin: '970436',
        bankCode: 'VCB',
        bankName: 'Ngân hàng TMCP Ngoại thương Việt Nam',
        shortName: 'Vietcombank',
        logoUrl: 'https://api.vietqr.io/img/VCB.png',
        enabled: true,
        supportsWithdrawal: true,
        provider: 'VIETQR',
        source: 'MANUAL_ADMIN_ENTRY',
        displayOrder: 7,
        note: 'Ngân hàng ưu tiên',
        version: 2,
        updatedAt: '2026-11-28T02:00:00.000Z',
        deletedAt: null,
      },
    ]);

    const uploadLogoSpy = vi.spyOn(adminBillingService, 'uploadBankLogoFile').mockResolvedValue({
      logoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/bank-logos/mb.png',
      cloudinaryPublicId: 'giftmatch/reward-videos/bank-logos/mb',
      bytes: 128,
      format: 'png',
      storageDriver: 'CLOUDINARY',
    });

    const bulkUpsertSpy = vi.spyOn(adminBillingService, 'bulkUpsertBanks').mockResolvedValue({
      items: [],
      upsertedCount: 1,
    });

    const store = buildStore();
    await render(
      <Provider store={store}>
        <AdminBanksView />
      </Provider>,
    );

    // 1. Table displays bank.logoUrl image and all bank form fields (code, shortName, displayOrder, note)
    const tableLogo = page.getByRole('img', { name: 'Ngân hàng TMCP Ngoại thương Việt Nam' });
    await expect.element(tableLogo).toBeVisible();
    await expect.element(tableLogo).toHaveAttribute('src', 'https://api.vietqr.io/img/VCB.png');
    await expect.element(page.getByText('VCB', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Vietcombank', { exact: true })).toBeVisible();
    await expect.element(page.getByText('7', { exact: true })).toBeVisible();
    await expect.element(page.getByText('Ngân hàng ưu tiên', { exact: true })).toBeVisible();

    // 2. Single add modal uploads logo file and renders preview + fills logoUrl
    await page.getByRole('button', { name: 'Thêm ngân hàng' }).click();
    const logoFileInput = page.getByLabelText('Tải ảnh logo ngân hàng');
    const mockFile = new File([new Uint8Array([137, 80, 78, 71])], 'mb.png', {
      type: 'image/png',
    });
    await logoFileInput.upload(mockFile);

    expect(uploadLogoSpy).toHaveBeenCalledOnce();
    await expect
      .element(page.getByLabelText('Đường dẫn biểu trưng'))
      .toHaveValue('https://res.cloudinary.com/demo/image/upload/v1/bank-logos/mb.png');
    await expect
      .element(page.getByRole('img', { name: 'Xem trước logo ngân hàng' }))
      .toHaveAttribute('src', 'https://res.cloudinary.com/demo/image/upload/v1/bank-logos/mb.png');

    await page.getByRole('button', { name: 'Hủy' }).click();

    // 3. Bulk modal parses all single-form fields (including shortName, displayOrder, enabled, logoUrl, note) and submits them
    await page.getByRole('button', { name: 'Nhập hàng loạt' }).click();
    await page
      .getByLabelText('Dán dữ liệu CSV hoặc mảng JSON')
      .fill(
        '970422,MB,Ngân hàng TMCP Quân đội,MB Bank,5,true,true,https://api.vietqr.io/img/MB.png,Ghi chú MB',
      );
    await page.getByRole('button', { name: 'Tách dữ liệu' }).click();
    await expect.element(page.getByLabelText('Tên viết tắt')).toHaveValue('MB Bank');
    await expect.element(page.getByLabelText('Thứ tự hiển thị')).toHaveValue(5);
    await expect
      .element(page.getByLabelText('Đường dẫn biểu trưng'))
      .toHaveValue('https://api.vietqr.io/img/MB.png');
    await expect.element(page.getByLabelText('Ghi chú quản trị')).toHaveValue('Ghi chú MB');

    await page.getByRole('button', { name: 'Lưu 1 ngân hàng' }).click();
    expect(bulkUpsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        banks: [
          expect.objectContaining({
            bankBin: '970422',
            bankCode: 'MB',
            bankName: 'Ngân hàng TMCP Quân đội',
            shortName: 'MB Bank',
            displayOrder: 5,
            enabled: true,
            supportsWithdrawal: true,
            logoUrl: 'https://api.vietqr.io/img/MB.png',
            note: 'Ghi chú MB',
          }),
        ],
      }),
    );
  });
});
