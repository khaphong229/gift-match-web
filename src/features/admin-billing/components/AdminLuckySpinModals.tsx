'use client';

/**
 * Các hộp thoại thuộc Mục 5 — Quản lý Vòng quay may mắn & Tỉ lệ rơi xu (`/admin/lucky-spin`):
 * - `AdminLuckySpinConfigModal`: Chỉnh sửa cấu hình chung vòng quay (`PUT /admin/lucky-spin/config`).
 * - `AdminLuckySpinRewardModal`: Thêm / Sửa ô quà nháp (`POST / PATCH /admin/lucky-spin/rewards`)
 *   với kiểm tra chéo theo `rewardType` và chọn voucher đang hoạt động khi `rewardType === 'VOUCHER'`.
 * - `AdminLuckySpinPublishModal`: Hộp thoại xác nhận xuất bản bản nháp (`POST /admin/lucky-spin/publish`).
 */

import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal, Toast } from '@/components/ui';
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
  AdminLuckySpinConfigValidation,
  AdminLuckySpinRewardValidation,
  MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT,
} from '@/validations/AdminBillingValidation';
import {
  parseFormFloat,
  parseFormInt,
  trimToNull,
  trimToUndefined,
} from '../utils/adminFormParsers';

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
      onClose={props.onClose}
      title="Cấu hình chung vòng quay may mắn"
      subtitle={`Phiên bản cấu hình v${cfg?.configVersion ?? 1}`}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title="Thao tác không thành công"
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <div>
          <label htmlFor="spin-cfg-name" className="mb-1 block text-xs font-bold text-[#23272D]">
            Tên chiến dịch vòng quay *
          </label>
          <input
            id="spin-cfg-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
            className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D]"
          />
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#23272D]">
              <input
                type="checkbox"
                checked={freeSpinEnabled}
                onChange={(e) => {
                  setFreeSpinEnabled(e.target.checked);
                }}
                className="h-4 w-4 accent-[#EF6B5B]"
              />
              <span>Cho phép lượt quay miễn phí</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#23272D]">
              <input
                type="checkbox"
                checked={exposeWeightsPublicly}
                onChange={(e) => {
                  setExposeWeightsPublicly(e.target.checked);
                }}
                className="h-4 w-4 accent-[#EF6B5B]"
              />
              <span>Công khai tỉ lệ rơi cho người dùng</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#23272D] sm:col-span-2">
              <input
                type="checkbox"
                checked={clonePublishedSlots}
                onChange={(e) => {
                  setClonePublishedSlots(e.target.checked);
                }}
                className="h-4 w-4 accent-[#EF6B5B]"
              />
              <span>Sao chép ô quà đang chạy sang bản nháp</span>
            </label>
          </div>
          <p className="text-[11px] font-medium text-[#7D828A]">
            Chỉ cho phép quay bằng lượt miễn phí (không dùng xu để quay). Số lượt miễn phí/ngày đã
            được cấu hình tại Gói đăng ký (Free / Cao cấp).
          </p>
        </div>

        <div>
          <label htmlFor="spin-cfg-reason" className="mb-1 block text-xs font-bold text-[#23272D]">
            Lý do thay đổi (nhật ký kiểm toán)
          </label>
          <input
            id="spin-cfg-reason"
            type="text"
            value={changeReason}
            onChange={(e) => {
              setChangeReason(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={props.isSubmitting}>
            Lưu thay đổi
          </Button>
        </div>
      </form>
    </Modal>
  );
};

/**
 * Renders the conditional reward value input (`coinAmount`, `extraSpins`, or `voucherId`)
 * depending on the selected `rewardType`.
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
      <div>
        <label htmlFor="spin-slot-coin" className="mb-1 block text-xs font-bold text-[#23272D]">
          Số xu thưởng *
        </label>
        <input
          id="spin-slot-coin"
          type="number"
          min={1}
          value={props.coinAmount}
          onChange={(e) => {
            props.onChangeCoinAmount(e.target.value);
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold text-[#EF6B5B]"
        />
      </div>
    );
  }

  if (props.rewardType === 'EXTRA_SPIN') {
    return (
      <div>
        <label htmlFor="spin-slot-extra" className="mb-1 block text-xs font-bold text-[#23272D]">
          Số lượt quay cộng thêm *
        </label>
        <input
          id="spin-slot-extra"
          type="number"
          min={1}
          value={props.extraSpins}
          onChange={(e) => {
            props.onChangeExtraSpins(e.target.value);
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold text-[#23272D]"
        />
      </div>
    );
  }

  if (props.rewardType === 'VOUCHER') {
    return (
      <div>
        <label htmlFor="spin-slot-voucher" className="mb-1 block text-xs font-bold text-[#23272D]">
          Chọn phiếu ưu đãi đang hoạt động *
        </label>
        <select
          id="spin-slot-voucher"
          value={props.voucherId}
          onChange={(e) => {
            props.onChangeVoucherId(e.target.value);
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-bold text-[#23272D]"
        >
          <option value="">Chọn chương trình phiếu ưu đãi đang mở...</option>
          {props.activeVouchers.map((voucher) => (
            <option key={voucher.id} value={voucher.id}>
              {voucher.codePrefix} — {voucher.title} ({voucher.availableQuantity})
            </option>
          ))}
        </select>
      </div>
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
 * Renders the Add / Edit DRAFT Lucky Spin Reward Slot modal (`POST / PATCH /admin/lucky-spin/rewards`).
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
      onClose={props.onClose}
      title={slot ? 'Chỉnh sửa ô quà bản nháp' : 'Thêm ô quà bản nháp'}
      subtitle="Tỉ lệ của ô tính theo %, tổng các ô đang bật của một vòng quay không vượt quá 100%."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title="Thao tác không thành công"
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="spin-slot-name" className="mb-1 block text-xs font-bold text-[#23272D]">
              Tên ô phần thưởng *
            </label>
            <input
              id="spin-slot-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D]"
            />
          </div>

          <div>
            <label
              htmlFor="spin-slot-label"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              Nhãn ngắn trên vòng quay
            </label>
            <input
              id="spin-slot-label"
              type="text"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
              }}
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="spin-slot-type" className="mb-1 block text-xs font-bold text-[#23272D]">
              Loại phần thưởng *
            </label>
            <select
              id="spin-slot-type"
              value={rewardType}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'COIN' || v === 'VOUCHER' || v === 'EXTRA_SPIN' || v === 'NONE') {
                  handleRewardTypeChange(v);
                }
              }}
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-bold text-[#23272D]"
            >
              <option value="COIN">Xu thưởng</option>
              <option value="VOUCHER">Phiếu ưu đãi</option>
              <option value="EXTRA_SPIN">Thêm lượt quay</option>
              <option value="NONE">Không trúng thưởng</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="spin-slot-weight"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              Tỉ lệ rơi (%) *
            </label>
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
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-extrabold text-[#EF6B5B]"
            />
          </div>

          <div>
            <label
              htmlFor="spin-slot-order"
              className="mb-1 block text-xs font-bold text-[#23272D]"
            >
              Thứ tự hiển thị
            </label>
            <input
              id="spin-slot-order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
              }}
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-medium text-[#23272D]"
            />
          </div>
        </div>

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

        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#23272D]">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => {
              setIsActive(e.target.checked);
            }}
            className="h-4 w-4 accent-[#EF6B5B]"
          />
          <span>Mở bán cho người dùng</span>
        </label>

        <div>
          <label htmlFor="spin-slot-reason" className="mb-1 block text-xs font-bold text-[#23272D]">
            Lý do thay đổi (nhật ký kiểm toán)
          </label>
          <input
            id="spin-slot-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={props.isSubmitting}>
            Lưu thay đổi
          </Button>
        </div>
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
      onClose={props.onClose}
      title="Xuất bản cấu hình vòng quay"
      subtitle="Vòng quay này sẽ trở thành vòng quay chính thức cho người dùng, vòng quay đang chạy sẽ được lưu trữ."
    >
      <div className="flex flex-col gap-4">
        <Toast
          isOpen={Boolean(props.publishError)}
          variant="error"
          title="Thao tác không thành công"
          message={props.publishError ?? ''}
          onClose={props.onDismissError}
        />

        <div className="rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4 text-xs">
          {props.wheelName !== undefined && (
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="truncate font-extrabold text-[#23272D]">{props.wheelName}</span>
              <Badge variant="neutral">{`v${props.draftVersion ?? 0}`}</Badge>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#7D828A]">Số ô nháp đang bật</span>
            <Badge variant="primary">{props.activeSlotCount}</Badge>
          </div>
          {props.totalPct !== undefined && (
            <div className="mt-2 flex items-center justify-between">
              <span className="font-semibold text-[#7D828A]">Tổng tỉ lệ đang bật</span>
              <span className="font-extrabold text-[#23272D]">{props.totalPct}%</span>
            </div>
          )}
          <div className="mt-2 flex items-center justify-between">
            <span className="font-semibold text-[#7D828A]">Tổng tỉ lệ rơi xu</span>
            <span className="font-extrabold text-[#EF6B5B]">{props.totalCoinProbabilityPct}%</span>
          </div>
        </div>

        <div>
          <label
            htmlFor="spin-publish-reason"
            className="mb-1 block text-xs font-bold text-[#23272D]"
          >
            Lý do thay đổi (nhật ký kiểm toán)
          </label>
          <input
            id="spin-publish-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            placeholder="Ghi chú lý do phục vụ nhật ký kiểm toán..."
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3">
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
      </div>
    </Modal>
  );
};

/**
 * Renders the delete DRAFT wheel confirmation modal (`DELETE /admin/lucky-spin/wheels/:configVersion`).
 *
 * @param props - Open state, target wheel summary, loading/error states, and confirm callback.
 * @returns Delete wheel confirmation modal.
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
  <Modal isOpen={props.isOpen} size="sm" onClose={props.onClose} title="Xóa vòng quay">
    <div className="flex flex-col gap-4">
      <Toast
        isOpen={props.error !== null}
        variant="error"
        title="Thao tác không thành công"
        message={props.error ?? ''}
        onClose={props.onDismissError}
      />
      {props.isPublished && (
        <InlineAlert
          variant="warning"
          title="Đang xuất bản"
          message="Vòng quay này đang được xuất bản cho người dùng. Sau khi xóa, người dùng sẽ tạm thời chưa thể quay cho đến khi bạn xuất bản vòng quay khác."
        />
      )}
      <p className="text-sm font-medium text-[#23272D]">
        {`Vòng quay "${props.wheelName}" (v${props.configVersion}) cùng ${props.slotCount} ô thưởng sẽ bị xóa vĩnh viễn.`}
      </p>
      <div className="flex items-center justify-end gap-2.5 border-t border-[#ECE6DA] pt-3">
        <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isDeleting}>
          Hủy
        </Button>
        <Button
          variant="danger"
          size="sm"
          isLoading={props.isDeleting}
          leftIcon={<AppIcon name="trash" size={15} />}
          onClick={props.onConfirm}
        >
          Xác nhận xóa
        </Button>
      </div>
    </div>
  </Modal>
);
