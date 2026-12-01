'use client';

/**
 * UpgradeVoucherModal — Hộp thoại nhập mã giảm giá trước khi khởi tạo đơn thanh toán QR payOS.
 *
 * Hỗ trợ:
 * - Nhập và kiểm tra trước mã giảm giá (`POST /subscriptions/checkout/voucher-preview`)
 * - Nút "Bỏ qua" để tiếp tục ngay sang trang QR thanh toán không dùng mã
 * - Nút "Tiếp tục" để tự động xác thực mã vừa nhập (nếu chưa bấm Áp dụng) rồi khởi tạo đơn QR
 */

import { useTranslations } from 'next-intl';
import type * as React from 'react';
import { useState } from 'react';
import { CheckIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal } from '@/components/ui';
import type {
  PreviewCheckoutVoucherResponseDto,
  SubscriptionPlanDto,
} from '@/features/billing/types';
import {
  calculateSubscriptionVatPricing,
  DEFAULT_SUBSCRIPTION_VAT_RATE,
} from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { BillingCheckoutValidation } from '@/validations/BillingValidation';

const VOUCHER_MODAL_FORM_ID = 'upgrade-voucher-modal-form';

/**
 * Resolves the localized billing cycle label for a subscription plan.
 *
 * @param billingCycleDays - Number of days per cycle.
 * @param labels - Localized cycle label strings.
 * @returns Human-readable billing cycle label.
 */
const resolvePlanCycleLabel = (
  billingCycleDays: number,
  labels: { yearly: string; monthly: string; customDays: string },
): string => {
  if (billingCycleDays >= 365) {
    return labels.yearly;
  }
  if (billingCycleDays === 30) {
    return labels.monthly;
  }
  return labels.customDays;
};

/**
 * Validates promo code format against the shared checkout coupon schema.
 *
 * @param rawCode - Trimmed uppercase voucher code string.
 * @returns Validation error message when invalid, otherwise `null`.
 */
const validateVoucherCodeFormat = (rawCode: string): string | null => {
  const parsed = BillingCheckoutValidation.shape.couponCode.safeParse(rawCode);
  if (parsed.success) {
    return null;
  }
  return parsed.error.issues[0]?.message ?? null;
};

/**
 * Renders the checkout error alert inside the voucher modal when order creation fails.
 *
 * @param props - Checkout error code, message, and navigation/dismiss callbacks.
 * @returns Error alert element or `null` when no checkout error exists.
 */
const ModalCheckoutErrorAlert = (props: {
  errorCode: string | null;
  errorMessage: string | null;
  onDismiss: () => void;
  onGoManageSubscription: () => void;
}) => {
  const t = useTranslations('Billing');

  if (!props.errorCode && !props.errorMessage) {
    return null;
  }

  let message = props.errorMessage ?? t('checkout_err_generic');
  let actionLabel: string | undefined;
  let actionHandler: (() => void) | undefined;

  if (props.errorCode === 'PLAN_ALREADY_ACTIVE') {
    message = t('err_plan_already_active');
    actionLabel = t('err_plan_already_active_cta');
    actionHandler = props.onGoManageSubscription;
  } else if (props.errorCode === 'IDEMPOTENCY_KEY_REUSED') {
    message = t('err_idempotency_reused');
  }

  return (
    <InlineAlert
      variant="error"
      title={t('error_banner_title')}
      message={message}
      actionLabel={actionLabel}
      onActionClick={actionHandler}
      onClose={props.onDismiss}
    />
  );
};

/**
 * Renders the applied voucher confirmation card with VAT and post-discount total preview.
 *
 * @param props - Applied voucher preview, selected plan VAT fallback, loading state, and remove callback.
 * @returns Confirmation banner showing saved amount and updated final total.
 */
