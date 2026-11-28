import { configureStore } from '@reduxjs/toolkit';
import { NextIntlClientProvider } from 'next-intl';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { adminBillingService } from '@/features/admin-billing/services/adminBillingService';
import { adminBillingReducer } from '@/features/admin-billing/slices/adminBillingSlice';
import messages from '@/locales/vi.json';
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
        <NextIntlClientProvider locale="vi" messages={messages}>
          <AdminBanksView />
        </NextIntlClientProvider>
      </Provider>,
    );

    const heading = page.getByRole('heading', {
      level: 1,
      name: messages.AdminBilling.banks_page_title,
    });
    await expect.element(heading).toBeVisible();

    const headerRow = screen.container.querySelector('h1')?.parentElement;
    expect(headerRow?.querySelector('p')).toBeNull();

    // Outside-table header buttons remain text buttons
    await expect
      .element(page.getByRole('button', { name: messages.AdminBilling.banks_add_single_btn }))
      .toHaveTextContent(messages.AdminBilling.banks_add_single_btn);

    // Table action buttons are icon-only with aria-label and hover tooltip
    const toggleBtn = page.getByRole('button', { name: messages.AdminBilling.common_turn_off });
    const editBtn = page.getByRole('button', { name: messages.AdminBilling.common_edit });
    const deleteBtn = page.getByRole('button', { name: messages.AdminBilling.common_delete });

    await expect.element(toggleBtn).toBeVisible();
    await expect.element(toggleBtn).toHaveTextContent('');
    await expect.element(editBtn).toHaveTextContent('');
    await expect.element(deleteBtn).toHaveTextContent('');

    await editBtn.hover();
    await expect
      .element(page.getByRole('tooltip'))
      .toHaveTextContent(messages.AdminBilling.common_edit);

    // Shell uses full remaining content width without max-w cap, and table sits inside an overflow-x-auto wrapper
    const shellRoot = screen.container.firstElementChild;
    expect(shellRoot?.className).toContain('w-full');
    expect(shellRoot?.className).not.toContain('max-w-');

    const tableWrapper = screen.container.querySelector('table')?.parentElement;
    expect(tableWrapper?.className).toContain('overflow-x-auto');
  });
});
