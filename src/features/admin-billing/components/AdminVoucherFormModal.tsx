'use client';

/**
 * Hộp thoại Tạo mới / Chỉnh sửa chương trình ưu đãi (`POST / PATCH /admin/vouchers`),
 * tự động khóa `costCoin`, `validFrom`, `benefit`, `conditions` và cấm rút ngắn `validUntil`
 * khi `issuedCount > 0`.
 */

import { useState } from 'react';
import {
  ADMIN_INPUT_CLASS,
  AdminFormField,
  AdminFormSection,
  AdminOptionCards,
} from '@/components/admin';
import type { AdminOptionCard } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Button, InlineAlert, Modal, Select } from '@/components/ui';
import type {
  AdminCreateVoucherInput,
  AdminUpdateVoucherInput,
  AdminVoucherCodeMode,
  AdminVoucherItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  parseFormFloat,
  parseFormInt,
  parseNullableFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { generateFormattedVoucherCodes } from '@/features/admin-billing/utils/voucherCodeGenerator';
import { AdminVoucherFormValidation } from '@/validations/AdminBillingValidation';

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

const CODE_MODE_OPTIONS: AdminOptionCard<AdminVoucherCodeMode>[] = [
  {
    value: 'SINGLE_CODE',
    label: 'Dùng 1 mã duy nhất cho mọi lượt đổi',
    description: 'Tất cả người đổi dùng chung 1 mã ưu đãi, không cần nhập kho mã rời.',
  },
  {
    value: 'MULTI_CODE',
    label: 'Dùng nhiều mã riêng biệt (nhập kho mã)',
    description: 'Mỗi lượt đổi cấp 1 mã khác nhau từ kho mã đã nhập.',
  },
];

const SOURCE_TYPE_OPTIONS = [
  { value: 'INTERNAL', label: 'Nội bộ hệ thống' },
  { value: 'THIRD_PARTY', label: 'Đối tác bên thứ ba' },
];

const VOUCHER_STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'ACTIVE', label: 'Đang hoạt động' },
  { value: 'PAUSED', label: 'Tạm dừng' },
];

