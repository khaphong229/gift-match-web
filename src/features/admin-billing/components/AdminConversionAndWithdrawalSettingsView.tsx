'use client';

/**
 * MỤC 7 — Màn hình Cấu hình tỉ lệ đổi Xu → VND & Hạn mức rút tiền
 * (`/admin/withdrawal-settings` & `/admin/coin-conversion-rules`):
 * - Tab 1 (`conversion`): Quản lý quy tắc quy đổi xu sang VND (`GET / POST /admin/coin-conversion-rules`),
 *   tái sử dụng `estimateConversionBreakdown` từ `withdrawal.types.ts` để mô phỏng `grossVnd`, `feeVnd`, `netVnd`.
 * - Tab 2 (`settings`): Quản lý hạn mức rút xu, thời gian chờ và tự động từ chối đơn treo (`GET / PUT /admin/withdrawal-settings`).
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert } from '@/components/ui';
import {
  clearAdminModuleErrors,
  createAdminCoinConversionRule,
  fetchAdminCoinConversionRules,
  fetchAdminWithdrawalSettings,
  updateAdminWithdrawalSettings,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminCoinConversionRuleItemDto,
  AdminCreateCoinConversionRuleInput,
  AdminUpdateWithdrawalSettingsInput,
  AdminWithdrawalSettingsDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import { parseFormInt, trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  ConversionFeeType,
  ConversionRoundingMode,
} from '@/features/wallet/types/withdrawal.types';
import { estimateConversionBreakdown } from '@/features/wallet/types/withdrawal.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  AdminCoinConversionRuleValidation,
  AdminWithdrawalSettingsValidation,
} from '@/validations/AdminBillingValidation';
import { useAdminBillingLabels } from '../utils/useAdminBillingLabels';
import { AdminBillingShell } from './shared/AdminBillingShell';

/**
 * Live simulator card reusing `estimateConversionBreakdown` from `withdrawal.types.ts`.
 *
 * @param props - Current draft rate/fee strings and sample coin input state.
 * @returns Conversion preview card showing `grossVnd`, `feeVnd`, and `netVnd`.
 */
