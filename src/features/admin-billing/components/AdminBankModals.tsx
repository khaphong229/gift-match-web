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
import { Button, IconButton, InlineAlert, Modal } from '@/components/ui';
import type {
  AdminBankItemDto,
  AdminBulkBankRowInput,
  AdminBulkBanksInput,
  AdminCreateBankInput,
  AdminUpdateBankInput,
} from '@/features/admin-billing/types/adminM09.types';
import {
  parseFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import {
  AdminBulkBanksValidation,
  AdminCreateBankValidation,
  AdminUpdateBankValidation,
} from '@/validations/AdminBillingValidation';

export type BulkBankDraftRow = AdminBulkBankRowInput & {
  rowId: string;
};

const SINGLE_BANK_FORM_ID = 'admin-bank-single-form';
const BULK_BANKS_FORM_ID = 'admin-bank-bulk-form';

/**
 * Converts a single JSON object item into a `BulkBankDraftRow` when valid.
 *
 * @param item - Raw JSON array element.
 * @param index - 1-based row index.
 * @returns Draft row or `null`.
 */
const parseBulkBankJsonRow = (item: unknown, index: number): BulkBankDraftRow | null => {
  if (typeof item !== 'object' || item === null || Array.isArray(item)) {
    return null;
  }
  const rec: Record<string, unknown> = { ...item };
  const bankBin = typeof rec.bankBin === 'string' ? rec.bankBin.trim() : '';
  const bankCode = typeof rec.bankCode === 'string' ? rec.bankCode.trim().toUpperCase() : '';
  const bankName = typeof rec.bankName === 'string' ? rec.bankName.trim() : '';
  if (bankBin.length === 0 && bankCode.length === 0) {
    return null;
  }
  const withdrawal = typeof rec.supportsWithdrawal === 'boolean' ? rec.supportsWithdrawal : true;
  return {
    rowId: `json-${index}-${bankBin}`,
    bankBin,
    bankCode,
    bankName,
    shortName: typeof rec.shortName === 'string' ? rec.shortName.trim() : null,
    enabled: typeof rec.enabled === 'boolean' ? rec.enabled : true,
    supportsWithdrawal: withdrawal,
    source: 'MANUAL_ADMIN_ENTRY',
    displayOrder: index,
  };
};

/**
 * Parses a JSON array string into `BulkBankDraftRow` items.
 *
 * @param trimmed - Trimmed JSON array text.
 * @returns Parsed draft rows or empty array on invalid JSON.
 */
const parseBulkBankJsonText = (trimmed: string): BulkBankDraftRow[] => {
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const rows: BulkBankDraftRow[] = [];
    let index = 0;
    for (const item of parsed) {
      index += 1;
      const row = parseBulkBankJsonRow(item, index);
      if (row) {
        rows.push(row);
      }
    }
    return rows;
  } catch {
    return [];
  }
};

/**
 * Parses CSV lines (`bankBin,bankCode,bankName,supportsWithdrawal`) into draft rows.
 *
 * @param trimmed - Trimmed CSV text.
 * @returns Parsed draft rows.
 */
const parseBulkBankCsvText = (trimmed: string): BulkBankDraftRow[] => {
  const lines = trimmed.split(/\r?\n/u);
  const rows: BulkBankDraftRow[] = [];
  let lineIndex = 0;
  for (const line of lines) {
    const cleanLine = line.trim();
    if (cleanLine.length === 0 || cleanLine.toLowerCase().startsWith('bankbin,')) {
      continue;
    }
    const cols = cleanLine.split(',').map((part) => part.trim());
    const bankBin = cols[0] ?? '';
    const bankCode = (cols[1] ?? '').toUpperCase();
    const bankName = cols[2] ?? bankCode;
    const withdrawalFlag = (cols[3] ?? 'true').toLowerCase() !== 'false';
    lineIndex += 1;
    rows.push({
      rowId: `csv-${lineIndex}-${bankBin}`,
      bankBin,
      bankCode,
      bankName,
      shortName: bankCode,
      enabled: true,
      supportsWithdrawal: withdrawalFlag,
      source: 'MANUAL_ADMIN_ENTRY',
      displayOrder: lineIndex,
    });
  }
  return rows;
};

/**
 * Parses pasted CSV lines or JSON array into bulk draft rows.
 *
 * @param rawText - Pasted CSV or JSON text.
 * @returns Array of `BulkBankDraftRow`.
 */
const parseBulkBankPasteText = (rawText: string): BulkBankDraftRow[] => {
  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return [];
  }
  return trimmed.startsWith('[') ? parseBulkBankJsonText(trimmed) : parseBulkBankCsvText(trimmed);
};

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

  const patchDraft = (patch: Partial<SingleBankFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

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
    : 'Thiết lập cờ hỗ trợ chi hộ rút tiền qua Tingee và tự động gia hạn trích nợ.';

  return (
    <Modal
      isOpen={props.isOpen}
      size="lg"
      closeOnBackdrop={!props.isSubmitting}
      onClose={props.onClose}
      title={editing ? 'Chỉnh sửa ngân hàng hỗ trợ' : 'Thêm ngân hàng hỗ trợ'}
      subtitle={modalSubtitle}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={SINGLE_BANK_FORM_ID}
            variant="primary"
            size="sm"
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
        enabled: true,
        supportsWithdrawal: true,
        source: 'MANUAL_ADMIN_ENTRY',
        displayOrder: props.draftRows.length + 1,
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
        enabled: row.enabled,
        supportsWithdrawal: row.supportsWithdrawal,
        source: row.source ?? 'MANUAL_ADMIN_ENTRY',
        displayOrder: row.displayOrder ?? idx + 1,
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
          className={`${ADMIN_INPUT_CLASS} h-9! w-28 px-2.5 font-mono text-xs font-semibold`}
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
          className={`${ADMIN_INPUT_CLASS} h-9! w-24 px-2.5 text-xs font-semibold uppercase`}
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
          className={`${ADMIN_INPUT_CLASS} h-9! px-2.5 text-xs`}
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
      subtitle="Dán dữ liệu CSV/JSON hoặc thêm dòng thủ công, bảo toàn số 0 đầu của mã BIN."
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
          description="Định dạng CSV: mã BIN, mã ngân hàng, tên ngân hàng, hỗ trợ rút tiền (true/false)."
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
              placeholder="970436,VCB,Vietcombank,true"
              className={`${ADMIN_INPUT_CLASS} h-auto py-2.5 font-mono text-xs`}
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
