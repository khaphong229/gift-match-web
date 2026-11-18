'use client';

/**
 * StartTrialModal — Hộp thoại kích hoạt gói dùng thử miễn phí (`POST /subscriptions/trial`).
 *
 * Hỗ trợ:
 * - Chọn gói trả phí mục tiêu (PLUS / PRO) và xem trước quyền lợi mở khóa
 * - Cấu hình gia hạn tự động sau dùng thử kèm kiểm tra `trialAutoRenewConsent` + `mandateId`
 * - Sinh khóa `Idempotency-Key` chống gửi trùng cho mỗi phiên mở hộp thoại
 * - Ánh xạ chi tiết 4 mã lỗi nghiệp vụ của SVC-5 sang thông báo thân thiện
 */

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import type { UseFormRegister } from 'react-hook-form';
import { AppIcon, FeatureIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert, Modal } from '@/components/ui';
import type {
  StartSubscriptionTrialRequestDto,
  SubscriptionMandateSummaryDto,
  SubscriptionPlanDto,
  SubscriptionTrialResponseDto,
} from '@/features/billing/types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { StartTrialValidation } from '@/validations/BillingValidation';
import type { StartTrialFormValues } from '@/validations/BillingValidation';

const TRIAL_FORM_ID = 'start-subscription-trial-form';

/**
 * Hiển thị màn chúc mừng ngay trong Modal sau khi kích hoạt dùng thử thành công.
 *
 * @param props - Kết quả kích hoạt dùng thử từ server và thao tác đóng hộp thoại.
 * @returns Khối giao diện xác nhận dùng thử đã mở khóa.
 */
