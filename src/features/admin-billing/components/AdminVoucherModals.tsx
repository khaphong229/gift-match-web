'use client';

/**
 * Các hộp thoại thuộc Mục 6 — Quản lý Kho Voucher & Lịch sử sử dụng (`/admin/vouchers`):
 * - `AdminVoucherFormModal`: Tạo mới / Chỉnh sửa chương trình voucher (`POST / PATCH /admin/vouchers`),
 *   tự động khóa `costCoin`, `validFrom`, `benefit`, `conditions` và cấm rút ngắn `validUntil` khi `issuedCount > 0`.
 * - `AdminVoucherImportCodesModal`: Nhập hàng loạt mã voucher (`POST /admin/vouchers/:id/codes/import`),
 *   bắt buộc qua `AdminDeleteConfirmModal` khi xóa trắng danh sách mã nháp.
 * - `AdminVoucherDetailModal`: Hiển thị chi tiết tồn kho mã (`availablePoolCodes`, `assignedPoolCodes`, `totalPoolCodes`).
 */

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert, Modal } from '@/components/ui';
import type {
  AdminCreateVoucherInput,
  AdminImportVoucherCodesInput,
  AdminUpdateVoucherInput,
  AdminVoucherItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import {
  AdminVoucherFormValidation,
  AdminVoucherImportCodesValidation,
} from '@/validations/AdminBillingValidation';
import {
  parseFormFloat,
  parseFormInt,
  parseNullableFormInt,
  trimToNull,
  trimToUndefined,
} from '../utils/adminFormParsers';

type EditableVoucherStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED';
type VoucherDiscountType = 'PERCENT' | 'FIXED_VND' | 'GIFT_ITEM';

type VoucherFormDraft = {
  codePrefix: string;
  title: string;
  description: string;
  sourceType: 'INTERNAL' | 'THIRD_PARTY';
  partnerName: string;
  partnerLicenseRef: string;
  costCoin: string;
  quantity: string;
  maxPerUser: string;
  validFrom: string;
  validUntil: string;
  discountType: VoucherDiscountType;
  discountValue: string;
  maxDiscountVnd: string;
  minOrderVnd: string;
  termsText: string;
  status: EditableVoucherStatus;
  reason: string;
};

/**
 * Formats an optional numeric DTO field into a form input string.
 *
 * @param value - Optional numeric value.
 * @returns Stringified number or empty string.
 */
const toOptionalNumericInput = (value: number | null | undefined): string =>
  typeof value === 'number' ? String(value) : '';

/**
 * Converts ISO string to `datetime-local` format (`YYYY-MM-DDTHH:mm`).
 *
 * @param iso - ISO date string.
 * @returns Local datetime string.
 */
const toLocalInput = (iso: string | undefined): string => {
  if (!iso) {
    return '';
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return '';
  }
  return d.toISOString().slice(0, 16);
};

/**
 * Resolves initial editable status for a voucher form.
 *
 * @param rawStatus - Existing voucher status.
 * @returns Editable status value.
 */
const resolveInitialVoucherStatus = (rawStatus: string | undefined): EditableVoucherStatus =>
  rawStatus === 'ACTIVE' || rawStatus === 'PAUSED' ? rawStatus : 'DRAFT';

/**
 * Checks whether updating a voucher with issued codes illegally shortens `validUntil`.
 *
 * @param editing - Existing voucher being edited.
 * @param nextUntilIso - Candidate `validUntil` ISO string.
 * @returns `true` when validity was shortened or invalid.
 */
const isShortenedValidityForIssuedVoucher = (
  editing: AdminVoucherItemDto | null,
  nextUntilIso: string,
): boolean => {
  if (!editing || editing.issuedCount <= 0) {
    return false;
  }
  const prevUntilMs = new Date(editing.validUntil).getTime();
  const nextUntilMs = new Date(nextUntilIso).getTime();
  return Number.isNaN(nextUntilMs) || nextUntilMs < prevUntilMs;
};

/**
 * Builds the `AdminUpdateVoucherInput` payload while omitting locked economic fields if `issuedCount > 0`.
 *
 * @param editing - Existing voucher being edited.
 * @param validated - Validated form fields.
 * @returns `AdminUpdateVoucherInput` payload.
 */
const buildVoucherUpdatePayload = (
  editing: AdminVoucherItemDto,
  validated: AdminCreateVoucherInput,
): AdminUpdateVoucherInput => {
  const basePayload: AdminUpdateVoucherInput = {
    id: editing.id,
    expectedVersion: editing.version,
    title: validated.title,
    description: validated.description,
    partnerName: validated.partnerName,
    partnerLicenseRef: validated.partnerLicenseRef,
    quantity: validated.quantity,
    maxPerUser: validated.maxPerUser,
    validUntil: validated.validUntil,
    status: validated.status,
    reason: validated.reason,
  };

  if (editing.issuedCount > 0) {
    return basePayload;
  }

  return {
    ...basePayload,
    sourceType: validated.sourceType,
    costCoin: validated.costCoin,
    validFrom: validated.validFrom,
    benefit: validated.benefit,
    conditions: validated.conditions,
  };
};

/**
 * Renders the benefit & condition inputs inside `AdminVoucherFormModal`.
 *
 * @param props - Controlled discount/order/terms fields and `hasIssued` lock state.
 * @returns Benefit & condition fieldset.
 */
const VoucherBenefitConditionFields = (props: {
  hasIssued: boolean;
  discountType: VoucherDiscountType;
  discountValue: string;
  maxDiscountVnd: string;
  minOrderVnd: string;
  description: string;
  termsText: string;
  onChangeDiscountType: (next: VoucherDiscountType) => void;
  onChangeDiscountValue: (next: string) => void;
  onChangeMaxDiscountVnd: (next: string) => void;
  onChangeMinOrderVnd: (next: string) => void;
  onChangeDescription: (next: string) => void;
  onChangeTermsText: (next: string) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <>
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-3.5 sm:grid-cols-4">
        <div>
          <label htmlFor="vc-disc-type" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('vouchers_field_discount_type')}
          </label>
          <select
            id="vc-disc-type"
            disabled={props.hasIssued}
            value={props.discountType}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'PERCENT' || v === 'FIXED_VND' || v === 'GIFT_ITEM') {
                props.onChangeDiscountType(v);
              }
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-2.5 text-xs font-bold disabled:bg-[#EFECE6]"
          >
            <option value="PERCENT">PERCENT</option>
            <option value="FIXED_VND">FIXED_VND</option>
            <option value="GIFT_ITEM">GIFT_ITEM</option>
          </select>
        </div>

        <div>
          <label htmlFor="vc-disc-val" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('vouchers_field_discount_val')}
          </label>
          <input
            id="vc-disc-val"
            type="number"
            min={0}
            disabled={props.hasIssued}
            value={props.discountValue}
            onChange={(e) => {
              props.onChangeDiscountValue(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold disabled:bg-[#EFECE6]"
          />
        </div>

        <div>
          <label htmlFor="vc-max-disc" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('vouchers_field_max_discount')}
          </label>
          <input
            id="vc-max-disc"
            type="number"
            min={0}
            disabled={props.hasIssued}
            value={props.maxDiscountVnd}
            onChange={(e) => {
              props.onChangeMaxDiscountVnd(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-semibold disabled:bg-[#EFECE6]"
          />
        </div>

        <div>
          <label htmlFor="vc-min-order" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('vouchers_field_min_order')}
          </label>
          <input
            id="vc-min-order"
            type="number"
            min={0}
            disabled={props.hasIssued}
            value={props.minOrderVnd}
            onChange={(e) => {
              props.onChangeMinOrderVnd(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-semibold disabled:bg-[#EFECE6]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="vc-desc" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('plans_field_description')}
          </label>
          <input
            id="vc-desc"
            type="text"
            value={props.description}
            onChange={(e) => {
              props.onChangeDescription(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div>
          <label htmlFor="vc-terms" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('vouchers_field_terms')}
          </label>
          <input
            id="vc-terms"
            type="text"
            disabled={props.hasIssued}
            value={props.termsText}
            onChange={(e) => {
              props.onChangeTermsText(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium disabled:bg-[#EFECE6]"
          />
        </div>
      </div>
    </>
  );
};

/**
 * Builds the initial controlled draft state for `AdminVoucherFormModal`.
 *
 * @param editing - Optional editing voucher DTO.
 * @returns Initial voucher form draft state.
 */
const createInitialVoucherDraft = (editing: AdminVoucherItemDto | null): VoucherFormDraft => {
  if (!editing) {
    const nowIso = new Date().toISOString();
    const untilIso = new Date(Date.now() + 30 * 86_400_000).toISOString();
    return {
      codePrefix: 'GMV',
      title: '',
      description: '',
      sourceType: 'INTERNAL',
      partnerName: '',
      partnerLicenseRef: '',
      costCoin: '200',
      quantity: '100',
      maxPerUser: '1',
      validFrom: toLocalInput(nowIso),
      validUntil: toLocalInput(untilIso),
      discountType: 'PERCENT',
      discountValue: '10',
      maxDiscountVnd: '',
      minOrderVnd: '',
      termsText: '',
      status: 'DRAFT',
      reason: '',
    };
  }

  return {
    codePrefix: editing.codePrefix,
    title: editing.title,
    description: editing.description ?? '',
    sourceType: editing.sourceType,
    partnerName: editing.partnerName ?? '',
    partnerLicenseRef: editing.partnerLicenseRef ?? '',
    costCoin: String(editing.costCoin),
    quantity: String(editing.quantity),
    maxPerUser: String(editing.maxPerUser),
    validFrom: toLocalInput(editing.validFrom),
    validUntil: toLocalInput(editing.validUntil),
    discountType: editing.benefit.discountType,
    discountValue: String(editing.benefit.discountValue),
    maxDiscountVnd: toOptionalNumericInput(editing.benefit.maxDiscountVnd),
    minOrderVnd: toOptionalNumericInput(editing.conditions.minOrderVnd),
    termsText: editing.conditions.termsText ?? '',
    status: resolveInitialVoucherStatus(editing.status),
    reason: '',
  };
};

/**
 * Renders third-party partner name and license inputs when `sourceType === 'THIRD_PARTY'`.
 *
 * @param props - Controlled partner fields and change handlers.
 * @returns Partner metadata fieldset.
 */
const ThirdPartyVoucherPartnerFields = (props: {
  partnerName: string;
  partnerLicenseRef: string;
  onChangePartnerName: (next: string) => void;
  onChangePartnerLicenseRef: (next: string) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="grid grid-cols-1 gap-3.5 rounded-2xl border border-[#F2B544] bg-[#FBF0D9]/60 p-3.5 sm:grid-cols-2">
      <div>
        <label htmlFor="vc-partner" className="mb-1 block text-xs font-bold text-[#1C1F26]">
          {t('vouchers_field_partner_name')} *
        </label>
        <input
          id="vc-partner"
          type="text"
          value={props.partnerName}
          onChange={(e) => {
            props.onChangePartnerName(e.target.value);
          }}
          className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-semibold"
        />
      </div>

      <div>
        <label htmlFor="vc-license" className="mb-1 block text-xs font-bold text-[#1C1F26]">
          {t('vouchers_field_partner_license')} *
        </label>
        <input
          id="vc-license"
          type="text"
          value={props.partnerLicenseRef}
          onChange={(e) => {
            props.onChangePartnerLicenseRef(e.target.value);
          }}
          className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-semibold"
        />
      </div>
    </div>
  );
};

/**
 * Renders the Create / Edit Voucher Campaign modal (`POST / PATCH /admin/vouchers`).
 *
 * @param props - Open state, optional editing voucher, loading/error states, and submit callbacks.
 * @returns Voucher campaign form modal.
 */
export const AdminVoucherFormModal = (props: {
  isOpen: boolean;
  editingVoucher: AdminVoucherItemDto | null;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmitCreate: (input: AdminCreateVoucherInput) => void;
  onSubmitUpdate: (input: AdminUpdateVoucherInput) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const editing = props.editingVoucher;
  const hasIssued = editing !== null && editing.issuedCount > 0;

  const [draft, setDraft] = useState<VoucherFormDraft>(() => createInitialVoucherDraft(editing));
  const [validationError, setValidationError] = useState<string | null>(null);

  const patchDraft = (patch: Partial<VoucherFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const fromDateObj = new Date(draft.validFrom);
    const untilDateObj = new Date(draft.validUntil);
    const fromIso = Number.isNaN(fromDateObj.getTime()) ? '' : fromDateObj.toISOString();
    const untilIso = Number.isNaN(untilDateObj.getTime()) ? '' : untilDateObj.toISOString();

    if (isShortenedValidityForIssuedVoucher(editing, untilIso)) {
      setValidationError(t('vouchers_err_cannot_shorten_validity'));
      return;
    }

    const parsed = AdminVoucherFormValidation.safeParse({
      expectedVersion: editing?.version,
      codePrefix: draft.codePrefix.trim().toUpperCase(),
      title: draft.title.trim(),
      description: trimToNull(draft.description),
      sourceType: draft.sourceType,
      partnerName: trimToNull(draft.partnerName),
      partnerLicenseRef: trimToNull(draft.partnerLicenseRef),
      costCoin: parseFormInt(draft.costCoin, 0),
      quantity: parseFormInt(draft.quantity, 0),
      maxPerUser: parseFormInt(draft.maxPerUser, 1),
      validFrom: fromIso,
      validUntil: untilIso,
      benefit: {
        discountType: draft.discountType,
        discountValue: parseFormFloat(draft.discountValue, 0),
        maxDiscountVnd: parseNullableFormInt(draft.maxDiscountVnd),
      },
      conditions: {
        minOrderVnd: parseNullableFormInt(draft.minOrderVnd),
        termsText: trimToNull(draft.termsText),
      },
      status: draft.status,
      reason: trimToUndefined(draft.reason),
    });

    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      setValidationError(issue?.message ?? t('form_validation_failed'));
      return;
    }

    const createPayload: AdminCreateVoucherInput = {
      codePrefix: parsed.data.codePrefix,
      title: parsed.data.title,
      description: parsed.data.description,
      sourceType: parsed.data.sourceType,
      partnerName: parsed.data.partnerName,
      partnerLicenseRef: parsed.data.partnerLicenseRef,
      costCoin: parsed.data.costCoin,
      quantity: parsed.data.quantity,
      maxPerUser: parsed.data.maxPerUser,
      validFrom: parsed.data.validFrom,
      validUntil: parsed.data.validUntil,
      benefit: parsed.data.benefit,
      conditions: parsed.data.conditions,
      status: draft.status,
      reason: parsed.data.reason,
    };

    if (editing) {
      props.onSubmitUpdate(buildVoucherUpdatePayload(editing, createPayload));
      return;
    }

    props.onSubmitCreate(createPayload);
  };

  const alertMessage = validationError ?? props.error;
  const modalSubtitle = editing
    ? `${editing.codePrefix} · v${editing.version} · ${t('vouchers_issued_count', { count: editing.issuedCount })}`
    : t('vouchers_create_modal_subtitle');

  return (
    <Modal
      isOpen={props.isOpen}
      size="xl"
      onClose={props.onClose}
      title={editing ? t('vouchers_edit_modal_title') : t('vouchers_create_modal_title')}
      subtitle={modalSubtitle}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {hasIssued && (
          <InlineAlert
            variant="warning"
            title={t('vouchers_issued_lock_title')}
            message={t('vouchers_issued_lock_desc')}
          />
        )}

        {alertMessage !== null && (
          <InlineAlert variant="error" title={t('common_error_title')} message={alertMessage} />
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="vc-prefix" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_field_prefix')} *
            </label>
            <input
              id="vc-prefix"
              type="text"
              readOnly={Boolean(editing)}
              value={draft.codePrefix}
              onChange={(e) => {
                patchDraft({ codePrefix: e.target.value.toUpperCase() });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 font-mono text-sm font-bold uppercase read-only:bg-[#EFECE6]"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="vc-title" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('videos_field_title')} *
            </label>
            <input
              id="vc-title"
              type="text"
              value={draft.title}
              onChange={(e) => {
                patchDraft({ title: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
          <div>
            <label htmlFor="vc-source" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_field_source_type')}
            </label>
            <select
              id="vc-source"
              disabled={hasIssued}
              value={draft.sourceType}
              onChange={(e) => {
                patchDraft({
                  sourceType: e.target.value === 'THIRD_PARTY' ? 'THIRD_PARTY' : 'INTERNAL',
                });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold disabled:bg-[#EFECE6]"
            >
              <option value="INTERNAL">INTERNAL</option>
              <option value="THIRD_PARTY">THIRD_PARTY</option>
            </select>
          </div>

          <div>
            <label htmlFor="vc-cost" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_field_cost_coin')} *
            </label>
            <input
              id="vc-cost"
              type="number"
              min={1}
              disabled={hasIssued}
              value={draft.costCoin}
              onChange={(e) => {
                patchDraft({ costCoin: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#0E7C6B] disabled:bg-[#EFECE6]"
            />
          </div>

          <div>
            <label htmlFor="vc-qty" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_field_quantity')} *
            </label>
            <input
              id="vc-qty"
              type="number"
              min={0}
              value={draft.quantity}
              onChange={(e) => {
                patchDraft({ quantity: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
            />
          </div>

          <div>
            <label htmlFor="vc-max-user" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_field_max_per_user')} *
            </label>
            <input
              id="vc-max-user"
              type="number"
              min={1}
              value={draft.maxPerUser}
              onChange={(e) => {
                patchDraft({ maxPerUser: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
            />
          </div>
        </div>

        {draft.sourceType === 'THIRD_PARTY' && (
          <ThirdPartyVoucherPartnerFields
            partnerName={draft.partnerName}
            partnerLicenseRef={draft.partnerLicenseRef}
            onChangePartnerName={(next) => {
              patchDraft({ partnerName: next });
            }}
            onChangePartnerLicenseRef={(next) => {
              patchDraft({ partnerLicenseRef: next });
            }}
          />
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="vc-from" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_field_valid_from')} *
            </label>
            <input
              id="vc-from"
              type="datetime-local"
              disabled={hasIssued}
              value={draft.validFrom}
              onChange={(e) => {
                patchDraft({ validFrom: e.target.value });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-semibold disabled:bg-[#EFECE6]"
            />
          </div>

          <div>
            <label htmlFor="vc-until" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_field_valid_until')} *
            </label>
            <input
              id="vc-until"
              type="datetime-local"
              value={draft.validUntil}
              onChange={(e) => {
                patchDraft({ validUntil: e.target.value });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-semibold"
            />
          </div>

          <div>
            <label htmlFor="vc-status" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('common_status')} *
            </label>
            <select
              id="vc-status"
              value={draft.status}
              onChange={(e) => {
                patchDraft({ status: resolveInitialVoucherStatus(e.target.value) });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="PAUSED">PAUSED</option>
            </select>
          </div>
        </div>

        <VoucherBenefitConditionFields
          hasIssued={hasIssued}
          discountType={draft.discountType}
          discountValue={draft.discountValue}
          maxDiscountVnd={draft.maxDiscountVnd}
          minOrderVnd={draft.minOrderVnd}
          description={draft.description}
          termsText={draft.termsText}
          onChangeDiscountType={(next) => {
            patchDraft({ discountType: next });
          }}
          onChangeDiscountValue={(next) => {
            patchDraft({ discountValue: next });
          }}
          onChangeMaxDiscountVnd={(next) => {
            patchDraft({ maxDiscountVnd: next });
          }}
          onChangeMinOrderVnd={(next) => {
            patchDraft({ minOrderVnd: next });
          }}
          onChangeDescription={(next) => {
            patchDraft({ description: next });
          }}
          onChangeTermsText={(next) => {
            patchDraft({ termsText: next });
          }}
        />

        <div>
          <label htmlFor="vc-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="vc-reason"
            type="text"
            value={draft.reason}
            onChange={(e) => {
              patchDraft({ reason: e.target.value });
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={props.isSubmitting}>
            {t('common_save')}
          </Button>
        </div>
      </form>
    </Modal>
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
  onSubmit: (input: AdminImportVoucherCodesInput) => void;
}) => {
  const t = useTranslations('AdminBilling');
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
      setValidationError(issue?.message ?? t('form_validation_failed'));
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
      title={t('vouchers_import_modal_title')}
      subtitle={`${props.voucher.codePrefix} — ${props.voucher.title}`}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {alertMessage !== null && (
          <InlineAlert variant="error" title={t('common_error_title')} message={alertMessage} />
        )}

        <div>
          <label htmlFor="vc-import-file" className="mb-1.5 block text-xs font-bold text-[#1C1F26]">
            {t('vouchers_import_file_label')}
          </label>
          <input
            id="vc-import-file"
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            onChange={(e) => {
              void handleFileLoad(e);
            }}
            className="block w-full text-xs font-semibold text-[#1C1F26] file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#0E7C6B] file:px-4 file:py-2 file:text-xs file:font-bold file:text-white"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="vc-import-text" className="text-xs font-bold text-[#1C1F26]">
              {t('vouchers_import_textarea_label')} ({parsedLines.length})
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
                {t('vouchers_import_clear_btn', { count: parsedLines.length })}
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
            className="w-full rounded-xl border border-[#C9C5BD] bg-white p-3 font-mono text-xs text-[#1C1F26]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="vc-batch-ref" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_import_batch_ref')}
            </label>
            <input
              id="vc-batch-ref"
              type="text"
              value={sourceBatchRef}
              onChange={(e) => {
                setSourceBatchRef(e.target.value);
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
            />
          </div>

          <div>
            <label htmlFor="vc-imp-license" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('vouchers_field_partner_license')}
            </label>
            <input
              id="vc-imp-license"
              type="text"
              value={partnerLicenseRef}
              onChange={(e) => {
                setPartnerLicenseRef(e.target.value);
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
            />
          </div>

          <div>
            <label htmlFor="vc-imp-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('common_audit_reason')}
            </label>
            <input
              id="vc-imp-reason"
              type="text"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            {t('common_cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={parsedLines.length === 0}
            isLoading={props.isSubmitting}
          >
            {t('vouchers_import_submit_btn', { count: parsedLines.length })}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/**
 * Renders the Voucher Pool Detail modal (`GET /admin/vouchers/:id`).
 *
 * @param props - Detailed voucher DTO and close handler.
 * @returns Voucher detail modal.
 */
export const AdminVoucherDetailModal = (props: {
  voucher: AdminVoucherItemDto | null;
  onClose: () => void;
}) => {
  const t = useTranslations('AdminBilling');
  const v = props.voucher;

  return (
    <Modal
      isOpen={Boolean(v)}
      size="lg"
      onClose={props.onClose}
      title={t('vouchers_detail_modal_title')}
      subtitle={v ? `${v.codePrefix} — ${v.title}` : ''}
    >
      {v && (
        <div className="flex flex-col gap-4 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-4 sm:grid-cols-4">
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_pool_available')}</p>
              <p className="mt-1 text-lg font-black text-[#0E7C6B]">{v.availablePoolCodes}</p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_pool_assigned')}</p>
              <p className="mt-1 text-lg font-black text-[#1C1F26]">{v.assignedPoolCodes}</p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_pool_total')}</p>
              <p className="mt-1 text-lg font-black text-[#1C1F26]">{v.totalPoolCodes}</p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_pool_remaining_quota')}</p>
              <p className="mt-1 text-lg font-black text-[#1C1F26]">{v.remainingQuota}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E2DED6] p-4 sm:grid-cols-3">
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_field_cost_coin')}</p>
              <div className="mt-1">
                <CoinBadge amount={v.costCoin} size="sm" />
              </div>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_field_valid_from')}</p>
              <p className="mt-1 font-bold text-[#1C1F26]">{formatDateTimeVi(v.validFrom)}</p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_field_valid_until')}</p>
              <p className="mt-1 font-bold text-[#1C1F26]">{formatDateTimeVi(v.validUntil)}</p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_field_source_type')}</p>
              <Badge variant="neutral">{v.sourceType}</Badge>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_field_discount_type')}</p>
              <p className="mt-1 font-bold text-[#1C1F26]">
                {v.benefit.discountType}: {v.benefit.discountValue}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('common_version')}</p>
              <p className="mt-1 font-mono font-bold text-[#1C1F26]">v{v.version}</p>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
