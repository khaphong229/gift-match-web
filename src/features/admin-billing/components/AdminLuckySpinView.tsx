'use client';

/**
 * MỤC 5 — Màn hình Quản lý Vòng quay may mắn & Tỉ lệ rơi xu (`/admin/lucky-spin`):
 * - Danh sách vòng quay: vòng quay đang xuất bản và tối đa `maxDraftWheels` vòng quay nháp (`GET /admin/lucky-spin/config`).
 * - "Thêm vòng quay mới" tạo trọn vẹn một vòng quay nháp gồm toàn bộ ô thưởng (`POST /admin/lucky-spin/wheels`),
 *   tổng tỉ lệ các ô đang bật không vượt quá 100%.
 * - Với vòng quay nháp đang chọn: cấu hình (`PUT /admin/lucky-spin/config`), thêm/sửa/xóa ô quà
 *   (`POST / PATCH / DELETE /admin/lucky-spin/rewards`), xuất bản khi đủ đúng 100% (`POST /admin/lucky-spin/publish`)
 *   và xóa vòng quay nháp (`DELETE /admin/lucky-spin/wheels/:configVersion`).
 * - Vòng quay đang xuất bản chỉ được xem.
 */

import { isFulfilled } from '@reduxjs/toolkit';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  CoinBadge,
  EmptyState,
  IconButton,
  InlineAlert,
  Toast,
} from '@/components/ui';
import {
  clearAdminListErrors,
  clearAdminModuleErrors,
  createAdminLuckySpinWheel,
  deleteAdminLuckySpinWheel,
  fetchAdminLuckySpinAll,
  fetchAdminVouchers,
  requestAdminDeleteConfirm,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminCreateLuckySpinWheelInput,
  AdminLuckySpinRewardItemDto,
  AdminLuckySpinWheelDto,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  calculateDraftSlotProbabilities,
  sumWheelActivePct,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT } from '@/validations/AdminBillingValidation';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { AdminLuckySpinCreateWheelModal } from './AdminLuckySpinCreateWheelModal';
import type { LuckySpinDraftWheelDialog } from './AdminLuckySpinDraftWheelDialogs';
import { AdminLuckySpinDraftWheelDialogs } from './AdminLuckySpinDraftWheelDialogs';
import { AdminLuckySpinDeleteWheelModal } from './AdminLuckySpinModals';
import {
  AdminLuckySpinWheelsPanel,
  LuckySpinWheelStatusBadge,
  resolveLuckySpinWheelSelection,
  resolveWheelTotalBadgeVariant,
} from './AdminLuckySpinWheelsPanel';
import { AdminBillingShell } from './shared/AdminBillingShell';
import {
  ADMIN_TABLE_CLASS,
  ADMIN_TABLE_HEAD_ROW_CLASS,
  ADMIN_TABLE_TD_CLASS,
  ADMIN_TABLE_TH_CLASS,
  AdminDataCard,
  AdminTableScroll,
  AdminTableStateBox,
} from './shared/AdminTableLayout';

/**
 * Renders a single Lucky Spin reward slot row with live normalized probability.
 *
 * @param props - Slot DTO, live normalized percentage, read-only flag, and edit/delete callbacks.
 * @returns Table row element.
 */
