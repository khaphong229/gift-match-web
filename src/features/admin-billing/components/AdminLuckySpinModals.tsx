'use client';

/**
 * Các hộp thoại thuộc Mục 5 — Quản lý Vòng quay may mắn & Tỉ lệ rơi xu (`/admin/lucky-spin`):
 * - `AdminLuckySpinConfigModal`: Chỉnh sửa cấu hình chung vòng quay (`PUT /admin/lucky-spin/config`).
 * - `AdminLuckySpinRewardModal`: Thêm / Sửa ô quà nháp (`POST / PATCH /admin/lucky-spin/rewards`)
 *   với kiểm tra chéo theo `rewardType` và chọn voucher đang hoạt động khi `rewardType === 'VOUCHER'`.
 * - `AdminLuckySpinPublishModal`: Hộp thoại xác nhận xuất bản bản nháp (`POST /admin/lucky-spin/publish`).
 */

import { useTranslations } from 'next-intl';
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
  const t = useTranslations('AdminBilling');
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
      setValidationError(issue?.message ?? t('form_validation_failed'));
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
      title={t('spin_config_modal_title')}
      subtitle={t('spin_config_modal_subtitle', { version: cfg?.configVersion ?? 1 })}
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

        <div>
          <label htmlFor="spin-cfg-name" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('spin_field_wheel_name')} *
          </label>
          <input
            id="spin-cfg-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
            className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
          />
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-3.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1C1F26]">
              <input
                type="checkbox"
                checked={freeSpinEnabled}
                onChange={(e) => {
                  setFreeSpinEnabled(e.target.checked);
                }}
                className="h-4 w-4 accent-[#0E7C6B]"
              />
              <span>{t('spin_flag_free_enabled')}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1C1F26]">
              <input
                type="checkbox"
                checked={exposeWeightsPublicly}
                onChange={(e) => {
                  setExposeWeightsPublicly(e.target.checked);
                }}
                className="h-4 w-4 accent-[#0E7C6B]"
              />
              <span>{t('spin_flag_expose_weights')}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1C1F26] sm:col-span-2">
              <input
                type="checkbox"
                checked={clonePublishedSlots}
                onChange={(e) => {
                  setClonePublishedSlots(e.target.checked);
                }}
                className="h-4 w-4 accent-[#0E7C6B]"
              />
              <span>{t('spin_flag_clone_published')}</span>
            </label>
          </div>
          <p className="text-[11px] font-medium text-[#5B6170]">{t('spin_free_only_plan_note')}</p>
        </div>

        <div>
          <label htmlFor="spin-cfg-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="spin-cfg-reason"
            type="text"
            value={changeReason}
            onChange={(e) => {
              setChangeReason(e.target.value);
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
  const t = useTranslations('AdminBilling');

  if (props.rewardType === 'COIN') {
    return (
      <div>
        <label htmlFor="spin-slot-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
          {t('spin_slot_field_coin_amount')} *
        </label>
        <input
          id="spin-slot-coin"
          type="number"
          min={1}
          value={props.coinAmount}
          onChange={(e) => {
            props.onChangeCoinAmount(e.target.value);
          }}
          className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#0E7C6B]"
        />
      </div>
    );
  }

  if (props.rewardType === 'EXTRA_SPIN') {
    return (
      <div>
        <label htmlFor="spin-slot-extra" className="mb-1 block text-xs font-bold text-[#1C1F26]">
          {t('spin_slot_field_extra_spins')} *
        </label>
        <input
          id="spin-slot-extra"
          type="number"
          min={1}
          value={props.extraSpins}
          onChange={(e) => {
            props.onChangeExtraSpins(e.target.value);
          }}
          className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#1C1F26]"
        />
      </div>
    );
  }

  if (props.rewardType === 'VOUCHER') {
    return (
      <div>
        <label htmlFor="spin-slot-voucher" className="mb-1 block text-xs font-bold text-[#1C1F26]">
          {t('spin_slot_field_voucher')} *
        </label>
        <select
          id="spin-slot-voucher"
          value={props.voucherId}
          onChange={(e) => {
            props.onChangeVoucherId(e.target.value);
          }}
          className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold text-[#1C1F26]"
        >
          <option value="">{t('spin_slot_select_voucher_placeholder')}</option>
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
  const t = useTranslations('AdminBilling');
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
      setValidationError(issue?.message ?? t('form_validation_failed'));
      return;
    }

    const nextTotalPct = Number(
      (
        (props.otherActivePct ?? 0) + (parsed.data.isActive ? parsed.data.probabilityWeight : 0)
      ).toFixed(2),
    );
    if (nextTotalPct > MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT) {
      setValidationError(t('spin_wheels_slot_total_exceeded', { pct: nextTotalPct }));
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
      title={slot ? t('spin_slot_edit_title') : t('spin_slot_create_title')}
      subtitle={t('spin_slot_modal_subtitle')}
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

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="spin-slot-name" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('spin_slot_field_name')} *
            </label>
            <input
              id="spin-slot-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
            />
          </div>

          <div>
            <label
              htmlFor="spin-slot-label"
              className="mb-1 block text-xs font-bold text-[#1C1F26]"
            >
              {t('spin_slot_field_label')}
            </label>
            <input
              id="spin-slot-label"
              type="text"
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="spin-slot-type" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('spin_slot_field_type')} *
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
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold text-[#1C1F26]"
            >
              <option value="COIN">{t('spin_reward_type_coin')}</option>
              <option value="VOUCHER">{t('spin_reward_type_voucher')}</option>
              <option value="EXTRA_SPIN">{t('spin_reward_type_extra_spin')}</option>
              <option value="NONE">{t('spin_reward_type_none')}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="spin-slot-weight"
              className="mb-1 block text-xs font-bold text-[#1C1F26]"
            >
              {t('spin_slot_field_weight')} *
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
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-extrabold text-[#0E7C6B]"
            />
          </div>

          <div>
            <label
              htmlFor="spin-slot-order"
              className="mb-1 block text-xs font-bold text-[#1C1F26]"
            >
              {t('banks_field_display_order')}
            </label>
            <input
              id="spin-slot-order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-medium text-[#1C1F26]"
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

        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1C1F26]">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => {
              setIsActive(e.target.checked);
            }}
            className="h-4 w-4 accent-[#0E7C6B]"
          />
          <span>{t('plans_field_is_active')}</span>
        </label>

        <div>
          <label htmlFor="spin-slot-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="spin-slot-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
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
  const t = useTranslations('AdminBilling');
  const [reason, setReason] = useState('');

  return (
    <Modal
      isOpen={props.isOpen}
      size="md"
      onClose={props.onClose}
      title={t('spin_publish_modal_title')}
      subtitle={t('spin_publish_modal_subtitle')}
    >
      <div className="flex flex-col gap-4">
        <Toast
          isOpen={Boolean(props.publishError)}
          variant="error"
          title={t('common_error_title')}
          message={props.publishError ?? ''}
          onClose={props.onDismissError}
        />

        <div className="rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-4 text-xs">
          {props.wheelName !== undefined && (
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="truncate font-extrabold text-[#1C1F26]">{props.wheelName}</span>
              <Badge variant="neutral">
                {t('spin_wheels_version', { version: props.draftVersion ?? 0 })}
              </Badge>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#5B6170]">{t('spin_kpi_active_slots')}</span>
            <Badge variant="primary">{props.activeSlotCount}</Badge>
          </div>
          {props.totalPct !== undefined && (
            <div className="mt-2 flex items-center justify-between">
              <span className="font-semibold text-[#5B6170]">{t('spin_wheels_total_label')}</span>
              <span className="font-extrabold text-[#1C1F26]">{props.totalPct}%</span>
            </div>
          )}
          <div className="mt-2 flex items-center justify-between">
            <span className="font-semibold text-[#5B6170]">{t('spin_kpi_coin_drop_rate')}</span>
            <span className="font-extrabold text-[#0E7C6B]">{props.totalCoinProbabilityPct}%</span>
          </div>
        </div>

        <div>
          <label
            htmlFor="spin-publish-reason"
            className="mb-1 block text-xs font-bold text-[#1C1F26]"
          >
            {t('common_audit_reason')}
          </label>
          <input
            id="spin-publish-reason"
            type="text"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
            }}
            placeholder={t('common_audit_reason_placeholder')}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isPublishing}>
            {t('common_cancel')}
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
            {t('spin_publish_confirm_btn')}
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
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <Modal
      isOpen={props.isOpen}
      size="sm"
      onClose={props.onClose}
      title={t('spin_wheels_delete_title')}
    >
      <div className="flex flex-col gap-4">
        <Toast
          isOpen={props.error !== null}
          variant="error"
          title={t('common_error_title')}
          message={props.error ?? ''}
          onClose={props.onDismissError}
        />
        {props.isPublished && (
          <InlineAlert
            variant="warning"
            title={t('spin_wheels_status_published')}
            message={t('spin_wheels_delete_published_warning')}
          />
        )}
        <p className="text-sm font-medium text-[#1C1F26]">
          {t('spin_wheels_delete_desc', {
            name: props.wheelName,
            version: props.configVersion,
            count: props.slotCount,
          })}
        </p>
        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isDeleting}>
            {t('common_cancel')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            isLoading={props.isDeleting}
            leftIcon={<AppIcon name="trash" size={15} />}
            onClick={props.onConfirm}
          >
            {t('spin_wheels_delete_confirm')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