const DISCOUNT_TYPE_OPTIONS = [
  { value: 'PERCENT', label: 'Giảm theo phần trăm (%)' },
  { value: 'FIXED_VND', label: 'Giảm tiền cố định (VND)' },
  { value: 'GIFT_ITEM', label: 'Quà tặng hiện vật' },
];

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
}) => (
  <AdminFormSection title="Quyền lợi giảm giá & điều kiện áp dụng">
    <AdminFormField id="vc-disc-type" label="Loại ưu đãi">
      <Select
        fullWidth
        disabled={props.hasIssued}
        ariaLabel="Loại ưu đãi"
        value={props.discountType}
        options={DISCOUNT_TYPE_OPTIONS}
        onChange={(value) => {
          if (value === 'PERCENT' || value === 'FIXED_VND' || value === 'GIFT_ITEM') {
            props.onChangeDiscountType(value);
          }
        }}
      />
    </AdminFormField>

    <AdminFormField id="vc-disc-val" label="Giá trị giảm">
      <input
        id="vc-disc-val"
        type="number"
        min={0}
        disabled={props.hasIssued}
        value={props.discountValue}
        onChange={(e) => {
          props.onChangeDiscountValue(e.target.value);
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="vc-max-disc" label="Giảm tối đa (VND)">
      <input
        id="vc-max-disc"
        type="number"
        min={0}
        disabled={props.hasIssued}
        value={props.maxDiscountVnd}
        onChange={(e) => {
          props.onChangeMaxDiscountVnd(e.target.value);
        }}
        className={ADMIN_INPUT_CLASS}
      />
    </AdminFormField>

    <AdminFormField id="vc-min-order" label="Đơn tối thiểu (VND)">
      <input
        id="vc-min-order"
        type="number"
        min={0}
        disabled={props.hasIssued}
        value={props.minOrderVnd}
        onChange={(e) => {
          props.onChangeMinOrderVnd(e.target.value);
        }}
        className={ADMIN_INPUT_CLASS}
      />
    </AdminFormField>

    <AdminFormField id="vc-desc" label="Mô tả">
      <input
        id="vc-desc"
        type="text"
        value={props.description}
        onChange={(e) => {
          props.onChangeDescription(e.target.value);
        }}
        className={ADMIN_INPUT_CLASS}
      />
    </AdminFormField>

    <AdminFormField id="vc-terms" label="Điều khoản sử dụng">
      <input
        id="vc-terms"
        type="text"
        disabled={props.hasIssued}
        value={props.termsText}
        onChange={(e) => {
          props.onChangeTermsText(e.target.value);
        }}
        className={ADMIN_INPUT_CLASS}
      />
    </AdminFormField>
  </AdminFormSection>
);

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
    <div className="flex flex-col gap-3 rounded-gm-tile border border-gm-outline bg-gm-canvas p-4">
      <AdminOptionCards
        name="voucher-code-mode"
        label="Loại phát hành mã ưu đãi"
        required
        disabled={props.hasIssued}
        value={props.codeMode}
        options={CODE_MODE_OPTIONS}
        onChange={props.onChangeCodeMode}
      />

      {isSingle && (
        <div className="flex flex-col gap-2 rounded-xl border border-gm-outline bg-gm-surface p-3.5">
          <AdminFormField
            id="vc-single-code"
            label="Mã ưu đãi dùng chung"
            required={props.existingMaskedSingleCode === null}
            hint="Tồn kho khả dụng tự động lấy theo Tổng hạn ngạch phát hành (không cần nhập kho mã)."
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="vc-single-code"
                type="text"
                disabled={props.hasIssued}
                value={props.singleCode}
                placeholder={props.existingMaskedSingleCode ?? 'VD: GMV-CHAOMUNG-2026'}
                onChange={(e) => {
                  props.onChangeSingleCode(e.target.value.toUpperCase());
                }}
                className={`${ADMIN_INPUT_CLASS} flex-1 font-mono font-bold tracking-wider uppercase`}
              />
              {!props.hasIssued && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<AppIcon name="sparkle" size={14} />}
                  onClick={handleAutoGenSingle}
                >
                  Sinh mã theo quy tắc
                </Button>
              )}
            </div>
          </AdminFormField>

          {props.existingMaskedSingleCode !== null &&
            !props.hasIssued &&
            props.singleCode.trim().length === 0 && (
              <p className="text-xs font-semibold text-gm-primary">
                {`Đang lưu mã đã che: ${props.existingMaskedSingleCode}. Để trống nếu giữ nguyên hoặc nhập mã mới để thay thế.`}
              </p>
            )}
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
}) => (
  <div className="grid grid-cols-1 gap-3.5 rounded-gm-tile border border-gm-border-gold bg-gm-coin-soft/60 p-4 sm:grid-cols-2">
    <AdminFormField id="vc-partner" label="Tên thương hiệu đối tác" required>
      <input
        id="vc-partner"
        type="text"
        value={props.partnerName}
        onChange={(e) => {
          props.onChangePartnerName(e.target.value);
        }}
        className={`${ADMIN_INPUT_CLASS} bg-gm-surface`}
      />
    </AdminFormField>

    <AdminFormField id="vc-license" label="Mã tham chiếu ủy quyền đối tác" required>
      <input
        id="vc-license"
        type="text"
        value={props.partnerLicenseRef}
        onChange={(e) => {
          props.onChangePartnerLicenseRef(e.target.value);
        }}
        className={`${ADMIN_INPUT_CLASS} bg-gm-surface`}
      />
    </AdminFormField>
  </div>
);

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
  const editing = props.editingVoucher;
  const hasIssued = editing !== null && editing.issuedCount > 0;
  const formId = 'admin-voucher-campaign-form';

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
      setValidationError(
        'Không được rút ngắn thời hạn hiệu lực khi mã ưu đãi đã phát hành cho người dùng.',
      );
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
      setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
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
    ? `${editing.codePrefix} · v${editing.version} · Đã cấp: ${editing.issuedCount}`
    : 'Thiết lập giá xu quy đổi, thời hạn hiệu lực, quyền lợi giảm giá và thông tin đối tác.';

  return (
    <Modal
      isOpen={props.isOpen}
      size="xl"
      onClose={props.onClose}
      title={editing ? 'Chỉnh sửa chương trình ưu đãi' : 'Tạo chương trình ưu đãi'}
      subtitle={modalSubtitle}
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
            isLoading={props.isSubmitting}
          >
            Lưu thay đổi
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {hasIssued && (
          <InlineAlert
            variant="warning"
            title="Đang bật khóa bảo vệ ưu đãi đã phát hành"
            message="Chương trình này đã có người đổi nên các trường giá xu, ngày bắt đầu, quyền lợi và điều kiện được khóa bảo vệ; chỉ được phép gia hạn thêm ngày kết thúc."
          />
        )}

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

        <AdminFormSection title="Thông tin cơ bản">
          <AdminFormField id="vc-prefix" label="Tiền tố mã" required>
            <input
              id="vc-prefix"
              type="text"
              readOnly={Boolean(editing)}
              value={draft.codePrefix}
              onChange={(e) => {
                patchDraft({ codePrefix: e.target.value.toUpperCase() });
              }}
              className={`${ADMIN_INPUT_CLASS} font-mono font-bold uppercase read-only:bg-gm-surface-muted`}
            />
          </AdminFormField>

          <AdminFormField id="vc-title" label="Tiêu đề" required>
            <input
              id="vc-title"
              type="text"
              value={draft.title}
              onChange={(e) => {
                patchDraft({ title: e.target.value });
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>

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

        <AdminFormSection title="Phát hành, định mức & thời hạn">
          <AdminFormField id="vc-source" label="Nguồn phát hành">
            <Select
              fullWidth
              disabled={hasIssued}
              ariaLabel="Nguồn phát hành"
              value={draft.sourceType}
              options={SOURCE_TYPE_OPTIONS}
              onChange={(value) => {
                patchDraft({
                  sourceType: value === 'THIRD_PARTY' ? 'THIRD_PARTY' : 'INTERNAL',
                });
              }}
            />
          </AdminFormField>

          <AdminFormField id="vc-cost" label="Giá đổi (xu)" required>
            <input
              id="vc-cost"
              type="number"
              min={1}
              disabled={hasIssued}
              value={draft.costCoin}
              onChange={(e) => {
                patchDraft({ costCoin: e.target.value });
              }}
              className={`${ADMIN_INPUT_CLASS} font-bold text-gm-primary`}
            />
          </AdminFormField>

          <AdminFormField id="vc-qty" label="Tổng hạn ngạch" required>
            <input
              id="vc-qty"
              type="number"
              min={0}
              value={draft.quantity}
              onChange={(e) => {
                patchDraft({ quantity: e.target.value });
              }}
              className={`${ADMIN_INPUT_CLASS} font-bold`}
            />
          </AdminFormField>

          <AdminFormField id="vc-max-user" label="Tối đa / người dùng" required>
            <input
              id="vc-max-user"
              type="number"
              min={1}
              value={draft.maxPerUser}
              onChange={(e) => {
                patchDraft({ maxPerUser: e.target.value });
              }}
              className={`${ADMIN_INPUT_CLASS} font-bold`}
            />
          </AdminFormField>

          <AdminFormField id="vc-from" label="Hiệu lực từ" required>
            <input
              id="vc-from"
              type="datetime-local"
              disabled={hasIssued}
              value={draft.validFrom}
              onChange={(e) => {
                patchDraft({ validFrom: e.target.value });
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="vc-until" label="Hết hạn lúc" required>
            <input
              id="vc-until"
              type="datetime-local"
              value={draft.validUntil}
              onChange={(e) => {
                patchDraft({ validUntil: e.target.value });
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="vc-status" label="Trạng thái" required className="sm:col-span-2">
            <Select
              fullWidth
              ariaLabel="Trạng thái"
              value={draft.status}
              options={VOUCHER_STATUS_OPTIONS}
              onChange={(value) => {
                patchDraft({ status: resolveInitialVoucherStatus(value) });
              }}
            />
          </AdminFormField>
        </AdminFormSection>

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

        <AdminFormField id="vc-reason" label="Lý do thay đổi (nhật ký kiểm toán)">
          <input
            id="vc-reason"
            type="text"
            value={draft.reason}
            onChange={(e) => {
              patchDraft({ reason: e.target.value });
            }}
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>
      </form>
    </Modal>
  );
};