const ConversionSimulatorCard = (props: {
  coinUnit: string;
  vndUnit: string;
  roundingMode: ConversionRoundingMode;
  feeType: ConversionFeeType;
  flatFeeVnd: string;
  feeBps: string;
  sampleCoins: string;
  onSampleCoinsChange: (value: string) => void;
}) => {
  const t = useTranslations('AdminBilling');
  const parsedCoinUnit = Math.max(1, parseFormInt(props.coinUnit, 100));
  const parsedVndUnit = Math.max(1, parseFormInt(props.vndUnit, 10_000));
  const previewBreakdown = estimateConversionBreakdown(parseFormInt(props.sampleCoins, 0), {
    coinUnit: parsedCoinUnit,
    vndUnit: parsedVndUnit,
    roundingMode: props.roundingMode,
    feeType: props.feeType,
    flatFeeVnd: Math.max(0, parseFormInt(props.flatFeeVnd, 0)),
    feeBps: Math.max(0, parseFormInt(props.feeBps, 0)),
  });

  return (
    <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#0E7C6B]/30 bg-[#E8F6F3]/60 p-5">
      <div>
        <Badge variant="primary">{t('conv_simulator_badge')}</Badge>
        <h3 className="mt-2 text-base font-extrabold text-[#1C1F26]">
          {t('conv_simulator_title')}
        </h3>
        <p className="mt-1 text-xs font-medium text-[#5B6170]">{t('conv_simulator_desc')}</p>

        <div className="mt-4">
          <label htmlFor="sim-coins" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('conv_simulator_input_coins')}
          </label>
          <input
            id="sim-coins"
            type="number"
            min={1}
            value={props.sampleCoins}
            onChange={(e) => {
              props.onSampleCoinsChange(e.target.value);
            }}
            className="h-10.5 w-full rounded-xl border border-[#0E7C6B] bg-white px-3 text-sm font-extrabold text-[#1C1F26]"
          />
        </div>

        <div className="mt-4 space-y-2.5 rounded-2xl bg-white p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#5B6170]">{t('conv_sim_gross')}</span>
            <span className="font-bold text-[#1C1F26]">
              {formatCurrencyVnd(previewBreakdown.grossVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#5B6170]">{t('conv_sim_fee')}</span>
            <span className="font-bold text-[#C2321F]">
              -{formatCurrencyVnd(previewBreakdown.feeVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#E2DED6] pt-2.5 text-sm">
            <span className="font-extrabold text-[#1C1F26]">{t('conv_sim_net')}</span>
            <span className="font-black text-[#0E7C6B]">
              {formatCurrencyVnd(previewBreakdown.netVnd)}
            </span>
          </div>
        </div>
      </div>

      <div className="text-[11px] font-semibold text-[#5B6170]">
        <CoinBadge amount={parsedCoinUnit} size="sm" /> = {formatCurrencyVnd(parsedVndUnit)}
      </div>
    </div>
  );
};

/**
 * Renders version history table for Coin Conversion Rules.
 *
 * @param props - Historical conversion rule versions.
 * @returns Version history card or `null` when empty.
 */
const ConversionRuleHistoryTable = (props: { history: AdminCoinConversionRuleItemDto[] }) => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();
  if (props.history.length === 0) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
      <h3 className="mb-3 text-sm font-extrabold text-[#1C1F26]">{t('common_version_history')}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2DED6] font-bold text-[#5B6170] uppercase">
              <th className="px-2.5 py-2">{t('common_version')}</th>
              <th className="px-2.5 py-2">{t('conv_col_rate')}</th>
              <th className="px-2.5 py-2">{t('conv_field_fee_type')}</th>
              <th className="px-2.5 py-2">{t('common_audit_reason')}</th>
              <th className="px-2.5 py-2">{t('common_updated_at')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DED6]">
            {props.history.map((item) => (
              <tr key={item.version}>
                <td className="px-2.5 py-2.5 font-mono font-bold">v{item.version}</td>
                <td className="px-2.5 py-2.5 font-bold text-[#0E7C6B]">
                  {item.coinUnit} xu → {formatCurrencyVnd(item.vndUnit)}
                </td>
                <td className="px-2.5 py-2.5">
                  {labels.formatFeeType(item.feeType)} ({formatCurrencyVnd(item.flatFeeVnd)} /{' '}
                  {item.feeBps} bps)
                </td>
                <td className="px-2.5 py-2.5 text-[#5B6170]">{item.changeReason ?? '—'}</td>
                <td className="px-2.5 py-2.5 text-[#5B6170]">{formatDateTimeVi(item.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

type ConversionRuleFormDraft = {
  enabled: boolean;
  coinUnit: string;
  vndUnit: string;
  roundingMode: ConversionRoundingMode;
  minCoinAmount: string;
  maxCoinAmount: string;
  feeType: ConversionFeeType;
  flatFeeVnd: string;
  feeBps: string;
  minNetVnd: string;
  quoteTtlSeconds: string;
  withdrawablePolicyEnabled: boolean;
  supersedeOpenEndedActive: boolean;
  changeReason: string;
};

/**
 * Creates the initial form draft for `ConversionRulePanel`.
 *
 * @param rule - Optional active conversion rule DTO.
 * @returns Initial conversion rule draft state.
 */
const createInitialConversionDraft = (
  rule: AdminCoinConversionRuleItemDto | null,
): ConversionRuleFormDraft => {
  if (!rule) {
    return {
      enabled: true,
      coinUnit: '100',
      vndUnit: '10000',
      roundingMode: 'FLOOR',
      minCoinAmount: '500',
      maxCoinAmount: '50000',
      feeType: 'FLAT',
      flatFeeVnd: '2000',
      feeBps: '0',
      minNetVnd: '10000',
      quoteTtlSeconds: '180',
      withdrawablePolicyEnabled: false,
      supersedeOpenEndedActive: true,
      changeReason: '',
    };
  }

  return {
    enabled: rule.enabled,
    coinUnit: String(rule.coinUnit),
    vndUnit: String(rule.vndUnit),
    roundingMode: rule.roundingMode,
    minCoinAmount: String(rule.minCoinAmount),
    maxCoinAmount: String(rule.maxCoinAmount),
    feeType: rule.feeType,
    flatFeeVnd: String(rule.flatFeeVnd),
    feeBps: String(rule.feeBps),
    minNetVnd: String(rule.minNetVnd),
    quoteTtlSeconds: String(rule.quoteTtlSeconds),
    withdrawablePolicyEnabled: rule.withdrawablePolicyEnabled,
    supersedeOpenEndedActive: true,
    changeReason: '',
  };
};

/**
 * Sub-form for creating a new versioned Coin → VND Conversion Rule (`POST /admin/coin-conversion-rules`)
 * with live `estimateConversionBreakdown` simulation.
 *
 * @param props - Active rule, latest version, history, mutation status, and dispatch submit callback.
 * @returns Conversion rule editor + live simulator + version history.
 */
const ConversionRulePanel = (props: {
  activeRule: AdminCoinConversionRuleItemDto | null;
  latestVersion: number;
  history: AdminCoinConversionRuleItemDto[];
  isSubmitting: boolean;
  mutationError: string | null;
  onSubmit: (payload: AdminCreateCoinConversionRuleInput) => void;
}) => {
  const t = useTranslations('AdminBilling');

  const [draft, setDraft] = useState<ConversionRuleFormDraft>(() =>
    createInitialConversionDraft(props.activeRule),
  );
  const [sampleCoins, setSampleCoins] = useState('1000');
  const [validationError, setValidationError] = useState<string | null>(null);

  const patchDraft = (patch: Partial<ConversionRuleFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const alertMessage = validationError ?? props.mutationError;

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminCoinConversionRuleValidation.safeParse({
      expectedVersion: props.latestVersion,
      enabled: draft.enabled,
      coinUnit: parseFormInt(draft.coinUnit, 0),
      vndUnit: parseFormInt(draft.vndUnit, 0),
      roundingMode: draft.roundingMode,
      minCoinAmount: parseFormInt(draft.minCoinAmount, 0),
      maxCoinAmount: parseFormInt(draft.maxCoinAmount, 0),
      feeType: draft.feeType,
      flatFeeVnd: parseFormInt(draft.flatFeeVnd, 0),
      feeBps: parseFormInt(draft.feeBps, 0),
      minNetVnd: parseFormInt(draft.minNetVnd, 0),
      quoteTtlSeconds: parseFormInt(draft.quoteTtlSeconds, 180),
      withdrawablePolicyEnabled: draft.withdrawablePolicyEnabled,
      supersedeOpenEndedActive: draft.supersedeOpenEndedActive,
      changeReason: trimToUndefined(draft.changeReason),
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? t('form_validation_failed'));
      return;
    }

    props.onSubmit({
      ...parsed.data,
      withdrawablePolicyEnabled: Boolean(parsed.data.withdrawablePolicyEnabled),
      supersedeOpenEndedActive: Boolean(parsed.data.supersedeOpenEndedActive),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-4 rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs lg:col-span-2"
        >
          <div className="flex items-center justify-between border-b border-[#E2DED6] pb-3">
            <h2 className="text-base font-extrabold text-[#1C1F26]">{t('conv_form_heading')}</h2>
            <Badge variant="primary">
              {t('common_expected_version_badge', { version: props.latestVersion })}
            </Badge>
          </div>

          {alertMessage !== null && (
            <InlineAlert variant="error" title={t('common_error_title')} message={alertMessage} />
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="conv-coin-unit"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('conv_field_coin_unit')} *
              </label>
              <input
                id="conv-coin-unit"
                type="number"
                min={1}
                value={draft.coinUnit}
                onChange={(e) => {
                  patchDraft({ coinUnit: e.target.value });
                }}
                className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="conv-vnd-unit"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('conv_field_vnd_unit')} *
              </label>
              <input
                id="conv-vnd-unit"
                type="number"
                min={1}
                value={draft.vndUnit}
                onChange={(e) => {
                  patchDraft({ vndUnit: e.target.value });
                }}
                className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#0E7C6B]"
              />
            </div>

            <div>
              <label
                htmlFor="conv-rounding"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('conv_field_rounding')}
              </label>
              <select
                id="conv-rounding"
                value={draft.roundingMode}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === 'FLOOR' || v === 'HALF_UP' || v === 'CEIL') {
                    patchDraft({ roundingMode: v });
                  }
                }}
                className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold"
              >
                <option value="FLOOR">{t('conv_rounding_floor')}</option>
                <option value="HALF_UP">{t('conv_rounding_half_up')}</option>
                <option value="CEIL">{t('conv_rounding_ceil')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="conv-fee-type"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('conv_field_fee_type')}
              </label>
              <select
                id="conv-fee-type"
                value={draft.feeType}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === 'FLAT' || v === 'BPS' || v === 'FLAT_PLUS_BPS') {
                    patchDraft({ feeType: v });
                  }
                }}
                className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold"
              >
                <option value="FLAT">{t('conv_fee_type_flat')}</option>
                <option value="BPS">{t('conv_fee_type_bps')}</option>
                <option value="FLAT_PLUS_BPS">{t('conv_fee_type_flat_plus_bps')}</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="conv-flat-fee"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('conv_field_flat_fee')}
              </label>
              <input
                id="conv-flat-fee"
                type="number"
                min={0}
                value={draft.flatFeeVnd}
                onChange={(e) => {
                  patchDraft({ flatFeeVnd: e.target.value });
                }}
                className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
              />
            </div>

            <div>
              <label htmlFor="conv-fee-bps" className="mb-1 block text-xs font-bold text-[#1C1F26]">
                {t('conv_field_fee_bps')}
              </label>
              <input
                id="conv-fee-bps"
                type="number"
                min={0}
                max={5000}
                value={draft.feeBps}
                onChange={(e) => {
                  patchDraft({ feeBps: e.target.value });
                }}
                className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <div>
              <label
                htmlFor="conv-min-coin"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('conv_field_min_coin')}
              </label>
              <input
                id="conv-min-coin"
                type="number"
                min={1}
                value={draft.minCoinAmount}
                onChange={(e) => {
                  patchDraft({ minCoinAmount: e.target.value });
                }}
                className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="conv-max-coin"
                className="mb-1 block text-xs font-bold text-[#1C1F26]"
              >
                {t('conv_field_max_coin')}
              </label>
              <input
                id="conv-max-coin"
                type="number"
                min={1}
                value={draft.maxCoinAmount}
                onChange={(e) => {
                  patchDraft({ maxCoinAmount: e.target.value });
                }}
                className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold"
              />
            </div>

            <div>
              <label htmlFor="conv-min-net" className="mb-1 block text-xs font-bold text-[#1C1F26]">
                {t('conv_field_min_net_vnd')}
              </label>
              <input
                id="conv-min-net"
                type="number"
                min={0}
                value={draft.minNetVnd}
                onChange={(e) => {
                  patchDraft({ minNetVnd: e.target.value });
                }}
                className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold"
              />
            </div>

            <div>
              <label htmlFor="conv-ttl" className="mb-1 block text-xs font-bold text-[#1C1F26]">
                {t('conv_field_quote_ttl')}
              </label>
              <input
                id="conv-ttl"
                type="number"
                min={30}
                max={1800}
                value={draft.quoteTtlSeconds}
                onChange={(e) => {
                  patchDraft({ quoteTtlSeconds: e.target.value });
                }}
                className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-3.5 text-xs font-bold text-[#1C1F26]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => {
                  patchDraft({ enabled: e.target.checked });
                }}
                className="h-4 w-4 accent-[#0E7C6B]"
              />
              <span>{t('banks_flag_enabled')}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.withdrawablePolicyEnabled}
                onChange={(e) => {
                  patchDraft({ withdrawablePolicyEnabled: e.target.checked });
                }}
                className="h-4 w-4 accent-[#0E7C6B]"
              />
              <span>{t('conv_flag_withdrawable_policy')}</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.supersedeOpenEndedActive}
                onChange={(e) => {
                  patchDraft({ supersedeOpenEndedActive: e.target.checked });
                }}
                className="h-4 w-4 accent-[#0E7C6B]"
              />
              <span>{t('conv_flag_supersede_active')}</span>
            </label>
          </div>

          <div>
            <label htmlFor="conv-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('common_audit_reason')}
            </label>
            <input
              id="conv-reason"
              type="text"
              value={draft.changeReason}
              onChange={(e) => {
                patchDraft({ changeReason: e.target.value });
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
            />
          </div>

          <div className="flex justify-end border-t border-[#E2DED6] pt-3">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={props.isSubmitting}
              leftIcon={<AppIcon name="check" size={15} />}
            >
              {t('conv_save_new_rule_btn')}
            </Button>
          </div>
        </form>

        <ConversionSimulatorCard
          coinUnit={draft.coinUnit}
          vndUnit={draft.vndUnit}
          roundingMode={draft.roundingMode}
          feeType={draft.feeType}
          flatFeeVnd={draft.flatFeeVnd}
          feeBps={draft.feeBps}
          sampleCoins={sampleCoins}
          onSampleCoinsChange={setSampleCoins}
        />
      </div>

      <ConversionRuleHistoryTable history={props.history} />
    </div>
  );
};

