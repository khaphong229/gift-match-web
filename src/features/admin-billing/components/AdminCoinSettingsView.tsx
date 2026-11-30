'use client';

/**
 * MỤC 11 — Màn hình Cấu hình thưởng xu khi mời bạn (`/admin/coin-settings`):
 * - Cập nhật `PUT /admin/coin-settings` kèm `expectedVersion` lấy từ `latestVersion`.
 * - Chỉ cấu hình chính sách thưởng mời bạn (logic điểm danh lũy tiến 10 ngày/bậc do hệ thống tự xử lý).
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, Toast } from '@/components/ui';
import {
  clearAdminListErrors,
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
    <div className="rounded-2xl border border-[#EF6B5B]/30 bg-[#FDE8E1]/45 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-extrabold text-[#D95D4C]">
          {t('coin_settings_referral_section')}
        </span>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#23272D]">
          <input
            type="checkbox"
            checked={props.referralEnabled}
            onChange={(e) => {
              props.onEnabledChange(e.target.checked);
            }}
            className="h-4 w-4 accent-[#EF6B5B]"
          />
          <span>{t('coin_settings_referral_enabled')}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div>
          <label htmlFor="cs-stage" className="mb-1 block text-xs font-bold text-[#23272D]">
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
            className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-bold text-[#23272D]"
          >
            <option value="REGISTERED">{t('coin_settings_stage_registered')}</option>
            <option value="FIRST_QUALIFIED_ACTION">{t('coin_settings_stage_qualified')}</option>
            <option value="BOTH">{t('coin_settings_stage_both')}</option>
          </select>
        </div>

        <div>
          <label htmlFor="cs-referrer-coin" className="mb-1 block text-xs font-bold text-[#23272D]">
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
            className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-extrabold text-[#EF6B5B]"
          />
        </div>

        <div>
          <label htmlFor="cs-referee-coin" className="mb-1 block text-xs font-bold text-[#23272D]">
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
            className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-sm font-extrabold text-[#EF6B5B]"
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
 * @returns Referral coin settings editor form.
 */
const CoinSettingsFormCard = (props: {
  activeSettings: AdminCoinSettingsVersionItemDto | null;
  latestVersion: number;
  isSubmitting: boolean;
  mutationError: string | null;
  onDismissError?: () => void;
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
      effectiveAt: parsed.data.effectiveAt,
      changeReason: parsed.data.changeReason,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-3xl border border-[#ECE6DA] bg-white p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE6DA] pb-3">
        <h2 className="text-base font-extrabold text-[#23272D]">
          {t('coin_settings_form_heading')}
        </h2>
        <Badge variant="primary">
          {t('common_expected_version_badge', { version: props.latestVersion })}
        </Badge>
      </div>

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

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label htmlFor="cs-effective" className="mb-1 block text-xs font-bold text-[#23272D]">
            {t('coin_settings_field_effective_at')}
          </label>
          <input
            id="cs-effective"
            type="datetime-local"
            value={effectiveAtLocal}
            onChange={(e) => {
              setEffectiveAtLocal(e.target.value);
            }}
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-semibold"
          />
        </div>

        <div>
          <label htmlFor="cs-reason" className="mb-1 block text-xs font-bold text-[#23272D]">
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
            className="h-10 w-full rounded-xl border border-[#ECE6DA] bg-white px-3 text-xs font-medium"
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-[#ECE6DA] pt-3">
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
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const csState = useAppSelector((state) => state.adminBilling.coinSettings);

  useEffect(() => {
    dispatch(clearAdminModuleErrors());
    void dispatch(fetchAdminCoinSettings());
  }, [dispatch]);

  return (
    <AdminBillingShell title={t('coin_settings_page_title')}>
      <Toast
        isOpen={Boolean(csState.error)}
        variant="error"
        title={t('common_error_title')}
        message={csState.error ?? ''}
        actionLabel={t('common_retry')}
        onActionClick={() => {
          void dispatch(fetchAdminCoinSettings());
        }}
        onClose={() => {
          dispatch(clearAdminListErrors());
        }}
      />

      <CoinSettingsFormCard
        key={`coin-settings-v${csState.latestVersion}`}
        activeSettings={csState.activeSettings}
        latestVersion={csState.latestVersion}
        isSubmitting={csState.mutationStatus === 'loading'}
        mutationError={csState.mutationError}
        onDismissError={() => {
          dispatch(clearAdminModuleErrors());
        }}
        onSubmit={(input) => {
          void dispatch(updateAdminCoinSettings(input));
        }}
      />

      {csState.scheduledSettings.length > 0 && (
        <div className="rounded-3xl border border-[#F2B544] bg-[#FDF3D8]/55 p-5">
          <h3 className="mb-2 text-sm font-extrabold text-[#7A5300]">
            {t('coin_settings_scheduled_heading')}
          </h3>
          <div className="space-y-2 text-xs">
            {csState.scheduledSettings.map((item) => (
              <div
                key={item.version}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3"
              >
                <span className="font-mono font-bold text-[#23272D]">
                  v{item.version} · {labels.formatReferralStage(item.referral.eligibleStage)}
                </span>
                <div className="flex items-center gap-2">
                  <CoinBadge amount={item.referral.referrerRewardCoin} size="sm" />
                  <span>/</span>
                  <CoinBadge amount={item.referral.refereeRewardCoin} size="sm" />
                </div>
                <span className="text-[#7D828A]">{formatDateTimeVi(item.effectiveAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {csState.history.length > 0 && (
        <AdminDataCard
          toolbar={
            <h3 className="text-sm font-extrabold text-[#23272D]">{t('common_version_history')}</h3>
          }
        >
          <AdminTableScroll>
            <table className={ADMIN_TABLE_CLASS}>
              <thead>
                <tr className={ADMIN_TABLE_HEAD_ROW_CLASS}>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_version')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('coin_settings_field_stage')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('referrals_col_rewards')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_audit_reason')}</th>
                  <th className={ADMIN_TABLE_TH_CLASS}>{t('common_updated_at')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE6DA]">
                {csState.history.map((item) => (
                  <tr key={item.version} className="hover:bg-[#FCF9F2]/60">
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} font-mono text-xs font-bold whitespace-nowrap`}
                    >
                      v{item.version}
                    </td>
                    <td className={`${ADMIN_TABLE_TD_CLASS} text-xs font-bold whitespace-nowrap`}>
                      {labels.formatReferralStage(item.referral.eligibleStage)}
                    </td>
                    <td
                      className={`${ADMIN_TABLE_TD_CLASS} text-xs font-bold whitespace-nowrap text-[#EF6B5B]`}
                    >
                      +{item.referral.referrerRewardCoin} / +{item.referral.refereeRewardCoin}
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
        </AdminDataCard>
      )}
    </AdminBillingShell>
  );
};
