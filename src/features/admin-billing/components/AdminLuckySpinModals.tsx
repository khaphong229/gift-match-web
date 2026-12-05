'use client';

/**
 * Các hộp thoại thuộc Mục 5 — Quản lý Vòng quay may mắn & Tỉ lệ rơi xu (`/admin/lucky-spin`):
 * - `AdminLuckySpinConfigModal`: Chỉnh sửa cấu hình chung vòng quay.
 * - `AdminLuckySpinRewardModal`: Thêm / Sửa ô quà nháp.
 * - `AdminLuckySpinPublishModal`: Hộp thoại xác nhận xuất bản bản nháp.
 * - `AdminLuckySpinDeleteWheelModal`: Xác nhận xóa vòng quay bọc trên `AdminConfirmDialog`.
 */

import { useState } from 'react';
import {
  ADMIN_INPUT_CLASS,
  AdminConfirmDialog,
  AdminFormField,
  AdminFormSection,
} from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal, Select } from '@/components/ui';
import type {
  AdminLuckySpinConfigDto,
  AdminLuckySpinRewardItemDto,
  AdminLuckySpinRewardType,
  AdminPublishLuckySpinInput,
  AdminUpdateLuckySpinConfigInput,
  AdminUpsertLuckySpinRewardInput,
  AdminVoucherItemDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  parseFormFloat,
  parseFormInt,
  trimToNull,
  trimToUndefined,
} from '@/features/admin-billing/utils/adminFormParsers';
import {
  AdminLuckySpinConfigValidation,
  AdminLuckySpinRewardValidation,
  MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT,
} from '@/validations/AdminBillingValidation';

const SPIN_CONFIG_FORM_ID = 'admin-lucky-spin-config-form';
const SPIN_REWARD_FORM_ID = 'admin-lucky-spin-reward-form';

const REWARD_TYPE_OPTIONS = [
  { value: 'COIN', label: 'Xu thưởng' },
  { value: 'VOUCHER', label: 'Phiếu ưu đãi' },
  { value: 'EXTRA_SPIN', label: 'Thêm lượt quay' },
  { value: 'NONE', label: 'Không trúng thưởng' },
];

/**
 * Renders the Lucky Spin Wheel General Settings modal (`PUT /admin/lucky-spin/config`).
 *
 * @param props - Open state, current config DTO, loading/error states, and submit callback.
 * @returns Lucky Spin general config modal.
 */
