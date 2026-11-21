import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { AdminVoucherItemDto } from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import messages from '@/locales/vi.json';
import { AdminVoucherDetailModal, InlineVoucherCodeCopyBadge } from './AdminVoucherModals';

const buildSampleVoucher = (overrides: Partial<AdminVoucherItemDto> = {}): AdminVoucherItemDto => ({
  id: '90bcc041-a75d-4076-b9f9-d0a93886193d',
  voucherId: '90bcc041-a75d-4076-b9f9-d0a93886193d',
  codePrefix: 'GMV',
  title: 'Chào mừng 2026',
  description: null,
  sourceType: 'INTERNAL',
  codeMode: 'SINGLE_CODE',
  singleCodeMasked: '********MUNG',
  singleCode: 'GMV-2026-CHAOMUNG',
  partnerName: null,
  partnerLicenseRef: null,
  costCoin: 200,
  quantity: 100,
  totalQuantity: 100,
  availableQuantity: 100,
  issuedCount: 0,
  redeemedCount: 0,
  availablePoolCodes: 100,
  assignedPoolCodes: 0,
  totalPoolCodes: 100,
  remainingQuota: 100,
  poolCodes: [],
  maxPerUser: 1,
  validFrom: '2026-11-18T02:00:00.000Z',
  validUntil: '2026-12-18T02:00:00.000Z',
  benefit: {
    discountType: 'PERCENT',
    discountValue: 10,
    maxDiscountVnd: 200_000,
    summary: null,
  },
  conditions: {
    minOrderVnd: null,
    applicablePlatform: null,
    termsText: null,
  },
  status: 'ACTIVE',
  version: 1,
  updatedAt: '2026-11-18T02:00:00.000Z',
  ...overrides,
});

describe('AdminVoucherDetailModal & InlineVoucherCodeCopyBadge', () => {
  it('displays the issued discount code section and copies SINGLE_CODE to clipboard', async () => {
    const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <AdminVoucherDetailModal voucher={buildSampleVoucher()} onClose={vi.fn<() => void>()} />
      </NextIntlClientProvider>,
    );

    await expect.element(page.getByText('Mã giảm giá phát hành')).toBeInTheDocument();
    await expect.element(page.getByText('GMV-2026-CHAOMUNG')).toBeInTheDocument();

    const copyBtn = page.getByRole('button', { name: 'Sao chép mã' });
    await copyBtn.click();

    expect(writeTextSpy).toHaveBeenCalledWith('GMV-2026-CHAOMUNG');
    await expect.element(page.getByRole('button', { name: 'Đã sao chép' })).toBeInTheDocument();

    const maskBtn = page.getByRole('button', { name: 'Che bớt mã' });
    await maskBtn.click();
    await expect.element(page.getByText('********MUNG')).toBeInTheDocument();

    writeTextSpy.mockRestore();
  });

  it('displays and copies inline discount code badge for table rows', async () => {
    const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    await render(
      <NextIntlClientProvider locale="vi" messages={messages}>
        <InlineVoucherCodeCopyBadge code="GMV-2026-CHAOMUNG" maskedCode="********MUNG" />
      </NextIntlClientProvider>,
    );

    await expect.element(page.getByText('GMV-2026-CHAOMUNG')).toBeInTheDocument();
    await page.getByRole('button', { name: 'Sao chép' }).click();

    expect(writeTextSpy).toHaveBeenCalledWith('GMV-2026-CHAOMUNG');
    await expect.element(page.getByRole('button', { name: 'Đã chép' })).toBeInTheDocument();

    writeTextSpy.mockRestore();
  });
});
