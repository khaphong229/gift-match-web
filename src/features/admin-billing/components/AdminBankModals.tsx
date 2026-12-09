'use client';

/**
 * Các hộp thoại Thêm / Sửa đơn lẻ (`AdminBankFormModal`) và Nhập hàng loạt (`AdminBulkBanksModal`)
 * cho màn hình Quản lý Ngân hàng hỗ trợ Rút tiền (`/admin/banks`).
 * Bảo toàn tuyệt đối chữ số `0` đầu của `bankBin` và yêu cầu xác nhận trước khi xóa dòng nháp.
 */

import { useRef, useState } from 'react';
import type { AdminTableColumn } from '@/components/admin';
import {
  ADMIN_INPUT_CLASS,
  AdminDataCard,
  AdminFormField,
  AdminFormSection,
  AdminTable,
} from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Badge, Button, IconButton, InlineAlert, Modal } from '@/components/ui';
import { adminBillingService } from '@/features/admin-billing/services/adminBillingService';
import type {
  AdminBankItemDto,
  AdminBulkBanksInput,
  AdminCreateBankInput,
  AdminUpdateBankInput,
} from '@/features/admin-billing/types/adminM09.types';
import {
  parseFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import type { BulkBankDraftRow } from '@/features/admin-billing/utils/bulkBankParser';
import { parseBulkBankPasteText } from '@/features/admin-billing/utils/bulkBankParser';
import { extractBillingError } from '@/features/billing/utils/billingHttp';
import {
  AdminBulkBanksValidation,
  AdminCreateBankValidation,
  AdminUpdateBankValidation,
  isValidAdminBankLogoUrl,
  validateAdminBankLogoFile,
} from '@/validations/AdminBillingValidation';

export type { BulkBankDraftRow } from '@/features/admin-billing/utils/bulkBankParser';

const SINGLE_BANK_FORM_ID = 'admin-bank-single-form';
const BULK_BANKS_FORM_ID = 'admin-bank-bulk-form';

type SingleBankFormDraft = {
  bankBin: string;
  bankCode: string;
  bankName: string;
  shortName: string;
  logoUrl: string;
  enabled: boolean;
  supportsWithdrawal: boolean;
  source: string;
  displayOrder: string;
  note: string;
  reason: string;
};

/**
 * Builds the initial controlled draft state for `AdminBankFormModal`.
 *
 * @param editing - Optional editing bank DTO.
 * @returns Initial bank form draft state.
 */
const createInitialBankDraft = (editing: AdminBankItemDto | null): SingleBankFormDraft => {
  if (!editing) {
    return {
      bankBin: '',
      bankCode: '',
      bankName: '',
      shortName: '',
      logoUrl: '',
      enabled: true,
      supportsWithdrawal: true,
      source: 'MANUAL_ADMIN_ENTRY',
      displayOrder: '0',
      note: '',
      reason: '',
    };
  }

  return {
    bankBin: editing.bankBin,
    bankCode: editing.bankCode,
    bankName: editing.bankName,
    shortName: editing.shortName ?? '',
    logoUrl: editing.logoUrl ?? '',
    enabled: editing.enabled,
    supportsWithdrawal: editing.supportsWithdrawal,
    source: editing.source || 'MANUAL_ADMIN_ENTRY',
    displayOrder: String(editing.displayOrder),
    note: editing.note ?? '',
    reason: '',
  };
};

const resolveBankLogoFileError = (
  errorKey: 'invalid_mime' | 'empty_file' | 'exceeds_max_size',
): string => {
  if (errorKey === 'invalid_mime') {
    return 'Chỉ hỗ trợ tệp ảnh JPG, PNG hoặc WebP.';
  }
  if (errorKey === 'empty_file') {
    return 'Tệp ảnh logo rỗng, vui lòng chọn tệp khác.';
  }
  return 'Dung lượng ảnh logo vượt quá giới hạn tối đa 5 MB.';
};

/**
 * Renders a safe bank logo thumbnail preview box with graceful fallback when empty or broken.
 *
 * @param props - Candidate logo URL, fallback label, and optional size variant.
 * @returns Bank logo preview container.
 */
const BankLogoPreviewBox = (props: {
  logoUrl: string;
  fallbackText: string;
  compact?: boolean;
}) => {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const trimmed = props.logoUrl.trim();
  const canPreview =
    trimmed.length > 0 && isValidAdminBankLogoUrl(trimmed) && brokenUrl !== trimmed;
  const sizeClass = props.compact ? 'h-9 w-11 rounded-lg' : 'h-16 w-16 rounded-xl';
  const fallbackCode = props.fallbackText.trim().slice(0, 4).toUpperCase();

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border border-gm-outline bg-white p-1 ${sizeClass}`}
    >
      {canPreview ? (
        // oxlint-disable-next-line nextjs/no-img-element
        <img
          src={trimmed}
          alt="Xem trước logo ngân hàng"
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
          onError={() => {
            setBrokenUrl(trimmed);
          }}
        />
      ) : (
        <span className="text-[11px] font-bold text-gm-ink-muted">
          {fallbackCode.length > 0 ? fallbackCode : 'LOGO'}
        </span>
      )}
    </div>
  );
};

/**
 * Renders the direct bank logo upload box with live image preview and clear button.
 *
 * @param props - Current logo URL, bank code fallback, upload status, disabled flag, and handlers.
 * @returns Bank logo upload card inside `AdminBankFormModal`.
 */
const BankLogoUploadBox = (props: {
  logoUrl: string;
  bankCode: string;
  uploadStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  disabled: boolean;
  onSelectFile: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClearLogo: () => void;
}) => (
  <div className="flex items-center gap-3.5 rounded-gm-tile border border-dashed border-gm-outline bg-gm-canvas p-3.5 sm:col-span-2">
    <BankLogoPreviewBox logoUrl={props.logoUrl} fallbackText={props.bankCode} />

    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-gm-ink">Tải ảnh logo ngân hàng</p>
        <div className="flex items-center gap-1.5">
          {props.uploadStatus === 'loading' && <Badge variant="warning">Đang tải lên...</Badge>}
          {props.uploadStatus === 'succeeded' && <Badge variant="success">Đã tải lên</Badge>}
          {props.logoUrl.trim().length > 0 && (
            <button
              type="button"
              disabled={props.disabled}
              onClick={props.onClearLogo}
              className="text-gm-danger cursor-pointer text-xs font-semibold hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              Xóa ảnh
            </button>
          )}
        </div>
      </div>

      <p className="mt-0.5 text-xs text-gm-ink-muted">
        Hỗ trợ JPG, PNG, WebP tối đa 5 MB hoặc dán URL https:// bên dưới.
      </p>

      <input
        type="file"
        aria-label="Tải ảnh logo ngân hàng"
        accept="image/jpeg,image/png,image/webp"
        disabled={props.disabled}
        onChange={props.onSelectFile}
        className="mt-2 block w-full text-xs font-semibold text-gm-ink file:mr-2.5 file:cursor-pointer file:rounded-full file:border-0 file:bg-gm-ink file:px-3.5 file:py-1.5 file:text-xs file:font-semibold file:text-white"
      />
    </div>
  </div>
);

/**
 * Renders the single Create / Edit Bank modal (`POST /admin/banks` or `PATCH /admin/banks/:id`).
 *
 * @param props - Open flag, editing item (null for create), loading/error states, and submit callbacks.
 * @returns Controlled modal dialog for single bank upsert.
 */
export const AdminBankFormModal = (props: {
  isOpen: boolean;
  editingBank: AdminBankItemDto | null;
  isSubmitting: boolean;
  mutationError: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onSubmitCreate: (input: AdminCreateBankInput) => void;
  onSubmitUpdate: (input: AdminUpdateBankInput) => void;
}) => {
  const editing = props.editingBank;

  const [draft, setDraft] = useState<SingleBankFormDraft>(() => createInitialBankDraft(editing));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [logoUploadStatus, setLogoUploadStatus] = useState<
    'idle' | 'loading' | 'succeeded' | 'failed'
  >('idle');

  const patchDraft = (patch: Partial<SingleBankFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectLogoFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    const check = validateAdminBankLogoFile({ type: file.type, size: file.size });
    if (!check.valid) {
      setLogoUploadStatus('failed');
      setValidationError(resolveBankLogoFileError(check.errorKey));
      return;
    }

    setValidationError(null);
    setLogoUploadStatus('loading');
    try {
      const uploaded = await adminBillingService.uploadBankLogoFile(file);
      if (uploaded.logoUrl.trim().length === 0) {
        setLogoUploadStatus('failed');
        setValidationError('Máy chủ không trả về đường dẫn ảnh logo hợp lệ.');
        return;
      }
      patchDraft({ logoUrl: uploaded.logoUrl });
      setLogoUploadStatus('succeeded');
    } catch (error) {
      const info = extractBillingError(error, 'Không thể tải ảnh logo ngân hàng lên máy chủ.');
      setLogoUploadStatus('failed');
      setValidationError(info.message);
    }
  };

  const isBusy = props.isSubmitting || logoUploadStatus === 'loading';

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const baseFields = {
      bankCode: draft.bankCode.trim().toUpperCase(),
      bankName: draft.bankName.trim(),
      shortName: trimToNull(draft.shortName),
      logoUrl: trimToNull(draft.logoUrl),
      enabled: draft.enabled,
      supportsWithdrawal: draft.supportsWithdrawal,
      source: draft.source.trim() || 'MANUAL_ADMIN_ENTRY',
      displayOrder: Math.max(0, parseFormInt(draft.displayOrder, 0)),
      note: trimToNull(draft.note),
      reason: trimToUndefined(draft.reason),
    };

    if (editing) {
      const result = AdminUpdateBankValidation.safeParse({
        expectedVersion: editing.version,
        ...baseFields,
      });
      if (!result.success) {
        const [issue] = result.error.issues;
        setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
        return;
      }
      props.onSubmitUpdate({ id: editing.id, ...result.data });
      return;
    }

    const result = AdminCreateBankValidation.safeParse({
      bankBin: draft.bankBin.trim(),
      ...baseFields,
    });
    if (!result.success) {
      const [issue] = result.error.issues;
      setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }
    props.onSubmitCreate(result.data);
  };

  const alertMessage = validationError ?? props.mutationError;
  const modalSubtitle = editing
    ? `Phiên bản khóa lạc quan v${editing.version} (mã BIN cố định không sửa).`
    : undefined;

  return (
    <Modal
      isOpen={props.isOpen}
      size="lg"
      closeOnBackdrop={!isBusy}
      onClose={props.onClose}
      title={editing ? 'Chỉnh sửa ngân hàng hỗ trợ' : 'Thêm ngân hàng hỗ trợ'}
      subtitle={modalSubtitle}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={isBusy}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={SINGLE_BANK_FORM_ID}
            variant="primary"
            size="sm"
            disabled={logoUploadStatus === 'loading'}
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            Lưu thay đổi
          </Button>
        </div>
      }
    >
      <form
        id={SINGLE_BANK_FORM_ID}
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
        noValidate
      >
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

        <AdminFormSection title="Thông tin ngân hàng">
          <AdminFormField
            id="admin-bank-bin"
            label="Mã BIN"
            required
            hint={editing ? 'Mã BIN cố định, không thể chỉnh sửa.' : undefined}
          >
            <input
              id="admin-bank-bin"
              type="text"
              inputMode="numeric"
              readOnly={Boolean(editing)}
              disabled={Boolean(editing)}
              value={draft.bankBin}
              onChange={(e) => {
                patchDraft({ bankBin: e.target.value });
              }}
              placeholder="970436"
              className={`${ADMIN_INPUT_CLASS} font-mono font-semibold`}
            />
          </AdminFormField>

          <AdminFormField id="admin-bank-code" label="Mã ngân hàng" required>
            <input
              id="admin-bank-code"
              type="text"
              value={draft.bankCode}
              onChange={(e) => {
                patchDraft({ bankCode: e.target.value.toUpperCase() });
              }}
              placeholder="VCB"
              className={`${ADMIN_INPUT_CLASS} font-semibold uppercase`}
            />
          </AdminFormField>

          <AdminFormField
            id="admin-bank-name"
            label="Tên đầy đủ ngân hàng"
            required
            className="sm:col-span-2"
          >
            <input
              id="admin-bank-name"
              type="text"
              value={draft.bankName}
              onChange={(e) => {
                patchDraft({ bankName: e.target.value });
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="admin-bank-short" label="Tên viết tắt">
            <input
              id="admin-bank-short"
              type="text"
              value={draft.shortName}
              onChange={(e) => {
                patchDraft({ shortName: e.target.value });
              }}
              placeholder="Vietcombank"
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="admin-bank-order" label="Thứ tự hiển thị">
            <input
              id="admin-bank-order"
              type="number"
              min={0}
              value={draft.displayOrder}
              onChange={(e) => {
                patchDraft({ displayOrder: e.target.value });
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>

        <AdminFormSection title="Trạng thái & hiển thị">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gm-outline bg-gm-canvas px-3.5 py-2.5 text-xs font-semibold text-gm-ink">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => {
                patchDraft({ enabled: e.target.checked });
              }}
              className="h-4 w-4 accent-gm-primary"
            />
            <span>Kích hoạt chung</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-gm-outline bg-gm-canvas px-3.5 py-2.5 text-xs font-semibold text-gm-ink">
            <input
              type="checkbox"
              checked={draft.supportsWithdrawal}
              onChange={(e) => {
                patchDraft({ supportsWithdrawal: e.target.checked });
              }}
              className="h-4 w-4 accent-gm-primary"
            />
            <span>Hỗ trợ rút tiền</span>
          </label>

          <BankLogoUploadBox
            logoUrl={draft.logoUrl}
            bankCode={draft.bankCode}
            uploadStatus={logoUploadStatus}
            disabled={isBusy}
            onSelectFile={(event) => {
              void handleSelectLogoFile(event);
            }}
            onClearLogo={() => {
              patchDraft({ logoUrl: '' });
              setLogoUploadStatus('idle');
            }}
          />

          <AdminFormField
            id="admin-bank-logo"
            label="Đường dẫn biểu trưng"
            className="sm:col-span-2"
          >
            <input
              id="admin-bank-logo"
              type="url"
              value={draft.logoUrl}
              onChange={(e) => {
                patchDraft({ logoUrl: e.target.value });
                setLogoUploadStatus('idle');
              }}
              placeholder="https://..."
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>

        <AdminFormSection title="Ghi chú & kiểm toán">
          <AdminFormField id="admin-bank-note" label="Ghi chú quản trị">
            <input
              id="admin-bank-note"
              type="text"
              value={draft.note}
              onChange={(e) => {
                patchDraft({ note: e.target.value });
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="admin-bank-reason" label="Lý do thay đổi (nhật ký kiểm toán)">
            <input
              id="admin-bank-reason"
              type="text"
              value={draft.reason}
              onChange={(e) => {
                patchDraft({ reason: e.target.value });
              }}
              placeholder="Ghi chú lý do phục vụ nhật ký kiểm toán..."
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>
      </form>
    </Modal>
  );
};

/**
 * Renders the Bulk Upsert Banks modal (`POST /admin/banks/bulk`), delegating draft row/clear deletions
 * to `AdminDeleteConfirmModal` via `props.onRequestRemoveDraftRow` and `props.onRequestClearDrafts`.
 *
 * @param props - Controlled draft rows, paste handler, confirmation triggers, and submit callback.
 * @returns Bulk bank import modal.
 */
export const AdminBulkBanksModal = (props: {
  isOpen: boolean;
  draftRows: BulkBankDraftRow[];
  isSubmitting: boolean;
  mutationError: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onChangeDraftRows: (next: BulkBankDraftRow[]) => void;
  onRequestRemoveDraftRow: (row: BulkBankDraftRow) => void;
  onRequestClearDrafts: () => void;
  onSubmitBulk: (input: AdminBulkBanksInput) => void;
}) => {
  const nextRowSeqRef = useRef(1);
  const [pasteBuffer, setPasteBuffer] = useState('');
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleAddEmptyRow = () => {
    const seq = nextRowSeqRef.current;
    nextRowSeqRef.current += 1;
    props.onChangeDraftRows([
      ...props.draftRows,
      {
        rowId: `manual-${seq}-${props.draftRows.length}`,
        bankBin: '',
        bankCode: '',
        bankName: '',
        shortName: '',
        logoUrl: '',
        enabled: true,
        supportsWithdrawal: true,
        source: 'MANUAL_ADMIN_ENTRY',
        displayOrder: props.draftRows.length + 1,
        note: '',
      },
    ]);
  };

  const handleParsePaste = () => {
    const parsed = parseBulkBankPasteText(pasteBuffer);
    if (parsed.length === 0) {
      setValidationError('Không tìm thấy dòng ngân hàng hợp lệ trong nội dung vừa dán.');
      return;
    }
    setValidationError(null);
    props.onChangeDraftRows([...props.draftRows, ...parsed]);
    setPasteBuffer('');
  };

  const handleUpdateRow = (rowId: string, patch: Partial<BulkBankDraftRow>) => {
    props.onChangeDraftRows(
      props.draftRows.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)),
    );
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const payloadCandidate = {
      banks: props.draftRows.map((row, idx) => ({
        bankBin: row.bankBin.trim(),
        bankCode: row.bankCode.trim().toUpperCase(),
        bankName: row.bankName.trim(),
        shortName: trimToNull(row.shortName),
        logoUrl: trimToNull(row.logoUrl),
        enabled: row.enabled,
        supportsWithdrawal: row.supportsWithdrawal,
        source: row.source ?? 'MANUAL_ADMIN_ENTRY',
        displayOrder: row.displayOrder ?? idx + 1,
        note: trimToNull(row.note),
      })),
      reason: trimToUndefined(reason),
    };

    const result = AdminBulkBanksValidation.safeParse(payloadCandidate);
    if (!result.success) {
      const [issue] = result.error.issues;
      setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    props.onSubmitBulk(result.data);
  };

  const alertMessage = validationError ?? props.mutationError;

  const bulkColumns: AdminTableColumn<BulkBankDraftRow>[] = [
    {
      key: 'bankBin',
      header: 'Mã BIN',
      className: 'whitespace-nowrap',
      render: (row) => (
        <input
          type="text"
          inputMode="numeric"
          aria-label="Mã BIN"
          value={row.bankBin}
          onChange={(e) => {
            handleUpdateRow(row.rowId, { bankBin: e.target.value });
          }}
          className={`${ADMIN_INPUT_CLASS} h-9! w-28 px-2.5 font-mono font-semibold sm:text-xs`}
        />
      ),
    },
    {
      key: 'bankCode',
      header: 'Mã ngân hàng',
      className: 'whitespace-nowrap',
      render: (row) => (
        <input
          type="text"
          aria-label="Mã ngân hàng"
          value={row.bankCode}
          onChange={(e) => {
            handleUpdateRow(row.rowId, { bankCode: e.target.value.toUpperCase() });
          }}
          className={`${ADMIN_INPUT_CLASS} h-9! w-24 px-2.5 font-semibold uppercase sm:text-xs`}
        />
      ),
    },
    {
      key: 'bankName',
      header: 'Tên đầy đủ ngân hàng',
      className: 'min-w-48',
      render: (row) => (
        <input
          type="text"
          aria-label="Tên đầy đủ ngân hàng"
          value={row.bankName}
          onChange={(e) => {
            handleUpdateRow(row.rowId, { bankName: e.target.value });
          }}
          className={`${ADMIN_INPUT_CLASS} h-9! px-2.5 sm:text-xs`}
        />
      ),
    },
    {
      key: 'shortName',
      header: 'Tên viết tắt',
      className: 'min-w-36',
      render: (row) => (
        <input
          type="text"
          aria-label="Tên viết tắt"
          value={row.shortName ?? ''}
          placeholder="Vietcombank"
          onChange={(e) => {
            handleUpdateRow(row.rowId, { shortName: e.target.value });
          }}
          className={`${ADMIN_INPUT_CLASS} h-9! px-2.5 sm:text-xs`}
        />
      ),
    },
    {
      key: 'displayOrder',
      header: 'Thứ tự hiển thị',
      className: 'whitespace-nowrap',
      render: (row) => (
        <input
          type="number"
          min={0}
          max={10_000}
          aria-label="Thứ tự hiển thị"
          value={row.displayOrder ?? 0}
          onChange={(e) => {
            handleUpdateRow(row.rowId, {
              displayOrder: Math.max(0, parseFormInt(e.target.value, 0)),
            });
          }}
          className={`${ADMIN_INPUT_CLASS} h-9! w-20 px-2.5 sm:text-xs`}
        />
      ),
    },
    {
      key: 'enabled',
      header: 'Kích hoạt chung',
      align: 'center',
      className: 'whitespace-nowrap',
      render: (row) => (
        <input
          type="checkbox"
          aria-label="Kích hoạt chung"
          checked={row.enabled}
          onChange={(e) => {
            handleUpdateRow(row.rowId, { enabled: e.target.checked });
          }}
          className="h-4 w-4 accent-gm-primary"
        />
      ),
    },
    {
      key: 'supportsWithdrawal',
      header: 'Hỗ trợ rút tiền',
      align: 'center',
      className: 'whitespace-nowrap',
      render: (row) => (
        <input
          type="checkbox"
          aria-label="Hỗ trợ rút tiền"
          checked={row.supportsWithdrawal}
          onChange={(e) => {
            handleUpdateRow(row.rowId, { supportsWithdrawal: e.target.checked });
          }}
          className="h-4 w-4 accent-gm-primary"
        />
      ),
    },
    {
      key: 'logoUrl',
      header: 'Đường dẫn biểu trưng',
      className: 'min-w-52',
      render: (row) => (
        <div className="flex items-center gap-2">
          <BankLogoPreviewBox logoUrl={row.logoUrl ?? ''} fallbackText={row.bankCode} compact />
          <input
            type="url"
            aria-label="Đường dẫn biểu trưng"
            value={row.logoUrl ?? ''}
            placeholder="https://..."
            onChange={(e) => {
              handleUpdateRow(row.rowId, { logoUrl: e.target.value });
            }}
            className={`${ADMIN_INPUT_CLASS} h-9! px-2.5 sm:text-xs`}
          />
        </div>
      ),
    },
    {
      key: 'note',
      header: 'Ghi chú quản trị',
      className: 'min-w-44',
      render: (row) => (
        <input
          type="text"
          aria-label="Ghi chú quản trị"
          value={row.note ?? ''}
          placeholder="Ghi chú..."
          onChange={(e) => {
            handleUpdateRow(row.rowId, { note: e.target.value });
          }}
          className={`${ADMIN_INPUT_CLASS} h-9! px-2.5 sm:text-xs`}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (row) => (
        <div className="flex items-center justify-end">
          <IconButton
            icon="trash"
            variant="danger"
            label="Xóa"
            onClick={() => {
              props.onRequestRemoveDraftRow(row);
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <Modal
      isOpen={props.isOpen}
      size="xl"
      closeOnBackdrop={!props.isSubmitting}
      onClose={props.onClose}
      title="Nhập hàng loạt ngân hàng hỗ trợ"
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={BULK_BANKS_FORM_ID}
            variant="primary"
            size="sm"
            disabled={props.draftRows.length === 0}
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            {`Lưu ${props.draftRows.length} ngân hàng`}
          </Button>
        </div>
      }
    >
      <form
        id={BULK_BANKS_FORM_ID}
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
        noValidate
      >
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

        <AdminFormSection
          title="Dán dữ liệu CSV hoặc JSON"
          description="Định dạng CSV: mã BIN, mã ngân hàng, tên đầy đủ, tên viết tắt, thứ tự hiển thị, kích hoạt (true/false), hỗ trợ rút tiền (true/false), URL logo, ghi chú (hỗ trợ dòng tiêu đề CSV hoặc mảng JSON)."
        >
          <AdminFormField
            id="bulk-bank-paste"
            label="Dán dữ liệu CSV hoặc mảng JSON"
            className="sm:col-span-2"
          >
            <textarea
              id="bulk-bank-paste"
              rows={3}
              value={pasteBuffer}
              onChange={(e) => {
                setPasteBuffer(e.target.value);
              }}
              placeholder="970436,VCB,Ngân hàng TMCP Ngoại thương Việt Nam,Vietcombank,1,true,true,https://api.vietqr.io/img/VCB.png,Ghi chú"
              className={`${ADMIN_INPUT_CLASS} h-auto py-2.5 font-mono sm:text-xs`}
            />
          </AdminFormField>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleParsePaste}>
                Tách dữ liệu
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<AppIcon name="plus" size={14} />}
                onClick={handleAddEmptyRow}
              >
                Thêm dòng trống
              </Button>
            </div>

            {props.draftRows.length > 0 && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<AppIcon name="trash" size={14} />}
                onClick={props.onRequestClearDrafts}
              >
                {`Xóa trắng (${props.draftRows.length})`}
              </Button>
            )}
          </div>
        </AdminFormSection>

        {props.draftRows.length > 0 && (
          <AdminDataCard>
            <AdminTable
              columns={bulkColumns}
              rows={props.draftRows}
              getRowKey={(row) => row.rowId}
            />
          </AdminDataCard>
        )}

        <AdminFormSection title="Thông tin kiểm toán">
          <AdminFormField
            id="bulk-bank-reason"
            label="Lý do thay đổi (nhật ký kiểm toán)"
            className="sm:col-span-2"
          >
            <input
              id="bulk-bank-reason"
              type="text"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
              }}
              placeholder="Ghi chú lý do phục vụ nhật ký kiểm toán..."
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>
      </form>
    </Modal>
  );
};
