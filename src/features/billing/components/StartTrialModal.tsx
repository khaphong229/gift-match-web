'use client';

/**
 * StartTrialModal — Hộp thoại kích hoạt gói dùng thử miễn phí (`POST /subscriptions/trial`).
 *
 * Hỗ trợ:
 * - Chọn gói trả phí mục tiêu (PLUS / PRO) và xem trước quyền lợi mở khóa
 * - Sinh khóa `Idempotency-Key` chống gửi trùng cho mỗi phiên mở hộp thoại
 * - Thông báo rõ chính sách không tự động trừ tiền (gửi email nhắc trước 3 ngày và chuyển về FREE khi hết hạn)
 */

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { AppIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert, Modal } from '@/components/ui';
import type {
  StartSubscriptionTrialRequestDto,
  SubscriptionPlanDto,
  SubscriptionTrialResponseDto,
} from '@/features/billing/types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { StartTrialFormValues } from '@/validations/BillingValidation';
import { StartTrialValidation } from '@/validations/BillingValidation';

const TRIAL_FORM_ID = 'start-subscription-trial-form';

/**
 * Renders the celebration body inside the modal after a free trial activates successfully.
 *
 * @param props - Trial activation response from server and navigation/close callbacks.
 * @returns Trial activated confirmation content.
 */
