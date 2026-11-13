'use client';

/**
 * BillingCheckoutView — Màn hình thanh toán gói thành viên & xác nhận đối soát VietQR (M09).
 *
 * Kết hợp biểu mẫu React Hook Form + Zod (BillingCheckoutValidation) với Redux thunks
 * (createBillingCheckout, confirmBankTransfer) theo chuẩn V1-Checkout.html & V1-Payment-Pending.html.
 */

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { AppIcon, ArrowLeftIcon, CheckIcon, FeatureIcon, GigiMascot } from '@/components/icons';
import { Button, InlineAlert } from '@/components/ui';
import { buildDefaultVietQrInfo } from '@/features/billing/constants/billingPlans';
import {
  clearBillingError,
  confirmBankTransfer,
  createBillingCheckout,
  resetActiveCheckout,
  selectBillingPlan,
} from '@/features/billing/slices/billingSlice';
import type {
  PaidBillingPlanId,
  PaymentMethod,
  VietQrTransferInfo,
} from '@/features/billing/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { BillingCheckoutValidation } from '@/validations/BillingValidation';
import type { BillingCheckoutFormValues } from '@/validations/BillingValidation';

const QR_CELL_COORDS: readonly (readonly [number, number])[] = [
  [56, 16],
  [64, 24],
  [80, 8],
  [96, 16],
  [112, 24],
  [64, 56],
  [80, 64],
  [96, 56],
  [112, 72],
  [128, 64],
  [16, 72],
  [32, 88],
  [56, 88],
  [88, 88],
  [120, 96],
  [152, 80],
  [24, 112],
  [64, 120],
  [88, 112],
  [104, 128],
  [136, 120],
  [160, 112],
  [72, 144],
  [96, 152],
  [120, 144],
  [144, 152],
  [160, 160],
];

/**
 * Renders the decorative VietQR graphic for bank transfer preview.
 *
 * @param props - Accessible label describing the QR graphic.
 * @returns Styled SVG QR preview box.
 */
const VietQrGraphic = (props: { ariaLabel: string }) => (
  <div
    aria-label={props.ariaLabel}
    className="shrink-0 rounded-2xl border border-[#DAD6CE] bg-white p-3"
  >
    <svg width="176" height="176" viewBox="0 0 184 184" aria-hidden="true" className="block">
      <rect width="184" height="184" fill="#FFFFFF" />
      <rect
        x="4"
        y="4"
        width="44"
        height="44"
        rx="6"
        fill="#FFFFFF"
        stroke="#1C1F26"
        strokeWidth="8"
      />
      <rect x="18" y="18" width="16" height="16" rx="2" fill="#1C1F26" />
      <rect
        x="136"
        y="4"
        width="44"
        height="44"
        rx="6"
        fill="#FFFFFF"
        stroke="#1C1F26"
        strokeWidth="8"
      />
      <rect x="150" y="18" width="16" height="16" rx="2" fill="#1C1F26" />
      <rect
        x="4"
        y="136"
        width="44"
        height="44"
        rx="6"
        fill="#FFFFFF"
        stroke="#1C1F26"
        strokeWidth="8"
      />
      <rect x="18" y="150" width="16" height="16" rx="2" fill="#1C1F26" />
      {QR_CELL_COORDS.map((coord) => (
        <rect
          key={`${coord[0]}-${coord[1]}`}
          x={coord[0]}
          y={coord[1]}
          width="10"
          height="10"
          rx="2"
          fill="#1C1F26"
        />
      ))}
      <rect x="76" y="76" width="32" height="32" rx="8" fill="#0E7C6B" />
      <circle cx="92" cy="92" r="7" fill="#F2B544" />
    </svg>
  </div>
);

/**
 * Renders the pending bank-transfer verification screen (V1-Payment-Pending.html).
 *
 * @param props - Transaction status, error banner state, and user actions.
 * @returns Pending payment verification view.
 */
