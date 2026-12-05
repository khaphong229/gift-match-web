'use client';

/**
 * MỤC 7 — Màn hình hợp nhất Cấu hình tỉ lệ đổi Xu → VND & Hạn mức rút tiền
 * (`/admin/withdrawal-settings` & `/admin/coin-conversion-rules`):
 * - Gộp 2 tab cũ thành 1 biểu mẫu duy nhất, loại bỏ toàn bộ trường trùng lặp (`minCoinAmount`,
 *   `maxCoinAmount`, `enabled`, `withdrawablePolicyEnabled`, `allowPromoCashout`, `changeReason`).
 * - Khi lưu sẽ đồng bộ cập nhật cả `POST /admin/coin-conversion-rules` và `PUT /admin/withdrawal-settings`
 *   để tỷ giá, hạn mức mỗi lần rút và hạn mức ngày luôn nhất quán tuyệt đối.
 */

import { isFulfilled } from '@reduxjs/toolkit';
import { useEffect, useState } from 'react';
import { ADMIN_INPUT_CLASS, AdminFormField, AdminFormSection } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Badge, Button, Card, CoinBadge, InlineAlert, Select, toast } from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
import {
  clearAdminListErrors,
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

type UnifiedConversionWithdrawalDraft = {
  // Nhóm 1: Tỉ lệ quy đổi & biểu phí
  coinUnit: string;
  vndUnit: string;
  roundingMode: ConversionRoundingMode;
  feeType: ConversionFeeType;
  flatFeeVnd: string;
  feeBps: string;
  minNetVnd: string;
  quoteTtlSeconds: string;
  // Nhóm 2: Hạn mức rút, thời gian chờ & tự động từ chối
  minCoinAmount: string;
  maxCoinAmount: string;
  dailyMaxCoin: string;
  dailyMaxCount: string;
  cooldownSeconds: string;
  autoRejectEnabled: boolean;
  pendingAutoRejectAfterHours: string;
  // Nhóm 3: Cờ kiểm soát chính sách dùng chung (đã gộp trùng lặp)
  enabled: boolean;
  withdrawablePolicyEnabled: boolean;
  allowPromoCashout: boolean;
  supersedeOpenEndedActive: boolean;
  changeReason: string;
};

type RateFeeDraftFields = Pick<
  UnifiedConversionWithdrawalDraft,
  | 'coinUnit'
  | 'vndUnit'
  | 'roundingMode'
  | 'feeType'
  | 'flatFeeVnd'
  | 'feeBps'
  | 'minNetVnd'
  | 'quoteTtlSeconds'
>;

type UnifiedSubmitPayloads = {
  conversionRule: AdminCreateCoinConversionRuleInput;
  withdrawalSettings: AdminUpdateWithdrawalSettingsInput;
};

const ROUNDING_MODE_OPTIONS = [
  { value: 'FLOOR', label: 'Làm tròn xuống' },
  { value: 'HALF_UP', label: 'Làm tròn chuẩn (từ 0,5 lên)' },
  { value: 'CEIL', label: 'Làm tròn lên' },
];

const FEE_TYPE_OPTIONS = [
  { value: 'FLAT', label: 'Phí cố định' },
  { value: 'BPS', label: 'Phí theo tỉ lệ (điểm cơ bản)' },
  { value: 'FLAT_PLUS_BPS', label: 'Kết hợp phí cố định và tỉ lệ' },
];

/**
 * Parses an optional ISO date string into a timestamp in milliseconds, returning `0` when missing/invalid.
 *
 * @param iso - Optional ISO timestamp string.
 * @returns Unix timestamp in milliseconds or `0`.
 */
const parseTimestampMs = (iso: string | null | undefined): number => {
  if (!iso) {
    return 0;
  }
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? 0 : ms;
};

/**
 * Resolves shared fields (`enabled`, `minCoinAmount`, `maxCoinAmount`, `withdrawablePolicyEnabled`,
 * `allowPromoCashout`) by preferring whichever active record was updated more recently.
 *
 * @param rule - Active Coin → VND conversion rule DTO, if loaded.
 * @param cfg - Active withdrawal settings DTO, if loaded.
 * @returns Shared policy defaults.
 */
const resolveSharedPolicyDefaults = (
  rule: AdminCoinConversionRuleItemDto | null,
  cfg: AdminWithdrawalSettingsDto | null,
) => {
  const preferSettings =
    cfg !== null &&
    (rule === null || parseTimestampMs(cfg.updatedAt) >= parseTimestampMs(rule.createdAt));

  if (preferSettings) {
    return {
      enabled: cfg.enabled,
      minCoinAmount: cfg.minCoinAmount,
      maxCoinAmount: cfg.maxCoinAmount,
      withdrawablePolicyEnabled: cfg.withdrawablePolicyEnabled,
      allowPromoCashout: cfg.allowPromoCashout,
    };
  }

  if (rule !== null) {
    return {
      enabled: rule.enabled,
      minCoinAmount: rule.minCoinAmount,
      maxCoinAmount: rule.maxCoinAmount,
      withdrawablePolicyEnabled: rule.withdrawablePolicyEnabled,
      allowPromoCashout: rule.allowPromoCashout,
    };
  }

  return {
    enabled: true,
    minCoinAmount: 50,
    maxCoinAmount: 10_000,
    withdrawablePolicyEnabled: false,
    allowPromoCashout: false,
  };
};

/**
 * Extracts rate & fee string defaults from an optional conversion rule DTO.
 *
 * @param rule - Active conversion rule DTO, if loaded.
 * @returns Rate & fee draft fields.
 */
const extractRateFeeDraft = (rule: AdminCoinConversionRuleItemDto | null): RateFeeDraftFields => {
  if (!rule) {
    return {
      coinUnit: '1',
      vndUnit: '1',
      roundingMode: 'FLOOR',
      feeType: 'FLAT',
      flatFeeVnd: '0',
      feeBps: '0',
      minNetVnd: '1000',
      quoteTtlSeconds: '300',
    };
  }

  return {
    coinUnit: String(rule.coinUnit),
    vndUnit: String(rule.vndUnit),
    roundingMode: rule.roundingMode,
    feeType: rule.feeType,
    flatFeeVnd: String(rule.flatFeeVnd),
    feeBps: String(rule.feeBps),
    minNetVnd: String(rule.minNetVnd),
    quoteTtlSeconds: String(rule.quoteTtlSeconds),
  };
};

/**
 * Extracts withdrawal quota & auto-reject string defaults from an optional withdrawal settings DTO.
 *
 * @param cfg - Active withdrawal settings DTO, if loaded.
 * @param fallbackMaxCoin - Fallback per-order max coin amount.
 * @returns Quota & auto-reject draft fields.
 */
const extractQuotaDraft = (cfg: AdminWithdrawalSettingsDto | null, fallbackMaxCoin: number) => {
  if (!cfg) {
    return {
      dailyMaxCoin: String(Math.max(fallbackMaxCoin, 50_000)),
      dailyMaxCount: '10',
      cooldownSeconds: '0',
      autoRejectEnabled: false,
      pendingAutoRejectAfterHours: '72',
    };
  }

  return {
    dailyMaxCoin: String(cfg.dailyMaxCoin),
    dailyMaxCount: String(cfg.dailyMaxCount),
    cooldownSeconds: String(cfg.cooldownSeconds),
    autoRejectEnabled: cfg.autoRejectEnabled,
    pendingAutoRejectAfterHours: String(cfg.pendingAutoRejectAfterHours ?? 72),
  };
};

/**
 * Creates the initial unified form draft by merging `activeRule` and `activeSettings`.
 *
 * @param rule - Active Coin → VND conversion rule DTO, if loaded.
 * @param cfg - Active withdrawal settings DTO, if loaded.
 * @returns Unified controlled draft state.
 */
const createInitialUnifiedDraft = (
  rule: AdminCoinConversionRuleItemDto | null,
  cfg: AdminWithdrawalSettingsDto | null,
): UnifiedConversionWithdrawalDraft => {
  const shared = resolveSharedPolicyDefaults(rule, cfg);
  const rateFields = extractRateFeeDraft(rule);
  const quotaFields = extractQuotaDraft(cfg, shared.maxCoinAmount);

  return {
    ...rateFields,
    ...quotaFields,
    minCoinAmount: String(shared.minCoinAmount),
    maxCoinAmount: String(shared.maxCoinAmount),
    enabled: shared.enabled,
    withdrawablePolicyEnabled: shared.withdrawablePolicyEnabled,
    allowPromoCashout: shared.allowPromoCashout,
    supersedeOpenEndedActive: true,
    changeReason: '',
  };
};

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
    <Card
      variant="default"
      padding="md"
      radius="lg"
      className="flex flex-col justify-between gap-4 border-gm-primary/30 bg-gm-primary-soft/60"
    >
      <div>
        <Badge variant="primary">Tính thử trực tiếp</Badge>
        <h3 className="mt-2 text-base font-bold text-gm-ink">Khung mô phỏng quy đổi xu</h3>

        <div className="mt-4">
          <AdminFormField id="sim-coins" label="Nhập số xu quy đổi mẫu">
            <input
              id="sim-coins"
              type="number"
              min={1}
              value={props.sampleCoins}
              onChange={(e) => {
                props.onSampleCoinsChange(e.target.value);
              }}
              className={`${ADMIN_INPUT_CLASS} border-gm-primary bg-gm-surface font-bold`}
            />
          </AdminFormField>
        </div>

        <div className="mt-4 space-y-2.5 rounded-gm-tile bg-gm-surface p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-gm-ink-muted">Thành tiền trước phí</span>
            <span className="font-bold text-gm-ink">
              {formatCurrencyVnd(previewBreakdown.grossVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-gm-ink-muted">Phí khấu trừ</span>
            <span className="font-bold text-gm-error">
              -{formatCurrencyVnd(previewBreakdown.feeVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-gm-outline pt-2.5 text-sm">
            <span className="font-bold text-gm-ink">Thực nhận VND</span>
            <span className="font-bold text-gm-primary">
              {formatCurrencyVnd(previewBreakdown.netVnd)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-semibold text-gm-ink-muted">
        <CoinBadge amount={parsedCoinUnit} size="sm" />
        <span>= {formatCurrencyVnd(parsedVndUnit)}</span>
      </div>
    </Card>
  );
};

/**
 * Renders the Rate & Fee section inside the unified settings form.
 *
 * @param props - Controlled draft state and patch handler.
 * @returns Rate, rounding, fee, min net payout, and quote TTL fields.
 */
const ConversionRateFieldsSection = (props: {
  draft: UnifiedConversionWithdrawalDraft;
  onPatch: (patch: Partial<UnifiedConversionWithdrawalDraft>) => void;
}) => (
  <AdminFormSection title="Tạo phiên bản quy tắc đổi xu sang VND mới">
    <AdminFormField id="conv-coin-unit" label="Đơn vị xu quy đổi" required>
      <input
        id="conv-coin-unit"
        type="number"
        min={1}
        value={props.draft.coinUnit}
        onChange={(e) => {
          props.onPatch({ coinUnit: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="conv-vnd-unit" label="Đơn vị tiền quy đổi (VND)" required>
      <input
        id="conv-vnd-unit"
        type="number"
        min={1}
        value={props.draft.vndUnit}
        onChange={(e) => {
          props.onPatch({ vndUnit: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold text-gm-primary`}
      />
    </AdminFormField>

    <AdminFormField id="conv-rounding" label="Chế độ làm tròn">
      <Select
        fullWidth
        ariaLabel="Chế độ làm tròn"
        value={props.draft.roundingMode}
        options={ROUNDING_MODE_OPTIONS}
        onChange={(value) => {
          if (value === 'FLOOR' || value === 'HALF_UP' || value === 'CEIL') {
            props.onPatch({ roundingMode: value });
          }
        }}
      />
    </AdminFormField>

    <AdminFormField id="conv-fee-type" label="Hình thức tính phí">
      <Select
        fullWidth
        ariaLabel="Hình thức tính phí"
        value={props.draft.feeType}
        options={FEE_TYPE_OPTIONS}
        onChange={(value) => {
          if (value === 'FLAT' || value === 'BPS' || value === 'FLAT_PLUS_BPS') {
            props.onPatch({ feeType: value });
          }
        }}
      />
    </AdminFormField>

    <AdminFormField id="conv-flat-fee" label="Phí cố định (VND)">
      <input
        id="conv-flat-fee"
        type="number"
        min={0}
        value={props.draft.flatFeeVnd}
        onChange={(e) => {
          props.onPatch({ flatFeeVnd: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="conv-fee-bps" label="Phí theo điểm cơ bản (0,01%)">
      <input
        id="conv-fee-bps"
        type="number"
        min={0}
        max={5000}
        value={props.draft.feeBps}
        onChange={(e) => {
          props.onPatch({ feeBps: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="conv-min-net" label="Thực nhận tối thiểu (VND)">
      <input
        id="conv-min-net"
        type="number"
        min={0}
        value={props.draft.minNetVnd}
        onChange={(e) => {
          props.onPatch({ minNetVnd: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="conv-ttl" label="Hiệu lực báo giá (giây)">
      <input
        id="conv-ttl"
        type="number"
        min={30}
        max={1800}
        value={props.draft.quoteTtlSeconds}
        onChange={(e) => {
          props.onPatch({ quoteTtlSeconds: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>
  </AdminFormSection>
);

/**
 * Renders the Withdrawal Quotas, Cooldown & Auto-Reject section inside the unified form.
 * Deduplicates `minCoinAmount` and `maxCoinAmount` so they appear once and sync to both APIs.
 *
 * @param props - Controlled draft state and patch handler.
 * @returns Withdrawal limit, cooldown, and auto-reject inputs.
 */
const WithdrawalQuotaFieldsSection = (props: {
  draft: UnifiedConversionWithdrawalDraft;
  onPatch: (patch: Partial<UnifiedConversionWithdrawalDraft>) => void;
}) => (
  <AdminFormSection title="Hạn mức rút xu, thời gian chờ & tự động từ chối đơn treo">
    <AdminFormField id="wds-min-coin" label="Xu tối thiểu / lệnh" required>
      <input
        id="wds-min-coin"
        type="number"
        min={1}
        value={props.draft.minCoinAmount}
        onChange={(e) => {
          props.onPatch({ minCoinAmount: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="wds-max-coin" label="Xu tối đa / lệnh" required>
      <input
        id="wds-max-coin"
        type="number"
        min={1}
        value={props.draft.maxCoinAmount}
        onChange={(e) => {
          props.onPatch({ maxCoinAmount: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="wds-daily-coin" label="Tổng xu rút tối đa / ngày" required>
      <input
        id="wds-daily-coin"
        type="number"
        min={1}
        value={props.draft.dailyMaxCoin}
        onChange={(e) => {
          props.onPatch({ dailyMaxCoin: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold text-gm-primary`}
      />
    </AdminFormField>

    <AdminFormField id="wds-daily-cnt" label="Số lệnh rút tối đa / ngày" required>
      <input
        id="wds-daily-cnt"
        type="number"
        min={1}
        value={props.draft.dailyMaxCount}
        onChange={(e) => {
          props.onPatch({ dailyMaxCount: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="wds-cooldown" label="Thời gian chờ giữa 2 lần rút (giây)" required>
      <input
        id="wds-cooldown"
        type="number"
        min={0}
        max={604_800}
        value={props.draft.cooldownSeconds}
        onChange={(e) => {
          props.onPatch({ cooldownSeconds: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>

    <AdminFormField id="wds-autorej-hr" label="Tự động từ chối đơn chờ duyệt sau (giờ)">
      <input
        id="wds-autorej-hr"
        type="number"
        min={1}
        max={720}
        disabled={!props.draft.autoRejectEnabled}
        value={props.draft.pendingAutoRejectAfterHours}
        onChange={(e) => {
          props.onPatch({ pendingAutoRejectAfterHours: e.target.value });
        }}
        className={`${ADMIN_INPUT_CLASS} font-bold`}
      />
    </AdminFormField>
  </AdminFormSection>
);

/**
 * Unified form combining Coin → VND conversion rules and Withdrawal quotas into a single
 * deduplicated editor alongside the live conversion simulator.
 *
 * @param props - Active records, latest versions, submission status, and save callback.
 * @returns Unified form + live simulator card.
 */
const UnifiedConversionAndWithdrawalForm = (props: {
  activeRule: AdminCoinConversionRuleItemDto | null;
  ruleLatestVersion: number;
  activeSettings: AdminWithdrawalSettingsDto | null;
  settingsLatestVersion: number;
  isSubmitting: boolean;
  mutationError: string | null;
  onDismissError: () => void;
  onSubmit: (payloads: UnifiedSubmitPayloads) => void;
}) => {
  const [draft, setDraft] = useState<UnifiedConversionWithdrawalDraft>(() =>
    createInitialUnifiedDraft(props.activeRule, props.activeSettings),
  );
  const [sampleCoins, setSampleCoins] = useState('1000');
  const [validationError, setValidationError] = useState<string | null>(null);

  const patchDraft = (patch: Partial<UnifiedConversionWithdrawalDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const alertMessage = validationError ?? props.mutationError;

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const minCoinAmount = parseFormInt(draft.minCoinAmount, 0);
    const maxCoinAmount = parseFormInt(draft.maxCoinAmount, 0);
    const changeReason = trimToUndefined(draft.changeReason);

    const parsedRule = AdminCoinConversionRuleValidation.safeParse({
      expectedVersion: props.ruleLatestVersion,
      enabled: draft.enabled,
      coinUnit: parseFormInt(draft.coinUnit, 0),
      vndUnit: parseFormInt(draft.vndUnit, 0),
      roundingMode: draft.roundingMode,
      minCoinAmount,
      maxCoinAmount,
      feeType: draft.feeType,
      flatFeeVnd: parseFormInt(draft.flatFeeVnd, 0),
      feeBps: parseFormInt(draft.feeBps, 0),
      minNetVnd: parseFormInt(draft.minNetVnd, 0),
      quoteTtlSeconds: parseFormInt(draft.quoteTtlSeconds, 180),
      withdrawablePolicyEnabled: draft.withdrawablePolicyEnabled,
      allowPromoCashout: draft.allowPromoCashout,
      supersedeOpenEndedActive: draft.supersedeOpenEndedActive,
      changeReason,
    });

    if (!parsedRule.success) {
      setValidationError(parsedRule.error.issues[0]?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    const parsedSettings = AdminWithdrawalSettingsValidation.safeParse({
      expectedVersion: props.settingsLatestVersion,
      enabled: draft.enabled,
      minCoinAmount,
      maxCoinAmount,
      dailyMaxCoin: parseFormInt(draft.dailyMaxCoin, 0),
      dailyMaxCount: parseFormInt(draft.dailyMaxCount, 0),
      cooldownSeconds: parseFormInt(draft.cooldownSeconds, 0),
      autoRejectEnabled: draft.autoRejectEnabled,
      pendingAutoRejectAfterHours: draft.autoRejectEnabled
        ? parseFormInt(draft.pendingAutoRejectAfterHours, 0)
        : null,
      withdrawablePolicyEnabled: draft.withdrawablePolicyEnabled,
      allowPromoCashout: draft.allowPromoCashout,
      changeReason,
    });

    if (!parsedSettings.success) {
      setValidationError(
        parsedSettings.error.issues[0]?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.',
      );
      return;
    }

    props.onSubmit({
      conversionRule: {
        ...parsedRule.data,
        withdrawablePolicyEnabled: Boolean(parsedRule.data.withdrawablePolicyEnabled),
        allowPromoCashout: Boolean(parsedRule.data.allowPromoCashout),
        supersedeOpenEndedActive: Boolean(parsedRule.data.supersedeOpenEndedActive),
      },
      withdrawalSettings: {
        ...parsedSettings.data,
        pendingAutoRejectAfterHours: parsedSettings.data.pendingAutoRejectAfterHours ?? null,
        withdrawablePolicyEnabled: Boolean(parsedSettings.data.withdrawablePolicyEnabled),
        allowPromoCashout: Boolean(parsedSettings.data.allowPromoCashout),
      },
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card variant="default" padding="md" radius="lg" className="lg:col-span-2">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gm-outline pb-3">
            <h2 className="text-base font-bold text-gm-ink">
              Cấu hình tỉ lệ đổi xu & hạn mức rút tiền
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="primary">{`Phiên bản đối chiếu: v${props.ruleLatestVersion}`}</Badge>
              <Badge variant="neutral">
                Hạn mức rút & tự động từ chối v{props.settingsLatestVersion}
              </Badge>
            </div>
          </div>

          {alertMessage && (
            <InlineAlert
              variant="error"
              title="Thao tác không thành công"
              message={alertMessage}
              onClose={() => {
                setValidationError(null);
                props.onDismissError();
              }}
            />
          )}

          <ConversionRateFieldsSection draft={draft} onPatch={patchDraft} />
          <WithdrawalQuotaFieldsSection draft={draft} onPatch={patchDraft} />

          <div className="flex flex-wrap gap-4 rounded-gm-tile border border-gm-outline bg-gm-canvas p-3.5 text-xs font-semibold text-gm-ink">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => {
                  patchDraft({ enabled: e.target.checked });
                }}
                className="h-4 w-4 accent-gm-primary"
              />
              <span>Mở tính năng rút tiền từ xu</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.autoRejectEnabled}
                onChange={(e) => {
                  patchDraft({ autoRejectEnabled: e.target.checked });
                }}
                className="h-4 w-4 accent-gm-primary"
              />
              <span>Bật tự động từ chối đơn treo quá hạn</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.withdrawablePolicyEnabled}
                onChange={(e) => {
                  patchDraft({ withdrawablePolicyEnabled: e.target.checked });
                }}
                className="h-4 w-4 accent-gm-primary"
              />
              <span>Chỉ cho rút từ nguồn xu hợp lệ</span>
            </label>

            <label
              className={`flex items-center gap-2 ${
                draft.withdrawablePolicyEnabled ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
              }`}
            >
              <input
                type="checkbox"
                disabled={!draft.withdrawablePolicyEnabled}
                checked={draft.allowPromoCashout}
                onChange={(e) => {
                  patchDraft({ allowPromoCashout: e.target.checked });
                }}
                className="h-4 w-4 accent-gm-primary"
              />
              <span>
                Cho phép rút xu khuyến mãi (Điểm danh, Vòng quay, Xem video, Xem sản phẩm)
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={draft.supersedeOpenEndedActive}
                onChange={(e) => {
                  patchDraft({ supersedeOpenEndedActive: e.target.checked });
                }}
                className="h-4 w-4 accent-gm-primary"
              />
              <span>Thay thế quy tắc mở hiện hành</span>
            </label>
          </div>

          <AdminFormField id="unified-reason" label="Lý do thay đổi (nhật ký kiểm toán)">
            <input
              id="unified-reason"
              type="text"
              value={draft.changeReason}
              onChange={(e) => {
                patchDraft({ changeReason: e.target.value });
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <div className="flex justify-end border-t border-gm-outline pt-3">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={props.isSubmitting}
              leftIcon={<AppIcon name="check" size={15} />}
            >
              Lưu quy tắc quy đổi mới
            </Button>
          </div>
        </form>
      </Card>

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
  );
};

/**
 * Renders the unified Coin Conversion Rules & Withdrawal Settings screen
 * (`/admin/withdrawal-settings` and `/admin/coin-conversion-rules`).
 *
 * @returns Unified single-page Mục 7 configuration screen.
 */
export const AdminConversionAndWithdrawalSettingsView = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.adminBilling.conversionAndWithdrawalSettings);

  useEffect(() => {
    void dispatch(fetchAdminCoinConversionRules());
    void dispatch(fetchAdminWithdrawalSettings());
  }, [dispatch]);

  const pageError = state.rulesError ?? state.settingsError;
  const mutationError = state.ruleMutationError ?? state.settingsMutationError;
  const isSubmitting =
    state.ruleMutationStatus === 'loading' || state.settingsMutationStatus === 'loading';

  const handleUnifiedSubmit = async (payloads: UnifiedSubmitPayloads) => {
    dispatch(clearAdminModuleErrors());

    const ruleAction = await dispatch(createAdminCoinConversionRule(payloads.conversionRule));
    if (!isFulfilled(createAdminCoinConversionRule)(ruleAction)) {
      return;
    }

    const settingsAction = await dispatch(
      updateAdminWithdrawalSettings(payloads.withdrawalSettings),
    );
    if (isFulfilled(updateAdminWithdrawalSettings)(settingsAction)) {
      toast.success('Đã lưu cấu hình thành công', {
        message: 'Tỉ lệ quy đổi xu sang VND và hạn mức rút tiền đã được cập nhật đồng bộ.',
      });
    }
  };

  return (
    <AdminBillingShell title="Cấu hình tỉ lệ đổi xu & hạn mức rút tiền">
      {pageError && (
        <InlineAlert
          variant="error"
          title="Thao tác không thành công"
          message={pageError}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

      <UnifiedConversionAndWithdrawalForm
        key={`unified-r${state.ruleLatestVersion}-s${state.settingsLatestVersion}`}
        activeRule={state.activeRule}
        ruleLatestVersion={state.ruleLatestVersion}
        activeSettings={state.activeSettings}
        settingsLatestVersion={state.settingsLatestVersion}
        isSubmitting={isSubmitting}
        mutationError={mutationError}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onSubmit={(payloads) => {
          void handleUnifiedSubmit(payloads);
        }}
      />
    </AdminBillingShell>
  );
};