const TrialActivatedContent = (props: {
  trialResult: SubscriptionTrialResponseDto;
  onClose: () => void;
  onManageSubscription?: () => void;
}) => (
  <div className="flex flex-col items-center gap-4 py-2 text-center">
    <GigiMascot variant="happy" size={108} />

    <div className="flex flex-wrap items-center justify-center gap-2">
      <Badge variant="success">{props.trialResult.tier}</Badge>
      <Badge variant="primary">{`${props.trialResult.trialDays} ngày dùng thử`}</Badge>
    </div>

    <div>
      <h3 className="text-xl font-semibold tracking-tight text-gm-ink">
        {`Đã kích hoạt dùng thử ${props.trialResult.entitlement.planName}`}
      </h3>
      <p className="mt-1 text-sm font-medium text-gm-ink-muted">
        {`Quyền lợi dùng thử có hiệu lực đến ${formatDateTimeVi(props.trialResult.expiresAt)}.`}
      </p>
    </div>

    <div className="grid w-full grid-cols-1 gap-2.5 rounded-2xl border border-gm-outline bg-gm-canvas p-4 text-left sm:grid-cols-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
          <AppIcon name="users" size={18} />
        </div>
        <div>
          <p className="text-xs font-semibold text-gm-ink-muted">Hồ sơ người nhận</p>
          <p className="text-sm font-semibold text-gm-ink tabular-nums">
            {props.trialResult.entitlement.maxRecipients >= 9999
              ? 'Không giới hạn'
              : props.trialResult.entitlement.maxRecipients}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
          <AppIcon name="wheel" size={18} />
        </div>
        <div>
          <p className="text-xs font-semibold text-gm-ink-muted">Vòng quay mỗi ngày</p>
          <p className="text-sm font-semibold text-gm-ink tabular-nums">
            {`${props.trialResult.entitlement.dailyFreeSpins} lượt/ngày`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
          <AppIcon name="coin" size={18} />
        </div>
        <div>
          <p className="text-xs font-semibold text-gm-ink-muted">Xu thưởng định kỳ</p>
          <CoinBadge amount={props.trialResult.entitlement.bonusCoins} size="sm" showPlus />
        </div>
      </div>
    </div>

    {props.trialResult.tierSyncStatus === 'PENDING_SYNC' && (
      <InlineAlert
        variant="info"
        title="Quyền lợi gói đang được đồng bộ"
        message="Hệ thống đã ghi nhận gói mới và đang cập nhật hạn mức sang tài khoản của bạn trong giây lát."
        className="w-full text-left"
      />
    )}

    <div className="flex w-full flex-wrap items-center justify-end gap-2.5 pt-2">
      {props.onManageSubscription ? (
        <Button variant="secondary" size="md" onClick={props.onManageSubscription}>
          Quản lý gói &amp; lịch sử thanh toán
        </Button>
      ) : (
        <Link
          href="/quan-ly-goi"
          className="inline-flex h-11 items-center justify-center rounded-full border border-gm-outline bg-gm-surface px-5 text-sm font-bold text-gm-ink transition-colors hover:bg-gm-canvas"
        >
          Quản lý gói &amp; lịch sử thanh toán
        </Link>
      )}
      <Button variant="primary" size="md" onClick={props.onClose}>
        Bắt đầu trải nghiệm
      </Button>
    </div>
  </div>
);

/**
 * Renders an inline error alert mapped from `SVC-5` trial activation error codes.
 *
 * @param props - Trial error code, fallback message, upgrade callback, and optional dismiss callback.
 * @returns `InlineAlert` element or `null` when no error is present.
 */
const TrialErrorBanner = (props: {
  trialErrorCode: string | null;
  trialErrorMessage: string | null;
  onUpgradeClick: () => void;
  onDismissError?: () => void;
}) => {
  if (props.trialErrorCode === null && props.trialErrorMessage === null) {
    return null;
  }

  let message = props.trialErrorMessage ?? 'Không thể kích hoạt gói dùng thử lúc này.';
  let showUpgradeCta = false;

  if (props.trialErrorCode === 'TRIAL_POLICY_NOT_ENABLED') {
    message =
      'Chương trình dùng thử hiện tạm ngưng áp dụng cho gói này. Bạn có thể nâng cấp trực tiếp để mở khóa ngay.';
    showUpgradeCta = true;
  } else if (props.trialErrorCode === 'TRIAL_NOT_ELIGIBLE') {
    message =
      'Tài khoản của bạn không còn đủ điều kiện dùng thử miễn phí. Hãy chọn nâng cấp gói trả phí để sử dụng ngay.';
    showUpgradeCta = true;
  } else if (props.trialErrorCode === 'INVALID_SUBSCRIPTION_PLAN') {
    message = 'Gói thành viên đã chọn không hợp lệ hoặc không hỗ trợ dùng thử.';
  }

  return (
    <InlineAlert
      variant="error"
      title="Chưa thể kích hoạt dùng thử"
      message={message}
      actionLabel={showUpgradeCta ? 'Nâng cấp trực tiếp' : undefined}
      onActionClick={showUpgradeCta ? props.onUpgradeClick : undefined}
      onClose={props.onDismissError}
    />
  );
};

/**
 * Renders the trial plan selection form body inside the modal.
 *
 * @param props - Paid plan options, error state, and submit/upgrade callbacks.
 * @returns Accessible trial selection form.
 */
const StartTrialFormBody = (props: {
  paidPlans: SubscriptionPlanDto[];
  initialPlanCode: string;
  idempotencyKey: string;
  isSubmitting: boolean;
  trialErrorCode: string | null;
  trialErrorMessage: string | null;
  onDismissError?: () => void;
  onSubmitTrial: (payload: StartSubscriptionTrialRequestDto) => void;
  onUpgradeInstead: (planCode: string) => void;
}) => {
  const fallbackPlanCode = props.paidPlans[0]?.code ?? 'PRO_MONTHLY';
  const resolvedInitialPlanCode = props.paidPlans.some(
    (plan) => plan.code === props.initialPlanCode,
  )
    ? props.initialPlanCode
    : fallbackPlanCode;

  const form = useForm<StartTrialFormValues>({
    resolver: zodResolver(StartTrialValidation),
    defaultValues: {
      planCode: resolvedInitialPlanCode,
    },
  });

  const selectedPlanCode = useWatch({ control: form.control, name: 'planCode' });
  const selectedPlan =
    props.paidPlans.find((plan) => plan.code === selectedPlanCode) ?? props.paidPlans[0];

  const handleValidSubmit = (values: StartTrialFormValues) => {
    props.onSubmitTrial({
      planCode: values.planCode,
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
        onDismissError={props.onDismissError}
        onUpgradeClick={() => {
          props.onUpgradeInstead(selectedPlanCode);
        }}
      />

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-gm-primary-ink">Chọn gói muốn dùng thử</span>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {props.paidPlans.map((plan) => {
            const isSelected = plan.code === selectedPlanCode;
            return (
              <button
                key={plan.code}
                type="button"
                aria-pressed={isSelected}
                disabled={props.isSubmitting}
                onClick={() => {
                  form.setValue('planCode', plan.code, { shouldValidate: true });
                }}
                className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-all ${
                  isSelected
                    ? 'border-gm-primary bg-gm-primary-soft ring-1 ring-gm-primary'
                    : 'border-gm-outline bg-gm-surface hover:bg-gm-canvas'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <Badge variant={plan.tier === 'PLUS' ? 'primary' : 'neutral'}>{plan.tier}</Badge>
                  {plan.features.bonusCoins > 0 && (
                    <CoinBadge amount={plan.features.bonusCoins} size="sm" showPlus />
                  )}
                </div>
                <span className="text-base font-semibold text-gm-ink">{plan.name}</span>
                <span className="text-xs font-semibold text-gm-ink-muted">
                  {`Sau dùng thử: ${formatCurrencyVnd(plan.price)}/chu kỳ`}
                </span>
              </button>
            );
          })}
        </div>

        {form.formState.errors.planCode?.message && (
          <p className="text-xs font-semibold text-gm-error" role="alert">
            {form.formState.errors.planCode.message}
          </p>
        )}
      </div>

      {selectedPlan && (
        <div className="flex items-center gap-3 rounded-2xl border border-gm-outline bg-gm-canvas p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
            <AppIcon name="crown" size={20} />
          </div>
          <div className="min-w-0 flex-1 text-xs leading-relaxed font-semibold text-gm-ink-muted">
            <p className="text-sm font-semibold text-gm-ink">
              {`Đặc quyền mở khóa cùng ${selectedPlan.name}`}
            </p>
            <p>
              {`Tối đa ${selectedPlan.features.maxRecipients} hồ sơ người nhận · ${selectedPlan.features.dailyFreeSpins} lượt quay miễn phí mỗi ngày.`}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-start gap-2 rounded-2xl bg-gm-canvas p-3 text-xs leading-relaxed font-medium text-gm-ink-muted">
        <AppIcon name="clock" size={15} className="mt-0.5 shrink-0 text-gm-primary-ink" />
        <span>
          Không tự động trừ tiền sau khi kết thúc dùng thử. GiftMatch sẽ gửi email nhắc gia hạn
          trước 3 ngày; nếu chưa gia hạn khi hết hạn, tài khoản sẽ tự động chuyển về gói FREE.
        </span>
      </div>
    </form>
  );
};

/**
 * Renders the free trial activation modal displayed on `/goi-cao-cap`.
 *
 * @param props - Visibility state, paid plans, trial state/result, and action handlers.
 * @returns Accessible modal dialog for starting a free subscription trial.
 */
export const StartTrialModal = (props: {
  isOpen: boolean;
  paidPlans: SubscriptionPlanDto[];
  initialPlanCode: string;
  idempotencyKey: string;
  trialStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  trialErrorCode: string | null;
  trialErrorMessage: string | null;
  trialResult: SubscriptionTrialResponseDto | null;
  onClose: () => void;
  onDismissError?: () => void;
  onSubmitTrial: (payload: StartSubscriptionTrialRequestDto) => void;
  onUpgradeInstead: (planCode: string) => void;
  onManageSubscription?: () => void;
}) => {
  const isSubmitting = props.trialStatus === 'loading';
  const isSuccess = props.trialStatus === 'succeeded' && props.trialResult !== null;

  const modalFooter = isSuccess ? null : (
    <div className="flex flex-wrap items-center justify-end gap-2.5">
      <Button variant="secondary" size="md" disabled={isSubmitting} onClick={props.onClose}>
        Để sau
      </Button>
      <Button
        type="submit"
        form={TRIAL_FORM_ID}
        variant="primary"
        size="md"
        isLoading={isSubmitting}
        loadingText="Đang xử lý..."
      >
        Kích hoạt dùng thử
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="md"
      title="Kích hoạt dùng thử miễn phí"
      subtitle="Trải nghiệm đặc quyền gói cao cấp trước khi quyết định nâng cấp dài hạn."
      footer={modalFooter}
    >
      {isSuccess && props.trialResult ? (
        <TrialActivatedContent
          trialResult={props.trialResult}
          onClose={props.onClose}
          onManageSubscription={props.onManageSubscription}
        />
      ) : (
        <StartTrialFormBody
          key={props.initialPlanCode}
          paidPlans={props.paidPlans}
          initialPlanCode={props.initialPlanCode}
          idempotencyKey={props.idempotencyKey}
          isSubmitting={isSubmitting}
          trialErrorCode={props.trialErrorCode}
          trialErrorMessage={props.trialErrorMessage}
          onDismissError={props.onDismissError}
          onSubmitTrial={props.onSubmitTrial}
          onUpgradeInstead={props.onUpgradeInstead}
        />
      )}
    </Modal>
  );
};
