'use client';

/**
 * MỤC 5 — Màn hình Quản lý Vòng quay may mắn & Tỉ lệ rơi xu (`/admin/lucky-spin`):
 * - Thống kê lượt quay (`totalSpins`, `freeSpins`, `paidSpins`, `totalCoinsSpent`, `totalCoinsRewarded`, `totalVouchersIssued`).
 * - Cấu hình chung vòng quay (`GET / PUT /admin/lucky-spin/config`).
 * - Bảng ô quà DRAFT với phép tính trực tiếp `calculateDraftSlotProbabilities` (`%` chuẩn hóa & tổng `%` rơi `COIN`),
 *   xuất bản `DRAFT` → `PUBLISHED` (`POST /admin/lucky-spin/publish`) và xóa ô quà qua `AdminDeleteConfirmModal`.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, InlineAlert } from '@/components/ui';
import {
  clearAdminModuleErrors,
  createAdminLuckySpinReward,
  fetchAdminLuckySpinAll,
  fetchAdminVouchers,
  publishAdminLuckySpin,
  requestAdminDeleteConfirm,
  updateAdminLuckySpinConfig,
  updateAdminLuckySpinReward,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminLuckySpinConfigDto,
  AdminLuckySpinRewardItemDto,
  AdminLuckySpinStatisticsDto,
  AdminPublishLuckySpinInput,
  AdminUpdateLuckySpinConfigInput,
  AdminUpsertLuckySpinRewardInput,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { calculateDraftSlotProbabilities } from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  AdminLuckySpinConfigModal,
  AdminLuckySpinPublishModal,
  AdminLuckySpinRewardModal,
} from './AdminLuckySpinModals';
import { AdminBillingShell } from './shared/AdminBillingShell';

/**
 * Renders the 6-card Lucky Spin KPI grid (`GET /admin/lucky-spin/statistics`).
 *
 * @param props - Lucky Spin statistics DTO.
 * @returns KPI cards grid.
 */
const LuckySpinStatsGrid = (props: { stats: AdminLuckySpinStatisticsDto }) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('spin_stat_total_spins')}</p>
        <p className="mt-1 text-xl font-black text-[#1C1F26]">{props.stats.totalSpins}</p>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('spin_stat_free_spins')}</p>
        <p className="mt-1 text-xl font-black text-[#0E7C6B]">{props.stats.freeSpins}</p>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('spin_stat_paid_spins')}</p>
        <p className="mt-1 text-xl font-black text-[#1C1F26]">{props.stats.paidSpins}</p>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('spin_stat_coins_spent')}</p>
        <div className="mt-1">
          <CoinBadge amount={props.stats.totalCoinsSpent} size="sm" />
        </div>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('spin_stat_coins_rewarded')}</p>
        <div className="mt-1">
          <CoinBadge amount={props.stats.totalCoinsRewarded} size="sm" />
        </div>
      </div>
      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-semibold text-[#5B6170]">{t('spin_stat_vouchers_issued')}</p>
        <p className="mt-1 text-xl font-black text-[#1C1F26]">{props.stats.totalVouchersIssued}</p>
      </div>
    </div>
  );
};

/**
 * Renders a single Lucky Spin reward slot row with live normalized probability.
 *
 * @param props - Slot DTO, live normalized percentage, and edit/delete callbacks.
 * @returns Table row element.
 */
