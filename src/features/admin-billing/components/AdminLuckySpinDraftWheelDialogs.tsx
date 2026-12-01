'use client';

/**
 * Các hộp thoại thao tác trên một vòng quay nháp đang chọn (`/admin/lucky-spin`):
 * cấu hình (`PUT /admin/lucky-spin/config`), thêm/sửa ô quà (`POST / PATCH /admin/lucky-spin/rewards`),
 * xuất bản (`POST /admin/lucky-spin/publish`) và xóa vòng quay nháp (`DELETE /admin/lucky-spin/wheels/:configVersion`).
 */

import {
  clearAdminModuleErrors,
  createAdminLuckySpinReward,
  publishAdminLuckySpin,
  updateAdminLuckySpinConfig,
  updateAdminLuckySpinReward,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminLuckySpinConfigDto,
  AdminLuckySpinRewardItemDto,
  AdminLuckySpinWheelDto,
  AdminPublishLuckySpinInput,
  AdminUpdateLuckySpinConfigInput,
  AdminUpsertLuckySpinRewardInput,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  calculateDraftSlotProbabilities,
  sumWheelActivePct,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  AdminLuckySpinConfigModal,
  AdminLuckySpinPublishModal,
  AdminLuckySpinRewardModal,
} from './AdminLuckySpinModals';

/**
 * Dialog kinds available on a selected DRAFT wheel.
 *
 * @public
 */
export type LuckySpinDraftWheelDialog = 'config' | 'slot' | 'publish';

/**
 * Builds the general config DTO used by `AdminLuckySpinConfigModal` from a DRAFT wheel.
 *
 * @param wheel - Selected DRAFT wheel.
 * @param publishedVersion - Current published version, if any.
 * @returns Flattened config DTO targeting the DRAFT wheel.
 */
const toWheelConfigDto = (
  wheel: AdminLuckySpinWheelDto,
  publishedVersion: number | null,
): AdminLuckySpinConfigDto => ({
  configVersion: wheel.configVersion,
  publishedVersion,
  draftVersion: wheel.configVersion,
  name: wheel.name,
  dailyFreeSpins: wheel.dailyFreeSpins,
  freeSpinEnabled: wheel.freeSpinEnabled,
  paidSpinEnabled: wheel.paidSpinEnabled,
  paidSpinCostCoin: wheel.paidSpinCostCoin,
  dailyPaidSpinLimit: wheel.dailyPaidSpinLimit,
  exposeWeightsPublicly: wheel.exposeWeightsPublicly,
  effectiveAt: wheel.effectiveAt,
  updatedAt: wheel.updatedAt,
});

/**
 * Renders the open dialog for the selected DRAFT wheel and dispatches its mutation.
 *
 * @param props - Open dialog kind, DRAFT wheel, published version, editing slot, and close/deleted callbacks.
 * @returns Active dialog element or `null`.
 */
export const AdminLuckySpinDraftWheelDialogs = (props: {
  dialog: LuckySpinDraftWheelDialog | null;
  wheel: AdminLuckySpinWheelDto;
  publishedVersion: number | null;
  editingSlot: AdminLuckySpinRewardItemDto | null;
  onClose: () => void;
}) => {
  const dispatch = useAppDispatch();
  const spinState = useAppSelector((state) => state.adminBilling.luckySpin);
  const activeVouchers = useAppSelector((state) => state.adminBilling.vouchers.items);
  const totalPct = sumWheelActivePct(props.wheel.slots);
  const probabilities = calculateDraftSlotProbabilities(props.wheel.slots);
  const isMutating = spinState.mutationStatus === 'loading';

  const closeWhenFulfilled = (status: string) => {
    if (status === 'fulfilled') {
      props.onClose();
    }
  };

  const handleSaveSlot = async (input: AdminUpsertLuckySpinRewardInput) => {
    const res =
      props.editingSlot && typeof input.id === 'number'
        ? await dispatch(updateAdminLuckySpinReward({ ...input, id: input.id }))
        : await dispatch(createAdminLuckySpinReward(input));
    closeWhenFulfilled(res.meta.requestStatus);
  };

  const handleSaveConfig = async (input: AdminUpdateLuckySpinConfigInput) => {
    const res = await dispatch(updateAdminLuckySpinConfig(input));
    closeWhenFulfilled(res.meta.requestStatus);
  };

  const handlePublish = async (input: AdminPublishLuckySpinInput) => {
    const res = await dispatch(publishAdminLuckySpin(input));
    closeWhenFulfilled(res.meta.requestStatus);
  };

  if (props.dialog === 'config') {
    return (
      <AdminLuckySpinConfigModal
        key={`spin-cfg-${props.wheel.configVersion}`}
        isOpen
        config={toWheelConfigDto(props.wheel, props.publishedVersion)}
        isSubmitting={isMutating}
        error={spinState.mutationError}
        onClose={props.onClose}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onSubmit={(input) => {
          void handleSaveConfig(input);
        }}
      />
    );
  }

  if (props.dialog === 'slot') {
    const editingActivePct = props.editingSlot?.isActive ? props.editingSlot.probabilityWeight : 0;
    return (
      <AdminLuckySpinRewardModal
        key={props.editingSlot ? `slot-${props.editingSlot.id}` : 'slot-new'}
        isOpen
        editingSlot={props.editingSlot}
        draftVersion={props.wheel.configVersion}
        otherActivePct={Number((totalPct - editingActivePct).toFixed(2))}
        activeVouchers={activeVouchers}
        isSubmitting={isMutating}
        error={spinState.mutationError}
        onClose={props.onClose}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onSubmit={(input) => {
          void handleSaveSlot(input);
        }}
      />
    );
  }

  if (props.dialog === 'publish') {
    return (
      <AdminLuckySpinPublishModal
        isOpen
        draftVersion={props.wheel.configVersion}
        wheelName={props.wheel.name}
        totalPct={totalPct}
        activeSlotCount={probabilities.activeSlotCount}
        totalCoinProbabilityPct={probabilities.totalCoinProbabilityPct}
        isPublishing={spinState.publishStatus === 'loading'}
        publishError={spinState.publishError}
        onClose={props.onClose}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onConfirmPublish={(input) => {
          void handlePublish(input);
        }}
      />
    );
  }

  return null;
};
