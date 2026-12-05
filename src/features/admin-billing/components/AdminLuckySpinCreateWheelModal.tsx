'use client';

/**
 * Hộp thoại "Thêm vòng quay mới" (`POST /admin/lucky-spin/wheels`): tạo trọn vẹn một vòng quay DRAFT
 * gồm cấu hình cơ bản và toàn bộ ô phần thưởng, chặn gửi khi tổng tỉ lệ các ô đang bật vượt quá 100%.
 */

import { useState } from 'react';
import { ADMIN_INPUT_CLASS, AdminFormField, AdminFormSection } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Button, IconButton, InlineAlert, Modal, Select } from '@/components/ui';
import type {
  AdminCreateLuckySpinWheelInput,
  AdminLuckySpinRewardType,
  AdminLuckySpinWheelDto,
  AdminVoucherItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { sumActiveSlotProbabilityPct } from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  parseFormFloat,
  parseFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import { splitWheelPctEvenly } from '@/features/admin-billing/utils/luckySpinWheelForm';
import {
  AdminLuckySpinWheelValidation,
  MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT,
} from '@/validations/AdminBillingValidation';

const CREATE_WHEEL_FORM_ID = 'admin-lucky-spin-create-wheel-form';
const MAX_WHEEL_SLOTS = 20;

const REWARD_TYPE_OPTIONS = [
  { value: 'COIN', label: 'Xu thưởng' },
  { value: 'VOUCHER', label: 'Phiếu ưu đãi' },
  { value: 'EXTRA_SPIN', label: 'Thêm lượt quay' },
  { value: 'NONE', label: 'Không trúng thưởng' },
];

type WheelSlotRow = {
  key: string;
  name: string;
  rewardType: AdminLuckySpinRewardType;
  coinAmount: string;
  extraSpins: string;
  voucherId: string;
  probabilityPct: string;
  isActive: boolean;
};

/**
 * Creates an empty slot row with a unique React key.
 *
 * @returns Fresh slot row.
 */
const createEmptyRow = (): WheelSlotRow => ({
  key: crypto.randomUUID(),
  name: '',
  rewardType: 'COIN',
  coinAmount: '10',
  extraSpins: '0',
  voucherId: '',
  probabilityPct: '',
  isActive: true,
});

/**
 * Renders the reward value input for one slot row depending on `rewardType`.
 *
 * @param props - Row state, row index, active vouchers, and change callback.
 * @returns Value input element or a placeholder for `'NONE'`.
 */
const WheelSlotValueInput = (props: {
  row: WheelSlotRow;
  rowNumber: number;
  activeVouchers: AdminVoucherItemDto[];
  onChange: (patch: Partial<WheelSlotRow>) => void;
}) => {
  if (props.row.rewardType === 'COIN') {
    return (
      <input
        type="number"
        min={1}
        aria-label={`Số xu thưởng #${props.rowNumber}`}
        placeholder="Số xu thưởng"
        value={props.row.coinAmount}
        onChange={(e) => {
          props.onChange({ coinAmount: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} h-10 font-semibold text-gm-primary`}
      />
    );
  }

  if (props.row.rewardType === 'EXTRA_SPIN') {
    return (
      <input
        type="number"
        min={1}
        aria-label={`Số lượt quay cộng thêm #${props.rowNumber}`}
        placeholder="Số lượt quay cộng thêm"
        value={props.row.extraSpins}
        onChange={(e) => {
          props.onChange({ extraSpins: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} h-10 font-semibold`}
      />
    );
  }

  if (props.row.rewardType === 'VOUCHER') {
    const voucherOptions = [
      { value: '', label: 'Chọn chương trình phiếu ưu đãi đang mở...' },
      ...props.activeVouchers.map((voucher) => ({
        value: voucher.id,
        label: `${voucher.codePrefix} — ${voucher.title} (${voucher.availableQuantity})`,
      })),
    ];

    return (
      <Select
        fullWidth
        ariaLabel={`Chọn phiếu ưu đãi đang hoạt động #${props.rowNumber}`}
        value={props.row.voucherId}
        options={voucherOptions}
        onChange={(value) => {
          props.onChange({ voucherId: value });
        }}
      />
    );
  }

  return (
    <div className="flex h-10 items-center rounded-xl border border-dashed border-gm-outline px-3 text-xs font-medium text-gm-ink-muted">
      —
    </div>
  );
};

/**
 * Renders a single editable slot row of the create-wheel form.
 *
 * @param props - Row state, row number, vouchers, change and remove callbacks.
 * @returns Slot row element.
 */
const WheelSlotRowEditor = (props: {
  row: WheelSlotRow;
  rowNumber: number;
  canRemove: boolean;
  activeVouchers: AdminVoucherItemDto[];
  onChange: (patch: Partial<WheelSlotRow>) => void;
  onRemove: () => void;
}) => {
  const handleTypeChange = (next: AdminLuckySpinRewardType) => {
    props.onChange({
      rewardType: next,
      coinAmount: next === 'COIN' ? '10' : '0',
      extraSpins: next === 'EXTRA_SPIN' ? '1' : '0',
      voucherId: next === 'VOUCHER' ? props.row.voucherId : '',
    });
  };

  return (
    <div className="grid grid-cols-1 items-center gap-2 rounded-gm-tile border border-gm-outline bg-gm-surface p-3 sm:grid-cols-[2.5rem_minmax(0,1.6fr)_minmax(0,1.1fr)_minmax(0,1.3fr)_6.5rem_auto]">
      <span className="font-mono text-xs font-semibold text-gm-ink-muted">
        {`#${props.rowNumber}`}
      </span>
      <input
        type="text"
        maxLength={100}
        aria-label={`Tên ô phần thưởng #${props.rowNumber}`}
        placeholder="Tên ô phần thưởng"
        value={props.row.name}
        onChange={(e) => {
          props.onChange({ name: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} h-10`}
      />
      <Select
        fullWidth
        ariaLabel={`Loại phần thưởng #${props.rowNumber}`}
        value={props.row.rewardType}
        options={REWARD_TYPE_OPTIONS}
        onChange={(value) => {
          if (
            value === 'COIN' ||
            value === 'VOUCHER' ||
            value === 'EXTRA_SPIN' ||
            value === 'NONE'
          ) {
            handleTypeChange(value);
          }
        }}
      />
      <WheelSlotValueInput
        row={props.row}
        rowNumber={props.rowNumber}
        activeVouchers={props.activeVouchers}
        onChange={props.onChange}
      />
      <div className="relative">
        <input
          type="number"
          step="0.01"
          min="0.01"
          max="100"
          aria-label={`Tỉ lệ rơi (%) #${props.rowNumber}`}
          placeholder="0"
          value={props.row.probabilityPct}
          onChange={(e) => {
            props.onChange({ probabilityPct: e.target.value });
          }}
          className={`${ADMIN_INPUT_CLASS} h-10 pr-7 font-semibold text-gm-primary`}
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold text-gm-ink-muted">
          %
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-gm-ink">
          <input
            type="checkbox"
            checked={props.row.isActive}
            onChange={(e) => {
              props.onChange({ isActive: e.target.checked });
            }}
            className="h-4 w-4 accent-gm-primary"
          />
          <span>Đang mở</span>
        </label>
        <IconButton
          icon="trash"
          variant="danger"
          size="sm"
          disabled={!props.canRemove}
          label={`Xóa ô #${props.rowNumber}`}
          onClick={props.onRemove}
        />
      </div>
    </div>
  );
};

/**
 * Renders the live total percentage indicator of the create-wheel form.
 *
 * @param props - Current total active percentage.
 * @returns Total indicator element.
 */
const WheelTotalIndicator = (props: { totalPct: number }) => {
  const isExceeded = props.totalPct > MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT;
  const isComplete = props.totalPct === MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT;

  let toneClass = 'border-gm-outline bg-gm-coin-soft text-gm-coin-ink';
  let message = `Còn thiếu ${Number((MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT - props.totalPct).toFixed(2))}% để đủ 100% — vẫn lưu nháp được nhưng chưa xuất bản được.`;
  if (isExceeded) {
    toneClass = 'border-gm-primary-soft bg-gm-error-soft text-gm-error';
    message = 'Tổng tỉ lệ vượt quá 100%, hãy giảm tỉ lệ các ô.';
  } else if (isComplete) {
    toneClass = 'border-gm-border-success bg-gm-success-soft text-gm-success';
    message = 'Đủ 100%, vòng quay sẵn sàng xuất bản.';
  }

  return (
    <output
      aria-live="polite"
      className={`flex flex-col gap-1 rounded-gm-tile border p-3.5 sm:flex-row sm:items-center sm:justify-between ${toneClass}`}
    >
      <span className="text-xs font-medium">{message}</span>
      <span className="text-sm font-semibold whitespace-nowrap">
        Tổng tỉ lệ đang bật: {props.totalPct}% / {MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT}%
      </span>
    </output>
  );
};

/**
 * Renders the "Thêm vòng quay mới" modal that creates a whole DRAFT wheel with all slots.
 *
 * @param props - Open state, base wheel for default settings, vouchers, loading/error states, and submit callback.
 * @returns Create wheel modal.
 */
export const AdminLuckySpinCreateWheelModal = (props: {
  isOpen: boolean;
  baseWheel: AdminLuckySpinWheelDto | null;
  activeVouchers: AdminVoucherItemDto[];
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onSubmit: (input: AdminCreateLuckySpinWheelInput) => void;
}) => {
  const base = props.baseWheel;

  const [name, setName] = useState('');
  const [freeSpinEnabled, setFreeSpinEnabled] = useState(base?.freeSpinEnabled ?? true);
  const [exposeWeightsPublicly, setExposeWeightsPublicly] = useState(
    base?.exposeWeightsPublicly ?? true,
  );
  const [changeReason, setChangeReason] = useState('');
  const [rows, setRows] = useState<WheelSlotRow[]>(() => [createEmptyRow()]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const totalPct = sumActiveSlotProbabilityPct(
    rows.map((row) => ({
      isActive: row.isActive,
      probabilityPct: parseFormFloat(row.probabilityPct, 0),
    })),
  );
  const isTotalExceeded = totalPct > MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT;

  const updateRow = (key: string, patch: Partial<WheelSlotRow>) => {
    setRows((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminLuckySpinWheelValidation.safeParse({
      name: name.trim(),
      freeSpinEnabled,
      exposeWeightsPublicly,
      changeReason: trimToUndefined(changeReason),
      slots: rows.map((row, index) => ({
        name: row.name.trim(),
        rewardType: row.rewardType,
        probabilityPct: parseFormFloat(row.probabilityPct, 0),
        coinAmount: row.rewardType === 'COIN' ? parseFormInt(row.coinAmount, 0) : 0,
        extraSpins: row.rewardType === 'EXTRA_SPIN' ? parseFormInt(row.extraSpins, 0) : 0,
        voucherId: row.rewardType === 'VOUCHER' ? trimToNull(row.voucherId) : null,
        sortOrder: index + 1,
        isActive: row.isActive,
      })),
    });

    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      const rowIndex = issue?.path[0] === 'slots' ? issue.path[1] : undefined;
      if (issue && typeof rowIndex === 'number') {
        setValidationError(`Ô #${rowIndex + 1}: ${issue.message}`);
        return;
      }
      setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    props.onSubmit(parsed.data);
  };

  const alertMessage = validationError ?? props.error;

  return (
    <Modal
      isOpen={props.isOpen}
      size="xl"
      closeOnBackdrop={!props.isSubmitting}
      onClose={props.onClose}
      title="Thêm vòng quay mới"
      subtitle="Nhập toàn bộ ô phần thưởng của vòng quay. Tổng tỉ lệ các ô đang bật không vượt quá 100% và cần đúng 100% để xuất bản."
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={CREATE_WHEEL_FORM_ID}
            variant="primary"
            size="sm"
            disabled={isTotalExceeded || rows.length === 0}
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            Tạo vòng quay
          </Button>
        </div>
      }
    >
      <form
        id={CREATE_WHEEL_FORM_ID}
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
        noValidate
      >
        {alertMessage !== null && (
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

        <AdminFormSection title="Thông tin vòng quay">
          <AdminFormField id="wheel-new-name" label="Tên chiến dịch vòng quay" required>
            <input
              id="wheel-new-name"
              type="text"
              maxLength={150}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="wheel-new-reason" label="Lý do thay đổi (nhật ký kiểm toán)">
            <input
              id="wheel-new-reason"
              type="text"
              maxLength={500}
              value={changeReason}
              onChange={(e) => {
                setChangeReason(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <div className="flex flex-col gap-2 rounded-gm-tile border border-gm-outline bg-gm-canvas p-3.5 sm:col-span-2">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gm-ink">
                <input
                  type="checkbox"
                  checked={freeSpinEnabled}
                  onChange={(e) => {
                    setFreeSpinEnabled(e.target.checked);
                  }}
                  className="h-4 w-4 accent-gm-primary"
                />
                <span>Cho phép lượt quay miễn phí</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gm-ink">
                <input
                  type="checkbox"
                  checked={exposeWeightsPublicly}
                  onChange={(e) => {
                    setExposeWeightsPublicly(e.target.checked);
                  }}
                  className="h-4 w-4 accent-gm-primary"
                />
                <span>Công khai tỉ lệ rơi cho người dùng</span>
              </label>
            </div>
            <p className="text-xs text-gm-ink-muted">
              Chỉ cho phép quay bằng lượt miễn phí (không dùng xu để quay). Số lượt miễn phí/ngày đã
              được cấu hình tại Gói đăng ký (Free / Cao cấp).
            </p>
          </div>
        </AdminFormSection>

        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-gm-ink">
              {`Các ô phần thưởng (${rows.length}/${MAX_WHEEL_SLOTS})`}
            </h3>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={rows.every((row) => !row.isActive)}
                onClick={() => {
                  setRows((prev) => splitWheelPctEvenly(prev));
                }}
              >
                Chia đều 100%
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={rows.length >= MAX_WHEEL_SLOTS}
                leftIcon={<AppIcon name="plus" size={14} />}
                onClick={() => {
                  setRows((prev) => [...prev, createEmptyRow()]);
                }}
              >
                Thêm ô
              </Button>
            </div>
          </div>

          <div className="flex max-h-[45vh] flex-col gap-2 overflow-y-auto pr-1">
            {rows.map((row, index) => (
              <WheelSlotRowEditor
                key={row.key}
                row={row}
                rowNumber={index + 1}
                canRemove={rows.length > 1}
                activeVouchers={props.activeVouchers}
                onChange={(patch) => {
                  updateRow(row.key, patch);
                }}
                onRemove={() => {
                  setRows((prev) => prev.filter((item) => item.key !== row.key));
                }}
              />
            ))}
          </div>

          <WheelTotalIndicator totalPct={totalPct} />
        </div>
      </form>
    </Modal>
  );
};
