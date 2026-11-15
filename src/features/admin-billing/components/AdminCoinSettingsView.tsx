'use client';

/**
 * MỤC 11 — Màn hình Cấu hình thưởng xu khi mời bạn (`/admin/coin-settings`):
 * - Cập nhật `PUT /admin/coin-settings` kèm `expectedVersion` lấy từ `latestVersion`.
 * - Bảo toàn đầy đủ các khối cấu hình `checkin` và `luckySpin` sẵn có để không làm mất dữ liệu phụ trợ.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert } from '@/components/ui';
import {
  clearAdminModuleErrors,
  fetchAdminCoinSettings,
  updateAdminCoinSettings,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type {
  AdminCoinSettingsVersionItemDto,
  AdminReferralEligibleStage,
  AdminUpdateCoinSettingsInput,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import { parseFormInt, trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { AdminCoinSettingsValidation } from '@/validations/AdminBillingValidation';
import { AdminBillingShell } from './shared/AdminBillingShell';

/**
 * Referral reward policy sub-box inside `CoinSettingsFormCard`.
 *
 * @param props - Referral form field values and change callbacks.
 * @returns Referral reward inputs card.
 */
const ReferralPolicyFieldsSection = (props: {
  referralEnabled: boolean;
  eligibleStage: AdminReferralEligibleStage;
  referrerRewardCoin: string;
  refereeRewardCoin: string;
  onEnabledChange: (value: boolean) => void;
  onStageChange: (value: AdminReferralEligibleStage) => void;
  onReferrerCoinChange: (value: string) => void;
  onRefereeCoinChange: (value: string) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-2xl border border-[#0E7C6B]/30 bg-[#E8F6F3]/45 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-extrabold text-[#0B6456]">
          {t('coin_settings_referral_section')}
        </span>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1C1F26]">
          <input
            type="checkbox"
            checked={props.referralEnabled}
            onChange={(e) => {
              props.onEnabledChange(e.target.checked);
            }}
            className="h-4 w-4 accent-[#0E7C6B]"
          />
          <span>{t('coin_settings_referral_enabled')}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div>
          <label htmlFor="cs-stage" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('coin_settings_field_stage')}
          </label>
          <select
            id="cs-stage"
            value={props.eligibleStage}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'REGISTERED' || v === 'FIRST_QUALIFIED_ACTION' || v === 'BOTH') {
                props.onStageChange(v);
              }
            }}
            className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-bold text-[#1C1F26]"
          >
            <option value="REGISTERED">{t('coin_settings_stage_registered')}</option>
            <option value="FIRST_QUALIFIED_ACTION">{t('coin_settings_stage_qualified')}</option>
            <option value="BOTH">{t('coin_settings_stage_both')}</option>
          </select>
        </div>

        <div>
          <label htmlFor="cs-referrer-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('coin_settings_field_referrer_coin')}
          </label>
          <input
            id="cs-referrer-coin"
            type="number"
            min={0}
            max={50_000}
            value={props.referrerRewardCoin}
            onChange={(e) => {
              props.onReferrerCoinChange(e.target.value);
            }}
            className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-extrabold text-[#0E7C6B]"
          />
        </div>

        <div>
          <label htmlFor="cs-referee-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('coin_settings_field_referee_coin')}
          </label>
          <input
            id="cs-referee-coin"
            type="number"
            min={0}
            max={50_000}
            value={props.refereeRewardCoin}
            onChange={(e) => {
              props.onRefereeCoinChange(e.target.value);
            }}
            className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-extrabold text-[#0E7C6B]"
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Daily check-in policy sub-box preserved alongside Referral settings.
 *
 * @param props - Check-in form field values and change callbacks.
 * @returns Daily check-in coin inputs card.
 */
const CheckinPolicyFieldsSection = (props: {
  checkinEnabled: boolean;
  baseDailyCoin: string;
  day7BonusCoin: string;
  onEnabledChange: (value: boolean) => void;
  onDailyCoinChange: (value: string) => void;
  onDay7BonusChange: (value: string) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-extrabold text-[#1C1F26]">
          {t('coin_settings_checkin_section')}
        </span>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#1C1F26]">
          <input
            type="checkbox"
            checked={props.checkinEnabled}
            onChange={(e) => {
              props.onEnabledChange(e.target.checked);
            }}
            className="h-4 w-4 accent-[#0E7C6B]"
          />
          <span>{t('banks_flag_enabled')}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="cs-daily-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('coin_settings_field_daily_coin')}
          </label>
          <input
            id="cs-daily-coin"
            type="number"
            min={0}
            max={50_000}
            value={props.baseDailyCoin}
            onChange={(e) => {
              props.onDailyCoinChange(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
          />
        </div>

        <div>
          <label htmlFor="cs-day7-coin" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('coin_settings_field_day7_bonus')}
          </label>
          <input
            id="cs-day7-coin"
            type="number"
            min={0}
            max={50_000}
            value={props.day7BonusCoin}
            onChange={(e) => {
              props.onDay7BonusChange(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-sm font-bold"
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Inner form bound to a specific `latestVersion` snapshot so version bumps re-sync inputs cleanly.
 *
 * @param props - Active settings snapshot, latestVersion, loading/error states, and submit callback.
 * @returns Referral & check-in coin settings editor form.
 */
const CoinSettingsFormCard = (props: {
  activeSettings: AdminCoinSettingsVersionItemDto | null;
  latestVersion: number;
  isSubmitting: boolean;
  mutationError: string | null;
  onSubmit: (input: AdminUpdateCoinSettingsInput) => void;
}) => {
  const t = useTranslations('AdminBilling');

  const [referralEnabled, setReferralEnabled] = useState(
    props.activeSettings?.referral.enabled ?? true,
  );
  const [eligibleStage, setEligibleStage] = useState<AdminReferralEligibleStage>(
    props.activeSettings?.referral.eligibleStage ?? 'FIRST_QUALIFIED_ACTION',
  );
  const [referrerRewardCoin, setReferrerRewardCoin] = useState(
    String(props.activeSettings?.referral.referrerRewardCoin ?? 50),
  );
  const [refereeRewardCoin, setRefereeRewardCoin] = useState(
    String(props.activeSettings?.referral.refereeRewardCoin ?? 30),
  );

  const [checkinEnabled, setCheckinEnabled] = useState(
    props.activeSettings?.checkin?.enabled ?? true,
  );
  const [baseDailyCoin, setBaseDailyCoin] = useState(
    String(props.activeSettings?.checkin?.baseDailyCoin ?? 10),
  );
  const [day7BonusCoin, setDay7BonusCoin] = useState(
    String(props.activeSettings?.checkin?.day7BonusCoin ?? 50),
  );

  const [effectiveAtLocal, setEffectiveAtLocal] = useState('');
  const [changeReason, setChangeReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const alertMessage = validationError ?? props.mutationError;

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    const trimmedEffective = effectiveAtLocal.trim();
    const effectiveIso =
      trimmedEffective.length > 0 ? new Date(trimmedEffective).toISOString() : null;

    const parsed = AdminCoinSettingsValidation.safeParse({
      expectedVersion: props.latestVersion,
      referral: {
        enabled: referralEnabled,
        eligibleStage,
        referrerRewardCoin: parseFormInt(referrerRewardCoin, 0),
        refereeRewardCoin: parseFormInt(refereeRewardCoin, 0),
      },
      checkin: {
        enabled: checkinEnabled,
        baseDailyCoin: parseFormInt(baseDailyCoin, 0),
        day7BonusCoin: parseFormInt(day7BonusCoin, 0),
      },
      effectiveAt: effectiveIso,
      changeReason: trimToUndefined(changeReason),
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? t('form_validation_failed'));
      return;
    }

    props.onSubmit({
      expectedVersion: parsed.data.expectedVersion,
      referral: parsed.data.referral,
      checkin: parsed.data.checkin,
      luckySpin: props.activeSettings?.luckySpin ?? undefined,
      effectiveAt: parsed.data.effectiveAt,
      changeReason: parsed.data.changeReason,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-3xl border border-[#DAD6CE] bg-white p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DED6] pb-3">
        <h2 className="text-base font-extrabold text-[#1C1F26]">
          {t('coin_settings_form_heading')}
        </h2>
        <Badge variant="primary">expectedVersion: v{props.latestVersion}</Badge>
      </div>

      {alertMessage !== null && (
        <InlineAlert variant="error" title={t('common_error_title')} message={alertMessage} />
      )}

      <ReferralPolicyFieldsSection
        referralEnabled={referralEnabled}
        eligibleStage={eligibleStage}
        referrerRewardCoin={referrerRewardCoin}
        refereeRewardCoin={refereeRewardCoin}
        onEnabledChange={setReferralEnabled}
        onStageChange={setEligibleStage}
        onReferrerCoinChange={setReferrerRewardCoin}
        onRefereeCoinChange={setRefereeRewardCoin}
      />

      <CheckinPolicyFieldsSection
        checkinEnabled={checkinEnabled}
        baseDailyCoin={baseDailyCoin}
        day7BonusCoin={day7BonusCoin}
        onEnabledChange={setCheckinEnabled}
        onDailyCoinChange={setBaseDailyCoin}
        onDay7BonusChange={setDay7BonusCoin}
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="cs-effective" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('coin_settings_field_effective_at')}
          </label>
          <input
            id="cs-effective"
            type="datetime-local"
            value={effectiveAtLocal}
            onChange={(e) => {
              setEffectiveAtLocal(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-semibold"
          />
        </div>

        <div>
          <label htmlFor="cs-reason" className="mb-1 block text-xs font-bold text-[#1C1F26]">
            {t('common_audit_reason')}
          </label>
          <input
            id="cs-reason"
            type="text"
            value={changeReason}
            onChange={(e) => {
              setChangeReason(e.target.value);
            }}
            placeholder={t('common_audit_reason_placeholder')}
            className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium"
          />
        </div>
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
  );
};

/**
 * Renders the Admin Referral & Coin Settings screen (`/admin/coin-settings`).
 *
 * @returns Coin settings form, scheduled versions, and version history.
 */
export const AdminCoinSettingsView = () => {
  const t = useTranslations('AdminBilling');
  const dispatch = useAppDispatch();
  const csState = useAppSelector((state) => state.adminBilling.coinSettings);

  useEffect(() => {
    dispatch(clearAdminModuleErrors());
    void dispatch(fetchAdminCoinSettings());
  }, [dispatch]);

  return (
    <AdminBillingShell
      title={t('coin_settings_page_title')}
      subtitle={t('coin_settings_page_subtitle')}
    >
      {csState.error && (
        <InlineAlert
          variant="error"
          title={t('common_error_title')}
          message={csState.error}
          actionLabel={t('common_retry')}
          onActionClick={() => {
            void dispatch(fetchAdminCoinSettings());
          }}
        />
      )}

      <CoinSettingsFormCard
        key={`coin-settings-v${csState.latestVersion}`}
        activeSettings={csState.activeSettings}
        latestVersion={csState.latestVersion}
        isSubmitting={csState.mutationStatus === 'loading'}
        mutationError={csState.mutationError}
        onSubmit={(input) => {
          void dispatch(updateAdminCoinSettings(input));
        }}
      />

      {csState.scheduledSettings.length > 0 && (
        <div className="rounded-3xl border border-[#F2B544] bg-[#FBF0D9]/55 p-5">
          <h3 className="mb-2 text-sm font-extrabold text-[#7A5300]">
            {t('coin_settings_scheduled_heading')}
          </h3>
          <div className="space-y-2 text-xs">
            {csState.scheduledSettings.map((item) => (
              <div
                key={item.version}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3"
              >
                <span className="font-mono font-bold text-[#1C1F26]">
                  v{item.version} · {item.referral.eligibleStage}
                </span>
                <div className="flex items-center gap-2">
                  <CoinBadge amount={item.referral.referrerRewardCoin} size="sm" />
                  <span>/</span>
                  <CoinBadge amount={item.referral.refereeRewardCoin} size="sm" />
                </div>
                <span className="text-[#5B6170]">{formatDateTimeVi(item.effectiveAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {csState.history.length > 0 && (
        <div className="rounded-3xl border border-[#DAD6CE] bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-sm font-extrabold text-[#1C1F26]">
            {t('common_version_history')}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2DED6] font-bold text-[#5B6170] uppercase">
                  <th className="px-2.5 py-2">{t('common_version')}</th>
                  <th className="px-2.5 py-2">{t('coin_settings_field_stage')}</th>
                  <th className="px-2.5 py-2">{t('referrals_col_rewards')}</th>
                  <th className="px-2.5 py-2">{t('common_audit_reason')}</th>
                  <th className="px-2.5 py-2">{t('common_updated_at')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DED6]">
                {csState.history.map((item) => (
                  <tr key={item.version}>
                    <td className="px-2.5 py-2.5 font-mono font-bold">v{item.version}</td>
                    <td className="px-2.5 py-2.5 font-bold">{item.referral.eligibleStage}</td>
                    <td className="px-2.5 py-2.5 font-bold text-[#0E7C6B]">
                      +{item.referral.referrerRewardCoin} / +{item.referral.refereeRewardCoin}
                    </td>
                    <td className="px-2.5 py-2.5 text-[#5B6170]">{item.changeReason ?? '—'}</td>
                    <td className="px-2.5 py-2.5 text-[#5B6170]">
                      {formatDateTimeVi(item.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminBillingShell>
  );
};