const LuckySpinSlotRow = (props: {
  slot: AdminLuckySpinRewardItemDto;
  livePct: number;
  isReadOnly: boolean;
  onEdit: (slot: AdminLuckySpinRewardItemDto) => void;
  onDelete: (slot: AdminLuckySpinRewardItemDto, livePct: number) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();

  let rewardSummary: React.ReactNode = '—';
  if (props.slot.rewardType === 'COIN') {
    rewardSummary = <CoinBadge amount={props.slot.coinAmount} size="sm" />;
  } else if (props.slot.rewardType === 'EXTRA_SPIN') {
    rewardSummary = (
      <Badge variant="primary">
        {t('spin_extra_spins_badge', { count: props.slot.extraSpins })}
      </Badge>
    );
  } else if (props.slot.rewardType === 'VOUCHER') {
    rewardSummary = (
      <span className="font-mono text-xs font-bold text-[#23272D]">
        {props.slot.voucherId ?? '—'}
      </span>
    );
  }

  return (
    <tr className="hover:bg-[#FCF9F2]/60">
      <td
        className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap text-[#7D828A]`}
      >
        {props.slot.sortOrder}
      </td>
      <td className={ADMIN_TABLE_TD_CLASS}>
        <div className="font-extrabold text-[#23272D]">{props.slot.name}</div>
        {props.slot.label && (
          <div className="text-xs font-medium text-[#7D828A]">{props.slot.label}</div>
        )}
      </td>
      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
        <Badge variant={props.slot.rewardType === 'COIN' ? 'warning' : 'neutral'}>
          {labels.formatSpinRewardType(props.slot.rewardType)}
        </Badge>
      </td>
      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>{rewardSummary}</td>
      <td
        className={`${ADMIN_TABLE_TD_CLASS} text-right font-mono text-xs font-bold whitespace-nowrap text-[#23272D]`}
      >
        {props.slot.probabilityWeight}%
      </td>
      <td
        className={`${ADMIN_TABLE_TD_CLASS} text-right font-mono text-xs font-extrabold whitespace-nowrap text-[#EF6B5B]`}
      >
        {props.livePct}%
      </td>
      <td className={`${ADMIN_TABLE_TD_CLASS} whitespace-nowrap`}>
        <Badge variant={props.slot.isActive ? 'success' : 'neutral'}>
          {props.slot.isActive ? t('common_active') : t('common_inactive')}
        </Badge>
      </td>
      {!props.isReadOnly && (
        <td aria-label={t('common_actions')} className={ADMIN_TABLE_TD_CLASS}>
          <div className="flex flex-nowrap items-center justify-end gap-1.5">
            <IconButton
              icon="edit"
              variant="primary"
              label={t('common_edit')}
              onClick={() => {
                props.onEdit(props.slot);
              }}
            />
            <IconButton
              icon="trash"
              variant="danger"
              label={t('common_delete')}
              onClick={() => {
                props.onDelete(props.slot, props.livePct);
              }}
            />
          </div>
        </td>
      )}
    </tr>
  );
};

/**
 * Renders the selected wheel header with status, total percentage, and DRAFT-only actions.
 *
 * @param props - Selected wheel, total percentage, active slot count, and action callbacks.
 * @returns Selected wheel header element.
 */
const SelectedWheelHeader = (props: {
  wheel: AdminLuckySpinWheelDto;
  totalPct: number;
  activeSlotCount: number;
  onOpenConfig: () => void;
  onAddSlot: () => void;
  onPublish: () => void;
  onDelete: () => void;
}) => {
  const t = useTranslations('AdminBilling');
  const isDraft = props.wheel.status === 'DRAFT';
  const canPublish =
    isDraft && props.activeSlotCount > 0 && props.totalPct === MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT;
  const publishHint = t('spin_wheels_publish_requires_100', { pct: props.totalPct });

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-extrabold text-[#23272D]">{props.wheel.name}</h2>
            <span className="font-mono text-xs font-bold text-[#7D828A]">
              {t('spin_wheels_version', { version: props.wheel.configVersion })}
            </span>
            <LuckySpinWheelStatusBadge status={props.wheel.status} />
            <Badge variant={resolveWheelTotalBadgeVariant(props.totalPct)}>
              {t('spin_wheels_total_pct', { pct: props.totalPct })}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDraft && (
            <>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<AppIcon name="settings" size={15} />}
                onClick={props.onOpenConfig}
              >
                {t('spin_open_config_btn')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<AppIcon name="plus" size={15} />}
                onClick={props.onAddSlot}
              >
                {t('spin_wheels_add_slot_btn')}
              </Button>
            </>
          )}
          <Button
            variant="danger"
            size="sm"
            leftIcon={<AppIcon name="trash" size={15} />}
            onClick={props.onDelete}
          >
            {t('spin_wheels_delete_btn')}
          </Button>
          {isDraft && (
            <span title={canPublish ? undefined : publishHint}>
              <Button
                variant="primary"
                size="sm"
                disabled={!canPublish}
                leftIcon={<AppIcon name="check" size={15} />}
                onClick={props.onPublish}
              >
                {t('spin_wheels_publish_btn')}
              </Button>
            </span>
          )}
        </div>
      </div>

      {isDraft && !canPublish && (
        <p className="text-xs font-semibold text-[#7A5300]">{publishHint}</p>
      )}
      {!isDraft && (
        <p className="text-xs font-semibold text-[#7D828A]">{t('spin_wheels_selected_readonly')}</p>
      )}
    </div>
  );
};

