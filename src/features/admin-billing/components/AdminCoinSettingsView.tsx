'use client';

/**
 * MỤC 11 — Màn hình Cấu hình thưởng xu khi mời bạn (`/admin/coin-settings`):
 * - Cập nhật `PUT /admin/coin-settings` kèm `expectedVersion` lấy từ `latestVersion`.
 * - Chỉ cấu hình chính sách thưởng mời bạn (logic điểm danh lũy tiến 10 ngày/bậc do hệ thống tự xử lý).
 */

import { useEffect, useState } from 'react';
import { ADMIN_INPUT_CLASS, AdminFormField, AdminFormSection } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Badge, Button, Card, CoinBadge, InlineAlert, Select, toast } from '@/components/ui';
import { AdminBillingShell } from '@/features/admin-billing/components/shared/AdminBillingShell';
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
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { AdminCoinSettingsValidation } from '@/validations/AdminBillingValidation';

const REFERRAL_STAGE_OPTIONS = [
  { value: 'REGISTERED', label: 'Ngay sau khi đăng ký tài khoản' },
  { value: 'FIRST_QUALIFIED_ACTION', label: 'Khi hoàn tất hành động hợp lệ đầu tiên' },
  { value: 'BOTH', label: 'Cả khi đăng ký và hoàn tất hành động hợp lệ đầu tiên' },
];

/**
 * Referral reward policy sub-box inside `CoinSettingsFormCard`.
 *
 * @param props - Referral form field values and change callbacks.
 * @returns Referral reward inputs section.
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
}) => (
  <AdminFormSection
    title="Chính sách thưởng giới thiệu bạn bè"
    description="Cấu hình trạng thái bật/tắt, mốc kích hoạt và số xu thưởng cho hai bên."
  >
    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gm-ink sm:col-span-2">
      <input
        type="checkbox"
        checked={props.referralEnabled}
        onChange={(e) => {
          props.onEnabledChange(e.target.checked);
        }}
        className="h-4 w-4 accent-gm-primary"
      />
      <span>Bật chương trình thưởng xu mời bạn</span>
    </label>

    <AdminFormField id="cs-stage" label="Mốc kích hoạt cộng thưởng" className="sm:col-span-2">
      <Select
        id="cs-stage"
        fullWidth
        value={props.eligibleStage}
        options={REFERRAL_STAGE_OPTIONS}
        onChange={(value) => {
          if (value === 'REGISTERED' || value === 'FIRST_QUALIFIED_ACTION' || value === 'BOTH') {
            props.onStageChange(value);
          }
        }}
      />
    </AdminFormField>

    <AdminFormField id="cs-referrer-coin" label="Xu thưởng cho người giới thiệu">
      <input
        id="cs-referrer-coin"
        type="number"
        min={0}
        max={50_000}
        value={props.referrerRewardCoin}
        onChange={(e) => {
          props.onReferrerCoinChange(e.target.value);
        }}
        className={`${ADMIN_INPUT_CLASS} font-semibold text-gm-primary`}
      />
    </AdminFormField>

    <AdminFormField id="cs-referee-coin" label="Xu thưởng cho người được mời">
      <input
        id="cs-referee-coin"
        type="number"
        min={0}
        max={50_000}
        value={props.refereeRewardCoin}
        onChange={(e) => {
          props.onRefereeCoinChange(e.target.value);
        }}
        className={`${ADMIN_INPUT_CLASS} font-semibold text-gm-primary`}
      />
    </AdminFormField>
  </AdminFormSection>
);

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
      setValidationError(parsed.error.issues[0]?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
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
    <Card radius="lg" padding="lg">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gm-outline pb-3">
          <h2 className="text-base font-semibold text-gm-ink">
            Cấu hình thưởng xu mời bạn &amp; điểm danh
          </h2>
          <Badge variant="primary">{`Phiên bản đối chiếu: v${props.latestVersion}`}</Badge>
        </div>

        {alertMessage && (
          <InlineAlert
            variant="error"
            title="Thao tác không thành công"
            message={alertMessage}
            onClose={() => {
              setValidationError(null);
              props.onDismissError?.();
            }}
          />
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

        <AdminFormSection title="Hiệu lực & kiểm toán">
          <AdminFormField id="cs-effective" label="Thời điểm có hiệu lực (tùy chọn)">
            <input
              id="cs-effective"
              type="datetime-local"
              value={effectiveAtLocal}
              onChange={(e) => {
                setEffectiveAtLocal(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="cs-reason" label="Lý do thay đổi (nhật ký kiểm toán)">
            <input
              id="cs-reason"
              type="text"
              value={changeReason}
              onChange={(e) => {
                setChangeReason(e.target.value);
              }}
              placeholder="Ghi chú lý do phục vụ nhật ký kiểm toán..."
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>

        <div className="flex justify-end border-t border-gm-outline pt-3">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            Lưu thay đổi
          </Button>
        </div>
      </form>
    </Card>
  );
};

/**
 * Renders the Admin Referral & Coin Settings screen (`/admin/coin-settings`).
 *
 * @returns Coin settings form and scheduled versions.
 */
export const AdminCoinSettingsView = () => {
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();
  const csState = useAppSelector((state) => state.adminBilling.coinSettings);

  useEffect(() => {
    dispatch(clearAdminModuleErrors());
    void dispatch(fetchAdminCoinSettings());
  }, [dispatch]);

  const handleSaveSettings = async (input: AdminUpdateCoinSettingsInput) => {
    const res = await dispatch(updateAdminCoinSettings(input));
    if (res.meta.requestStatus === 'fulfilled') {
      toast.success('Đã lưu cấu hình thưởng mời bạn');
    }
  };

  return (
    <AdminBillingShell title="Cấu hình thưởng xu mời bạn">
      {csState.error && (
        <InlineAlert
          variant="error"
          title="Thao tác không thành công"
          message={csState.error}
          actionLabel="Tải lại"
          onActionClick={() => {
            void dispatch(fetchAdminCoinSettings());
          }}
          onClose={() => {
            dispatch(clearAdminListErrors());
          }}
        />
      )}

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
          void handleSaveSettings(input);
        }}
      />

      {csState.scheduledSettings.length > 0 && (
        <Card
          variant="muted"
          radius="lg"
          padding="md"
          className="border-gm-border-gold bg-gm-coin-soft/55"
        >
          <h3 className="mb-2 text-sm font-semibold text-gm-coin-ink">
            Các phiên bản cấu hình chờ có hiệu lực
          </h3>
          <div className="space-y-2 text-xs">
            {csState.scheduledSettings.map((item) => (
              <div
                key={item.version}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gm-surface p-3"
              >
                <span className="font-mono font-semibold text-gm-ink">
                  v{item.version} · {labels.formatReferralStage(item.referral.eligibleStage)}
                </span>
                <div className="flex items-center gap-2">
                  <CoinBadge amount={item.referral.referrerRewardCoin} size="sm" />
                  <span className="text-gm-ink-muted">/</span>
                  <CoinBadge amount={item.referral.refereeRewardCoin} size="sm" />
                </div>
                <span className="text-gm-ink-muted">{formatDateTimeVi(item.effectiveAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </AdminBillingShell>
  );
};