export const AdminLuckySpinConfigModal = (props: {
  isOpen: boolean;
  config: AdminLuckySpinConfigDto | null;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onSubmit: (input: AdminUpdateLuckySpinConfigInput) => void;
}) => {
  const cfg = props.config;

  const [name, setName] = useState(cfg?.name ?? 'Vòng quay GiftMatch');
  const [freeSpinEnabled, setFreeSpinEnabled] = useState(cfg?.freeSpinEnabled ?? true);
  const [exposeWeightsPublicly, setExposeWeightsPublicly] = useState(
    cfg?.exposeWeightsPublicly ?? true,
  );
  const [clonePublishedSlots, setClonePublishedSlots] = useState(false);
  const [changeReason, setChangeReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminLuckySpinConfigValidation.safeParse({
      configVersion: cfg?.draftVersion ?? cfg?.configVersion,
      expectedVersion: cfg?.configVersion,
      name: name.trim(),
      freeSpinEnabled,
      exposeWeightsPublicly,
      clonePublishedSlots,
      changeReason: trimToUndefined(changeReason),
    });

    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    props.onSubmit(parsed.data);
  };

  const alertMessage = validationError ?? props.error;

  return (
    <Modal
      isOpen={props.isOpen}
      size="lg"
      closeOnBackdrop={!props.isSubmitting}
      onClose={props.onClose}
      title="Cấu hình chung vòng quay may mắn"
      subtitle={`Phiên bản cấu hình v${cfg?.configVersion ?? 1}`}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={SPIN_CONFIG_FORM_ID}
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
          >
            Lưu thay đổi
          </Button>
        </div>
      }
    >
      <form
        id={SPIN_CONFIG_FORM_ID}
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

        <AdminFormSection title="Cấu hình chiến dịch">
          <AdminFormField
            id="spin-cfg-name"
            label="Tên chiến dịch vòng quay"
            required
            className="sm:col-span-2"
          >
            <input
              id="spin-cfg-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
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

              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gm-ink sm:col-span-2">
                <input
                  type="checkbox"
                  checked={clonePublishedSlots}
                  onChange={(e) => {
                    setClonePublishedSlots(e.target.checked);
                  }}
                  className="h-4 w-4 accent-gm-primary"
                />
                <span>Sao chép ô quà đang chạy sang bản nháp</span>
              </label>
            </div>
            <p className="text-xs text-gm-ink-muted">
              Chỉ cho phép quay bằng lượt miễn phí (không dùng xu để quay). Số lượt miễn phí/ngày đã
              được cấu hình tại Gói đăng ký (Free / Cao cấp).
            </p>
          </div>

          <AdminFormField
            id="spin-cfg-reason"
            label="Lý do thay đổi (nhật ký kiểm toán)"
            className="sm:col-span-2"
          >
            <input
              id="spin-cfg-reason"
              type="text"
              value={changeReason}
              onChange={(e) => {
                setChangeReason(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>
      </form>
    </Modal>
  );
};

/**
 * Renders the conditional reward value input (`coinAmount`, `extraSpins`, or `voucherId`).
 *
 * @param props - Selected `rewardType`, active vouchers, and controlled field setters.
 * @returns Conditional field element or `null` for `'NONE'`.
 */
const RewardSlotValueField = (props: {
  rewardType: AdminLuckySpinRewardType;
  coinAmount: string;
  extraSpins: string;
  voucherId: string;
  activeVouchers: AdminVoucherItemDto[];
  onChangeCoinAmount: (next: string) => void;
  onChangeExtraSpins: (next: string) => void;
  onChangeVoucherId: (next: string) => void;
}) => {
  if (props.rewardType === 'COIN') {
    return (
      <AdminFormField id="spin-slot-coin" label="Số xu thưởng" required className="sm:col-span-2">
        <input
          id="spin-slot-coin"
          type="number"
          min={1}
          value={props.coinAmount}
          onChange={(e) => {
            props.onChangeCoinAmount(e.target.value);
          }}
          className={`${ADMIN_INPUT_CLASS} font-semibold text-gm-primary`}
        />
      </AdminFormField>
    );
  }

  if (props.rewardType === 'EXTRA_SPIN') {
    return (
      <AdminFormField
        id="spin-slot-extra"
        label="Số lượt quay cộng thêm"
        required
        className="sm:col-span-2"
      >
        <input
          id="spin-slot-extra"
          type="number"
          min={1}
          value={props.extraSpins}
          onChange={(e) => {
            props.onChangeExtraSpins(e.target.value);
          }}
          className={ADMIN_INPUT_CLASS}
        />
      </AdminFormField>
    );
  }

  if (props.rewardType === 'VOUCHER') {
    const voucherOptions = [
      { value: '', label: 'Chọn chương trình phiếu ưu đãi đang mở...' },
      ...props.activeVouchers.map((voucher) => ({
        value: voucher.id,
        label: `${voucher.codePrefix} — ${voucher.title} (${voucher.availableQuantity})`,
      })),
    ];

    return (
      <AdminFormField
        id="spin-slot-voucher"
        label="Chọn phiếu ưu đãi đang hoạt động"
        required
        className="sm:col-span-2"
      >
        <Select
          id="spin-slot-voucher"
          fullWidth
          value={props.voucherId}
          options={voucherOptions}
          onChange={props.onChangeVoucherId}
        />
      </AdminFormField>
    );
  }

  return null;
};

/**
 * Resolves the initial `coinAmount` string for a Lucky Spin slot form.
 *
 * @param slot - Optional editing slot DTO.
 * @returns Initial `coinAmount` string.
 */
const resolveInitialSlotCoinString = (slot: AdminLuckySpinRewardItemDto | null): string => {
  if (slot) {
    return String(slot.coinAmount);
  }
  return '20';
};

/**
 * Renders the Add / Edit DRAFT Lucky Spin Reward Slot modal.
 *
 * @param props - Open state, editing slot, active vouchers list, draft version, and submit callback.
 * @returns Lucky Spin slot editor modal.
 */
export const AdminLuckySpinRewardModal = (props: {
  isOpen: boolean;
  editingSlot: AdminLuckySpinRewardItemDto | null;
  draftVersion: number | undefined;
  otherActivePct?: number;
  activeVouchers: AdminVoucherItemDto[];
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onSubmit: (input: AdminUpsertLuckySpinRewardInput) => void;
}) => {
  const slot = props.editingSlot;

  const [name, setName] = useState(slot?.name ?? '');
  const [label, setLabel] = useState(slot?.label ?? '');
  const [rewardType, setRewardType] = useState<AdminLuckySpinRewardType>(
    slot?.rewardType ?? 'COIN',
  );
  const [coinAmount, setCoinAmount] = useState(resolveInitialSlotCoinString(slot));
  const [extraSpins, setExtraSpins] = useState(String(slot?.extraSpins ?? 0));
  const [voucherId, setVoucherId] = useState(slot?.voucherId ?? '');
  const [probabilityWeight, setProbabilityWeight] = useState(String(slot?.probabilityWeight ?? 10));
  const [sortOrder, setSortOrder] = useState(String(slot?.sortOrder ?? 0));
  const [isActive, setIsActive] = useState(slot?.isActive ?? true);
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleRewardTypeChange = (nextType: AdminLuckySpinRewardType) => {
    setRewardType(nextType);
    setCoinAmount(nextType === 'COIN' ? '20' : '0');
    setExtraSpins(nextType === 'EXTRA_SPIN' ? '1' : '0');
    if (nextType !== 'VOUCHER') {
      setVoucherId('');
    }
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminLuckySpinRewardValidation.safeParse({
      configVersion: slot?.configVersion ?? props.draftVersion,
      name: name.trim(),
      label: trimToNull(label),
      rewardType,
      coinAmount: parseFormInt(coinAmount, 0),
      extraSpins: parseFormInt(extraSpins, 0),
      voucherId: rewardType === 'VOUCHER' ? trimToNull(voucherId) : null,
      probabilityWeight: parseFormFloat(probabilityWeight, 0),
      sortOrder: parseFormInt(sortOrder, 0),
      isActive,
      reason: trimToUndefined(reason),
    });

    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      setValidationError(issue?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    const nextTotalPct = Number(
      (
        (props.otherActivePct ?? 0) + (parsed.data.isActive ? parsed.data.probabilityWeight : 0)
      ).toFixed(2),
    );
    if (nextTotalPct > MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT) {
      setValidationError(`Tổng tỉ lệ các ô đang bật sẽ là ${nextTotalPct}%, vượt quá 100%.`);
      return;
    }

    props.onSubmit({
      id: slot?.id,
      ...parsed.data,
    });
  };

  const alertMessage = validationError ?? props.error;

  return (
    <Modal
      isOpen={props.isOpen}
      size="lg"
      closeOnBackdrop={!props.isSubmitting}
      onClose={props.onClose}
      title={slot ? 'Chỉnh sửa ô quà bản nháp' : 'Thêm ô quà bản nháp'}
      subtitle="Tỉ lệ của ô tính theo %, tổng các ô đang bật của một vòng quay không vượt quá 100%."
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={SPIN_REWARD_FORM_ID}
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
          >
            Lưu thay đổi
          </Button>
        </div>
      }
    >
      <form
        id={SPIN_REWARD_FORM_ID}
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

        <AdminFormSection title="Thông tin ô phần thưởng">
          <AdminFormField id="spin-slot-name" label="Tên ô phần thưởng" required>
            <input
              id="spin-slot-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="spin-slot-label" label="Nhãn ngắn trên vòng quay">
            <input
              id="spin-slot-label"
              type="text"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="spin-slot-type" label="Loại phần thưởng" required>
            <Select
              id="spin-slot-type"
              fullWidth
              value={rewardType}
              options={REWARD_TYPE_OPTIONS}
              onChange={(value) => {
                if (
                  value === 'COIN' ||
                  value === 'VOUCHER' ||
                  value === 'EXTRA_SPIN' ||
                  value === 'NONE'
                ) {
                  handleRewardTypeChange(value);
                }
              }}
            />
          </AdminFormField>

          <AdminFormField id="spin-slot-weight" label="Tỉ lệ rơi (%)" required>
            <input
              id="spin-slot-weight"
              type="number"
              step="0.01"
              min="0.01"
              max="100"
              value={probabilityWeight}
              onChange={(e) => {
                setProbabilityWeight(e.target.value);
              }}
              className={`${ADMIN_INPUT_CLASS} font-semibold text-gm-primary`}
            />
          </AdminFormField>

          <AdminFormField id="spin-slot-order" label="Thứ tự hiển thị">
            <input
              id="spin-slot-order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <RewardSlotValueField
            rewardType={rewardType}
            coinAmount={coinAmount}
            extraSpins={extraSpins}
            voucherId={voucherId}
            activeVouchers={props.activeVouchers}
            onChangeCoinAmount={setCoinAmount}
            onChangeExtraSpins={setExtraSpins}
            onChangeVoucherId={setVoucherId}
          />

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gm-ink sm:col-span-2">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => {
                setIsActive(e.target.checked);
              }}
              className="h-4 w-4 accent-gm-primary"
            />
            <span>Mở bán cho người dùng</span>
          </label>

          <AdminFormField
            id="spin-slot-reason"
            label="Lý do thay đổi (nhật ký kiểm toán)"
            className="sm:col-span-2"
          >
            <input
              id="spin-slot-reason"
              type="text"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>
      </form>
    </Modal>
  );
};

