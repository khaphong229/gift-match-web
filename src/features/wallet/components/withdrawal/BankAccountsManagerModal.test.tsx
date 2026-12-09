import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { ToastViewport } from '@/components/ui';
import { withdrawalService } from '@/features/wallet/services/withdrawalService';
import type { BankAccountItemDto } from '@/features/wallet/types/withdrawal.types';
import { makeStore } from '@/stores/store';
import { BankAccountsManagerModal } from './BankAccountsManagerModal';

const sampleLogoDataPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const sampleBankAccount: BankAccountItemDto = {
  id: 'ba-1',
  userId: 7,
  bankBin: '970422',
  bankBIN: '970422',
  bankName: 'Ngân hàng TMCP Quân Đội',
  shortName: 'MBBank',
  logoUrl: sampleLogoDataPng,
  accountName: 'NGUYEN VAN A',
  accountNumber: '001234561234',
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

const renderBankAccountsModal = async () => {
  const store = makeStore();
  await render(
    <Provider store={store}>
      <ToastViewport />
      <BankAccountsManagerModal isOpen onClose={vi.fn<() => void>()} />
    </Provider>,
  );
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

    await renderBankAccountsModal();

    await expect
      .element(page.getByRole('heading', { name: 'Quản lý tài khoản ngân hàng' }))
      .toBeInTheDocument();
    const activeBadge = page.getByText('Đang hoạt động: 1/3 tài khoản');
    await expect.element(activeBadge).toBeVisible();
    await expect.element(activeBadge).toHaveClass(/text-gm-success/u);
    await expect.element(page.getByText('Ngân hàng TMCP Quân Đội')).toBeVisible();
    await expect.element(page.getByText('MBBank', { exact: true })).toBeVisible();
    await expect.element(page.getByText('001234561234')).toBeVisible();
    await expect.element(page.getByText('****1234')).not.toBeInTheDocument();
    await expect.element(page.getByText(/BIN 970422/u)).not.toBeInTheDocument();
    await expect
      .element(page.getByRole('img', { name: 'Logo MBBank' }))
      .toHaveAttribute('src', sampleLogoDataPng);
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

    await renderBankAccountsModal();

    await page.getByRole('button', { name: 'Thêm ngân hàng' }).first().click();
    await expect.element(page.getByText('Thêm tài khoản ngân hàng nhận tiền')).toBeInTheDocument();

    const lookupSpy = vi.spyOn(withdrawalService, 'lookupBankAccount').mockResolvedValue({
      found: true,
      matched: true,
      reasonCode: 'FOUND',
      bankBin: '970436',
      accountNumber: '001234568899',
      accountName: 'NGUYEN VAN A',
      provider: 'VIETQR_NAPAS',
      message: 'Thông tin tài khoản ngân hàng hợp lệ và trùng khớp.',
    });

    const lookupButton = page.getByRole('button', { name: 'Tra cứu', exact: true });
    const saveButton = page.getByRole('button', { name: 'Lưu tài khoản ngân hàng' });

    await expect.element(lookupButton).toBeDisabled();
    await expect.element(saveButton).toBeDisabled();

    // Chỉ nhập số tài khoản nhưng chưa nhập tên -> vẫn chưa cho Tra cứu và chưa cho Lưu
    await page.getByLabelText(/Số tài khoản nhận tiền/u).fill('001234568899');
    await expect.element(lookupButton).toBeDisabled();
    await expect.element(saveButton).toBeDisabled();

    // Nhập đủ cả tên chủ tài khoản -> mở nút Tra cứu, nhưng vẫn khóa nút Lưu cho đến khi tra cứu khớp
    await page.getByLabelText(/Tên chủ tài khoản/u).fill('Nguyễn Văn A');
    await expect.element(lookupButton).toBeEnabled();
    await expect.element(saveButton).toBeDisabled();

    await lookupButton.click();
    await expect.element(page.getByLabelText(/Tên chủ tài khoản/u)).toHaveValue('NGUYEN VAN A');
    expect(lookupSpy).toHaveBeenCalledWith({
      bankBin: '970436',
      accountNumber: '001234568899',
      accountName: 'NGUYEN VAN A',
    });

    await expect.element(saveButton).toBeEnabled();
    await saveButton.click();

    await expect.element(page.getByText('Đã thêm tài khoản ngân hàng')).toBeInTheDocument();
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        bankBin: '970436',
        accountNumber: '001234568899',
        accountName: 'NGUYEN VAN A',
      }),
    );
  });

  it('blocks saving when lookup fails (not found or mismatched holder name) and resets verification on input edits', async () => {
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
    const lookupSpy = vi
      .spyOn(withdrawalService, 'lookupBankAccount')
      .mockResolvedValueOnce({
        found: false,
        matched: false,
        reasonCode: 'ACCOUNT_NAME_MISMATCH',
        bankBin: '970436',
        accountNumber: '001234568899',
        accountName: null,
        provider: 'VIETQR_NAPAS',
        message: 'Tên chủ tài khoản không khớp với số tài khoản tại ngân hàng đã chọn.',
      })
      .mockResolvedValueOnce({
        found: false,
        matched: false,
        reasonCode: 'BANK_ACCOUNT_NOT_FOUND',
        bankBin: '970436',
        accountNumber: '009999999999',
        accountName: null,
        provider: 'VIETQR_NAPAS',
        message: 'Không tìm thấy số tài khoản hợp lệ tại ngân hàng đã chọn.',
      })
      .mockResolvedValueOnce({
        found: true,
        matched: true,
        reasonCode: 'FOUND',
        bankBin: '970436',
        accountNumber: '001234568899',
        accountName: 'NGUYEN VAN DUNG',
        provider: 'VIETQR_NAPAS',
        message: 'Thông tin tài khoản ngân hàng hợp lệ và trùng khớp.',
      });

    await renderBankAccountsModal();
    await page.getByRole('button', { name: 'Thêm ngân hàng' }).first().click();

    const accountInput = page.getByLabelText(/Số tài khoản nhận tiền/u);
    const holderInput = page.getByLabelText(/Tên chủ tài khoản/u);
    const lookupButton = page.getByRole('button', { name: 'Tra cứu', exact: true });
    const saveButton = page.getByRole('button', { name: 'Lưu tài khoản ngân hàng' });

    // 1. Nhập sai tên -> Tra cứu báo lệch tên và tiếp tục khóa nút Lưu
    await accountInput.fill('001234568899');
    await holderInput.fill('NGUYEN VAN SAI');
    await lookupButton.click();
    await expect
      .element(
        page.getByText('Tên chủ tài khoản không khớp với số tài khoản tại ngân hàng đã chọn.'),
      )
      .toBeVisible();
    await expect.element(saveButton).toBeDisabled();

    // 2. Nhập số tài khoản không tồn tại -> Tra cứu báo không thấy và tiếp tục khóa nút Lưu
    await accountInput.fill('009999999999');
    await holderInput.fill('NGUYEN VAN DUNG');
    await lookupButton.click();
    await expect
      .element(page.getByText('Không tìm thấy số tài khoản hợp lệ tại ngân hàng đã chọn.'))
      .toBeVisible();
    await expect.element(saveButton).toBeDisabled();

    // 3. Nhập đúng số tài khoản + đúng tên -> Tra cứu khớp -> mở khóa nút Lưu
    await accountInput.fill('001234568899');
    await holderInput.fill('NGUYEN VAN DUNG');
    await lookupButton.click();
    await expect.element(saveButton).toBeEnabled();

    // 4. Sửa lại tên sau khi đã tra cứu khớp -> tự động khóa lại nút Lưu để bắt tra cứu lại
    await holderInput.fill('NGUYEN VAN KHAC');
    await expect.element(saveButton).toBeDisabled();
    expect(lookupSpy).toHaveBeenCalledTimes(3);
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
      verificationMessage: 'Xác minh thành công',
      checkedAt: '2026-11-19T10:00:00.000Z',
    });

    await renderBankAccountsModal();

    await expect.element(page.getByText('Chưa xác minh')).toBeInTheDocument();
    await page.getByRole('button', { name: 'Xác minh' }).click();

    await expect.element(page.getByText('Đã xác minh tài khoản ngân hàng')).toBeInTheDocument();
    await expect.element(page.getByText('Đã xác minh', { exact: true })).toBeInTheDocument();
    expect(verifySpy).toHaveBeenCalledWith({ id: 'ba-unverified' });
  });

  it('permanently deletes a disabled bank account from the list and shows a confirmation toast', async () => {
    const disabledAccount: BankAccountItemDto = {
      ...sampleBankAccount,
      id: 'ba-disabled',
      accountNumber: '0099887777',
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

    await renderBankAccountsModal();

    await expect.element(page.getByText('0099887777')).toBeInTheDocument();
    await page.getByRole('button', { name: 'Xóa vĩnh viễn' }).click();
    await page.getByRole('button', { name: 'Xóa vĩnh viễn' }).click();

    expect(deleteSpy).toHaveBeenCalledWith({ id: 'ba-disabled', permanent: true });
    await expect.element(page.getByText('0099887777')).not.toBeInTheDocument();
    await expect
      .element(page.getByText('Đã xóa vĩnh viễn tài khoản ngân hàng'))
      .toBeInTheDocument();
  });

  it('hides BIN and custom bank inputs, renders all supported bank logos, and filters banks by name', async () => {
    const dataPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const twentyTwoBanks = Array.from({ length: 22 }, (_, index) => {
      const seq = index + 1;
      return {
        bankBin: `9704${String(seq).padStart(2, '0')}`,
        bankCode: `BK${seq}`,
        bankName: `Ngân hàng TMCP Số ${seq}`,
        shortName: `Bank ${seq}`,
        logoUrl: dataPng,
      };
    });

    vi.spyOn(withdrawalService, 'getSupportedBanks').mockResolvedValue(twentyTwoBanks);
    vi.spyOn(withdrawalService, 'getBankAccounts').mockResolvedValue({
      userId: 7,
      activeCount: 0,
      maxAllowedActiveAccounts: 5,
      items: [],
    });
    const createSpy = vi.spyOn(withdrawalService, 'createBankAccount').mockResolvedValue({
      ...sampleBankAccount,
      id: 'ba-20',
      bankBin: '970420',
      bankBIN: '970420',
      bankName: 'Ngân hàng TMCP Số 20',
      maskedAccount: '****9900',
    });

    await renderBankAccountsModal();
    await page.getByRole('button', { name: 'Thêm ngân hàng' }).first().click();

    // Removed UI elements must not be present
    await expect.element(page.getByText('Ngân hàng khác')).not.toBeInTheDocument();
    await expect
      .element(
        page.getByText(
          'Hệ thống tự chuẩn hóa chữ in hoa không dấu khớp với tên đăng ký tại ngân hàng.',
        ),
      )
      .not.toBeInTheDocument();
    await expect.element(page.getByText(/Đang hiển thị/u)).not.toBeInTheDocument();
    await expect.element(page.getByLabelText(/Mã BIN ngân hàng/u)).not.toBeInTheDocument();
    await expect.element(page.getByLabelText(/^Tên ngân hàng/u)).not.toBeInTheDocument();

    // Displays all 22 supported banks as logo-only tiles without capping
    const bank1Button = page.getByRole('button', { name: 'Bank 1', exact: true });
    await expect.element(bank1Button).toBeVisible();
    await expect.element(bank1Button).toHaveTextContent(/^$/u);
    await expect
      .element(page.getByRole('button', { name: 'Bank 22', exact: true }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole('img', { name: 'Logo Bank 1' }))
      .toHaveAttribute('src', dataPng);

    // Search by bank name filters down to Bank 20, selecting it records its BIN silently
    await page.getByPlaceholder('Tìm theo tên ngân hàng...').fill('So 20');
    const bank20Button = page.getByRole('button', { name: 'Bank 20', exact: true });
    await expect.element(bank20Button).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Bank 1', exact: true }))
      .not.toBeInTheDocument();
    await bank20Button.click();

    const selectedBankCard = page.getByRole('region', { name: 'Ngân hàng đã chọn' });
    await expect.element(selectedBankCard.getByText('Ngân hàng TMCP Số 20')).toBeVisible();
    await expect.element(selectedBankCard.getByText('Bank 20')).toBeVisible();
    await expect.element(page.getByText('Ngân hàng đã chọn')).not.toBeInTheDocument();

    vi.spyOn(withdrawalService, 'lookupBankAccount').mockResolvedValue({
      found: true,
      matched: true,
      reasonCode: 'FOUND',
      bankBin: '970420',
      accountNumber: '0012349900',
      accountName: 'TRAN THI B',
      provider: 'VIETQR_NAPAS',
      message: 'Thông tin tài khoản ngân hàng hợp lệ và trùng khớp.',
    });

    await page.getByLabelText(/Số tài khoản nhận tiền/u).fill('0012349900');
    await page.getByLabelText(/Tên chủ tài khoản/u).fill('TRAN THI B');
    await page.getByRole('button', { name: 'Tra cứu', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu tài khoản ngân hàng' }).click();

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        bankBin: '970420',
        bankName: 'Ngân hàng TMCP Số 20',
        accountNumber: '0012349900',
        accountName: 'TRAN THI B',
      }),
    );
  });

  it('caps beneficiary account number input at 20 digits and strips non-numeric characters', async () => {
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

    await renderBankAccountsModal();
    await page.getByRole('button', { name: 'Thêm ngân hàng' }).first().click();

    const accountInput = page.getByLabelText(/Số tài khoản nhận tiền/u);
    await expect.element(accountInput).toHaveAttribute('maxlength', '20');

    await accountInput.fill('0012345678901234567899999');
    await expect.element(accountInput).toHaveValue('00123456789012345678');
    await expect.element(page.getByText('20/20')).toBeVisible();

    await accountInput.fill('0012ab34');
    await expect.element(accountInput).toHaveValue('001234');
  });
});
