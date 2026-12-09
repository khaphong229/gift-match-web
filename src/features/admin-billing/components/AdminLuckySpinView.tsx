'use client';

/**
 * MỤC 5 — Màn hình Quản lý Vòng quay may mắn & Tỉ lệ rơi xu (`/admin/lucky-spin`):
 * - Danh sách vòng quay: vòng quay đang xuất bản và tối đa `maxDraftWheels` vòng quay nháp (`GET /admin/lucky-spin/config`).
 * - "Thêm vòng quay mới" tạo trọn vẹn một vòng quay nháp gồm toàn bộ ô thưởng (`POST /admin/lucky-spin/wheels`),
 *   tổng tỉ lệ các ô đang bật không vượt quá 100%.
 * - Với vòng quay nháp đang chọn: cấu hình, thêm/sửa/xóa ô quà, xuất bản khi đủ đúng 100% và xóa vòng quay.
 * - Vòng quay đang xuất bản chỉ được xem.
 */

import { isFulfilled } from '@reduxjs/toolkit';
import { useEffect, useState } from 'react';
import type { AdminTableColumn } from '@/components/admin';
import { AdminDataCard, AdminTable } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  CoinBadge,
  EmptyState,
  IconButton,
  InlineAlert,
  toast,
} from '@/components/ui';
import { AdminLuckySpinCreateWheelModal } from '@/features/admin-billing/components/AdminLuckySpinCreateWheelModal';
import type { LuckySpinDraftWheelDialog } from '@/features/admin-billing/components/AdminLuckySpinDraftWheelDialogs';
import { AdminLuckySpinDraftWheelDialogs } from '@/features/admin-billing/components/AdminLuckySpinDraftWheelDialogs';
import { AdminLuckySpinDeleteWheelModal } from '@/features/admin-billing/components/AdminLuckySpinModals';
import {
  AdminLuckySpinWheelsPanel,
  LuckySpinWheelStatusBadge,
  resolveLuckySpinWheelSelection,
  resolveWheelTotalBadgeVariant,
} from '@/features/admin-billing/components/AdminLuckySpinWheelsPanel';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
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
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT } from '@/validations/AdminBillingValidation';

/**
 * Resolves the formatted reward value cell for a Lucky Spin slot.
 *
 * @param slot - Reward slot DTO.
 * @returns React node describing the reward payload.
 */
const renderSlotRewardSummary = (slot: AdminLuckySpinRewardItemDto) => {
  if (slot.rewardType === 'COIN') {
    return <CoinBadge amount={slot.coinAmount} size="sm" />;
  }
  if (slot.rewardType === 'EXTRA_SPIN') {
    return <Badge variant="primary">{`+${slot.extraSpins} lượt quay`}</Badge>;
  }
  if (slot.rewardType === 'VOUCHER') {
    return (
      <span className="font-mono text-xs font-semibold text-gm-ink">{slot.voucherId ?? '—'}</span>
    );
  }
  return '—';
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
  const isDraft = props.wheel.status === 'DRAFT';
  const canPublish =
    isDraft && props.activeSlotCount > 0 && props.totalPct === MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT;
  const publishHint = `Tổng tỉ lệ các ô đang bật phải bằng đúng 100% mới xuất bản được (hiện tại ${props.totalPct}%).`;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-semibold text-gm-ink">{props.wheel.name}</h2>
            <span className="font-mono text-xs font-semibold text-gm-ink-muted">
              {`v${props.wheel.configVersion}`}
            </span>
            <LuckySpinWheelStatusBadge status={props.wheel.status} />
            <Badge variant={resolveWheelTotalBadgeVariant(props.totalPct)}>
              {`Tổng ${props.totalPct}%`}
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
                Cấu hình vòng quay
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<AppIcon name="plus" size={15} />}
                onClick={props.onAddSlot}
              >
                Thêm ô quà
              </Button>
            </>
          )}
          <Button
            variant="danger"
            size="sm"
            leftIcon={<AppIcon name="trash" size={15} />}
            onClick={props.onDelete}
          >
            Xóa vòng quay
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
                Xuất bản vòng quay này
              </Button>
            </span>
          )}
        </div>
      </div>

      {isDraft && !canPublish && (
        <p className="text-xs font-medium text-gm-coin-ink">{publishHint}</p>
      )}
      {!isDraft && (
        <p className="text-xs font-medium text-gm-ink-muted">
          Vòng quay đang xuất bản chỉ được xem. Hãy tạo vòng quay mới để thay đổi phần thưởng.
        </p>
      )}
    </div>
  );
};