const TrialActivatedContent = (props: {
  trialResult: SubscriptionTrialResponseDto;
  onClose: () => void;
}) => {
  const t = useTranslations('Billing');

  return (
    <div className="flex flex-col items-center gap-4 py-2 text-center">
      <GigiMascot variant="happy" size={108} />

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Badge variant="success">{props.trialResult.tier}</Badge>
        <Badge variant="primary">
          {t('trial_success_days_badge', { days: props.trialResult.trialDays })}
        </Badge>
      </div>

      <div>
        <h3 className="text-xl font-extrabold tracking-tight text-[#1C1F26]">
          {t('trial_success_heading', { planName: props.trialResult.entitlement.planName })}
        </h3>
        <p className="mt-1 text-sm font-medium text-[#5B6170]">
          {t('trial_success_expires', {
            date: formatDateTimeVi(props.trialResult.expiresAt),
          })}
        </p>
      </div>

      <div className="grid w-full grid-cols-1 gap-2.5 rounded-2xl border border-[#DAD6CE] bg-[#F7F5F0] p-4 text-left sm:grid-cols-3">
        <div className="flex items-center gap-2.5">
          <FeatureIcon name="people" size={34} className="shrink-0" />
          <div>
            <p className="text-[11px] font-bold text-[#5B6170] uppercase">
              {t('entitlement_recipients_label')}
            </p>
            <p className="text-sm font-extrabold text-[#1C1F26]">
              {props.trialResult.entitlement.maxRecipients >= 9999
                ? t('compare_unlimited')
                : props.trialResult.entitlement.maxRecipients}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <FeatureIcon name="lucky-spin" size={34} className="shrink-0" />
          <div>
            <p className="text-[11px] font-bold text-[#5B6170] uppercase">
              {t('entitlement_spins_label')}
            </p>
            <p className="text-sm font-extrabold text-[#1C1F26]">
              {t('entitlement_spins_value', {
                count: props.trialResult.entitlement.dailyFreeSpins,
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <FeatureIcon name="coin" size={34} className="shrink-0" />
          <div>
            <p className="text-[11px] font-bold text-[#5B6170] uppercase">
              {t('entitlement_coins_label')}
            </p>
            <CoinBadge amount={props.trialResult.entitlement.bonusCoins} size="sm" showPlus />
          </div>
        </div>
      </div>

      {props.trialResult.tierSyncStatus === 'PENDING_SYNC' && (
        <InlineAlert
          variant="info"
          title={t('sync_pending_title')}
          message={t('sync_pending_desc')}
          className="w-full text-left"
        />
      )}

      <div className="flex w-full flex-wrap items-center justify-end gap-2.5 pt-2">
        <Link
          href="/quan-ly-goi"
          className="inline-flex h-11 items-center justify-center rounded-full border border-[#DAD6CE] bg-white px-5 text-sm font-bold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
        >
          {t('manage_subscription_link')}
        </Link>
        <Button variant="primary" size="md" onClick={props.onClose}>
          {t('trial_success_done_btn')}
        </Button>
      </div>
    </div>
  );
};

/**
 * Hiển thị cảnh báo lỗi kích hoạt dùng thử dựa trên `errorCode` chuẩn của SVC-5.
 *
 * @param props - Mã lỗi, thông điệp lỗi dự phòng và callback nâng cấp trực tiếp.
 * @returns Phần tử `InlineAlert` hoặc `null` khi không có lỗi.
 */
const TrialErrorBanner = (props: {
  trialErrorCode: string | null;
  trialErrorMessage: string | null;
  onUpgradeClick: () => void;
}) => {
  const t = useTranslations('Billing');

  if (props.trialErrorCode === null && props.trialErrorMessage === null) {
    return null;
  }

  let message = props.trialErrorMessage ?? t('trial_err_generic');
  let showUpgradeCta = false;

  if (props.trialErrorCode === 'TRIAL_POLICY_NOT_ENABLED') {
    message = t('trial_err_policy_disabled');
    showUpgradeCta = true;
  } else if (props.trialErrorCode === 'TRIAL_NOT_ELIGIBLE') {
    message = t('trial_err_not_eligible');
    showUpgradeCta = true;
  } else if (props.trialErrorCode === 'TRIAL_AUTO_RENEW_REQUIRES_CONSENT_AND_MANDATE') {
    message = t('trial_err_consent_mandate_required');
  } else if (props.trialErrorCode === 'INVALID_SUBSCRIPTION_PLAN') {
    message = t('trial_err_invalid_plan');
  }

  return (
    <InlineAlert
      variant="error"
      title={t('trial_err_title')}
      message={message}
      actionLabel={showUpgradeCta ? t('trial_err_upgrade_action') : undefined}
      onActionClick={showUpgradeCta ? props.onUpgradeClick : undefined}
    />
  );
};

/**
 * Hiển thị khối nhập `mandateId` và cam kết `trialAutoRenewConsent` khi bật gia hạn tự động.
 *
 * @param props - Ủy nhiệm chi hiện có, hàm đăng ký trường form và lỗi xác thực.
 * @returns Khu vực nhập ủy nhiệm chi và xác nhận điều khoản.
 */
const AutoRenewMandateFields = (props: {
  mandate: SubscriptionMandateSummaryDto | null;
  isSubmitting: boolean;
  register: UseFormRegister<StartTrialFormValues>;
  mandateError: string | undefined;
  consentError: string | undefined;
}) => {
  const t = useTranslations('Billing');

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#DAD6CE] bg-[#FBF0D9]/55 p-4">
      {props.mandate && (
        <div className="flex items-center gap-2 text-xs font-semibold text-[#7A5300]">
          <AppIcon name="info" size={15} className="shrink-0" />
          <span>
            {t('trial_existing_mandate_hint', {
              provider: props.mandate.provider,
              masked: props.mandate.mandateIdMasked,
              status: props.mandate.status,
            })}
          </span>
        </div>
      )}

      <div>
        <label htmlFor="trial-mandate-id" className="mb-1 block text-xs font-bold text-[#1C1F26]">
          {t('trial_mandate_label')} <span className="text-[#C2321F]">*</span>
        </label>
        <input
          id="trial-mandate-id"
          type="text"
          placeholder={t('trial_mandate_placeholder')}
          disabled={props.isSubmitting}
          {...props.register('mandateId')}
          className="h-11 w-full rounded-xl border border-[#C9C5BD] bg-white px-3.5 text-sm font-medium text-[#1C1F26] placeholder-[#A9AEB8] outline-none focus:border-[#0E7C6B]"
        />
        {props.mandateError && (
          <p className="mt-1 text-xs font-semibold text-[#C2321F]" role="alert">
            {props.mandateError}
          </p>
        )}
      </div>

      <label htmlFor="trial-autorenew-consent" className="flex cursor-pointer items-start gap-2.5">
        <input
          id="trial-autorenew-consent"
          type="checkbox"
          disabled={props.isSubmitting}
          {...props.register('trialAutoRenewConsent')}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#0E7C6B]"
        />
        <span className="text-xs leading-relaxed font-semibold text-[#1C1F26]">
          {t('trial_consent_checkbox')}
        </span>
      </label>
      {props.consentError && (
        <p className="text-xs font-semibold text-[#C2321F]" role="alert">
          {props.consentError}
        </p>
      )}
    </div>
  );
};

/**
 * Nội dung biểu mẫu đăng ký dùng thử gói trả phí bên trong hộp thoại.
 *
 * @param props - Danh sách gói trả phí, trạng thái lỗi và các hàm xử lý gửi form.
 * @returns Biểu mẫu chọn gói dùng thử và cấu hình gia hạn.
 */
const StartTrialFormBody = (props: {
  paidPlans: SubscriptionPlanDto[];
  initialPlanCode: string;
  idempotencyKey: string;
  mandate: SubscriptionMandateSummaryDto | null;
  isSubmitting: boolean;
  trialErrorCode: string | null;
  trialErrorMessage: string | null;
  onSubmitTrial: (payload: StartSubscriptionTrialRequestDto) => void;
  onUpgradeInstead: (planCode: string) => void;
}) => {
  const t = useTranslations('Billing');

  const fallbackPlanCode = props.paidPlans[0]?.code ?? 'PLUS_MONTHLY';
  const resolvedInitialPlanCode = props.paidPlans.some(
    (plan) => plan.code === props.initialPlanCode,
  )
    ? props.initialPlanCode
    : fallbackPlanCode;

  const form = useForm<StartTrialFormValues>({
    resolver: zodResolver(StartTrialValidation),
    defaultValues: {
      planCode: resolvedInitialPlanCode,
      autoRenewAfterTrial: false,
      trialAutoRenewConsent: false,
      mandateId: '',
    },
  });

  const selectedPlanCode = useWatch({ control: form.control, name: 'planCode' });
  const autoRenewAfterTrial = useWatch({ control: form.control, name: 'autoRenewAfterTrial' });
  const selectedPlan =
    props.paidPlans.find((plan) => plan.code === selectedPlanCode) ?? props.paidPlans[0];

  const handleValidSubmit = (values: StartTrialFormValues) => {
    const cleanMandate = values.mandateId?.trim();

    if (values.autoRenewAfterTrial) {
      props.onSubmitTrial({
        planCode: values.planCode,
        autoRenewAfterTrial: true,
        trialAutoRenewConsent: values.trialAutoRenewConsent,
        mandateId: cleanMandate && cleanMandate.length > 0 ? cleanMandate : undefined,
        idempotencyKey: props.idempotencyKey,
      });
      return;
    }

    props.onSubmitTrial({
      planCode: values.planCode,
      autoRenewAfterTrial: false,
      idempotencyKey: props.idempotencyKey,
    });
  };

  return (
    <form
      id={TRIAL_FORM_ID}
      onSubmit={form.handleSubmit(handleValidSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <TrialErrorBanner
        trialErrorCode={props.trialErrorCode}
        trialErrorMessage={props.trialErrorMessage}
        onUpgradeClick={() => {
          props.onUpgradeInstead(selectedPlanCode);
        }}
      />

      {/* Chọn gói trả phí áp dụng dùng thử */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-bold tracking-[0.08em] text-[#0B6B5D] uppercase">
          {t('trial_select_plan_label')}
        </span>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {props.paidPlans.map((plan) => {
            const isSelected = plan.code === selectedPlanCode;
            return (
              <button
                key={plan.code}
                type="button"
                disabled={props.isSubmitting}
                onClick={() => {
                  form.setValue('planCode', plan.code, { shouldValidate: true });
                }}
                className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-all ${
                  isSelected
                    ? 'border-[#0E7C6B] bg-[#E2F1EE] ring-1 ring-[#0E7C6B]'
                    : 'border-[#DAD6CE] bg-white hover:bg-[#F7F5F0]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <Badge variant={plan.tier === 'PRO' ? 'warning' : 'discount'}>{plan.tier}</Badge>
                  {plan.features.bonusCoins > 0 && (
                    <CoinBadge amount={plan.features.bonusCoins} size="sm" showPlus />
                  )}
                </div>
                <span className="text-base font-bold text-[#1C1F26]">{plan.name}</span>
                <span className="text-xs font-semibold text-[#5B6170]">
                  {t('trial_after_price_note', { price: formatCurrencyVnd(plan.price) })}
                </span>
              </button>
            );
          })}
        </div>

        {form.formState.errors.planCode?.message && (
          <p className="text-xs font-semibold text-[#C2321F]" role="alert">
            {form.formState.errors.planCode.message}
          </p>
        )}
      </div>

      {/* Tóm tắt quyền lợi gói đang chọn */}
      {selectedPlan && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#DAD6CE] bg-[#F7F5F0] p-3.5">
          <FeatureIcon name="gift-card" size={42} className="shrink-0" />
          <div className="min-w-0 flex-1 text-xs leading-relaxed font-semibold text-[#5B6170]">
            <p className="text-sm font-bold text-[#1C1F26]">
              {t('trial_preview_heading', { planName: selectedPlan.name })}
            </p>
            <p>
              {t('trial_preview_summary', {
                recipients: selectedPlan.features.maxRecipients,
                spins: selectedPlan.features.dailyFreeSpins,
              })}
            </p>
          </div>
        </div>
      )}

      {/* Công tắc tự động gia hạn sau dùng thử */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2DED6] bg-white p-3.5">
        <div className="flex-1">
          <p className="text-sm font-bold text-[#1C1F26]">{t('trial_autorenew_label')}</p>
          <p className="mt-0.5 text-xs leading-relaxed font-medium text-[#5B6170]">
            {t('trial_autorenew_desc')}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          disabled={props.isSubmitting}
          aria-checked={autoRenewAfterTrial}
          aria-label={t('trial_autorenew_label')}
          onClick={() => {
            const nextValue = !autoRenewAfterTrial;
            form.setValue('autoRenewAfterTrial', nextValue, { shouldValidate: true });
            if (!nextValue) {
              form.clearErrors(['trialAutoRenewConsent', 'mandateId']);
            }
          }}
          className={`relative inline-flex h-6.5 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
            autoRenewAfterTrial ? 'bg-[#0E7C6B]' : 'bg-[#C9C5BD]'
          }`}
        >
          <span
            className={`mt-[3px] inline-block h-5 w-5 rounded-full bg-white transition-transform ${
              autoRenewAfterTrial ? 'translate-x-[21px]' : 'translate-x-[3px]'
            }`}
          />
        </button>
      </div>

      {/* Khu vực bắt buộc khi bật autoRenewAfterTrial: Mandate ACTIVE + Consent */}
      {autoRenewAfterTrial && (
        <AutoRenewMandateFields
          mandate={props.mandate}
          isSubmitting={props.isSubmitting}
          register={form.register}
          mandateError={form.formState.errors.mandateId?.message}
          consentError={form.formState.errors.trialAutoRenewConsent?.message}
        />
      )}

      <div className="flex items-start gap-2 rounded-2xl bg-[#F7F5F0] p-3 text-xs leading-relaxed font-medium text-[#5B6170]">
        <AppIcon name="clock" size={15} className="mt-0.5 shrink-0 text-[#0E7C6B]" />
        <span>{t('trial_policy_note')}</span>
      </div>
    </form>
  );
};

/**
 * Hộp thoại kích hoạt dùng thử miễn phí hiển thị ngay trên trang `/goi-cao-cap`.
 *
 * @param props - Trạng thái hiển thị, danh sách gói trả phí, kết quả dùng thử và các callback.
 * @returns Hộp thoại Modal dùng thử gói cao cấp.
 */
export const StartTrialModal = (props: {
  isOpen: boolean;
  paidPlans: SubscriptionPlanDto[];
  initialPlanCode: string;
  idempotencyKey: string;
  mandate: SubscriptionMandateSummaryDto | null;
  trialStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  trialErrorCode: string | null;
  trialErrorMessage: string | null;
  trialResult: SubscriptionTrialResponseDto | null;
  onClose: () => void;
  onSubmitTrial: (payload: StartSubscriptionTrialRequestDto) => void;
  onUpgradeInstead: (planCode: string) => void;
}) => {
  const t = useTranslations('Billing');
  const isSubmitting = props.trialStatus === 'loading';
  const isSuccess = props.trialStatus === 'succeeded' && props.trialResult !== null;

  const modalFooter = isSuccess ? null : (
    <div className="flex flex-wrap items-center justify-end gap-2.5">
      <Button variant="secondary" size="md" disabled={isSubmitting} onClick={props.onClose}>
        {t('modal_cancel_btn')}
      </Button>
      <Button
        type="submit"
        variant="primary"
        size="md"
        isLoading={isSubmitting}
        loadingText={t('btn_processing')}
        onClick={() => {
          const formElement = document.querySelector<HTMLFormElement>(`#${TRIAL_FORM_ID}`);
          formElement?.requestSubmit();
        }}
      >
        {t('trial_submit_btn')}
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="md"
      title={t('trial_modal_title')}
      subtitle={t('trial_modal_subtitle')}
      footer={modalFooter}
    >
      {isSuccess && props.trialResult ? (
        <TrialActivatedContent trialResult={props.trialResult} onClose={props.onClose} />
      ) : (
        <StartTrialFormBody
          key={props.initialPlanCode}
          paidPlans={props.paidPlans}
          initialPlanCode={props.initialPlanCode}
          idempotencyKey={props.idempotencyKey}
          mandate={props.mandate}
          isSubmitting={isSubmitting}
          trialErrorCode={props.trialErrorCode}
          trialErrorMessage={props.trialErrorMessage}
          onSubmitTrial={props.onSubmitTrial}
          onUpgradeInstead={props.onUpgradeInstead}
        />
      )}
    </Modal>
  );
};
