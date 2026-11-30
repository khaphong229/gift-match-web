'use client';

/**
 * Các hộp thoại Thêm / Sửa đơn lẻ (`AdminBankFormModal`) và Nhập hàng loạt (`AdminBulkBanksModal`)
 * cho màn hình Quản lý Ngân hàng hỗ trợ Rút tiền (`/admin/banks`).
 * Bảo toàn tuyệt đối chữ số `0` đầu của `bankBin` và yêu cầu xác nhận trước khi xóa dòng nháp.
 */

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, IconButton, Modal, Toast } from '@/components/ui';
import type {
  AdminBankItemDto,
  AdminBulkBankRowInput,
  AdminBulkBanksInput,
  AdminCreateBankInput,
  AdminUpdateBankInput,
} from '@/features/admin-billing/types/adminM09.types';
import {
  AdminBulkBanksValidation,
  AdminCreateBankValidation,
  AdminUpdateBankValidation,
} from '@/validations/AdminBillingValidation';
import { parseFormInt, trimToNull, trimToUndefined } from '../utils/adminFormParsers';

export type BulkBankDraftRow = AdminBulkBankRowInput & {
  rowId: string;
};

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
  const t = useTranslations('AdminBilling');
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
        setValidationError(issue?.message ?? t('form_validation_failed'));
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
      setValidationError(issue?.message ?? t('form_validation_failed'));
      return;
    }
    props.onSubmitCreate(result.data);
  };

  const alertMessage = validationError ?? props.mutationError;
  const modalSubtitle = editing
    ? t('banks_edit_modal_subtitle', { version: editing.version })
    : t('banks_create_modal_subtitle');

  return (
    <Modal
      isOpen={props.isOpen}
      size="lg"
      onClose={props.onClose}
      title={editing ? t('banks_edit_modal_title') : t('banks_create_modal_title')}
      subtitle={modalSubtitle}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title={t('common_error_title')}
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="admin-bank-bin" className="mb-1 block text-xs font-bold text-[#23272D]">
              {t('banks_field_bin')} *
            </label>
            <input
              id="admin-bank-bin"
              type="text"
              inputMode="numeric"
              readOnly={Boolean(editing)}
              value={draft.bankBin}
              onChange={(e) => {
                patchDraft({ bankBin: e.target.value });
              }}
              placeholder="970436"
              className={`h-10.5 w-full rounded-xl border px-3 font-mono text-sm font-bold outline-none ${
                editing
                  ? 'border-[#ECE6DA] bg-[#F3EFE6] text-[#7D828A]'
                  : 'border-[#ECE6DA] bg-white text-[#23272D] focus:border-[#EF6B5B]'
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="admin-bank-code"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              {t('banks_field_code')} *
            </label>
            <input
              id="admin-bank-code"
              type="text"
              value={draft.bankCode}
              onChange={(e) => {
                patchDraft({ bankCode: e.target.value.toUpperCase() });
              }}
              placeholder="VCB"
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold text-[#23272D] uppercase outline-none focus:border-[#EF6B5B]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-bank-short"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              {t('banks_field_short_name')}
            </label>
            <input
              id="admin-bank-short"
              type="text"
              value={draft.shortName}
              onChange={(e) => {
                patchDraft({ shortName: e.target.value });
              }}
              placeholder="Vietcombank"
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D] outline-none focus:border-[#EF6B5B]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="admin-bank-name"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              {t('banks_field_name')} *
            </label>
            <input
              id="admin-bank-name"
              type="text"
              value={draft.bankName}
              onChange={(e) => {
                patchDraft({ bankName: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D] outline-none focus:border-[#EF6B5B]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-bank-order"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              {t('banks_field_display_order')}
            </label>
            <input
              id="admin-bank-order"
              type="number"
              min={0}
              value={draft.displayOrder}
              onChange={(e) => {
                patchDraft({ displayOrder: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D] outline-none focus:border-[#EF6B5B]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#23272D]">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => {
                patchDraft({ enabled: e.target.checked });
              }}
              className="h-4 w-4 accent-[#EF6B5B]"
            />
            <span>{t('banks_flag_enabled')}</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#23272D]">
            <input
              type="checkbox"
              checked={draft.supportsWithdrawal}
              onChange={(e) => {
                patchDraft({ supportsWithdrawal: e.target.checked });
              }}
              className="h-4 w-4 accent-[#EF6B5B]"
            />
            <span>{t('banks_flag_withdrawal')}</span>
          </label>
        </div>

        <div>
          <label htmlFor="admin-bank-logo" className="mb-1 block text-xs font-bold text-[#23272D]">
            {t('banks_field_logo_url')}
          </label>
          <input
            id="admin-bank-logo"
            type="url"
            value={draft.logoUrl}
            onChange={(e) => {
              patchDraft({ logoUrl: e.target.value });
            }}
            placeholder="https://..."
            className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium text-[#23272D]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-bank-note"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              {t('banks_field_note')}
            </label>
            <input
              id="admin-bank-note"
              type="text"
              value={draft.note}
              onChange={(e) => {
                patchDraft({ note: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium text-[#23272D]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-bank-reason"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              {t('common_audit_reason')}
            </label>
            <input
              id="admin-bank-reason"
              type="text"
              value={draft.reason}
              onChange={(e) => {
                patchDraft({ reason: e.target.value });
              }}
              placeholder={t('common_audit_reason_placeholder')}
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium text-[#23272D]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            {t('common_save')}
          </Button>
        </div>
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
  const t = useTranslations('AdminBilling');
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
      setValidationError(t('banks_bulk_paste_empty'));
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
      setValidationError(issue?.message ?? t('form_validation_failed'));
      return;
    }

    props.onSubmitBulk(result.data);
  };

  const alertMessage = validationError ?? props.mutationError;

  return (
    <Modal
      isOpen={props.isOpen}
      size="xl"
      onClose={props.onClose}
      title={t('banks_bulk_modal_title')}
      subtitle={t('banks_bulk_modal_subtitle')}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title={t('common_error_title')}
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
          <label htmlFor="bulk-bank-paste" className="mb-1 block text-xs font-bold text-[#23272D]">
            {t('banks_bulk_paste_label')}
          </label>
          <textarea
            id="bulk-bank-paste"
            rows={3}
            value={pasteBuffer}
            onChange={(e) => {
              setPasteBuffer(e.target.value);
            }}
            placeholder="970436,VCB,Vietcombank,true"
            className="w-full rounded-xl border border-[#ECE6DA] bg-white p-2.5 font-mono text-xs text-[#23272D] outline-none focus:border-[#EF6B5B]"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleParsePaste}>
                {t('banks_bulk_parse_btn')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<AppIcon name="plus" size={14} />}
                onClick={handleAddEmptyRow}
              >
                {t('banks_bulk_add_row_btn')}
              </Button>
            </div>

            {props.draftRows.length > 0 && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<AppIcon name="trash" size={14} />}
                onClick={props.onRequestClearDrafts}
              >
                {t('banks_bulk_clear_btn', { count: props.draftRows.length })}
              </Button>
            )}
          </div>
        </div>

        {props.draftRows.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-[#ECE6DA]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#ECE6DA] bg-[#FCF9F2] font-bold text-[#7D828A] uppercase">
                <tr>
                  <th className="px-2.5 py-2">{t('banks_field_bin')}</th>
                  <th className="px-2.5 py-2">{t('banks_field_code')}</th>
                  <th className="px-2.5 py-2">{t('banks_field_name')}</th>
                  <th className="px-2.5 py-2 text-center">{t('banks_flag_withdrawal')}</th>
                  <th className="px-2.5 py-2 text-right">{t('common_actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE6DA] bg-white">
                {props.draftRows.map((row) => (
                  <tr key={row.rowId}>
                    <td className="px-2 py-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={t('banks_field_bin')}
                        value={row.bankBin}
                        onChange={(e) => {
                          handleUpdateRow(row.rowId, { bankBin: e.target.value });
                        }}
                        className="h-9 w-28 rounded-lg border border-[#ECE6DA] px-2 font-mono text-xs font-bold"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="text"
                        aria-label={t('banks_field_code')}
                        value={row.bankCode}
                        onChange={(e) => {
                          handleUpdateRow(row.rowId, { bankCode: e.target.value.toUpperCase() });
                        }}
                        className="h-9 w-24 rounded-lg border border-[#ECE6DA] px-2 text-xs font-bold uppercase"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="text"
                        aria-label={t('banks_field_name')}
                        value={row.bankName}
                        onChange={(e) => {
                          handleUpdateRow(row.rowId, { bankName: e.target.value });
                        }}
                        className="h-9 w-full min-w-44 rounded-lg border border-[#ECE6DA] px-2 text-xs"
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        aria-label={t('banks_flag_withdrawal')}
                        checked={row.supportsWithdrawal}
                        onChange={(e) => {
                          handleUpdateRow(row.rowId, { supportsWithdrawal: e.target.checked });
                        }}
                        className="h-4 w-4 accent-[#EF6B5B]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex items-center justify-end">
                        <IconButton
                          icon="trash"
                          variant="danger"
                          label={t('common_delete')}
                          onClick={() => {
                            props.onRequestRemoveDraftRow(row);
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div>
          <label htmlFor="bulk-bank-reason" className="mb-1 block text-xs font-bold text-[#23272D]">
            {t('common_audit_reason')}
          </label>
          <input
            id="bulk-bank-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            placeholder={t('common_audit_reason_placeholder')}
            className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium text-[#23272D]"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={props.draftRows.length === 0}
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            {t('banks_bulk_submit_btn', { count: props.draftRows.length })}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