/**
 * Renders the Publish DRAFT Lucky Spin confirmation modal (`POST /admin/lucky-spin/publish`).
 *
 * @param props - Open state, draft version, live probability summary, loading/error states, and submit callback.
 * @returns Publish confirmation modal.
 */
export const AdminLuckySpinPublishModal = (props: {
  isOpen: boolean;
  draftVersion: number | undefined;
  wheelName?: string;
  totalPct?: number;
  activeSlotCount: number;
  totalCoinProbabilityPct: number;
  isPublishing: boolean;
  publishError: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onConfirmPublish: (input: AdminPublishLuckySpinInput) => void;
}) => {
  const [reason, setReason] = useState('');

  return (
    <Modal
      isOpen={props.isOpen}
      size="md"
      closeOnBackdrop={!props.isPublishing}
      onClose={props.onClose}
      title="Xuất bản cấu hình vòng quay"
      subtitle="Vòng quay này sẽ trở thành vòng quay chính thức cho người dùng, vòng quay đang chạy sẽ được lưu trữ."
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isPublishing}>
            Hủy
          </Button>
          <Button
            variant="primary"
            size="sm"
            isLoading={props.isPublishing}
            leftIcon={<AppIcon name="check" size={15} />}
            onClick={() => {
              props.onConfirmPublish({
                configVersion: props.draftVersion,
                reason: trimToUndefined(reason),
              });
            }}
          >
            Xác nhận xuất bản
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {props.publishError && (
          <InlineAlert
            variant="error"
            title="Thao tác không thành công"
            message={props.publishError}
            onClose={props.onDismissError}
          />
        )}

        <div className="rounded-gm-tile border border-gm-outline bg-gm-canvas p-4 text-xs">
          {props.wheelName !== undefined && (
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="truncate font-semibold text-gm-ink">{props.wheelName}</span>
              <Badge variant="neutral">{`v${props.draftVersion ?? 0}`}</Badge>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="font-medium text-gm-ink-muted">Số ô nháp đang bật</span>
            <Badge variant="primary">{props.activeSlotCount}</Badge>
          </div>
          {props.totalPct !== undefined && (
            <div className="mt-2 flex items-center justify-between">
              <span className="font-medium text-gm-ink-muted">Tổng tỉ lệ đang bật</span>
              <span className="font-semibold text-gm-ink">{props.totalPct}%</span>
            </div>
          )}
          <div className="mt-2 flex items-center justify-between">
            <span className="font-medium text-gm-ink-muted">Tổng tỉ lệ rơi xu</span>
            <span className="font-semibold text-gm-primary">{props.totalCoinProbabilityPct}%</span>
          </div>
        </div>

        <AdminFormField id="spin-publish-reason" label="Lý do thay đổi (nhật ký kiểm toán)">
          <input
            id="spin-publish-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            placeholder="Ghi chú lý do phục vụ nhật ký kiểm toán..."
            className={ADMIN_INPUT_CLASS}
          />
        </AdminFormField>
      </div>
    </Modal>
  );
};

/**
 * Renders the delete wheel confirmation dialog (`DELETE /admin/lucky-spin/wheels/:configVersion`)
 * built on top of shared `AdminConfirmDialog`.
 *
 * @param props - Open state, target wheel summary, loading/error states, and confirm callback.
 * @returns Delete wheel confirmation dialog.
 */
export const AdminLuckySpinDeleteWheelModal = (props: {
  isOpen: boolean;
  wheelName: string;
  configVersion: number;
  slotCount: number;
  isPublished?: boolean;
  isDeleting: boolean;
  error: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onConfirm: () => void;
}) => (
  <AdminConfirmDialog
    isOpen={props.isOpen}
    title="Xóa vòng quay"
    description={`Vòng quay "${props.wheelName}" (v${props.configVersion}) cùng ${props.slotCount} ô thưởng sẽ bị xóa vĩnh viễn.`}
    cancelLabel="Hủy"
    confirmLabel="Xác nhận xóa"
    tone="danger"
    icon="trash"
    isSubmitting={props.isDeleting}
    onCancel={props.onClose}
    onConfirm={props.onConfirm}
  >
    {props.error !== null && (
      <InlineAlert
        variant="error"
        title="Thao tác không thành công"
        message={props.error}
        onClose={props.onDismissError}
      />
    )}
    {props.isPublished && (
      <InlineAlert
        variant="warning"
        title="Đang xuất bản"
        message="Vòng quay này đang được xuất bản cho người dùng. Sau khi xóa, người dùng sẽ tạm thời chưa thể quay cho đến khi bạn xuất bản vòng quay khác."
      />
    )}
  </AdminConfirmDialog>
);