const AppliedVoucherPreviewCard = (props: {
  plan: SubscriptionPlanDto;
  preview: PreviewCheckoutVoucherResponseDto;
  isFreeAfterDiscount: boolean;
  isSubmitting: boolean;
  onRemove: () => void;
}) => {
  const t = useTranslations('Billing');
  const { voucher } = props.preview;
  const vatPricing = calculateSubscriptionVatPricing({
    originalAmount: props.preview.originalAmount,
    discountAmount: props.preview.discountAmount,
    vatRate: props.preview.vatRate ?? props.plan.vatRate ?? DEFAULT_SUBSCRIPTION_VAT_RATE,
  });
  const displayedVatAmount = props.preview.vatAmount ?? vatPricing.vatAmount;
  const displayedFinalAmount =
    props.preview.vatAmount === undefined ? vatPricing.finalAmount : props.preview.finalAmount;

  return (
    <div className="mt-3 flex flex-col gap-2.5 rounded-2xl border border-[#EF6B5B]/30 bg-[#FDE8E1]/50 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-[#EF6B5B]">
            {t('coupon_applied_note', {
              code: voucher.code,
              amount: formatCurrencyVnd(voucher.discountAmount),
            })}
          </p>
          <p className="truncate text-[11px] font-medium text-[#7D828A]">{voucher.title}</p>
        </div>
        <button
          type="button"
          disabled={props.isSubmitting}
          onClick={props.onRemove}
          className="shrink-0 cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-bold text-[#C83E3B] hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t('coupon_remove')}
        </button>
      </div>

      {props.isFreeAfterDiscount ? (
        <div className="flex items-start gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs text-[#23272D]">
          <CheckIcon size={15} className="mt-0.5 shrink-0 text-[#EF6B5B]" />
          <div className="min-w-0">
            <p className="font-bold">{t('coupon_free_checkout_title')}</p>
            <p className="mt-0.5 text-[11px] font-medium text-[#7D828A]">
              {t('coupon_free_checkout_desc', { code: voucher.code })}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 border-t border-[#EF6B5B]/15 pt-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#7D828A]">
              {t('order_vat_label', { percent: vatPricing.vatPercent })}
            </span>
            <span className="font-bold text-[#23272D]">
              {formatCurrencyVnd(displayedVatAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#7D828A]">{t('order_total_label')}</span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-semibold text-[#7D828A] line-through">
                {formatCurrencyVnd(vatPricing.originalTotalWithVat)}
              </span>
              <span className="text-sm font-extrabold text-[#EF6B5B]">
                {formatCurrencyVnd(displayedFinalAmount)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Renders the inner voucher form body mounted per selected plan to reset state cleanly.
 *
 * @param props - Selected plan, voucher preview state, loading flags, and action handlers.
 * @returns Voucher entry form and live discount preview.
 */
const UpgradeVoucherModalBody = (props: {
  plan: SubscriptionPlanDto;
  isSubmitting: boolean;
  isVoucherLoading: boolean;
  voucherPreview: PreviewCheckoutVoucherResponseDto | null;
  voucherErrorMessage: string | null;
  checkoutErrorCode: string | null;
  checkoutErrorMessage: string | null;
  onPreviewVoucher: (couponCode: string) => Promise<boolean>;
  onClearVoucher: () => void;
  onDismissCheckoutError: () => void;
  onContinue: (couponCode: string) => void;
  onGoManageSubscription: () => void;
  onCouponInputChange: (nextValue: string) => void;
  couponInput: string;
  localFormatError: string | null;
  onLocalFormatErrorChange: (nextError: string | null) => void;
}) => {
  const t = useTranslations('Billing');

  const trimmedCode = props.couponInput.trim().toUpperCase();
  const activePreview =
    props.voucherPreview?.planCode === props.plan.code ? props.voucherPreview : null;
  const appliedVoucher =
    activePreview && activePreview.voucher.code.toUpperCase() === trimmedCode
      ? activePreview.voucher
      : null;
  const isFreeAfterDiscount = Boolean(
    appliedVoucher && activePreview?.isFreeAfterDiscount && activePreview.finalAmount === 0,
  );
  const displayError = props.localFormatError ?? props.voucherErrorMessage;
  const cycleLabel = resolvePlanCycleLabel(props.plan.billingCycleDays, {
    yearly: t('compare_cycle_365_days'),
    monthly: t('compare_cycle_30_days'),
    customDays: t('compare_cycle_days', { days: props.plan.billingCycleDays }),
  });

  const handleApplyVoucher = async () => {
    if (trimmedCode.length === 0) {
      props.onClearVoucher();
      props.onLocalFormatErrorChange(t('coupon_empty_error'));
      return;
    }

    const formatError = validateVoucherCodeFormat(trimmedCode);
    if (formatError) {
      props.onClearVoucher();
      props.onLocalFormatErrorChange(formatError);
      return;
    }

    props.onLocalFormatErrorChange(null);
    props.onCouponInputChange(trimmedCode);
    await props.onPreviewVoucher(trimmedCode);
  };

  const handleSubmitForm = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (props.isSubmitting || props.isVoucherLoading || trimmedCode.length === 0) {
      return;
    }

    const formatError = validateVoucherCodeFormat(trimmedCode);
    if (formatError) {
      props.onClearVoucher();
      props.onLocalFormatErrorChange(formatError);
      return;
    }

    props.onLocalFormatErrorChange(null);
    props.onCouponInputChange(trimmedCode);

    if (appliedVoucher) {
      props.onContinue(appliedVoucher.code);
      return;
    }

    const isValid = await props.onPreviewVoucher(trimmedCode);
    if (isValid) {
      props.onContinue(trimmedCode);
    }
  };

  return (
    <form
      id={VOUCHER_MODAL_FORM_ID}
      onSubmit={(event) => {
        void handleSubmitForm(event);
      }}
      noValidate
      className="flex flex-col gap-4"
    >
      <ModalCheckoutErrorAlert
        errorCode={props.checkoutErrorCode}
        errorMessage={props.checkoutErrorMessage}
        onDismiss={props.onDismissCheckoutError}
        onGoManageSubscription={props.onGoManageSubscription}
      />

      {/* Tóm tắt gói đang nâng cấp */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#F3EFE6] bg-[#FCF9F2] p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <FeatureIcon name="gift-card" size={48} className="shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-base font-extrabold text-[#23272D]">{props.plan.name}</p>
              <Badge variant={props.plan.tier === 'PRO' ? 'warning' : 'discount'}>
                {props.plan.tier}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm font-medium text-[#7D828A]">{cycleLabel}</p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <span className="block text-lg font-extrabold text-[#23272D]">
            {formatCurrencyVnd(props.plan.price)}
          </span>
          <span className="block text-xs font-medium text-[#7D828A]">
            {t('plan_price_excl_vat', {
              percent: Math.round((props.plan.vatRate ?? DEFAULT_SUBSCRIPTION_VAT_RATE) * 100),
            })}
          </span>
        </div>
      </div>

      {/* Ô nhập mã giảm giá */}
      <div>
        <label
          htmlFor="billing-upgrade-voucher-code"
          className="mb-2 block text-sm font-bold text-[#23272D]"
        >
          {t('coupon_label')}
        </label>
        <div className="flex h-12 items-center gap-2 rounded-xl border border-[#ECE6DA] bg-white px-3.5 focus-within:border-[#EF6B5B]">
          <input
            id="billing-upgrade-voucher-code"
            type="text"
            value={props.couponInput}
            placeholder={t('coupon_placeholder')}
            disabled={props.isSubmitting || props.isVoucherLoading}
            onChange={(event) => {
              props.onCouponInputChange(event.target.value);
              if (props.localFormatError) {
                props.onLocalFormatErrorChange(null);
              }
              if (props.voucherErrorMessage) {
                props.onClearVoucher();
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-[#23272D] placeholder-[#7D828A] outline-none"
          />
          <button
            type="button"
            disabled={props.isSubmitting || props.isVoucherLoading || trimmedCode.length === 0}
            onClick={() => {
              void handleApplyVoucher();
            }}
            className="shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-bold text-[#EF6B5B] hover:bg-[#FDE8E1] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {props.isVoucherLoading ? t('coupon_applying') : t('coupon_apply')}
          </button>
        </div>

        {displayError && (
          <p className="mt-1.5 text-xs font-semibold text-[#C83E3B]" role="alert">
            {displayError}
          </p>
        )}

        {appliedVoucher && !displayError && activePreview && (
          <AppliedVoucherPreviewCard
            plan={props.plan}
            preview={activePreview}
            isFreeAfterDiscount={isFreeAfterDiscount}
            isSubmitting={props.isSubmitting}
            onRemove={() => {
              props.onCouponInputChange('');
              props.onLocalFormatErrorChange(null);
              props.onClearVoucher();
            }}
          />
        )}
      </div>
    </form>
  );
};

/**
 * Isolates per-session voucher input state so switching plans resets cleanly without effects.
 *
 * @param props - Active plan and modal callbacks.
 * @returns Open `Modal` instance with Skip and Continue footer controls.
 */
const UpgradeVoucherModalSession = (props: {
  plan: SubscriptionPlanDto;
  initialCode: string;
  isSubmitting: boolean;
  submittingAction: 'skip' | 'continue' | null;
  isVoucherLoading: boolean;
  voucherPreview: PreviewCheckoutVoucherResponseDto | null;
  voucherErrorMessage: string | null;
  checkoutErrorCode: string | null;
  checkoutErrorMessage: string | null;
  onClose: () => void;
  onPreviewVoucher: (couponCode: string) => Promise<boolean>;
  onClearVoucher: () => void;
  onDismissCheckoutError: () => void;
  onSkip: () => void;
  onContinue: (couponCode: string) => void;
  onGoManageSubscription: () => void;
}) => {
  const t = useTranslations('Billing');
  const [couponInput, setCouponInput] = useState(props.initialCode);
  const [localFormatError, setLocalFormatError] = useState<string | null>(null);

  const trimmedCode = couponInput.trim().toUpperCase();
  const activePreview =
    props.voucherPreview?.planCode === props.plan.code ? props.voucherPreview : null;
  const isFreeAfterDiscount = Boolean(
    activePreview &&
    activePreview.voucher.code.toUpperCase() === trimmedCode &&
    activePreview.isFreeAfterDiscount &&
    activePreview.finalAmount === 0,
  );
  const continueLabel = isFreeAfterDiscount
    ? t('btn_activate_free_voucher')
    : t('voucher_modal_continue_btn');

  const modalFooter = (
    <div className="flex flex-wrap items-center justify-end gap-2.5">
      <Button
        variant="secondary"
        size="md"
        disabled={props.isSubmitting || props.isVoucherLoading}
        isLoading={props.isSubmitting && props.submittingAction === 'skip'}
        loadingText={t('btn_processing')}
        onClick={() => {
          setLocalFormatError(null);
          props.onClearVoucher();
          props.onSkip();
        }}
      >
        {t('voucher_modal_skip_btn')}
      </Button>
      <Button
        type="submit"
        variant="primary"
        size="md"
        disabled={props.isSubmitting || props.isVoucherLoading || trimmedCode.length === 0}
        isLoading={props.isSubmitting && props.submittingAction === 'continue'}
        loadingText={t('btn_processing')}
        onClick={() => {
          const formElement = document.querySelector<HTMLFormElement>(`#${VOUCHER_MODAL_FORM_ID}`);
          formElement?.requestSubmit();
        }}
      >
        {continueLabel}
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen
      onClose={props.onClose}
      size="md"
      title={t('voucher_modal_title')}
      footer={modalFooter}
    >
      <UpgradeVoucherModalBody
        plan={props.plan}
        isSubmitting={props.isSubmitting}
        isVoucherLoading={props.isVoucherLoading}
        voucherPreview={props.voucherPreview}
        voucherErrorMessage={props.voucherErrorMessage}
        checkoutErrorCode={props.checkoutErrorCode}
        checkoutErrorMessage={props.checkoutErrorMessage}
        onPreviewVoucher={props.onPreviewVoucher}
        onClearVoucher={props.onClearVoucher}
        onDismissCheckoutError={props.onDismissCheckoutError}
        onContinue={props.onContinue}
        onGoManageSubscription={props.onGoManageSubscription}
        couponInput={couponInput}
        onCouponInputChange={setCouponInput}
        localFormatError={localFormatError}
        onLocalFormatErrorChange={setLocalFormatError}
      />
    </Modal>
  );
};

/**
 * Renders the promo-code entry modal triggered before generating a payOS QR checkout order.
 *
 * @param props - Visibility state, target plan, voucher preview state, and skip/continue callbacks.
 * @returns Accessible modal dialog for optional voucher code entry.
 */
export const UpgradeVoucherModal = (props: {
  isOpen: boolean;
  plan: SubscriptionPlanDto | null;
  initialCode?: string;
  isSubmitting: boolean;
  submittingAction: 'skip' | 'continue' | null;
  isVoucherLoading: boolean;
  voucherPreview: PreviewCheckoutVoucherResponseDto | null;
  voucherErrorMessage: string | null;
  checkoutErrorCode: string | null;
  checkoutErrorMessage: string | null;
  onClose: () => void;
  onPreviewVoucher: (couponCode: string) => Promise<boolean>;
  onClearVoucher: () => void;
  onDismissCheckoutError: () => void;
  onSkip: () => void;
  onContinue: (couponCode: string) => void;
  onGoManageSubscription: () => void;
}) => {
  const planKey = props.plan ? `${props.plan.code}:${props.initialCode ?? ''}` : 'closed';

  if (!props.isOpen || !props.plan) {
    return null;
  }

  return (
    <UpgradeVoucherModalSession
      key={planKey}
      plan={props.plan}
      initialCode={props.initialCode ?? ''}
      isSubmitting={props.isSubmitting}
      submittingAction={props.submittingAction}
      isVoucherLoading={props.isVoucherLoading}
      voucherPreview={props.voucherPreview}
      voucherErrorMessage={props.voucherErrorMessage}
      checkoutErrorCode={props.checkoutErrorCode}
      checkoutErrorMessage={props.checkoutErrorMessage}
      onClose={props.onClose}
      onPreviewVoucher={props.onPreviewVoucher}
      onClearVoucher={props.onClearVoucher}
      onDismissCheckoutError={props.onDismissCheckoutError}
      onSkip={props.onSkip}
      onContinue={props.onContinue}
      onGoManageSubscription={props.onGoManageSubscription}
    />
  );
};
