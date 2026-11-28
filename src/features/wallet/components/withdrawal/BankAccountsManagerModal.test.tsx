import { NextIntlClientProvider } from 'next-intl';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { withdrawalService } from '@/features/wallet/services/withdrawalService';
import type { BankAccountItemDto } from '@/features/wallet/types/withdrawal.types';
import messages from '@/locales/vi.json';
import { makeStore } from '@/stores/store';
import { BankAccountsManagerModal } from './BankAccountsManagerModal';

const sampleBankAccount: BankAccountItemDto = {
  id: 'ba-1',
  userId: 7,
  bankBin: '970422',
  bankBIN: '970422',
  bankName: 'MB Bank',
  accountName: 'NGUYEN VAN A',
  maskedAccount: '****1234',
  last4: '1234',
  accountLast4: '1234',
  isVerified: true,
  verificationStatus: 'VERIFIED',
  verifiedAt: '2026-11-18T10:00:00.000Z',
  status: 'ACTIVE',
  disabledAt: null,
  createdAt: '2026-11-18T10:00:00.000Z',
  updatedAt: '2026-11-18T10:00:00.000Z',
};

describe(BankAccountsManagerModal, () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads beneficiary bank accounts and supported banks when opened', async () => {
    const supportedSpy = vi.spyOn(withdrawalService, 'getSupportedBanks').mockResolvedValue([
      {
        bankBin: '970422',
        bankCode: 'MB',
        bankName: 'MB Bank',
        shortName: 'MB Bank',
        logoUrl: null,
      },
    ]);
    const listSpy = vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValue({
      userId: 7,
      activeCount: 1,
      maxAllowedActiveAccounts: 3,
      items: [sampleBankAccount],
    });

    const store = makeStore();
    await render(
      <Provider store={store}>
        <NextIntlClientProvider locale="vi" messages={messages}>
          <BankAccountsManagerModal isOpen onClose={vi.fn<() => void>()} />
        </NextIntlClientProvider>
      </Provider>,
    );

    await expect
      .element(page.getByRole('heading', { name: 'Quản lý tài khoản ngân hàng' }))
      .toBeInTheDocument();
    await expect.element(page.getByText('****1234')).toBeInTheDocument();
    expect(supportedSpy).toHaveBeenCalledOnce();
    expect(listSpy).toHaveBeenCalledWith({ includeDisabled: false });
  });

  it('switches to add-bank form and saves a new bank account via POST /wallet/bank-accounts', async () => {
    vi.spyOn(withdrawalService, 'getSupportedBanks').mockResolvedValue([
      {
        bankBin: '970436',
        bankCode: 'VCB',
        bankName: 'Vietcombank',
        shortName: 'Vietcombank',
        logoUrl: null,
      },
    ]);
    vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValue({
      userId: 7,
      activeCount: 0,
      maxAllowedActiveAccounts: 3,
      items: [],
    });
    const createSpy = vi.spyOn(withdrawalService, 'createBankAccount').mockResolvedValue({
      ...sampleBankAccount,
      id: 'ba-new',
      bankBin: '970436',
      bankBIN: '970436',
      bankName: 'Vietcombank',
      maskedAccount: '****8899',
    });

    const store = makeStore();
    await render(
      <Provider store={store}>
        <NextIntlClientProvider locale="vi" messages={messages}>
          <BankAccountsManagerModal isOpen onClose={vi.fn<() => void>()} />
        </NextIntlClientProvider>
      </Provider>,
    );

    await page.getByRole('button', { name: 'Thêm ngân hàng' }).first().click();
    await expect.element(page.getByText('Thêm tài khoản ngân hàng nhận tiền')).toBeInTheDocument();

    const lookupSpy = vi.spyOn(withdrawalService, 'lookupBankAccount').mockResolvedValue({
      found: true,
      bankBin: '970436',
      accountNumber: '001234568899',
      accountName: 'NGUYEN VAN A',
      provider: 'VIETQR',
      message: 'Đã tra cứu tên chủ tài khoản qua VietQR.',
    });

    await page.getByLabelText(/Số tài khoản nhận tiền/u).fill('001234568899');
    await page.getByRole('button', { name: /Tra cứu/u }).click();
    await expect.element(page.getByLabelText(/Tên chủ tài khoản/u)).toHaveValue('NGUYEN VAN A');
    expect(lookupSpy).toHaveBeenCalledWith({
      bankBin: '970436',
      accountNumber: '001234568899',
    });

    await page.getByRole('button', { name: 'Lưu tài khoản ngân hàng' }).click();

    await expect.element(page.getByText('Đã thêm tài khoản ngân hàng!')).toBeInTheDocument();
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        bankBin: '970436',
        accountNumber: '001234568899',
        accountName: 'NGUYEN VAN A',
      }),
    );
  });

  it('verifies an unverified bank account via POST /wallet/bank-accounts/:id/verify and updates badge to verified', async () => {
    const unverifiedAccount: BankAccountItemDto = {
      ...sampleBankAccount,
      id: 'ba-unverified',
      maskedAccount: '****7777',
      last4: '7777',
      accountLast4: '7777',
      isVerified: false,
      verificationStatus: 'UNVERIFIED',
      verifiedAt: null,
    };

    vi.spyOn(withdrawalService, 'getSupportedBanks').mockResolvedValue([]);
    vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValue({
      userId: 7,
      activeCount: 1,
      maxAllowedActiveAccounts: 5,
      items: [unverifiedAccount],
    });
    const verifySpy = vi.spyOn(withdrawalService, 'verifyBankAccount').mockResolvedValue({
      ...unverifiedAccount,
      isVerified: true,
      verificationStatus: 'VERIFIED',
      verifiedAt: '2026-11-19T10:00:00.000Z',
      verified: true,
      verificationProvider: 'VIETQR_NAPAS',
      verificationReasonCode: 'MATCHED',
      verificationMessage: 'Xác minh thành công!',
      checkedAt: '2026-11-19T10:00:00.000Z',
    });

    const store = makeStore();
    await render(
      <Provider store={store}>
        <NextIntlClientProvider locale="vi" messages={messages}>
          <BankAccountsManagerModal isOpen onClose={vi.fn<() => void>()} />
        </NextIntlClientProvider>
      </Provider>,
    );

    await expect.element(page.getByText('Chưa xác minh')).toBeInTheDocument();
    await page.getByRole('button', { name: 'Xác minh' }).click();

    await expect.element(page.getByText('Đã xác minh tài khoản ngân hàng!')).toBeInTheDocument();
    await expect.element(page.getByText('Đã xác minh', { exact: true })).toBeInTheDocument();
    expect(verifySpy).toHaveBeenCalledWith({ id: 'ba-unverified' });
  });

  it('permanently deletes a disabled bank account from the list and shows a confirmation toast', async () => {
    const disabledAccount: BankAccountItemDto = {
      ...sampleBankAccount,
      id: 'ba-disabled',
      maskedAccount: '****7777',
      last4: '7777',
      accountLast4: '7777',
      isVerified: false,
      verificationStatus: 'UNVERIFIED',
      verifiedAt: null,
      status: 'DISABLED',
      disabledAt: '2026-11-20T10:00:00.000Z',
    };

    vi.spyOn(withdrawalService, 'getSupportedBanks').mockResolvedValue([]);
    vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValue({
      userId: 7,
      activeCount: 0,
      maxAllowedActiveAccounts: 5,
      items: [disabledAccount],
    });
    const deleteSpy = vi.spyOn(withdrawalService, 'deleteBankAccount').mockResolvedValue({
      id: 'ba-disabled',
      status: 'DISABLED',
      disabledAt: '2026-11-20T10:00:00.000Z',
      deletionMode: 'HARD_DELETED',
      deleted: true,
    });

    const store = makeStore();
    await render(
      <Provider store={store}>
        <NextIntlClientProvider locale="vi" messages={messages}>
          <BankAccountsManagerModal isOpen onClose={vi.fn<() => void>()} />
        </NextIntlClientProvider>
      </Provider>,
    );

    await expect.element(page.getByText('****7777')).toBeInTheDocument();
    await page.getByRole('button', { name: 'Xóa vĩnh viễn' }).click();
    await page.getByRole('button', { name: 'Xóa vĩnh viễn' }).click();

    expect(deleteSpy).toHaveBeenCalledWith({ id: 'ba-disabled', permanent: true });
    await expect.element(page.getByText('****7777')).not.toBeInTheDocument();
    await expect
      .element(page.getByText('Đã xóa vĩnh viễn tài khoản ngân hàng'))
      .toBeInTheDocument();
  });
});