/**
 * Renders the reward slots table of the selected wheel or an empty state.
 *
 * @param props - Slots, loading flag, read-only flag, normalized percentages map, header, and action callbacks.
 * @returns Slots table card.
 */
const LuckySpinRewardsTableCard = (props: {
  header: React.ReactNode;
  rewards: AdminLuckySpinRewardItemDto[];
  isLoading: boolean;
  isReadOnly: boolean;
  slotPercentages: Record<number, number>;
  onAddNew: () => void;
  onEdit: (slot: AdminLuckySpinRewardItemDto) => void;
  onDelete: (slot: AdminLuckySpinRewardItemDto, livePct: number) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <AdminDataCard toolbar={props.header}>
      {!props.isLoading && props.rewards.length === 0 && (
        <AdminTableStateBox>
          <EmptyState
            mascotVariant="empty"
            mascotSize={90}
            title={t('spin_empty_title')}
            description={t('spin_empty_desc')}
            actionLabel={props.isReadOnly ? undefined : t('spin_wheels_add_slot_btn')}
            onActionClick={props.isReadOnly ? undefined : props.onAddNew}
          />
        </AdminTableStateBox>
      )}

      {props.rewards.length > 0 && (
        <AdminTableScroll>
          <table className={ADMIN_TABLE_CLASS}>
            <thead>
              <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                <th className={ADMIN_TABLE_TH_CLASS}>#</th>
                <th className={ADMIN_TABLE_TH_CLASS}>{t('spin_slot_field_name')}</th>
                <th className={ADMIN_TABLE_TH_CLASS}>{t('spin_slot_field_type')}</th>
                <th className={ADMIN_TABLE_TH_CLASS}>{t('spin_col_reward_value')}</th>
                <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>
                  {t('spin_slot_field_weight')}
                </th>
                <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>
                  {t('spin_col_normalized_pct')}
                </th>
                <th className={ADMIN_TABLE_TH_CLASS}>{t('common_status')}</th>
                {!props.isReadOnly && (
                  <th className={`${ADMIN_TABLE_TH_CLASS} text-right`}>{t('common_actions')}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              {props.rewards.map((slot) => (
                <LuckySpinSlotRow
                  key={slot.id}
                  slot={slot}
                  livePct={props.slotPercentages[slot.id] ?? slot.normalizedProbabilityPct}
                  isReadOnly={props.isReadOnly}
                  onEdit={props.onEdit}
                  onDelete={props.onDelete}
                />
              ))}
            </tbody>
          </table>
        </AdminTableScroll>
      )}
    </AdminDataCard>
  );
};

/**
 * Renders the selected wheel header and its reward slots table.
 *
 * @param props - Selected wheel, loading flag, dialog opener, and slot delete callback.
 * @returns Selected wheel slots card.
 */
const SelectedWheelSlotsCard = (props: {
  wheel: AdminLuckySpinWheelDto;
  isLoading: boolean;
  onOpenDialog: (
    dialog: LuckySpinDraftWheelDialog,
    slot?: AdminLuckySpinRewardItemDto | null,
  ) => void;
  onDeleteWheel: (wheel: AdminLuckySpinWheelDto) => void;
  onDeleteSlot: (slot: AdminLuckySpinRewardItemDto, livePct: number) => void;
}) => {
  const probabilities = calculateDraftSlotProbabilities(props.wheel.slots);
  const totalPct = sumWheelActivePct(props.wheel.slots);

  return (
    <LuckySpinRewardsTableCard
      header={
        <SelectedWheelHeader
          wheel={props.wheel}
          totalPct={totalPct}
          activeSlotCount={probabilities.activeSlotCount}
          onOpenConfig={() => {
            props.onOpenDialog('config');
          }}
          onAddSlot={() => {
            props.onOpenDialog('slot');
          }}
          onPublish={() => {
            props.onOpenDialog('publish');
          }}
          onDelete={() => {
            props.onDeleteWheel(props.wheel);
          }}
        />
      }
      rewards={props.wheel.slots}
      isLoading={props.isLoading}
      isReadOnly={props.wheel.status !== 'DRAFT'}
      slotPercentages={probabilities.slotPercentages}
      onAddNew={() => {
        props.onOpenDialog('slot');
      }}
      onEdit={(slot) => {
        props.onOpenDialog('slot', slot);
      }}
      onDelete={props.onDeleteSlot}
    />
  );
};

/**
 * Renders the Admin Lucky Spin & Coin Drop Rates screen (`/admin/lucky-spin`).
 *
 * @returns Lucky Spin management view.
 */
export const AdminLuckySpinView = () => {
  const t = useTranslations('AdminBilling');
  const dispatch = useAppDispatch();
  const spinState = useAppSelector((state) => state.adminBilling.luckySpin);
  const activeVouchers = useAppSelector((state) => state.adminBilling.vouchers.items);

  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
  const [dialog, setDialog] = useState<LuckySpinDraftWheelDialog | null>(null);
  const [editingSlot, setEditingSlot] = useState<AdminLuckySpinRewardItemDto | null>(null);
  const [createWheelOpen, setCreateWheelOpen] = useState(false);
  const [deletingWheel, setDeletingWheel] = useState<AdminLuckySpinWheelDto | null>(null);

  useEffect(() => {
    void dispatch(fetchAdminLuckySpinAll());
    void dispatch(fetchAdminVouchers({ status: 'ACTIVE', limit: 50 }));
  }, [dispatch]);

  const selection = resolveLuckySpinWheelSelection(spinState.wheels, selectedVersion);
  const { selectedWheel } = selection;
  const pageError = spinState.configError ?? spinState.rewardsError;
  const isLoading = spinState.configStatus === 'loading' && spinState.wheels === null;
  const limitMessage = t('spin_wheels_limit_reached', { max: selection.maxDraftWheels });

  const openDialog = (
    next: LuckySpinDraftWheelDialog,
    slot: AdminLuckySpinRewardItemDto | null = null,
  ) => {
    dispatch(clearAdminModuleErrors());
    setEditingSlot(slot);
    setDialog(next);
  };

  const openCreateWheel = () => {
    dispatch(clearAdminModuleErrors());
    setCreateWheelOpen(true);
  };

  const openDeleteWheel = (target: AdminLuckySpinWheelDto) => {
    dispatch(clearAdminModuleErrors());
    setDeletingWheel(target);
  };

  const handleConfirmDeleteWheel = async () => {
    if (!deletingWheel) {
      return;
    }
    const targetVer = deletingWheel.configVersion;
    const res = await dispatch(deleteAdminLuckySpinWheel(targetVer));
    if (isFulfilled(deleteAdminLuckySpinWheel)(res)) {
      if (selectedVersion === targetVer) {
        setSelectedVersion(null);
      }
      setDeletingWheel(null);
    }
  };

  const handleCreateWheel = async (input: AdminCreateLuckySpinWheelInput) => {
    const res = await dispatch(createAdminLuckySpinWheel(input));
    if (isFulfilled(createAdminLuckySpinWheel)(res)) {
      setSelectedVersion(res.payload.configVersion);
      setCreateWheelOpen(false);
    }
  };

  return (
    <AdminBillingShell
      title={t('spin_page_title')}
      actions={
        <span title={selection.isDraftLimitReached ? limitMessage : undefined}>
          <Button
            variant="primary"
            size="sm"
            disabled={selection.isDraftLimitReached}
            leftIcon={<AppIcon name="plus" size={15} />}
            onClick={openCreateWheel}
          >
            {t('spin_wheels_add_btn')}
          </Button>
        </span>
      }
    >
      <Toast
        isOpen={pageError !== null}
        variant="error"
        title={t('common_error_title')}
        message={pageError ?? ''}
        actionLabel={t('common_retry')}
        onActionClick={() => {
          void dispatch(fetchAdminLuckySpinAll());
        }}
        onClose={() => {
          dispatch(clearAdminListErrors());
        }}
      />

      {selection.isDraftLimitReached && (
        <InlineAlert
          variant="warning"
          title={t('spin_wheels_draft_counter', {
            count: selection.draftWheels.length,
            max: selection.maxDraftWheels,
          })}
          message={limitMessage}
        />
      )}

      {selection.allWheels.length > 0 && (
        <AdminLuckySpinWheelsPanel
          publishedWheel={selection.publishedWheel}
          draftWheels={selection.draftWheels}
          maxDraftWheels={selection.maxDraftWheels}
          selectedVersion={selectedWheel?.configVersion ?? null}
          onSelect={setSelectedVersion}
          onDelete={openDeleteWheel}
        />
      )}

      {!isLoading && selection.allWheels.length === 0 && pageError === null && (
        <AdminDataCard>
          <AdminTableStateBox>
            <EmptyState
              mascotVariant="empty"
              mascotSize={90}
              title={t('spin_wheels_empty_title')}
              description={t('spin_wheels_empty_desc')}
              actionLabel={t('spin_wheels_add_btn')}
              onActionClick={openCreateWheel}
            />
          </AdminTableStateBox>
        </AdminDataCard>
      )}

      {selectedWheel && (
        <SelectedWheelSlotsCard
          wheel={selectedWheel}
          isLoading={isLoading}
          onOpenDialog={openDialog}
          onDeleteWheel={openDeleteWheel}
          onDeleteSlot={(selected, pct) => {
            dispatch(
              requestAdminDeleteConfirm({
                kind: 'LUCKY_SPIN_REWARD',
                id: selected.id,
                name: selected.name,
                rewardType: selected.rewardType,
                normalizedProbabilityPct: pct,
              }),
            );
          }}
        />
      )}

      {createWheelOpen && (
        <AdminLuckySpinCreateWheelModal
          isOpen={createWheelOpen}
          baseWheel={selection.publishedWheel}
          activeVouchers={activeVouchers}
          isSubmitting={spinState.wheelMutationStatus === 'loading'}
          error={spinState.wheelMutationError}
          onClose={() => {
            setCreateWheelOpen(false);
          }}
          onDismissError={() => {
            dispatch(clearAdminModuleErrors());
          }}
          onSubmit={(input) => {
            void handleCreateWheel(input);
          }}
        />
      )}

      {selectedWheel?.status === 'DRAFT' && (
        <AdminLuckySpinDraftWheelDialogs
          dialog={dialog}
          wheel={selectedWheel}
          publishedVersion={selection.publishedWheel?.configVersion ?? null}
          editingSlot={editingSlot}
          onClose={() => {
            setDialog(null);
          }}
        />
      )}
      {deletingWheel && (
        <AdminLuckySpinDeleteWheelModal
          isOpen
          wheelName={deletingWheel.name}
          configVersion={deletingWheel.configVersion}
          slotCount={deletingWheel.slots.length}
          isPublished={deletingWheel.status === 'PUBLISHED'}
          isDeleting={spinState.wheelMutationStatus === 'loading'}
          error={spinState.wheelMutationError}
          onClose={() => {
            setDeletingWheel(null);
          }}
          onDismissError={() => {
            dispatch(clearAdminModuleErrors());
          }}
          onConfirm={() => {
            void handleConfirmDeleteWheel();
          }}
        />
      )}
    </AdminBillingShell>
  );
};