/**
 * Renders the reward slots table of the selected wheel using shared `AdminTable`.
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
  const labels = useAdminBillingLabels();

  const columns: AdminTableColumn<AdminLuckySpinRewardItemDto>[] = [
    {
      key: 'sortOrder',
      header: '#',
      className: 'whitespace-nowrap',
      render: (slot) => (
        <span className="font-mono text-xs font-semibold text-gm-ink-muted">{slot.sortOrder}</span>
      ),
    },
    {
      key: 'name',
      header: 'Tên ô phần thưởng',
      render: (slot) => (
        <div>
          <div className="font-semibold text-gm-ink">{slot.name}</div>
          {slot.label && slot.label.trim() !== slot.name.trim() && (
            <div className="text-xs text-gm-ink-muted">{slot.label}</div>
          )}
        </div>
      ),
    },
    {
      key: 'rewardType',
      header: 'Loại phần thưởng',
      className: 'whitespace-nowrap',
      render: (slot) => (
        <Badge variant={slot.rewardType === 'COIN' ? 'warning' : 'neutral'}>
          {labels.formatSpinRewardType(slot.rewardType)}
        </Badge>
      ),
    },
    {
      key: 'value',
      header: 'Giá trị thưởng',
      className: 'whitespace-nowrap',
      render: (slot) => renderSlotRewardSummary(slot),
    },
    {
      key: 'probabilityWeight',
      header: 'Tỉ lệ rơi (%)',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (slot) => (
        <span className="font-mono text-xs font-semibold text-gm-ink">
          {slot.probabilityWeight}%
        </span>
      ),
    },
    {
      key: 'normalizedPct',
      header: 'Tỉ lệ rơi chuẩn hóa',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (slot) => (
        <span className="font-mono text-xs font-semibold text-gm-primary">
          {props.slotPercentages[slot.id] ?? slot.normalizedProbabilityPct}%
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      className: 'whitespace-nowrap',
      render: (slot) => (
        <Badge variant={slot.isActive ? 'success' : 'neutral'}>
          {slot.isActive ? 'Đang mở' : 'Ngừng mở'}
        </Badge>
      ),
    },
  ];

  if (!props.isReadOnly) {
    columns.push({
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      className: 'whitespace-nowrap',
      render: (slot) => {
        const livePct = props.slotPercentages[slot.id] ?? slot.normalizedProbabilityPct;
        return (
          <div className="flex flex-nowrap items-center justify-end gap-1.5">
            <IconButton
              icon="edit"
              variant="primary"
              label="Chỉnh sửa"
              onClick={() => {
                props.onEdit(slot);
              }}
            />
            <IconButton
              icon="trash"
              variant="danger"
              label="Xóa"
              onClick={() => {
                props.onDelete(slot, livePct);
              }}
            />
          </div>
        );
      },
    });
  }

  return (
    <AdminDataCard toolbar={props.header}>
      <AdminTable
        columns={columns}
        rows={props.rewards}
        getRowKey={(slot) => slot.id}
        isLoading={props.isLoading}
        emptyTitle="Chưa có ô quà vòng quay"
        emptyDescription="Thêm các ô phần thưởng cho vòng quay nháp trước khi xuất bản."
        emptyActionLabel={props.isReadOnly ? undefined : 'Thêm ô quà'}
        onEmptyAction={props.isReadOnly ? undefined : props.onAddNew}
      />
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
  const limitMessage = `Đã đạt tối đa ${selection.maxDraftWheels} vòng quay nháp. Hãy xóa hoặc xuất bản một vòng quay nháp để thêm mới.`;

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
    const targetName = deletingWheel.name;
    const res = await dispatch(deleteAdminLuckySpinWheel(targetVer));
    if (isFulfilled(deleteAdminLuckySpinWheel)(res)) {
      if (selectedVersion === targetVer) {
        setSelectedVersion(null);
      }
      setDeletingWheel(null);
      toast.success('Đã xóa vòng quay', { message: targetName });
    }
  };

  const handleCreateWheel = async (input: AdminCreateLuckySpinWheelInput) => {
    const res = await dispatch(createAdminLuckySpinWheel(input));
    if (isFulfilled(createAdminLuckySpinWheel)(res)) {
      setSelectedVersion(res.payload.configVersion);
      setCreateWheelOpen(false);
      toast.success('Đã tạo vòng quay nháp mới', { message: input.name });
    }
  };

  return (
    <AdminBillingShell
      title="Quản lý vòng quay may mắn & tỉ lệ rơi xu"
      actions={
        <span title={selection.isDraftLimitReached ? limitMessage : undefined}>
          <Button
            variant="primary"
            size="sm"
            disabled={selection.isDraftLimitReached}
            leftIcon={<AppIcon name="plus" size={15} />}
            onClick={openCreateWheel}
          >
            Thêm vòng quay mới
          </Button>
        </span>
      }
    >
      {pageError !== null && (
        <InlineAlert
          variant="error"
          title="Thao tác không thành công"
          message={pageError}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(fetchAdminLuckySpinAll());
          }}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

      {selection.isDraftLimitReached && (
        <InlineAlert
          variant="warning"
          title={`Bản nháp ${selection.draftWheels.length}/${selection.maxDraftWheels}`}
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
          <div className="p-5 sm:p-6">
            <EmptyState
              mascotVariant="empty"
              mascotSize={90}
              title="Chưa có vòng quay nào"
              description="Tạo vòng quay đầu tiên với đầy đủ các ô phần thưởng rồi xuất bản cho người dùng."
              actionLabel="Thêm vòng quay mới"
              onActionClick={openCreateWheel}
              className="border-none shadow-none"
            />
          </div>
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
