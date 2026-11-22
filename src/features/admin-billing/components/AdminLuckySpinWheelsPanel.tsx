'use client';

/**
 * Danh sách vòng quay may mắn (`/admin/lucky-spin`): vòng quay đang xuất bản và tối đa `maxDraftWheels`
 * vòng quay nháp, kèm bộ đếm "Bản nháp x/y", tổng tỉ lệ và số ô thưởng của từng vòng quay.
 */

import { useTranslations } from 'next-intl';
import { AppIcon } from '@/components/icons';
import { Badge } from '@/components/ui';
import type {
  AdminLuckySpinWheelDto,
  AdminLuckySpinWheelsOverviewDto,
  AdminLuckySpinWheelStatus,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import {
  DEFAULT_MAX_LUCKY_SPIN_DRAFT_WHEELS,
  sumWheelActivePct,
} from '@/features/admin-billing/types/adminEarnSpinVoucher.types';
import { MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT } from '@/validations/AdminBillingValidation';

/**
 * Resolves the wheel list and the selected wheel (explicit selection, else newest draft, else published).
 *
 * @param overview - Multi-wheel overview from the store.
 * @param selectedVersion - Explicitly selected wheel version.
 * @returns Wheel list, selected wheel, and DRAFT limit flags.
 */
export const resolveLuckySpinWheelSelection = (
  overview: AdminLuckySpinWheelsOverviewDto | null,
  selectedVersion: number | null,
) => {
  const publishedWheel = overview?.publishedWheel ?? null;
  const draftWheels = overview?.draftWheels ?? [];
  const maxDraftWheels = overview?.maxDraftWheels ?? DEFAULT_MAX_LUCKY_SPIN_DRAFT_WHEELS;
  const allWheels = publishedWheel ? [publishedWheel, ...draftWheels] : draftWheels;
  const selectedWheel =
    allWheels.find((wheel) => wheel.configVersion === selectedVersion) ??
    draftWheels[0] ??
    publishedWheel;

  return {
    publishedWheel,
    draftWheels,
    maxDraftWheels,
    allWheels,
    selectedWheel,
    isDraftLimitReached: draftWheels.length >= maxDraftWheels,
  };
};

/**
 * Resolves the badge variant for a wheel total percentage (exactly 100 → success, above → error).
 *
 * @param totalPct - Total active percentage.
 * @returns Badge variant.
 */
export const resolveWheelTotalBadgeVariant = (totalPct: number) => {
  if (totalPct === MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT) {
    return 'success' as const;
  }
  return totalPct > MAX_LUCKY_SPIN_WHEEL_TOTAL_PCT ? ('error' as const) : ('warning' as const);
};

/**
 * Renders the status badge of a wheel version.
 *
 * @param props - Wheel status.
 * @returns Status badge.
 */
export const LuckySpinWheelStatusBadge = (props: { status: AdminLuckySpinWheelStatus }) => {
  const t = useTranslations('AdminBilling');
  if (props.status === 'PUBLISHED') {
    return <Badge variant="success">{t('spin_wheels_status_published')}</Badge>;
  }
  if (props.status === 'ARCHIVED') {
    return <Badge variant="neutral">{t('spin_wheels_status_archived')}</Badge>;
  }
  return <Badge variant="warning">{t('spin_wheels_status_draft')}</Badge>;
};

/**
 * Renders one selectable wheel card.
 *
 * @param props - Wheel DTO, selected flag, and select callback.
 * @returns Wheel card button.
 */
const LuckySpinWheelCard = (props: {
  wheel: AdminLuckySpinWheelDto;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) => {
  const t = useTranslations('AdminBilling');
  const totalPct = sumWheelActivePct(props.wheel.slots);

  return (
    <div
      className={`flex min-w-0 items-start gap-2 rounded-2xl border p-3.5 transition-colors ${
        props.isSelected
          ? 'border-[#0E7C6B] bg-[#E2F1EE] shadow-xs'
          : 'border-[#E2DED6] bg-white hover:bg-[#F7F5F0]'
      }`}
    >
      <button
        type="button"
        aria-pressed={props.isSelected}
        onClick={props.onSelect}
        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-2 text-left"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="truncate text-sm font-extrabold text-[#1C1F26]">{props.wheel.name}</span>
          <span className="font-mono text-xs font-bold text-[#5B6170]">
            {t('spin_wheels_version', { version: props.wheel.configVersion })}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <LuckySpinWheelStatusBadge status={props.wheel.status} />
          <Badge variant={resolveWheelTotalBadgeVariant(totalPct)}>
            {t('spin_wheels_total_pct', { pct: totalPct })}
          </Badge>
          <Badge variant="neutral">
            {t('spin_wheels_slot_count', { count: props.wheel.slots.length })}
          </Badge>
        </div>
      </button>

      <button
        type="button"
        aria-label={t('spin_wheels_delete_card_aria', { name: props.wheel.name })}
        title={t('spin_wheels_delete_btn')}
        onClick={props.onDelete}
        className="shrink-0 cursor-pointer rounded-xl p-1.5 text-[#5B6170] transition-colors hover:bg-[#FCE8E2] hover:text-[#C2321F]"
      >
        <AppIcon name="trash" size={14} />
      </button>
    </div>
  );
};

/**
 * Renders the wheel switcher card (published wheel first, then DRAFT wheels).
 *
 * @param props - Published wheel, DRAFT wheels, draft limit, selected version, and select/delete callbacks.
 * @returns Wheel list card.
 */
export const AdminLuckySpinWheelsPanel = (props: {
  publishedWheel: AdminLuckySpinWheelDto | null;
  draftWheels: AdminLuckySpinWheelDto[];
  maxDraftWheels: number;
  selectedVersion: number | null;
  onSelect: (configVersion: number) => void;
  onDelete: (wheel: AdminLuckySpinWheelDto) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const wheels = props.publishedWheel
    ? [props.publishedWheel, ...props.draftWheels]
    : props.draftWheels;
  const isLimitReached = props.draftWheels.length >= props.maxDraftWheels;

  return (
    <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
      <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-[#1C1F26]">{t('spin_wheels_list_title')}</h2>
          <p className="text-xs font-medium text-[#5B6170]">
            {t('spin_wheels_list_subtitle', { max: props.maxDraftWheels })}
          </p>
        </div>
        <Badge variant={isLimitReached ? 'error' : 'primary'}>
          {t('spin_wheels_draft_counter', {
            count: props.draftWheels.length,
            max: props.maxDraftWheels,
          })}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
        {wheels.map((wheel) => (
          <LuckySpinWheelCard
            key={wheel.configVersion}
            wheel={wheel}
            isSelected={wheel.configVersion === props.selectedVersion}
            onSelect={() => {
              props.onSelect(wheel.configVersion);
            }}
            onDelete={() => {
              props.onDelete(wheel);
            }}
          />
        ))}
      </div>
    </div>
  );
};