const LuckySpinSlotRow = (props: {
  slot: AdminLuckySpinRewardItemDto;
  livePct: number;
  onEdit: (slot: AdminLuckySpinRewardItemDto) => void;
  onDelete: (slot: AdminLuckySpinRewardItemDto, livePct: number) => void;
}) => {
  const t = useTranslations('AdminBilling');

  let rewardSummary: React.ReactNode = '—';
  if (props.slot.rewardType === 'COIN') {
    rewardSummary = <CoinBadge amount={props.slot.coinAmount} size="sm" />;
  } else if (props.slot.rewardType === 'EXTRA_SPIN') {
    rewardSummary = <Badge variant="primary">+{props.slot.extraSpins} spin</Badge>;
  } else if (props.slot.rewardType === 'VOUCHER') {
    rewardSummary = (
      <span className="font-mono text-xs font-bold text-[#1C1F26]">
        {props.slot.voucherId ?? '—'}
      </span>
    );
  }

  return (
    <tr className="hover:bg-[#F7F5F0]/60">
      <td className="px-2.5 py-3.5 font-mono text-xs font-bold text-[#5B6170]">
        {props.slot.sortOrder}
      </td>
      <td className="px-2.5 py-3.5">
        <div className="font-extrabold text-[#1C1F26]">{props.slot.name}</div>
        {props.slot.label && (
          <div className="text-xs font-medium text-[#5B6170]">{props.slot.label}</div>
        )}
      </td>
      <td className="px-2.5 py-3.5">
        <Badge variant={props.slot.rewardType === 'COIN' ? 'warning' : 'neutral'}>
          {props.slot.rewardType}
        </Badge>
      </td>
      <td className="px-2.5 py-3.5">{rewardSummary}</td>
      <td className="px-2.5 py-3.5 text-right font-mono text-xs font-bold text-[#1C1F26]">
        {props.slot.probabilityWeight}
      </td>
      <td className="px-2.5 py-3.5 text-right font-mono text-xs font-extrabold text-[#0E7C6B]">
        {props.livePct}%
      </td>
      <td className="px-2.5 py-3.5">
        <Badge variant={props.slot.isActive ? 'success' : 'neutral'}>
          {props.slot.isActive ? t('common_active') : t('common_inactive')}
        </Badge>
      </td>
      <td aria-label={t('common_actions')} className="px-2.5 py-3.5">
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="edit" size={14} />}
            onClick={() => {
              props.onEdit(props.slot);
            }}
          >
            {t('common_edit')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            leftIcon={<AppIcon name="trash" size={14} />}
            onClick={() => {
              props.onDelete(props.slot, props.livePct);
            }}
          >
            {t('common_delete')}
          </Button>
        </div>
      </td>
    </tr>
  );
};

/**
 * Renders the Lucky Spin published vs draft version summary strip.
 *
 * @param props - Config DTO and live draft weight/coin-drop summary.
 * @returns Version banner strip.
 */
