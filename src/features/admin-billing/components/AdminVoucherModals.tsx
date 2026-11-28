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
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, IconButton, InlineAlert, Modal, Toast } from '@/components/ui';
import type {
  AdminCreateVoucherInput,
  AdminImportVoucherCodesInput,
  AdminUpdateVoucherInput,
  AdminVoucherCodeMode,
  AdminVoucherItemDto,
  AdminVoucherPoolCodeItemDto,
  AdminVoucherPoolCodeStatus,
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
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import {
  formatVoucherAutoGenRule,
  generateFormattedVoucherCodes,
  MAX_VOUCHER_AUTO_GENERATE_BATCH,
} from '../utils/voucherCodeGenerator';

type EditableVoucherStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED';
type VoucherDiscountType = 'PERCENT' | 'FIXED_VND' | 'GIFT_ITEM';

type VoucherFormDraft = {
  codePrefix: string;
  title: string;
  description: string;
  sourceType: 'INTERNAL' | 'THIRD_PARTY';
  codeMode: AdminVoucherCodeMode;
  singleCode: string;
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

  const nextSingleCode =
    validated.singleCode && validated.singleCode !== editing.singleCode
      ? validated.singleCode
      : undefined;

  return {
    ...basePayload,
    sourceType: validated.sourceType,
    codeMode: validated.codeMode,
    singleCode: nextSingleCode,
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
            <option value="PERCENT">{t('vouchers_discount_percent')}</option>
            <option value="FIXED_VND">{t('vouchers_discount_fixed_vnd')}</option>
            <option value="GIFT_ITEM">{t('vouchers_discount_gift_item')}</option>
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
      codeMode: 'MULTI_CODE',
      singleCode: '',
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
    codeMode: editing.codeMode,
    singleCode: editing.singleCode ?? '',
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
 * Renders the Promo Code Issuance Mode selector (`SINGLE_CODE` vs `MULTI_CODE`)
 * and the shared promo code input / auto-generator when `SINGLE_CODE` is active.
 *
 * @param props - Controlled `codeMode`, `singleCode`, `codePrefix`, lock state, and callbacks.
 * @returns Code mode selector and optional shared code input panel.
 */
const VoucherCodeModeSection = (props: {
  codeMode: AdminVoucherCodeMode;
  singleCode: string;
  codePrefix: string;
  existingMaskedSingleCode: string | null;
  hasIssued: boolean;
  onChangeCodeMode: (next: AdminVoucherCodeMode) => void;
  onChangeSingleCode: (next: string) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const isSingle = props.codeMode === 'SINGLE_CODE';

  const handleAutoGenSingle = () => {
    const [generated] = generateFormattedVoucherCodes({
      codePrefix: props.codePrefix,
      count: 1,
    });
    if (generated) {
      props.onChangeSingleCode(generated);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-3.5">
      <p className="text-xs font-bold text-[#1C1F26]">{t('vouchers_code_mode_label')} *</p>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          disabled={props.hasIssued}
          onClick={() => {
            props.onChangeCodeMode('SINGLE_CODE');
          }}
          className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isSingle
              ? 'border-[#0E7C6B] bg-[#E8F5F1]'
              : 'border-[#D5D1C8] bg-white hover:border-[#0E7C6B]/50'
          }`}
        >
          <span className="text-xs font-extrabold text-[#1C1F26]">
            {t('vouchers_code_mode_single')}
          </span>
          <span className="text-[11px] font-medium text-[#5B6170]">
            {t('vouchers_code_mode_single_desc')}
          </span>
        </button>

        <button
          type="button"
          disabled={props.hasIssued}
          onClick={() => {
            props.onChangeCodeMode('MULTI_CODE');
          }}
          className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isSingle
              ? 'border-[#D5D1C8] bg-white hover:border-[#0E7C6B]/50'
              : 'border-[#0E7C6B] bg-[#E8F5F1]'
          }`}
        >
          <span className="text-xs font-extrabold text-[#1C1F26]">
            {t('vouchers_code_mode_multi')}
          </span>
          <span className="text-[11px] font-medium text-[#5B6170]">
            {t('vouchers_code_mode_multi_desc')}
          </span>
        </button>
      </div>

      {isSingle && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#C9E3DC] bg-white p-3">
          <label htmlFor="vc-single-code" className="text-xs font-bold text-[#1C1F26]">
            {t('vouchers_field_single_code')} {props.existingMaskedSingleCode === null ? '*' : ''}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="vc-single-code"
              type="text"
              disabled={props.hasIssued}
              value={props.singleCode}
              placeholder={props.existingMaskedSingleCode ?? t('vouchers_single_code_placeholder')}
              onChange={(e) => {
                props.onChangeSingleCode(e.target.value.toUpperCase());
              }}
              className="h-10 flex-1 rounded-xl border border-[#C9C5BD] bg-white px-3 font-mono text-xs font-bold tracking-wider uppercase disabled:bg-[#EFECE6]"
            />
            {!props.hasIssued && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<AppIcon name="sparkle" size={14} />}
                onClick={handleAutoGenSingle}
              >
                {t('vouchers_single_code_generate_btn')}
              </Button>
            )}
          </div>
          {props.existingMaskedSingleCode !== null &&
            !props.hasIssued &&
            props.singleCode.trim().length === 0 && (
              <p className="text-[11px] font-semibold text-[#0E7C6B]">
                {t('vouchers_single_code_current_hint', {
                  masked: props.existingMaskedSingleCode,
                })}
              </p>
            )}
          <p className="text-[11px] font-medium text-[#5B6170]">
            {t('vouchers_single_code_quota_hint')}
          </p>
        </div>
      )}
    </div>
  );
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
  onDismissError?: () => void;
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

    const existingHasSingleCode =
      editing !== null && editing.codeMode === 'SINGLE_CODE' && editing.singleCodeMasked !== null;
    const normalizedSingleCode =
      draft.codeMode === 'SINGLE_CODE' ? trimToNull(draft.singleCode.toUpperCase()) : null;

    const parsed = AdminVoucherFormValidation.safeParse({
      expectedVersion: editing?.version,
      codePrefix: draft.codePrefix.trim().toUpperCase(),
      title: draft.title.trim(),
      description: trimToNull(draft.description),
      sourceType: draft.sourceType,
      codeMode: draft.codeMode,
      singleCode: normalizedSingleCode,
      requireSingleCode: draft.codeMode === 'SINGLE_CODE' && !existingHasSingleCode,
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
      codeMode: parsed.data.codeMode ?? 'MULTI_CODE',
      singleCode: parsed.data.singleCode ?? undefined,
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

        <VoucherCodeModeSection
          codeMode={draft.codeMode}
          singleCode={draft.singleCode}
          codePrefix={draft.codePrefix}
          existingMaskedSingleCode={editing?.singleCodeMasked ?? null}
          hasIssued={hasIssued}
          onChangeCodeMode={(next) => {
            patchDraft({ codeMode: next });
          }}
          onChangeSingleCode={(next) => {
            patchDraft({ singleCode: next });
          }}
        />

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
              <option value="INTERNAL">{t('vouchers_source_internal')}</option>
              <option value="THIRD_PARTY">{t('vouchers_source_third_party')}</option>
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
              <option value="DRAFT">{t('status_draft')}</option>
              <option value="ACTIVE">{t('status_active')}</option>
              <option value="PAUSED">{t('status_paused')}</option>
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
  const t = useTranslations('AdminBilling');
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
      props.onValidationError(t('vouchers_import_autogen_invalid_count'));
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
    <div className="flex flex-col gap-2.5 rounded-2xl border border-[#C9E3DC] bg-[#F2FAF7] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-[#0E7C6B]">
            {t('vouchers_import_autogen_title')}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#5B6170]">
            {t('vouchers_import_autogen_rule', { rule: rulePreview })}
          </p>
        </div>
        <span className="rounded-lg border border-[#B8DDD3] bg-white px-2.5 py-1 font-mono text-xs font-extrabold text-[#0E7C6B]">
          {rulePreview}
        </span>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
        <div className="sm:w-48">
          <label htmlFor="vc-autogen-count" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('vouchers_import_autogen_count_label')}
          </label>
          <input
            id="vc-autogen-count"
            type="number"
            min={1}
            max={MAX_VOUCHER_AUTO_GENERATE_BATCH}
            value={countInput}
            onChange={(e) => {
              setCountInput(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-extrabold text-[#1C1F26]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {presetCounts.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setCountInput(String(preset));
              }}
              className="h-9 rounded-xl border border-[#C9C5BD] bg-white px-2.5 text-xs font-bold text-[#1C1F26] hover:border-[#0E7C6B] hover:text-[#0E7C6B]"
            >
              +{preset}
            </button>
          ))}
          {remainingQuotaGap > 0 && remainingQuotaGap <= MAX_VOUCHER_AUTO_GENERATE_BATCH && (
            <button
              type="button"
              onClick={() => {
                setCountInput(String(remainingQuotaGap));
              }}
              className="h-9 rounded-xl border border-[#0E7C6B] bg-white px-2.5 text-xs font-bold text-[#0E7C6B]"
            >
              {t('vouchers_import_autogen_fill_remaining', { count: remainingQuotaGap })}
            </button>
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
            {t('vouchers_import_autogen_btn', { count: displayCount })}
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

type PoolCodeFilterTab = 'ALL' | 'UNUSED' | 'USED' | 'VOIDED';
const POOL_CODES_PAGE_SIZE = 15;

/**
 * Copies a promo code string to the clipboard safely.
 *
 * @param text - Code string to copy.
 * @returns `true` if clipboard write succeeded.
 */
const copyPoolCodeSafely = async (text: string): Promise<boolean> => {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Checks whether a pool code item matches the selected usage filter tab.
 *
 * @param item - Pool code record.
 * @param tab - Active filter tab.
 * @returns `true` if the item belongs to `tab`.
 */
const matchesPoolCodeTab = (item: AdminVoucherPoolCodeItemDto, tab: PoolCodeFilterTab): boolean => {
  if (tab === 'UNUSED') {
    return item.status === 'AVAILABLE' && !item.isUsed;
  }
  if (tab === 'USED') {
    return item.isUsed || item.status === 'ISSUED' || item.status === 'REDEEMED';
  }
  if (tab === 'VOIDED') {
    return item.status === 'VOIDED' || item.status === 'EXPIRED';
  }
  return true;
};

/**
 * Checks whether a pool code item matches the free-text search query.
 *
 * @param item - Pool code record.
 * @param normalizedQuery - Lowercase trimmed search query.
 * @returns `true` if matching or when query is empty.
 */
const matchesPoolCodeSearch = (
  item: AdminVoucherPoolCodeItemDto,
  normalizedQuery: string,
): boolean => {
  if (normalizedQuery.length === 0) {
    return true;
  }
  const userToken = item.issuedToUserId === null ? '' : String(item.issuedToUserId);
  const batchToken = (item.sourceBatchRef ?? '').toLowerCase();
  return (
    item.code.toLowerCase().includes(normalizedQuery) ||
    item.maskedCode.toLowerCase().includes(normalizedQuery) ||
    batchToken.includes(normalizedQuery) ||
    userToken.includes(normalizedQuery)
  );
};

/**
 * Renders the usage status badge for an individual pool code row.
 *
 * @param props - Pool code lifecycle `status`.
 * @returns Localized `Badge` component.
 */
const PoolCodeStatusBadge = (props: { status: AdminVoucherPoolCodeStatus }) => {
  const t = useTranslations('AdminBilling');

  if (props.status === 'AVAILABLE') {
    return <Badge variant="success">{t('vouchers_pool_status_unused')}</Badge>;
  }
  if (props.status === 'REDEEMED') {
    return <Badge variant="primary">{t('vouchers_pool_status_redeemed')}</Badge>;
  }
  if (props.status === 'ISSUED') {
    return <Badge variant="warning">{t('vouchers_pool_status_issued')}</Badge>;
  }
  return <Badge variant="neutral">{t('vouchers_pool_status_voided')}</Badge>;
};

/**
 * Renders a single row inside the pool-code inventory table.
 *
 * @param props - Pool code item, code visibility toggle, copied indicator, and copy callback.
 * @returns Table row element.
 */
const VoucherPoolCodeTableRow = (props: {
  item: AdminVoucherPoolCodeItemDto;
  showFullCode: boolean;
  isCopied: boolean;
  onCopy: (item: AdminVoucherPoolCodeItemDto) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const shownCode = props.showFullCode ? props.item.code : props.item.maskedCode;
  const timestamp = props.item.redeemedAt ?? props.item.issuedAt ?? props.item.createdAt;
  const channelLabel =
    props.item.channel === 'LUCKY_SPIN'
      ? t('vouchers_pool_channel_spin')
      : t('vouchers_pool_channel_wallet');

  return (
    <tr className="hover:bg-[#FAF8F4]">
      <td className="px-2.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-extrabold tracking-wider text-[#1C1F26]">
            {shownCode}
          </span>
          <IconButton
            icon={props.isCopied ? 'check' : 'copy'}
            variant={props.isCopied ? 'success' : 'neutral'}
            size="sm"
            label={props.isCopied ? t('vouchers_pool_copied') : t('vouchers_pool_copy_btn')}
            onClick={() => {
              props.onCopy(props.item);
            }}
          />
        </div>
        {props.item.sourceBatchRef && (
          <p className="mt-0.5 text-[11px] text-[#5B6170]">
            {t('vouchers_pool_batch_prefix', { batch: props.item.sourceBatchRef })}
          </p>
        )}
      </td>

      <td className="px-2.5 py-2.5">
        <PoolCodeStatusBadge status={props.item.status} />
      </td>

      <td className="px-2.5 py-2.5 text-xs">
        {props.item.issuedToUserId === null ? (
          <span className="text-[#5B6170]">{t('vouchers_pool_unassigned')}</span>
        ) : (
          <div>
            <p className="font-bold text-[#1C1F26]">User #{props.item.issuedToUserId}</p>
            <p className="text-[11px] text-[#5B6170]">{channelLabel}</p>
          </div>
        )}
      </td>

      <td className="px-2.5 py-2.5 text-[11px] font-medium text-[#5B6170]">
        {formatDateTimeVi(timestamp)}
      </td>
    </tr>
  );
};

/**
 * Renders an inline discount code with a compact copy button for table rows (`SINGLE_CODE`).
 *
 * @param props - Decrypted `code` (when available) and fallback `maskedCode`.
 * @returns Compact inline code & copy action.
 */
export const InlineVoucherCodeCopyBadge = (props: {
  code: string | null;
  maskedCode: string | null;
}) => {
  const t = useTranslations('AdminBilling');
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const timerId = isCopied
      ? window.setTimeout(() => {
          setIsCopied(false);
        }, 2000)
      : null;
    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [isCopied]);

  const displayCode = props.code ?? props.maskedCode;
  if (!displayCode) {
    return null;
  }

  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
      <span className="font-mono text-[11px] font-extrabold tracking-wider text-[#0E7C6B] select-all">
        {displayCode}
      </span>
      {props.code && (
        <IconButton
          icon={isCopied ? 'check' : 'copy'}
          variant={isCopied ? 'success' : 'neutral'}
          size="sm"
          label={isCopied ? t('vouchers_pool_copied') : t('vouchers_pool_copy_btn')}
          onClick={async () => {
            setIsCopied(await copyPoolCodeSafely(props.code ?? ''));
          }}
        />
      )}
    </div>
  );
};

/**
 * Renders the dedicated issued discount code section inside `AdminVoucherDetailModal` for `SINGLE_CODE` vouchers,
 * allowing Admin to view the full code, toggle masking, and copy the discount code with 1 click.
 *
 * @param props - Decrypted `code` and `maskedCode`.
 * @returns Highlighted single-code display & copy card.
 */
const VoucherSingleCodeInspector = (props: { code: string | null; maskedCode: string | null }) => {
  const t = useTranslations('AdminBilling');
  const [showFullCode, setShowFullCode] = useState(true);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const timerId = isCopied
      ? window.setTimeout(() => {
          setIsCopied(false);
        }, 2000)
      : null;
    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [isCopied]);

  const shownCode =
    showFullCode && props.code ? props.code : (props.maskedCode ?? props.code ?? '—');

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E2DED6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-[#1C1F26]">
            {t('vouchers_single_code_section_title')}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-[#5B6170]">
            {t('vouchers_single_code_section_desc')}
          </p>
        </div>
        {props.code && props.maskedCode && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<AppIcon name="eye" size={14} />}
            onClick={() => {
              setShowFullCode((prev) => !prev);
            }}
          >
            {showFullCode ? t('vouchers_pool_hide_codes') : t('vouchers_pool_show_codes')}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9E3DC] bg-[#F2FBF8] px-4 py-3">
        <span className="font-mono text-base font-black tracking-wider text-[#0E7C6B] select-all">
          {shownCode}
        </span>
        {props.code && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<AppIcon name={isCopied ? 'check' : 'copy'} size={14} />}
            onClick={async () => {
              setIsCopied(await copyPoolCodeSafely(props.code ?? ''));
            }}
          >
            {isCopied ? t('vouchers_single_code_copied') : t('vouchers_single_code_copy_btn')}
          </Button>
        )}
      </div>
    </div>
  );
};

/**
 * Renders the interactive warehouse code list (Unused vs Used filter tabs, search, reveal toggle,
 * and pagination) inside `AdminVoucherDetailModal` for `MULTI_CODE` vouchers.
 *
 * @param props - Pool codes array and optional quick-import trigger.
 * @returns Detailed pool-code inspector panel.
 */
const VoucherPoolCodesInspector = (props: {
  poolCodes: readonly AdminVoucherPoolCodeItemDto[];
  onOpenImport?: () => void;
}) => {
  const t = useTranslations('AdminBilling');
  const [activeTab, setActiveTab] = useState<PoolCodeFilterTab>('ALL');
  const [searchText, setSearchText] = useState('');
  const [showFullCode, setShowFullCode] = useState(true);
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const unusedCount = props.poolCodes.filter((item) => matchesPoolCodeTab(item, 'UNUSED')).length;
  const usedCount = props.poolCodes.filter((item) => matchesPoolCodeTab(item, 'USED')).length;
  const voidedCount = props.poolCodes.filter((item) => matchesPoolCodeTab(item, 'VOIDED')).length;

  const normalizedQuery = searchText.trim().toLowerCase();
  const filtered = props.poolCodes.filter(
    (item) => matchesPoolCodeTab(item, activeTab) && matchesPoolCodeSearch(item, normalizedQuery),
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / POOL_CODES_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filtered.slice(
    (safePage - 1) * POOL_CODES_PAGE_SIZE,
    safePage * POOL_CODES_PAGE_SIZE,
  );

  const handleSelectTab = (nextTab: PoolCodeFilterTab) => {
    setActiveTab(nextTab);
    setPage(1);
  };

  useEffect(() => {
    const timerId = copiedId
      ? window.setTimeout(() => {
          setCopiedId(null);
        }, 2000)
      : null;
    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [copiedId]);

  const handleCopyItem = async (item: AdminVoucherPoolCodeItemDto) => {
    const ok = await copyPoolCodeSafely(item.code);
    if (ok) {
      setCopiedId(item.id);
    }
  };

  const filterTabs: { key: PoolCodeFilterTab; label: string; visible: boolean }[] = [
    {
      key: 'ALL',
      label: t('vouchers_pool_tab_all', { count: props.poolCodes.length }),
      visible: true,
    },
    { key: 'UNUSED', label: t('vouchers_pool_tab_unused', { count: unusedCount }), visible: true },
    { key: 'USED', label: t('vouchers_pool_tab_used', { count: usedCount }), visible: true },
    {
      key: 'VOIDED',
      label: t('vouchers_pool_tab_voided', { count: voidedCount }),
      visible: voidedCount > 0,
    },
  ];

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E2DED6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-[#1C1F26]">{t('vouchers_pool_section_title')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<AppIcon name="eye" size={14} />}
            onClick={() => {
              setShowFullCode((prev) => !prev);
            }}
          >
            {showFullCode ? t('vouchers_pool_hide_codes') : t('vouchers_pool_show_codes')}
          </Button>
          {props.onOpenImport && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<AppIcon name="plus" size={14} />}
              onClick={props.onOpenImport}
            >
              {t('vouchers_pool_import_more_btn')}
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs
            .filter((tab) => tab.visible)
            .map((tab) => (
              <Button
                key={tab.key}
                type="button"
                size="sm"
                variant={activeTab === tab.key ? 'primary' : 'outline'}
                onClick={() => {
                  handleSelectTab(tab.key);
                }}
              >
                {tab.label}
              </Button>
            ))}
        </div>

        <input
          type="search"
          value={searchText}
          placeholder={t('vouchers_pool_search_placeholder')}
          onChange={(e) => {
            setSearchText(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-xl border border-[#C9C5BD] bg-[#FAF8F4] px-3 text-xs font-medium text-[#1C1F26] sm:w-64"
        />
      </div>

      {pagedItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D5D1C8] bg-[#FAF8F4] px-4 py-6 text-center text-xs font-semibold text-[#5B6170]">
          {props.poolCodes.length === 0
            ? t('vouchers_pool_empty_all')
            : t('vouchers_pool_empty_filtered')}
        </div>
      ) : (
        <div className="max-h-72 overflow-x-auto overflow-y-auto rounded-xl border border-[#E2DED6]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[#FAF8F4] text-[11px] font-bold text-[#5B6170] uppercase">
              <tr className="border-b border-[#E2DED6]">
                <th className="px-2.5 py-2.5">{t('vouchers_pool_col_code')}</th>
                <th className="px-2.5 py-2.5">{t('vouchers_pool_col_status')}</th>
                <th className="px-2.5 py-2.5">{t('vouchers_pool_col_recipient')}</th>
                <th className="px-2.5 py-2.5">{t('vouchers_pool_col_time')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DED6]">
              {pagedItems.map((item) => (
                <VoucherPoolCodeTableRow
                  key={item.id}
                  item={item}
                  showFullCode={showFullCode}
                  isCopied={copiedId === item.id}
                  onCopy={(target) => {
                    void handleCopyItem(target);
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > POOL_CODES_PAGE_SIZE && (
        <div className="flex items-center justify-between pt-1 text-xs font-semibold text-[#5B6170]">
          <span>
            {t('vouchers_pool_page_indicator', {
              page: safePage,
              totalPages,
              total: filtered.length,
            })}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => {
                setPage(Math.max(1, safePage - 1));
              }}
            >
              ‹
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => {
                setPage(Math.min(totalPages, safePage + 1));
              }}
            >
              ›
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Renders the Voucher Pool Detail modal (`GET /admin/vouchers/:id`).
 *
 * @param props - Detailed voucher DTO, optional quick-import trigger, and close handler.
 * @returns Voucher detail modal.
 */
export const AdminVoucherDetailModal = (props: {
  voucher: AdminVoucherItemDto | null;
  onOpenImport?: (voucher: AdminVoucherItemDto) => void;
  onClose: () => void;
}) => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();
  const v = props.voucher;

  return (
    <Modal
      isOpen={Boolean(v)}
      size="xl"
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
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <Badge variant="neutral">{labels.formatVoucherSourceType(v.sourceType)}</Badge>
                <Badge variant={v.codeMode === 'SINGLE_CODE' ? 'primary' : 'neutral'}>
                  {v.codeMode === 'SINGLE_CODE'
                    ? t('vouchers_badge_single_code')
                    : t('vouchers_badge_multi_code')}
                </Badge>
              </div>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('vouchers_field_discount_type')}</p>
              <p className="mt-1 font-bold text-[#1C1F26]">
                {labels.formatVoucherDiscountType(v.benefit.discountType)}:{' '}
                {v.benefit.discountValue}
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#5B6170]">{t('common_version')}</p>
              <p className="mt-1 font-mono font-bold text-[#1C1F26]">v{v.version}</p>
            </div>
          </div>

          {v.codeMode === 'SINGLE_CODE' && (
            <VoucherSingleCodeInspector
              key={`single-insp-${v.id}-${v.version}`}
              code={v.singleCode}
              maskedCode={v.singleCodeMasked}
            />
          )}

          {v.codeMode === 'MULTI_CODE' && (
            <VoucherPoolCodesInspector
              key={`pool-insp-${v.id}-${v.version}`}
              poolCodes={v.poolCodes}
              onOpenImport={
                props.onOpenImport
                  ? () => {
                      props.onOpenImport?.(v);
                    }
                  : undefined
              }
            />
          )}
        </div>
      )}
    </Modal>
  );
};