const PaymentPendingPanel = (props: {
  transactionCode: string;
  isLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onBackToQr: () => void;
  onConfirmTransfer: () => void;
}) => {
  const t = useTranslations('Billing');

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-12">
      {props.errorMessage && (
        <InlineAlert
          variant="info"
          title={t('error_banner_title')}
          message={props.errorMessage}
          onClose={props.onDismissError}
        />
      )}

      <section className="flex flex-col gap-5 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] sm:p-9">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <GigiMascot variant="thinking" size={112} className="shrink-0" />
          <div>
            <span className="text-xs font-bold tracking-[0.12em] text-[#7A5300] uppercase">
              {t('pending_code_prefix', { code: props.transactionCode })}
            </span>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1F26] sm:text-[28px]">
              {t('pending_title')}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed font-medium text-[#5B6170] sm:text-[15px]">
              {t('pending_subtitle')}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-y border-[#EFECE6] py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-[#0E7C6B] text-white">
              <CheckIcon size={13} />
            </span>
            <span className="flex-1 text-sm font-medium text-[#1C1F26] sm:text-[15px]">
              {t('pending_step_1')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="h-6.5 w-6.5 shrink-0 animate-pulse rounded-full bg-[#F2B544]" />
            <span className="flex-1 text-sm font-bold text-[#1C1F26] sm:text-[15px]">
              {t('pending_step_2')}
            </span>
            <span className="text-xs font-medium text-[#5B6170]">{t('pending_step_2_eta')}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="h-6.5 w-6.5 shrink-0 rounded-full bg-[#DAD6CE]" />
            <span className="flex-1 text-sm font-medium text-[#5B6170] sm:text-[15px]">
              {t('pending_step_3')}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl bg-[#F7F5F0] p-3.5 text-[13px] leading-relaxed font-medium text-[#5B6170]">
          <AppIcon name="info" size={16} className="mt-0.5 shrink-0 text-[#5B6170]" />
          <span>{t('pending_help_note')}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="md" onClick={props.onBackToQr}>
              {t('pending_btn_view_qr')}
            </Button>
            <Button
              variant="ghost"
              size="md"
              isLoading={props.isLoading}
              leftIcon={<AppIcon name="image" size={17} />}
              onClick={props.onConfirmTransfer}
            >
              {t('pending_btn_report_transfer')}
            </Button>
          </div>

          <Link
            href="/trang-chu"
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#0E7C6B] px-6 text-sm font-bold text-white transition-colors hover:bg-[#0A5F52]"
          >
            {t('pending_btn_home')}
          </Link>
        </div>
      </section>
    </div>
  );
};

/**
 * Renders the VietQR bank details and copy actions inside the middle checkout column.
 *
 * @param props - QR transfer fields, copied indicator state, and copy callback.
 * @returns VietQR instructions and bank transfer rows.
 */
const VietQrTransferDetails = (props: {
  qrInfo: VietQrTransferInfo;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
}) => {
  const t = useTranslations('Billing');

  return (
    <>
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <VietQrGraphic ariaLabel={t('qr_code_aria')} />

        <div className="w-full flex-1 divide-y divide-[#EFECE6] text-sm">
          <div className="flex items-center justify-between gap-2 py-2.5">
            <span className="text-[#5B6170]">{t('bank_label')}</span>
            <span className="font-bold text-[#1C1F26]">{props.qrInfo.bankName}</span>
          </div>

          <div className="flex items-center justify-between gap-2 py-2.5">
            <span className="text-[#5B6170]">{t('account_number_label')}</span>
            <button
              type="button"
              aria-label={t('copy_aria')}
              onClick={() => {
                props.onCopyText('account', props.qrInfo.accountNumber.replaceAll(' ', ''));
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#1C1F26] hover:text-[#0E7C6B]"
            >
              <span>{props.qrInfo.accountNumber}</span>
              <AppIcon name="copy" size={14} className="text-[#5B6170]" />
              {props.copiedField === 'account' && (
                <span className="rounded bg-[#E2F1EE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0E7C6B]">
                  {t('copied_badge')}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 py-2.5">
            <span className="text-[#5B6170]">{t('account_holder_label')}</span>
            <span className="font-bold text-[#1C1F26]">{props.qrInfo.accountHolder}</span>
          </div>

          <div className="flex items-center justify-between gap-2 py-2.5">
            <span className="text-[#5B6170]">{t('amount_label')}</span>
            <button
              type="button"
              aria-label={t('copy_aria')}
              onClick={() => {
                props.onCopyText('amount', String(props.qrInfo.amountVnd));
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#1C1F26] hover:text-[#0E7C6B]"
            >
              <span>{formatCurrencyVnd(props.qrInfo.amountVnd)}</span>
              <AppIcon name="copy" size={14} className="text-[#5B6170]" />
              {props.copiedField === 'amount' && (
                <span className="rounded bg-[#E2F1EE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0E7C6B]">
                  {t('copied_badge')}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 py-2.5">
            <span className="text-[#5B6170]">{t('transfer_content_label')}</span>
            <button
              type="button"
              aria-label={t('copy_aria')}
              onClick={() => {
                props.onCopyText('content', props.qrInfo.transferContent);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#0E7C6B] hover:underline"
            >
              <span>{props.qrInfo.transferContent}</span>
              <AppIcon name="copy" size={14} className="text-[#5B6170]" />
              {props.copiedField === 'content' && (
                <span className="rounded bg-[#E2F1EE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0E7C6B]">
                  {t('copied_badge')}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl bg-[#FBF0D9] p-3.5 text-[13px] leading-relaxed text-[#7A5300]">
        <AppIcon name="clock" size={16} className="mt-0.5 shrink-0 text-[#7A5300]" />
        <span>
          {t.rich('qr_expiry_warning', {
            minutes: () => <b>{props.qrInfo.qrExpiresInMinutes}</b>,
            exact: (chunks) => <b>{chunks}</b>,
          })}
        </span>
      </div>
    </>
  );
};

/**
 * Renders the order summary, coupon input, and auto-renew toggle column.
 *
 * @param props - Selected plan pricing, coupon form bindings, and auto-renew state.
 * @returns Right-hand checkout summary section.
 */
const CheckoutOrderSummary = (props: {
  selectedPlanId: PaidBillingPlanId;
  planPriceVnd: number;
  isLoading: boolean;
  couponInputProps: ReturnType<ReturnType<typeof useForm<BillingCheckoutFormValues>>['register']>;
  couponErrorMessage?: string;
  appliedCoupon: string | null;
  autoRenewEnabled: boolean;
  onSwitchPlan: (nextPlanId: PaidBillingPlanId) => void;
  onApplyCoupon: () => void;
  onToggleAutoRenew: () => void;
}) => {
  const t = useTranslations('Billing');
  const nextSwitchPlanId: PaidBillingPlanId =
    props.selectedPlanId === 'monthly' ? 'yearly' : 'monthly';
  const switchPlanLabel =
    props.selectedPlanId === 'monthly' ? t('order_switch_yearly') : t('order_switch_monthly');
  const orderPlanHeading =
    props.selectedPlanId === 'yearly' ? t('order_plan_yearly') : t('order_plan_monthly');

  return (
    <section className="flex flex-col gap-3.5 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] lg:col-span-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold tracking-[0.12em] text-[#0E7C6B] uppercase">
          {t('order_eyebrow')}
        </span>
        <button
          type="button"
          onClick={() => {
            props.onSwitchPlan(nextSwitchPlanId);
          }}
          className="cursor-pointer text-xs font-bold text-[#0E7C6B] hover:underline"
        >
          {switchPlanLabel}
        </button>
      </div>

      <div className="flex items-center gap-3">
        <FeatureIcon name="gift-card" size={44} className="shrink-0" />
        <div className="flex-1">
          <p className="text-base font-bold text-[#1C1F26]">{orderPlanHeading}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-[#5B6170]">{t('order_price_label')}</span>
          <span className="font-bold text-[#1C1F26]">{formatCurrencyVnd(props.planPriceVnd)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#5B6170]">{t('order_discount_label')}</span>
          <span className="font-bold text-[#1C1F26]">{formatCurrencyVnd(0)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#5B6170]">{t('order_vat_label')}</span>
          <span className="font-bold text-[#1C1F26]">—</span>
        </div>
      </div>

      <div className="h-px bg-[#EFECE6]" />

      <div className="flex items-baseline justify-between">
        <span className="text-sm font-bold text-[#1C1F26]">{t('order_total_label')}</span>
        <span className="text-2xl font-extrabold text-[#1C1F26]">
          {formatCurrencyVnd(props.planPriceVnd)}
        </span>
      </div>

      <div>
        <label
          htmlFor="billing-coupon-code"
          className="mb-1.5 block text-[13px] font-bold text-[#1C1F26]"
        >
          {t('coupon_label')}
        </label>
        <div className="flex h-11.5 items-center gap-2 rounded-xl border border-[#C9C5BD] bg-white px-3 focus-within:border-[#0E7C6B]">
          <input
            id="billing-coupon-code"
            type="text"
            placeholder={t('coupon_placeholder')}
            disabled={props.isLoading}
            {...props.couponInputProps}
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#1C1F26] placeholder-[#A9AEB8] outline-none"
          />
          <button
            type="button"
            onClick={props.onApplyCoupon}
            className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold text-[#0E7C6B] hover:bg-[#E2F1EE]"
          >
            {t('coupon_apply')}
          </button>
        </div>
        {props.couponErrorMessage && (
          <p className="mt-1 text-xs font-medium text-[#C2321F]" role="alert">
            {props.couponErrorMessage}
          </p>
        )}
        {props.appliedCoupon && !props.couponErrorMessage && (
          <p className="mt-1 text-xs font-semibold text-[#0E7C6B]">
            {t('coupon_applied_note', { code: props.appliedCoupon })}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F7F5F0] p-3.5">
        <div className="flex-1">
          <p className="text-sm font-bold text-[#1C1F26]">{t('autorenew_title')}</p>
          <p className="mt-0.5 text-xs leading-relaxed font-medium text-[#5B6170]">
            {t('autorenew_checkout_desc')}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={props.autoRenewEnabled}
          aria-label={t('autorenew_title')}
          onClick={props.onToggleAutoRenew}
          className={`relative inline-flex h-6.5 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
            props.autoRenewEnabled ? 'bg-[#0E7C6B]' : 'bg-[#C9C5BD]'
          }`}
        >
          <span
            className={`mt-[3px] inline-block h-5 w-5 rounded-full bg-white transition-transform ${
              props.autoRenewEnabled ? 'translate-x-[21px]' : 'translate-x-[3px]'
            }`}
          />
        </button>
      </div>

      <p className="text-xs leading-relaxed font-medium text-[#5B6170]">
        {t.rich('checkout_terms_note', {
          manage: (chunks) => (
            <Link
              href="/quan-ly-goi"
              className="font-bold text-[#0E7C6B] underline hover:text-[#0A5F52]"
            >
              {chunks}
            </Link>
          ),
        })}
      </p>
    </section>
  );
};

/**
 * Hiển thị giao diện thanh toán gói thành viên (3 cột) và màn chờ xác nhận chuyển khoản.
 *
 * @param props - Cấu hình mã gói trả phí khởi tạo từ query string.
 * @returns Phần tử giao diện Checkout & Pending Verification.
 */
export const BillingCheckoutView = (props: { initialPlanId: PaidBillingPlanId }) => {
  const t = useTranslations('Billing');
  const dispatch = useAppDispatch();

  const plans = useAppSelector((state) => state.billing.plans);
  const activeCheckout = useAppSelector((state) => state.billing.activeCheckout);
  const status = useAppSelector((state) => state.billing.status);
  const errorMessage = useAppSelector((state) => state.billing.errorMessage);

  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isPendingStepOpen, setIsPendingStepOpen] = useState(false);

  const form = useForm<BillingCheckoutFormValues>({
    resolver: zodResolver(BillingCheckoutValidation),
    defaultValues: {
      planId: props.initialPlanId,
      method: 'vietqr',
      couponCode: '',
      autoRenew: true,
    },
  });

  const selectedPlanId = useWatch({ control: form.control, name: 'planId' });
  const selectedMethod = useWatch({ control: form.control, name: 'method' });
  const autoRenewEnabled = useWatch({ control: form.control, name: 'autoRenew' });
  const couponInput = useWatch({ control: form.control, name: 'couponCode' });

  const isLoading = status === 'loading';
  const currentPlan = plans.find((item) =>
    selectedPlanId === 'yearly'
      ? item.billingCycleDays >= 365
      : item.tier !== 'FREE' && item.billingCycleDays < 365,
  );
  const defaultPriceVnd = selectedPlanId === 'yearly' ? 629_000 : 79_000;
  const planPriceVnd = currentPlan?.price ?? defaultPriceVnd;
  const qrInfo: VietQrTransferInfo =
    activeCheckout?.qrInfo ?? buildDefaultVietQrInfo(selectedPlanId);

  const handleCopyText = (fieldKey: string, value: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedField(fieldKey);
  };

  const handleSwitchPlan = (nextPlanId: PaidBillingPlanId) => {
    form.setValue('planId', nextPlanId, { shouldValidate: true });
    dispatch(selectBillingPlan(nextPlanId));
  };

  const handleApplyCoupon = async () => {
    const isValid = await form.trigger('couponCode');
    const trimmed = (couponInput ?? '').trim();
    setAppliedCoupon(isValid && trimmed.length > 0 ? trimmed.toUpperCase() : null);
  };

  const handleCheckoutSubmit = async (values: BillingCheckoutFormValues) => {
    const trimmedCoupon = (values.couponCode ?? '').trim();
    const result = await dispatch(
      createBillingCheckout({
        planId: values.planId,
        method: values.method,
        couponCode: trimmedCoupon.length > 0 ? trimmedCoupon : undefined,
        autoRenew: values.autoRenew,
      }),
    );

    if (result.meta.requestStatus === 'fulfilled' || values.method === 'vietqr') {
      setIsPendingStepOpen(true);
    }
  };

  const paymentMethods: {
    id: PaymentMethod;
    title: string;
    description: string;
  }[] = [
    {
      id: 'vietqr',
      title: t('method_vietqr_title'),
      description: t('method_vietqr_desc'),
    },
    {
      id: 'ewallet',
      title: t('method_ewallet_title'),
      description: t('method_ewallet_desc'),
    },
    {
      id: 'card',
      title: t('method_card_title'),
      description: t('method_card_desc'),
    },
  ];

  if (isPendingStepOpen) {
    return (
      <PaymentPendingPanel
        transactionCode={activeCheckout?.transaction.transactionCode ?? 'GM-PRE-88213'}
        isLoading={isLoading}
        errorMessage={status === 'failed' ? errorMessage : null}
        onDismissError={() => {
          dispatch(clearBillingError());
        }}
        onBackToQr={() => {
          dispatch(resetActiveCheckout());
          dispatch(clearBillingError());
          setIsPendingStepOpen(false);
        }}
        onConfirmTransfer={() => {
          const txId = activeCheckout?.transaction.id ?? 'local-preview-tx';
          void dispatch(confirmBankTransfer(txId));
        }}
      />
    );
  }

  const isVietQrSelected = selectedMethod === 'vietqr';

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
      <Link
        href="/goi-cao-cap"
        className="inline-flex h-9.5 items-center gap-1.5 self-start rounded-full border border-[#E2DED6] bg-white pr-3.5 pl-2.5 text-sm font-semibold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
      >
        <ArrowLeftIcon size={17} />
        <span>{t('back_to_plans')}</span>
      </Link>

      <div>
        <span className="text-xs font-bold tracking-[0.12em] text-[#0E7C6B] uppercase">
          {t('checkout_eyebrow')}
        </span>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-[34px] sm:leading-10">
          {t('checkout_title')}
        </h1>
      </div>

      {status === 'failed' && errorMessage && (
        <InlineAlert
          variant="error"
          title={t('error_banner_title')}
          message={errorMessage}
          onClose={() => {
            dispatch(clearBillingError());
          }}
        />
      )}

      <form
        onSubmit={form.handleSubmit(handleCheckoutSubmit)}
        noValidate
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        {/* Cột 1: Phương thức thanh toán */}
        <section className="flex flex-col gap-3.5 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] lg:col-span-3">
          <h2 className="text-xl font-bold tracking-tight text-[#1C1F26]">
            {t('method_section_title')}
          </h2>

          {paymentMethods.map((methodOption) => {
            const isSelected = selectedMethod === methodOption.id;
            const radioId = `payment-method-${methodOption.id}`;
            return (
              <label
                key={methodOption.id}
                htmlFor={radioId}
                aria-label={methodOption.title}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 transition-all ${
                  isSelected
                    ? 'bg-[#E2F1EE] ring-2 ring-[#0E7C6B]'
                    : 'bg-white ring-1 ring-[#DAD6CE] hover:bg-[#F7F5F0]'
                }`}
              >
                <input
                  id={radioId}
                  type="radio"
                  name="payment-method-choice"
                  checked={isSelected}
                  onChange={() => {
                    form.setValue('method', methodOption.id, { shouldValidate: true });
                  }}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#0E7C6B]"
                />
                <span className="flex-1">
                  <span className="block text-sm font-bold text-[#1C1F26]">
                    {methodOption.title}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed font-medium text-[#5B6170]">
                    {methodOption.description}
                  </span>
                </span>
              </label>
            );
          })}
        </section>

        {/* Cột 2: Thông tin VietQR hoặc Cổng đối tác */}
        <section className="flex flex-col gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] lg:col-span-5">
          <h2 className="text-xl font-bold tracking-tight text-[#1C1F26]">
            {isVietQrSelected ? t('scan_qr_title') : t('method_section_title')}
          </h2>

          {isVietQrSelected ? (
            <VietQrTransferDetails
              qrInfo={qrInfo}
              copiedField={copiedField}
              onCopyText={handleCopyText}
            />
          ) : (
            <div className="flex items-start gap-3 rounded-2xl bg-[#F7F5F0] p-4 text-sm leading-relaxed font-medium text-[#5B6170]">
              <AppIcon name="lock" size={18} className="mt-0.5 shrink-0 text-[#0E7C6B]" />
              <span>{t('gateway_redirect_desc')}</span>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isLoading}
            loadingText={t('btn_processing')}
          >
            {isVietQrSelected ? t('btn_confirm_transfer') : t('btn_proceed_payment')}
          </Button>
        </section>

        {/* Cột 3: Tóm tắt đơn hàng + Mã giảm giá + Tự động gia hạn */}
        <CheckoutOrderSummary
          selectedPlanId={selectedPlanId}
          planPriceVnd={planPriceVnd}
          isLoading={isLoading}
          couponInputProps={form.register('couponCode')}
          couponErrorMessage={form.formState.errors.couponCode?.message}
          appliedCoupon={appliedCoupon}
          autoRenewEnabled={autoRenewEnabled}
          onSwitchPlan={handleSwitchPlan}
          onApplyCoupon={() => {
            void handleApplyCoupon();
          }}
          onToggleAutoRenew={() => {
            form.setValue('autoRenew', !autoRenewEnabled);
          }}
        />
      </form>
    </div>
  );
};
