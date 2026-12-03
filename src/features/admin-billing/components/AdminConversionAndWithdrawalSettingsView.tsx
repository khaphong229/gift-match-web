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
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, Toast } from '@/components/ui';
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
import {
  ADMIN_TABLE_CLASS,
  ADMIN_TABLE_HEAD_ROW_CLASS,
  ADMIN_TABLE_TD_CLASS,
  ADMIN_TABLE_TH_CLASS,
  AdminDataCard,
  AdminTableScroll,
} from './shared/AdminTableLayout';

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

type UnifiedSubmitPayloads = {
  conversionRule: AdminCreateCoinConversionRuleInput;
  withdrawalSettings: AdminUpdateWithdrawalSettingsInput;
};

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
const extractRateFeeDraft = (rule: AdminCoinConversionRuleItemDto | null) => {
  if (!rule) {
    return {
      coinUnit: '1',
      vndUnit: '1',
      roundingMode: 'FLOOR' as ConversionRoundingMode,
      feeType: 'FLAT' as ConversionFeeType,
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
    <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#EF6B5B]/30 bg-[#FDE8E1]/60 p-5">
      <div>
        <Badge variant="primary">Tính thử trực tiếp</Badge>
        <h3 className="mt-2 text-base font-extrabold text-[#23272D]">Khung mô phỏng quy đổi xu</h3>

        <div className="mt-4">
          <label htmlFor="sim-coins" className="mb-1 block text-xs font-bold text-[#23272D]">
            Nhập số xu quy đổi mẫu
          </label>
          <input
            id="sim-coins"
            type="number"
            min={1}
            value={props.sampleCoins}
            onChange={(e) => {
              props.onSampleCoinsChange(e.target.value);
            }}
            className="h-10.5 w-full rounded-xl border border-[#EF6B5B] bg-white px-3 text-sm font-extrabold text-[#23272D]"
          />
        </div>

        <div className="mt-4 space-y-2.5 rounded-2xl bg-white p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#7D828A]">Thành tiền trước phí</span>
            <span className="font-bold text-[#23272D]">
              {formatCurrencyVnd(previewBreakdown.grossVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#7D828A]">Phí khấu trừ</span>
            <span className="font-bold text-[#C83E3B]">
              -{formatCurrencyVnd(previewBreakdown.feeVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#ECE6DA] pt-2.5 text-sm">
            <span className="font-extrabold text-[#23272D]">Thực nhận VND</span>
            <span className="font-black text-[#EF6B5B]">
              {formatCurrencyVnd(previewBreakdown.netVnd)}
            </span>
          </div>
        </div>
      </div>

      <div className="text-[11px] font-semibold text-[#7D828A]">
        <CoinBadge amount={parsedCoinUnit} size="sm" /> = {formatCurrencyVnd(parsedVndUnit)}
      </div>
    </div>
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
  <div className="flex flex-col gap-3.5">
    <h3 className="text-sm font-extrabold text-[#23272D]">
      Tạo phiên bản quy tắc đổi xu sang VND mới
    </h3>

    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
      <div>
        <label htmlFor="conv-coin-unit" className="mb-1 block text-xs font-bold text-[#23272D]">
          Đơn vị xu quy đổi *
        </label>
        <input
          id="conv-coin-unit"
          type="number"
          min={1}
          value={props.draft.coinUnit}
          onChange={(e) => {
            props.onPatch({ coinUnit: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label htmlFor="conv-vnd-unit" className="mb-1 block text-xs font-bold text-[#23272D]">
          Đơn vị tiền quy đổi (VND) *
        </label>
        <input
          id="conv-vnd-unit"
          type="number"
          min={1}
          value={props.draft.vndUnit}
          onChange={(e) => {
            props.onPatch({ vndUnit: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold text-[#EF6B5B]"
        />
      </div>

      <div>
        <label htmlFor="conv-rounding" className="mb-1 block text-xs font-bold text-[#23272D]">
          Chế độ làm tròn
        </label>
        <select
          id="conv-rounding"
          value={props.draft.roundingMode}
          onChange={(e) => {
            const v = e.target.value;
            if (v === 'FLOOR' || v === 'HALF_UP' || v === 'CEIL') {
              props.onPatch({ roundingMode: v });
            }
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-bold"
        >
          <option value="FLOOR">Làm tròn xuống</option>
          <option value="HALF_UP">Làm tròn chuẩn (từ 0,5 lên)</option>
          <option value="CEIL">Làm tròn lên</option>
        </select>
      </div>
    </div>

    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
      <div>
        <label htmlFor="conv-fee-type" className="mb-1 block text-xs font-bold text-[#23272D]">
          Hình thức tính phí
        </label>
        <select
          id="conv-fee-type"
          value={props.draft.feeType}
          onChange={(e) => {
            const v = e.target.value;
            if (v === 'FLAT' || v === 'BPS' || v === 'FLAT_PLUS_BPS') {
              props.onPatch({ feeType: v });
            }
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-bold"
        >
          <option value="FLAT">Phí cố định</option>
          <option value="BPS">Phí theo tỉ lệ (điểm cơ bản)</option>
          <option value="FLAT_PLUS_BPS">Kết hợp phí cố định và tỉ lệ</option>
        </select>
      </div>

      <div>
        <label htmlFor="conv-flat-fee" className="mb-1 block text-xs font-bold text-[#23272D]">
          Phí cố định (VND)
        </label>
        <input
          id="conv-flat-fee"
          type="number"
          min={0}
          value={props.draft.flatFeeVnd}
          onChange={(e) => {
            props.onPatch({ flatFeeVnd: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label htmlFor="conv-fee-bps" className="mb-1 block text-xs font-bold text-[#23272D]">
          Phí theo điểm cơ bản (0,01%)
        </label>
        <input
          id="conv-fee-bps"
          type="number"
          min={0}
          max={5000}
          value={props.draft.feeBps}
          onChange={(e) => {
            props.onPatch({ feeBps: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>
    </div>

    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
      <div>
        <label htmlFor="conv-min-net" className="mb-1 block text-xs font-bold text-[#23272D]">
          Thực nhận tối thiểu (VND)
        </label>
        <input
          id="conv-min-net"
          type="number"
          min={0}
          value={props.draft.minNetVnd}
          onChange={(e) => {
            props.onPatch({ minNetVnd: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label htmlFor="conv-ttl" className="mb-1 block text-xs font-bold text-[#23272D]">
          Hiệu lực báo giá (giây)
        </label>
        <input
          id="conv-ttl"
          type="number"
          min={30}
          max={1800}
          value={props.draft.quoteTtlSeconds}
          onChange={(e) => {
            props.onPatch({ quoteTtlSeconds: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>
    </div>
  </div>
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
  <div className="flex flex-col gap-3.5 border-t border-[#ECE6DA] pt-4">
    <h3 className="text-sm font-extrabold text-[#23272D]">
      Hạn mức rút xu, thời gian chờ & tự động từ chối đơn treo
    </h3>

    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
      <div>
        <label htmlFor="wds-min-coin" className="mb-1 block text-xs font-bold text-[#23272D]">
          Xu tối thiểu / lệnh *
        </label>
        <input
          id="wds-min-coin"
          type="number"
          min={1}
          value={props.draft.minCoinAmount}
          onChange={(e) => {
            props.onPatch({ minCoinAmount: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label htmlFor="wds-max-coin" className="mb-1 block text-xs font-bold text-[#23272D]">
          Xu tối đa / lệnh *
        </label>
        <input
          id="wds-max-coin"
          type="number"
          min={1}
          value={props.draft.maxCoinAmount}
          onChange={(e) => {
            props.onPatch({ maxCoinAmount: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label htmlFor="wds-daily-coin" className="mb-1 block text-xs font-bold text-[#23272D]">
          Tổng xu rút tối đa / ngày *
        </label>
        <input
          id="wds-daily-coin"
          type="number"
          min={1}
          value={props.draft.dailyMaxCoin}
          onChange={(e) => {
            props.onPatch({ dailyMaxCoin: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold text-[#EF6B5B]"
        />
      </div>
    </div>

    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
      <div>
        <label htmlFor="wds-daily-cnt" className="mb-1 block text-xs font-bold text-[#23272D]">
          Số lệnh rút tối đa / ngày *
        </label>
        <input
          id="wds-daily-cnt"
          type="number"
          min={1}
          value={props.draft.dailyMaxCount}
          onChange={(e) => {
            props.onPatch({ dailyMaxCount: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label htmlFor="wds-cooldown" className="mb-1 block text-xs font-bold text-[#23272D]">
          Thời gian chờ giữa 2 lần rút (giây) *
        </label>
        <input
          id="wds-cooldown"
          type="number"
          min={0}
          max={604_800}
          value={props.draft.cooldownSeconds}
          onChange={(e) => {
            props.onPatch({ cooldownSeconds: e.target.value });
          }}
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold"
        />
      </div>

      <div>
        <label htmlFor="wds-autorej-hr" className="mb-1 block text-xs font-bold text-[#23272D]">
          Tự động từ chối đơn chờ duyệt sau (giờ)
        </label>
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
          className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-bold disabled:bg-[#F3EFE6]"
        />
      </div>
    </div>
  </div>
);

/**
 * Renders the unified version history card with a compact toggle between Conversion Rules history
 * and Withdrawal Settings history.
 *
 * @param props - Historical versions for both tables and initial active history tab.
 * @returns Version history card or `null` when both histories are empty.
 */
const UnifiedVersionHistoryCard = (props: {
  ruleHistory: AdminCoinConversionRuleItemDto[];
  settingsHistory: AdminWithdrawalSettingsDto[];
  initialTab: 'conversion' | 'settings';
}) => {
  const labels = useAdminBillingLabels();
  const [historyTab, setHistoryTab] = useState<'conversion' | 'settings'>(props.initialTab);

  if (props.ruleHistory.length === 0 && props.settingsHistory.length === 0) {
    return null;
  }

  return (
    <AdminDataCard
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h3 className="text-sm font-extrabold text-[#23272D]">Lịch sử phiên bản cấu hình</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant={historyTab === 'conversion' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                setHistoryTab('conversion');
              }}
            >
              Tỉ lệ quy đổi xu sang VND
            </Button>
            <Button
              variant={historyTab === 'settings' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                setHistoryTab('settings');
              }}
            >
              Hạn mức rút & tự động từ chối
            </Button>
          </div>
        </div>
      }
    >
      {historyTab === 'conversion' ? (
        <AdminTableScroll>
          <table className={ADMIN_TABLE_CLASS}>
            <thead>
              <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                <th className={ADMIN_TABLE_TH_CLASS}>Phiên bản</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Tỉ lệ quy đổi</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Hình thức tính phí</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Lý do thay đổi (nhật ký kiểm toán)</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Cập nhật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              {props.ruleHistory.map((item) => (
                <tr key={item.version} className="hover:bg-[#FCF9F2]/60">
                  <td
                    className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap`}
                  >
                    v{item.version}
                  </td>
                  <td
                    className={`${ADMIN_TABLE_TD_CLASS} text-xs font-bold whitespace-nowrap text-[#EF6B5B]`}
                  >
                    {item.coinUnit} xu → {formatCurrencyVnd(item.vndUnit)}
                  </td>
                  <td className={`${ADMIN_TABLE_TD_CLASS} text-xs whitespace-nowrap`}>
                    {labels.formatFeeType(item.feeType)} ({formatCurrencyVnd(item.flatFeeVnd)} /{' '}
                    {item.feeBps} bps)
                  </td>
                  <td className={`${ADMIN_TABLE_TD_CLASS} text-xs text-[#7D828A]`}>
                    {item.changeReason ?? '—'}
                  </td>
                  <td
                    className={`${ADMIN_TABLE_TD_CLASS} text-xs whitespace-nowrap text-[#7D828A]`}
                  >
                    {formatDateTimeVi(item.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTableScroll>
      ) : (
        <AdminTableScroll>
          <table className={ADMIN_TABLE_CLASS}>
            <thead>
              <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                <th className={ADMIN_TABLE_TH_CLASS}>Phiên bản</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Xu tối thiểu / lệnh / Xu tối đa / lệnh</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Tổng xu rút tối đa / ngày</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Lý do thay đổi (nhật ký kiểm toán)</th>
                <th className={ADMIN_TABLE_TH_CLASS}>Cập nhật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              {props.settingsHistory.map((item) => (
                <tr key={item.version} className="hover:bg-[#FCF9F2]/60">
                  <td
                    className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap`}
                  >
                    v{item.version}
                  </td>
                  <td className={`${ADMIN_TABLE_TD_CLASS} text-xs font-bold whitespace-nowrap`}>
                    {item.minCoinAmount} – {item.maxCoinAmount}
                  </td>
                  <td
                    className={`${ADMIN_TABLE_TD_CLASS} text-xs font-bold whitespace-nowrap text-[#EF6B5B]`}
                  >
                    {item.dailyMaxCoin} ({`${item.dailyMaxCount} lệnh/ngày`})
                  </td>
                  <td className={`${ADMIN_TABLE_TD_CLASS} text-xs text-[#7D828A]`}>
                    {item.changeReason ?? '—'}
                  </td>
                  <td
                    className={`${ADMIN_TABLE_TD_CLASS} text-xs whitespace-nowrap text-[#7D828A]`}
                  >
                    {formatDateTimeVi(item.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTableScroll>
      )}
    </AdminDataCard>
  );
};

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
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-5 rounded-3xl border border-[#ECE6DA] bg-white p-5 shadow-xs lg:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE6DA] pb-3">
          <h2 className="text-base font-extrabold text-[#23272D]">
            Cấu hình tỉ lệ đổi xu & hạn mức rút tiền
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary">{`Phiên bản đối chiếu: v${props.ruleLatestVersion}`}</Badge>
            <Badge variant="neutral">
              Hạn mức rút & tự động từ chối v{props.settingsLatestVersion}
            </Badge>
          </div>
        </div>

        <Toast
          isOpen={alertMessage !== null}
          variant="error"
          title="Thao tác không thành công"
          message={alertMessage ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError();
          }}
        />

        <ConversionRateFieldsSection draft={draft} onPatch={patchDraft} />
        <WithdrawalQuotaFieldsSection draft={draft} onPatch={patchDraft} />

        <div className="flex flex-wrap gap-4 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5 text-xs font-bold text-[#23272D]">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => {
                patchDraft({ enabled: e.target.checked });
              }}
              className="h-4 w-4 accent-[#EF6B5B]"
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
              className="h-4 w-4 accent-[#EF6B5B]"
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
              className="h-4 w-4 accent-[#EF6B5B]"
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
              className="h-4 w-4 accent-[#EF6B5B]"
            />
            <span>Cho phép rút xu khuyến mãi (Điểm danh, Vòng quay, Xem video, Xem sản phẩm)</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={draft.supersedeOpenEndedActive}
              onChange={(e) => {
                patchDraft({ supersedeOpenEndedActive: e.target.checked });
              }}
              className="h-4 w-4 accent-[#EF6B5B]"
            />
            <span>Thay thế quy tắc mở hiện hành</span>
          </label>
        </div>

        <div>
          <label htmlFor="unified-reason" className="mb-1 block text-xs font-bold text-[#23272D]">
            Lý do thay đổi (nhật ký kiểm toán)
          </label>
          <input
            id="unified-reason"
            type="text"
            value={draft.changeReason}
            onChange={(e) => {
              patchDraft({ changeReason: e.target.value });
            }}
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>

        <div className="flex justify-end border-t border-[#ECE6DA] pt-3">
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
 * @param props - Optional initial history section tab (`'conversion'` or `'settings'`).
 * @returns Unified single-page Mục 7 configuration screen.
 */
export const AdminConversionAndWithdrawalSettingsView = (props: {
  initialTab?: 'conversion' | 'settings';
}) => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.adminBilling.conversionAndWithdrawalSettings);
  const [saveSuccessOpen, setSaveSuccessOpen] = useState(false);

  useEffect(() => {
    void dispatch(fetchAdminCoinConversionRules());
    void dispatch(fetchAdminWithdrawalSettings());
  }, [dispatch]);

  const pageError = state.rulesError ?? state.settingsError;
  const mutationError = state.ruleMutationError ?? state.settingsMutationError;
  const isSubmitting =
    state.ruleMutationStatus === 'loading' || state.settingsMutationStatus === 'loading';

  const handleUnifiedSubmit = async (payloads: UnifiedSubmitPayloads) => {
    setSaveSuccessOpen(false);
    dispatch(clearAdminModuleErrors());

    const ruleAction = await dispatch(createAdminCoinConversionRule(payloads.conversionRule));
    if (!isFulfilled(createAdminCoinConversionRule)(ruleAction)) {
      return;
    }

    const settingsAction = await dispatch(
      updateAdminWithdrawalSettings(payloads.withdrawalSettings),
    );
    if (isFulfilled(updateAdminWithdrawalSettings)(settingsAction)) {
      setSaveSuccessOpen(true);
    }
  };

  return (
    <AdminBillingShell title="Cấu hình tỉ lệ đổi xu & hạn mức rút tiền">
      <Toast
        isOpen={pageError !== null}
        variant="error"
        title="Thao tác không thành công"
        message={pageError ?? ''}
        onClose={() => {
          dispatch(clearAdminListErrors());
        }}
      />

      <Toast
        isOpen={saveSuccessOpen}
        variant="success"
        title="Đã lưu cấu hình thành công"
        message="Tỉ lệ quy đổi xu sang VND và hạn mức rút tiền đã được cập nhật đồng bộ."
        onClose={() => {
          setSaveSuccessOpen(false);
        }}
      />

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

      <UnifiedVersionHistoryCard
        ruleHistory={state.ruleHistory}
        settingsHistory={state.settingsHistory}
        initialTab={props.initialTab ?? 'conversion'}
      />
    </AdminBillingShell>
  );
};