const LuckySpinVersionBanner = (props: {
  config: AdminLuckySpinConfigDto;
  totalActiveWeight: number;
  totalCoinProbabilityPct: number;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DAD6CE] bg-[#FAF8F4] p-4 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-extrabold text-[#1C1F26]">{props.config.name}</span>
        <Badge variant="primary">
          Published v{props.config.publishedVersion ?? props.config.configVersion}
        </Badge>
        <Badge variant="warning">
          Draft v{props.config.draftVersion ?? props.config.configVersion}
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-4 font-bold text-[#5B6170]">
        <span>
          {t('spin_kpi_total_weight')}: {props.totalActiveWeight}
        </span>
        <span className="text-[#0E7C6B]">
          {t('spin_kpi_coin_drop_rate')}: {props.totalCoinProbabilityPct}%
        </span>
      </div>
    </div>
  );
};

/**
 * Renders the Lucky Spin DRAFT reward slots table card or empty state.
 *
 * @param props - Slots array, loading flag, normalized percentages map, and action callbacks.
 * @returns Slots table card.
 */
const LuckySpinRewardsTableCard = (props: {
  rewards: AdminLuckySpinRewardItemDto[];
  isLoading: boolean;
  slotPercentages: Record<number, number>;
  onAddNew: () => void;
  onEdit: (slot: AdminLuckySpinRewardItemDto) => void;
  onDelete: (slot: AdminLuckySpinRewardItemDto, livePct: number) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
      {!props.isLoading && props.rewards.length === 0 && (
        <EmptyState
          mascotVariant="empty"
          mascotSize={90}
          title={t('spin_empty_title')}
          description={t('spin_empty_desc')}
          actionLabel={t('spin_add_slot_btn')}
          onActionClick={props.onAddNew}
        />
      )}

      {props.rewards.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DED6] text-xs font-bold text-[#5B6170] uppercase">
                <th className="px-2.5 py-3">#</th>
                <th className="px-2.5 py-3">{t('spin_slot_field_name')}</th>
                <th className="px-2.5 py-3">{t('spin_slot_field_type')}</th>
                <th className="px-2.5 py-3">{t('spin_col_reward_value')}</th>
                <th className="px-2.5 py-3 text-right">{t('spin_slot_field_weight')}</th>
                <th className="px-2.5 py-3 text-right">{t('spin_col_normalized_pct')}</th>
                <th className="px-2.5 py-3">{t('common_status')}</th>
                <th className="px-2.5 py-3 text-right">{t('common_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DED6]">
              {props.rewards.map((slot) => (
                <LuckySpinSlotRow
                  key={slot.id}
                  slot={slot}
                  livePct={props.slotPercentages[slot.id] ?? slot.normalizedProbabilityPct}
                  onEdit={props.onEdit}
                  onDelete={props.onDelete}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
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

  const [configOpen, setConfigOpen] = useState(false);
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<AdminLuckySpinRewardItemDto | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);

  useEffect(() => {
    void dispatch(fetchAdminLuckySpinAll());
    void dispatch(fetchAdminVouchers({ status: 'ACTIVE', limit: 50 }));
  }, [dispatch]);

  const draftProbabilities = calculateDraftSlotProbabilities(spinState.rewards);
  const { config, statistics: stats } = spinState;
  const pageError = spinState.configError ?? spinState.rewardsError;
  const resolvedDraftVersion = config?.draftVersion ?? config?.configVersion;

  const handleSaveConfig = async (input: AdminUpdateLuckySpinConfigInput) => {
    const res = await dispatch(updateAdminLuckySpinConfig(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setConfigOpen(false);
    }
  };

  const handleSaveSlot = async (input: AdminUpsertLuckySpinRewardInput) => {
    if (editingSlot && typeof input.id === 'number') {
      const res = await dispatch(updateAdminLuckySpinReward({ ...input, id: input.id }));
      if (res.meta.requestStatus === 'fulfilled') {
        setSlotModalOpen(false);
      }
      return;
    }

    const res = await dispatch(createAdminLuckySpinReward(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setSlotModalOpen(false);
    }
  };

  const handleConfirmPublish = async (input: AdminPublishLuckySpinInput) => {
    const res = await dispatch(publishAdminLuckySpin(input));
    if (res.meta.requestStatus === 'fulfilled') {
      setPublishOpen(false);
    }
  };

  return (
    <AdminBillingShell
      title={t('spin_page_title')}
      subtitle={t('spin_page_subtitle')}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="settings" size={15} />}
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setConfigOpen(true);
            }}
          >
            {t('spin_open_config_btn')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="plus" size={15} />}
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setEditingSlot(null);
              setSlotModalOpen(true);
            }}
          >
            {t('spin_add_slot_btn')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={draftProbabilities.activeSlotCount === 0}
            leftIcon={<AppIcon name="check" size={15} />}
            onClick={() => {
              dispatch(clearAdminModuleErrors());
              setPublishOpen(true);
            }}
          >
            {t('spin_publish_btn')}
          </Button>
        </>
      }
    >
      {pageError !== null && (
        <InlineAlert
          variant="error"
          title={t('common_error_title')}
          message={pageError}
          actionLabel={t('common_retry')}
          onActionClick={() => {
            void dispatch(fetchAdminLuckySpinAll());
          }}
        />
      )}

      {stats && <LuckySpinStatsGrid stats={stats} />}

      {config && (
        <LuckySpinVersionBanner
          config={config}
          totalActiveWeight={draftProbabilities.totalActiveWeight}
          totalCoinProbabilityPct={draftProbabilities.totalCoinProbabilityPct}
        />
      )}

      <LuckySpinRewardsTableCard
        rewards={spinState.rewards}
        isLoading={spinState.rewardsStatus === 'loading'}
        slotPercentages={draftProbabilities.slotPercentages}
        onAddNew={() => {
          setEditingSlot(null);
          setSlotModalOpen(true);
        }}
        onEdit={(selected) => {
          dispatch(clearAdminModuleErrors());
          setEditingSlot(selected);
          setSlotModalOpen(true);
        }}
        onDelete={(selected, pct) => {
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

      {configOpen && (
        <AdminLuckySpinConfigModal
          key={`spin-cfg-${config?.configVersion ?? 0}`}
          isOpen={configOpen}
          config={config}
          isSubmitting={spinState.mutationStatus === 'loading'}
          error={spinState.mutationError}
          onClose={() => {
            setConfigOpen(false);
          }}
          onSubmit={(input) => {
            void handleSaveConfig(input);
          }}
        />
      )}

      {slotModalOpen && (
        <AdminLuckySpinRewardModal
          key={editingSlot ? `slot-${editingSlot.id}` : 'slot-new'}
          isOpen={slotModalOpen}
          editingSlot={editingSlot}
          draftVersion={resolvedDraftVersion}
          activeVouchers={activeVouchers}
          isSubmitting={spinState.mutationStatus === 'loading'}
          error={spinState.mutationError}
          onClose={() => {
            setSlotModalOpen(false);
          }}
          onSubmit={(input) => {
            void handleSaveSlot(input);
          }}
        />
      )}

      {publishOpen && (
        <AdminLuckySpinPublishModal
          isOpen={publishOpen}
          draftVersion={resolvedDraftVersion}
          activeSlotCount={draftProbabilities.activeSlotCount}
          totalCoinProbabilityPct={draftProbabilities.totalCoinProbabilityPct}
          isPublishing={spinState.publishStatus === 'loading'}
          publishError={spinState.publishError}
          onClose={() => {
            setPublishOpen(false);
          }}
          onConfirmPublish={(input) => {
            void handleConfirmPublish(input);
          }}
        />
      )}
    </AdminBillingShell>
  );
};
