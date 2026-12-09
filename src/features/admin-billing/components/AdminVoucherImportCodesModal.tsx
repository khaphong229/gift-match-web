'use client';

/**
 * Hộp thoại Nhập hàng loạt mã ưu đãi vào kho (`POST /admin/vouchers/:id/codes/import`),
 * hỗ trợ sinh mã tự động theo quy tắc, nạp từ tệp `.csv`/`.txt`, và bắt buộc xác nhận
 * qua `AdminDeleteConfirmModal` khi xóa trắng danh sách mã nháp.
 */

import { useState } from 'react';
import { ADMIN_INPUT_CLASS, AdminFormField } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Button, Chip, InlineAlert, Modal } from '@/components/ui';
import type {
  AdminImportVoucherCodesInput,
  AdminVoucherItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { parseFormInt, trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import {
  formatVoucherAutoGenRule,
  generateFormattedVoucherCodes,
  MAX_VOUCHER_AUTO_GENERATE_BATCH,
} from '@/features/admin-billing/utils/voucherCodeGenerator';
import { AdminVoucherImportCodesValidation } from '@/validations/AdminBillingValidation';

/**
 * Renders the Auto-Generate Promo Codes bar inside `AdminVoucherImportCodesModal`,
 * allowing Admin to choose the desired quantity (`1..500`) and generate rule-compliant codes.
 *
 * @param props - Target voucher, currently staged codes, error callback, and append handler.
 * @returns Auto-generate quantity picker and trigger bar.
 */
const VoucherAutoGenerateCodesBar = (props: {
  voucher: AdminVoucherItemDto;
  existingCodes: readonly string[];
  onValidationError: (message: string | null) => void;
  onAppendGeneratedCodes: (codes: string[]) => void;
}) => {
  const remainingQuotaGap = Math.max(
    0,
    props.voucher.totalQuantity - (props.voucher.availableQuantity + props.voucher.issuedCount),
  );
  const initialCount =
    remainingQuotaGap > 0 ? Math.min(MAX_VOUCHER_AUTO_GENERATE_BATCH, remainingQuotaGap) : 10;
  const [countInput, setCountInput] = useState(String(initialCount));

  const parsedCount = parseFormInt(countInput, 0);
  const displayCount = parsedCount > 0 ? Math.min(MAX_VOUCHER_AUTO_GENERATE_BATCH, parsedCount) : 0;
  const rulePreview = formatVoucherAutoGenRule(props.voucher.codePrefix);
  const presetCounts = [10, 50, 100];

  const handleGenerateClick = () => {
    const requested = parseFormInt(countInput, 0);
    if (requested < 1 || requested > MAX_VOUCHER_AUTO_GENERATE_BATCH) {
      props.onValidationError('Số lượng mã cần sinh phải từ 1 đến 500');
      return;
    }
    props.onValidationError(null);
    const batch = generateFormattedVoucherCodes({
      codePrefix: props.voucher.codePrefix,
      count: requested,
      existingCodes: props.existingCodes,
    });
    if (batch.length > 0) {
      props.onAppendGeneratedCodes(batch);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-gm-tile border border-gm-outline bg-gm-canvas p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-gm-primary">Sinh mã tự động theo quy tắc</p>
          <p className="mt-0.5 text-xs text-gm-ink-muted">
            {`Quy tắc định dạng: ${rulePreview} (chữ in hoa & số rõ nghĩa, chống trùng)`}
          </p>
        </div>
        <span className="rounded-lg border border-gm-outline bg-gm-surface px-2.5 py-1 font-mono text-xs font-bold text-gm-primary">
          {rulePreview}
        </span>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
        <AdminFormField
          id="vc-autogen-count"
          label="Số lượng mã cần sinh (1–500)"
          className="sm:w-52"
        >
          <input
            id="vc-autogen-count"
            type="number"
            min={1}
            max={MAX_VOUCHER_AUTO_GENERATE_BATCH}
            value={countInput}
            onChange={(e) => {
              setCountInput(e.target.value);
            }}
            className={`${ADMIN_INPUT_CLASS} bg-gm-surface font-bold`}
          />
        </AdminFormField>

        <div className="flex flex-wrap items-center gap-1.5">
          {presetCounts.map((preset) => (
            <Chip
              key={preset}
              isSelected={parsedCount === preset}
              onClick={() => {
                setCountInput(String(preset));
              }}
            >
              +{preset}
            </Chip>
          ))}
          {remainingQuotaGap > 0 && remainingQuotaGap <= MAX_VOUCHER_AUTO_GENERATE_BATCH && (
            <Chip
              tone="coral"
              isSelected={parsedCount === remainingQuotaGap}
              onClick={() => {
                setCountInput(String(remainingQuotaGap));
              }}
            >
              {`Đủ hạn ngạch thiếu (${remainingQuotaGap})`}
            </Chip>
          )}
        </div>

        <div className="sm:ml-auto">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="sparkle" size={14} />}
            onClick={handleGenerateClick}
          >
            {`Sinh ${displayCount} mã tự động`}
          </Button>
        </div>
      </div>
    </div>
  );
};

/**
 * Renders the Bulk Import Voucher Codes modal (`POST /admin/vouchers/:id/codes/import`).
 * Clearing the draft code buffer MUST trigger `props.onRequestClearDraftCodes`.
 *
 * @param props - Controlled raw draft text, target voucher, confirmation callback, and submit handler.
 * @returns Voucher bulk code import modal.
 */
export const AdminVoucherImportCodesModal = (props: {
  voucher: AdminVoucherItemDto | null;
  draftCodesText: string;
  isSubmitting: boolean;
  error: string | null;
  onChangeDraftCodesText: (next: string) => void;
  onRequestClearDraftCodes: (codeCount: number) => void;
  onClose: () => void;
  onDismissError?: () => void;
  onSubmit: (input: AdminImportVoucherCodesInput) => void;
}) => {
  const formId = 'admin-voucher-import-codes-form';
  const [sourceBatchRef, setSourceBatchRef] = useState('');
  const [partnerLicenseRef, setPartnerLicenseRef] = useState(
    props.voucher?.partnerLicenseRef ?? '',
  );
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!props.voucher) {
    return null;
  }

  const parsedLines = props.draftCodesText
    .split(/\r?\n|,/u)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  const handleFileLoad = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    const combined = props.draftCodesText.trim()
      ? `${props.draftCodesText.trim()}\n${text.trim()}`
      : text.trim();
    props.onChangeDraftCodesText(combined);
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);
    if (!props.voucher) {
      return;
    }

    const checked = AdminVoucherImportCodesValidation.safeParse({
      codes: parsedLines,
      csvContent: trimToUndefined(props.draftCodesText),
      sourceBatchRef: trimToUndefined(sourceBatchRef),
      partnerLicenseRef: trimToUndefined(partnerLicenseRef),
      reason: trimToUndefined(reason),
    });

    if (!checked.success) {
      const [issue] = checked.error.issues;
      setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    props.onSubmit({
      voucherId: props.voucher.id,
      codes: checked.data.codes,
      csvContent: checked.data.csvContent,
      sourceBatchRef: checked.data.sourceBatchRef,
      partnerLicenseRef: checked.data.partnerLicenseRef,
      reason: checked.data.reason,
    });
  };

  const alertMessage = validationError ?? props.error;

  return (
    <Modal
      isOpen
      size="lg"
      onClose={props.onClose}
      title="Nhập hàng loạt mã ưu đãi vào kho"
      subtitle={`${props.voucher.codePrefix} — ${props.voucher.title}`}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            size="sm"
            disabled={parsedLines.length === 0}
            isLoading={props.isSubmitting}
          >
            {`Nhập ${parsedLines.length} mã vào kho`}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {alertMessage && (
          <InlineAlert
            variant="error"
            title="Thao tác không thành công"
            message={alertMessage}
            onClose={() => {
              setValidationError(null);
              props.onDismissError?.();
            }}
          />
        )}

        <VoucherAutoGenerateCodesBar
          voucher={props.voucher}
          existingCodes={parsedLines}
          onValidationError={setValidationError}
          onAppendGeneratedCodes={(batch) => {
            const appended = batch.join('\n');
            const nextText = props.draftCodesText.trim()
              ? `${props.draftCodesText.trim()}\n${appended}`
              : appended;
            props.onChangeDraftCodesText(nextText);
          }}
        />

        <AdminFormField id="vc-import-file" label="Nạp danh sách mã từ tệp .csv hoặc .txt">
          <input
            id="vc-import-file"
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            onChange={(e) => {
              void handleFileLoad(e);
            }}
            className="block w-full text-xs font-semibold text-gm-ink file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-gm-primary file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-gm-primary-hover"
          />
        </AdminFormField>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="vc-import-text" className="text-xs font-semibold text-gm-ink">
              Danh sách mã chuẩn bị nhập ({parsedLines.length})
            </label>
            {parsedLines.length > 0 && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<AppIcon name="trash" size={14} />}
                onClick={() => {
                  props.onRequestClearDraftCodes(parsedLines.length);
                }}
              >
                {`Xóa danh sách (${parsedLines.length})`}
              </Button>
            )}
          </div>
          <textarea
            id="vc-import-text"
            rows={5}
            value={props.draftCodesText}
            onChange={(e) => {
              props.onChangeDraftCodesText(e.target.value);
            }}
            placeholder="GMV-2026-ABCD12&#10;GMV-2026-EFGH34"
            className={`${ADMIN_INPUT_CLASS} h-auto py-3 font-mono sm:text-xs`}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <AdminFormField id="vc-batch-ref" label="Mã lô nhập">
            <input
              id="vc-batch-ref"
              type="text"
              value={sourceBatchRef}
              onChange={(e) => {
                setSourceBatchRef(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="vc-imp-license" label="Mã tham chiếu ủy quyền đối tác">
            <input
              id="vc-imp-license"
              type="text"
              value={partnerLicenseRef}
              onChange={(e) => {
                setPartnerLicenseRef(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="vc-imp-reason" label="Lý do thay đổi (nhật ký kiểm toán)">
            <input
              id="vc-imp-reason"
              type="text"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </div>
      </form>
    </Modal>
  );
};