/**
 * Renders version history table for Withdrawal Settings.
 *
 * @param props - Historical withdrawal settings versions.
 * @returns Version history card or `null` when empty.
 */
const WithdrawalSettingsHistoryTable = (props: { history: AdminWithdrawalSettingsDto[] }) => {
  const t = useTranslations('AdminBilling');
  if (props.history.length === 0) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
      <h3 className="mb-3 text-sm font-extrabold text-[#1C1F26]">{t('common_version_history')}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E2DED6] font-bold text-[#5B6170] uppercase">
              <th className="px-2.5 py-2">{t('common_version')}</th>
              <th className="px-2.5 py-2">
                {t('conv_field_min_coin')} / {t('conv_field_max_coin')}
              </th>
              <th className="px-2.5 py-2">{t('wds_field_daily_max_coin')}</th>
              <th className="px-2.5 py-2">{t('common_audit_reason')}</th>
              <th className="px-2.5 py-2">{t('common_updated_at')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DED6]">
            {props.history.map((item) => (
              <tr key={item.version}>
                <td className="px-2.5 py-2.5 font-mono font-bold">v{item.version}</td>
                <td className="px-2.5 py-2.5 font-bold">
                  {item.minCoinAmount} – {item.maxCoinAmount}
                </td>
                <td className="px-2.5 py-2.5 font-bold text-[#0E7C6B]">
                  {item.dailyMaxCoin} ({t('wds_daily_count_unit', { count: item.dailyMaxCount })})
                </td>
                <td className="px-2.5 py-2.5 text-[#5B6170]">{item.changeReason ?? '—'}</td>
                <td className="px-2.5 py-2.5 text-[#5B6170]">{formatDateTimeVi(item.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

type WithdrawalSettingsFormDraft = {
  enabled: boolean;
  minCoinAmount: string;
  maxCoinAmount: string;
  dailyMaxCoin: string;
  dailyMaxCount: string;
  cooldownSeconds: string;
  autoRejectEnabled: boolean;
  pendingAutoRejectAfterHours: string;
  withdrawablePolicyEnabled: boolean;
  changeReason: string;
};

/**
 * Creates initial controlled draft state for `WithdrawalSettingsPanel`.
 *
 * @param cfg - Optional active withdrawal settings DTO.
 * @returns Initial withdrawal settings draft state.
 */
const createInitialWithdrawalSettingsDraft = (
  cfg: AdminWithdrawalSettingsDto | null,
): WithdrawalSettingsFormDraft => {
  if (!cfg) {
    return {
      enabled: true,
      minCoinAmount: '500',
      maxCoinAmount: '50000',
      dailyMaxCoin: '100000',
      dailyMaxCount: '3',
      cooldownSeconds: '3600',
      autoRejectEnabled: true,
      pendingAutoRejectAfterHours: '72',
      withdrawablePolicyEnabled: false,
      changeReason: '',
    };
  }

  return {
    enabled: cfg.enabled,
    minCoinAmount: String(cfg.minCoinAmount),
    maxCoinAmount: String(cfg.maxCoinAmount),
    dailyMaxCoin: String(cfg.dailyMaxCoin),
    dailyMaxCount: String(cfg.dailyMaxCount),
    cooldownSeconds: String(cfg.cooldownSeconds),
    autoRejectEnabled: cfg.autoRejectEnabled,
    pendingAutoRejectAfterHours: String(cfg.pendingAutoRejectAfterHours ?? 72),
    withdrawablePolicyEnabled: cfg.withdrawablePolicyEnabled,
    changeReason: '',
  };
};

/**
 * Sub-form for updating Withdrawal Quota & Auto-Reject Settings (`PUT /admin/withdrawal-settings`).
 *
 * @param props - Active settings, latest version, history, mutation status, and submit callback.
 * @returns Withdrawal settings editor + version history.
 */
const WithdrawalSettingsPanel = (props: {
  activeSettings: AdminWithdrawalSettingsDto | null;
  latestVersion: number;
  history: AdminWithdrawalSettingsDto[];
  isSubmitting: boolean;
  mutationError: string | null;
  onSubmit: (payload: AdminUpdateWithdrawalSettingsInput) => void;
}) => {
  const t = useTranslations('AdminBilling');

  const [draft, setDraft] = useState<WithdrawalSettingsFormDraft>(() =>
    createInitialWithdrawalSettingsDraft(props.activeSettings),
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const patchDraft = (patch: Partial<WithdrawalSettingsFormDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const alertMessage = validationError ?? props.mutationError;

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const parsed = AdminWithdrawalSettingsValidation.safeParse({
      expectedVersion: props.latestVersion,
      enabled: draft.enabled,
      minCoinAmount: parseFormInt(draft.minCoinAmount, 0),
      maxCoinAmount: parseFormInt(draft.maxCoinAmount, 0),
      dailyMaxCoin: parseFormInt(draft.dailyMaxCoin, 0),
      dailyMaxCount: parseFormInt(draft.dailyMaxCount, 0),
      cooldownSeconds: parseFormInt(draft.cooldownSeconds, 0),
      autoRejectEnabled: draft.autoRejectEnabled,
      pendingAutoRejectAfterHours: draft.autoRejectEnabled
        ? parseFormInt(draft.pendingAutoRejectAfterHours, 0)
        : null,
      withdrawablePolicyEnabled: draft.withdrawablePolicyEnabled,
      changeReason: trimToUndefined(draft.changeReason),
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? t('form_validation_failed'));
      return;
    }

    props.onSubmit({
      ...parsed.data,
      pendingAutoRejectAfterHours: parsed.data.pendingAutoRejectAfterHours ?? null,
      withdrawablePolicyEnabled: Boolean(parsed.data.withdrawablePolicyEnabled),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4 rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[#E2DED6] pb-3">
          <h2 className="text-base font-extrabold text-[#1C1F26]">
            {t('wd_settings_form_heading')}
          </h2>
          <Badge variant="primary">
            {t('common_expected_version_badge', { version: props.latestVersion })}
          </Badge>
        </div>

        {alertMessage !== null && (
          <InlineAlert variant="error" title={t('common_error_title')} message={alertMessage} />
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="wds-min-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('conv_field_min_coin')} *
            </label>
            <input
              id="wds-min-coin"
              type="number"
              min={1}
              value={draft.minCoinAmount}
              onChange={(e) => {
                patchDraft({ minCoinAmount: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
            />
          </div>

          <div>
            <label htmlFor="wds-max-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('conv_field_max_coin')} *
            </label>
            <input
              id="wds-max-coin"
              type="number"
              min={1}
              value={draft.maxCoinAmount}
              onChange={(e) => {
                patchDraft({ maxCoinAmount: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
            />
          </div>

          <div>
            <label htmlFor="wds-daily-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('wds_field_daily_max_coin')} *
            </label>
            <input
              id="wds-daily-coin"
              type="number"
              min={1}
              value={draft.dailyMaxCoin}
              onChange={(e) => {
                patchDraft({ dailyMaxCoin: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold text-[#0E7C6B]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="wds-daily-cnt" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('wds_field_daily_max_count')} *
            </label>
            <input
              id="wds-daily-cnt"
              type="number"
              min={1}
              value={draft.dailyMaxCount}
              onChange={(e) => {
                patchDraft({ dailyMaxCount: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
            />
          </div>

          <div>
            <label htmlFor="wds-cooldown" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('wds_field_cooldown_seconds')} *
            </label>
            <input
              id="wds-cooldown"
              type="number"
              min={0}
              max={604_800}
              value={draft.cooldownSeconds}
              onChange={(e) => {
                patchDraft({ cooldownSeconds: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
            />
          </div>

          <div>
            <label htmlFor="wds-autorej-hr" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('wds_field_auto_reject_hours')}
            </label>
            <input
              id="wds-autorej-hr"
              type="number"
              min={1}
              max={720}
              disabled={!draft.autoRejectEnabled}
              value={draft.pendingAutoRejectAfterHours}
              onChange={(e) => {
                patchDraft({ pendingAutoRejectAfterHours: e.target.value });
              }}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold disabled:bg-[#EFECE6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-3.5 text-xs font-bold text-[#1C1F26]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => {
                patchDraft({ enabled: e.target.checked });
              }}
              className="h-4 w-4 accent-[#0E7C6B]"
            />
            <span>{t('wds_flag_enabled')}</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={draft.autoRejectEnabled}
              onChange={(e) => {
                patchDraft({ autoRejectEnabled: e.target.checked });
              }}
              className="h-4 w-4 accent-[#0E7C6B]"
            />
            <span>{t('wds_flag_auto_reject')}</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={draft.withdrawablePolicyEnabled}
              onChange={(e) => {
                patchDraft({ withdrawablePolicyEnabled: e.target.checked });
              }}
              className="h-4 w-4 accent-[#0E7C6B]"
            />
            <span>{t('conv_flag_withdrawable_policy')}</span>
          </label>
        </div>

        <div>
          <label htmlFor="wds-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="wds-reason"
            type="text"
            value={draft.changeReason}
            onChange={(e) => {
              patchDraft({ changeReason: e.target.value });
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex justify-end border-t border-[#E2DED6] pt-3">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            {t('common_save')}
          </Button>
        </div>
      </form>

      <WithdrawalSettingsHistoryTable history={props.history} />
    </div>
  );
};

/**
 * Renders the combined Coin Conversion Rules & Withdrawal Settings screen
 * (`/admin/withdrawal-settings` and `/admin/coin-conversion-rules`).
 *
 * @param props - Initial active tab (`'conversion'` or `'settings'`).
 * @returns Mục 7 dual-tab view.
 */
export const AdminConversionAndWithdrawalSettingsView = (props: {
  initialTab: 'conversion' | 'settings';
}) => {
  const t = useTranslations('AdminBilling');
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.adminBilling.conversionAndWithdrawalSettings);

  const [tab, setTab] = useState<'conversion' | 'settings'>(props.initialTab);

  useEffect(() => {
    void dispatch(fetchAdminCoinConversionRules());
    void dispatch(fetchAdminWithdrawalSettings());
  }, [dispatch]);

  const pageError = state.rulesError ?? state.settingsError;

  return (
    <AdminBillingShell title={t('conv_page_title')} subtitle={t('conv_page_subtitle')}>
      <div className="flex items-center gap-2">
        <Button
          variant={tab === 'conversion' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => {
            dispatch(clearAdminModuleErrors());
            setTab('conversion');
          }}
        >
          {t('conv_tab_rules')}
        </Button>
        <Button
          variant={tab === 'settings' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => {
            dispatch(clearAdminModuleErrors());
            setTab('settings');
          }}
        >
          {t('conv_tab_withdrawal_settings')}
        </Button>
      </div>

      {pageError !== null && (
        <InlineAlert variant="error" title={t('common_error_title')} message={pageError} />
      )}

      {tab === 'conversion' ? (
        <ConversionRulePanel
          key={`conv-rule-v${state.ruleLatestVersion}`}
          activeRule={state.activeRule}
          latestVersion={state.ruleLatestVersion}
          history={state.ruleHistory}
          isSubmitting={state.ruleMutationStatus === 'loading'}
          mutationError={state.ruleMutationError}
          onSubmit={(payload) => {
            void dispatch(createAdminCoinConversionRule(payload));
          }}
        />
      ) : (
        <WithdrawalSettingsPanel
          key={`wd-settings-v${state.settingsLatestVersion}`}
          activeSettings={state.activeSettings}
          latestVersion={state.settingsLatestVersion}
          history={state.settingsHistory}
          isSubmitting={state.settingsMutationStatus === 'loading'}
          mutationError={state.settingsMutationError}
          onSubmit={(payload) => {
            void dispatch(updateAdminWithdrawalSettings(payload));
          }}
        />
      )}
    </AdminBillingShell>
  );
};
