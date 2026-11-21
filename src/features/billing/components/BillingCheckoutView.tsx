'use client';

/**
 * BillingCheckoutView — Màn hình thanh toán Gói Cao Cấp (`/thanh-toan`) qua cổng Tingee (`SVC-5`).
 *
 * Luồng chạy gọn ngay trên `/thanh-toan` (không tạo trang mới):
 * - Cột 1: Chọn phương thức `BANK_TRANSFER` (VietQR Tingee) hoặc `DIRECT_DEBIT` (Trích nợ tự động Tingee).
 * - Cột 2: Chi tiết VietQR hoặc thẻ Mandate Direct Debit (mở `DirectDebitAuthorizeModal`, hỗ trợ hủy liên kết).
 * - Cột 3: Tóm tắt gói trả phí (`PLUS` / `PRO`), mã ưu đãi và công tắc `autoRenewConsent`.
 * - Màn chờ đối soát tại chỗ (`PaymentPendingPanel`): hiển thị QR thực từ Tingee, đếm ngược `expiresAt`,
 *   tự động gọi đối soát `reconcile=true` mỗi 5 giây và dọn sạch `clearInterval` khi kết thúc.
 * - Chỉ hiển thị `PaymentSuccessModal` khi backend xác thực `isVerifiedPaid === true`.
 */

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useForm, useWatch } from 'react-hook-form';
import { AppIcon, CheckIcon, FeatureIcon, GigiMascot } from '@/components/icons';
import { BackButton, Badge, Button, InlineAlert } from '@/components/ui';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import {
  authorizeDirectDebitMandate,
  clearBillingError,
  clearDirectDebitError,
  createSubscriptionCheckout,
  fetchDirectDebitBanks,
  fetchDirectDebitMandateStatus,
  fetchMySubscription,
  fetchSubscriptionPlans,
  reconcileCheckoutOrder,
  reconcilePaymentStatus,
  resetActiveCheckout,
  resetDirectDebitAuthResult,
  selectBillingPlan,
  selectSubscriptionPlanCode,
  unlinkDirectDebitMandate,
} from '@/features/billing/slices/billingSlice';
import type {
  AuthorizeDirectDebitMandateRequestDto,
  CheckoutOrderDetailResponseDto,
  CheckoutOrderStatus,
  CheckoutPaymentMethod,
  CheckoutSubscriptionResponseDto,
  DirectDebitMandateStatusQueryDto,
  DirectDebitMandateStatusResponseDto,
  PaidBillingPlanId,
  SubscriptionPlanDto,
} from '@/features/billing/types';
import {
  calculateRemainingSeconds,
  createIdempotencyKey,
  formatCountdownMmSs,
  isTerminalFailureStatus,
  resolveVerifiedPaymentSummary,
} from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { BillingCheckoutFormValues } from '@/validations/BillingValidation';
import { BillingCheckoutValidation } from '@/validations/BillingValidation';
import { DirectDebitAuthorizeModal } from './DirectDebitAuthorizeModal';
import { PaymentSuccessModal } from './PaymentSuccessModal';

const RECONCILE_POLL_INTERVAL_MS = 5000;
const COUNTDOWN_TICK_MS = 1000;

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

const FALLBACK_PLUS_PLAN: SubscriptionPlanDto = {
  id: 2,
  code: 'PLUS_MONTHLY',
  tier: 'PLUS',
  name: 'GiftMatch Plus',
  description: 'Không quảng cáo, mở rộng hồ sơ người nhận và nhận xu thưởng hàng tháng.',
  price: 79_000,
  currency: 'VND',
  billingCycleDays: 30,
  features: {
    maxRecipients: 30,
    dailyFreeSpins: 3,
    bonusCoins: 300,
    adFree: true,
    aiDeepInsights: true,
    prioritySupport: false,
  },
};

/**
 * Resolves the initial paid `planCode` from URL parameters, Redux selection, or legacy cycle hint.
 *
 * @param options - Query planCode, stored Redux planCode, legacy cycle ID, and paid catalog plans.
 * @returns Non-free subscription `planCode`.
 */
const resolveInitialPlanCode = (options: {
  initialPlanCode: string | undefined;
  selectedPlanCode: string | null;
  initialLegacyPlan: PaidBillingPlanId;
  paidPlans: SubscriptionPlanDto[];
}): string => {
  const fromQuery = options.initialPlanCode?.trim();
  if (fromQuery && fromQuery.toUpperCase() !== 'FREE') {
    return fromQuery;
  }

  const fromStore = options.selectedPlanCode?.trim();
  if (fromStore && fromStore.toUpperCase() !== 'FREE') {
    return fromStore;
  }

  if (options.initialLegacyPlan === 'yearly') {
    const yearlyMatch = options.paidPlans.find((plan) => plan.billingCycleDays >= 365);
    if (yearlyMatch) {
      return yearlyMatch.code;
    }
  }

  return options.paidPlans[0]?.code ?? 'PLUS_MONTHLY';
};

/**
 * Renders the decorative VietQR fallback SVG graphic when a live QR image URL is not yet available.
 *
 * @param props - Accessible label describing the QR graphic.
 * @returns Styled SVG QR box.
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
 * Renders the live Tingee VietQR image (`unoptimized`) or falls back to `VietQrGraphic`.
 *
 * @param props - Optional external QR image URL and accessible label.
 * @returns QR image container element.
 */
const DynamicOrderQrBox = (props: { qrCodeUrl: string | null; ariaLabel: string }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (props.qrCodeUrl && failedUrl !== props.qrCodeUrl) {
    return (
      <div className="shrink-0 rounded-2xl border border-[#DAD6CE] bg-white p-3">
        <Image
          src={props.qrCodeUrl}
          alt={props.ariaLabel}
          width={176}
          height={176}
          unoptimized
          onError={() => {
            setFailedUrl(props.qrCodeUrl);
          }}
          className="h-44 w-44 rounded-lg object-contain"
        />
      </div>
    );
  }

  return <VietQrGraphic ariaLabel={props.ariaLabel} />;
};

/**
 * Runs a 5-second interval timer to reconcile pending order/payment status until unmounted.
 *
 * @param props - Polling callback invoked every 5 seconds.
 * @returns `null` because this helper only manages the polling timer lifecycle.
 */
const OrderReconcilePoller = (props: { onPoll: () => void }) => {
  const callbackRef = useRef(props.onPoll);

  useEffect(() => {
    callbackRef.current = props.onPoll;
  });

  useEffect(() => {
    const timerId = window.setInterval(() => {
      callbackRef.current();
    }, RECONCILE_POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  return null;
};

/**
 * Triggers a one-time `/subscriptions/me` refresh as soon as backend verifies payment (`isVerifiedPaid === true`).
 *
 * @param props - Sync callback dispatched once on mount.
 * @returns `null` because this helper only triggers post-payment state sync.
 */
const VerifiedSubscriptionSyncTrigger = (props: { onSync: () => void }) => {
  const syncedRef = useRef(false);
  const callbackRef = useRef(props.onSync);

  useEffect(() => {
    callbackRef.current = props.onSync;
  });

  useEffect(() => {
    if (!syncedRef.current) {
      syncedRef.current = true;
      callbackRef.current();
    }
  }, []);

  return null;
};

/**
 * Displays a live `mm:ss` countdown badge until `expiresAt`.
 *
 * @param props - ISO expiration timestamp and localized label formatter.
 * @returns Countdown pill badge, or `null` when no valid expiration exists.
 */
const OrderExpiryCountdown = (props: {
  expiresAt: string | null;
  formatLabel: (mmSs: string) => string;
  expiredLabel: string;
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, COUNTDOWN_TICK_MS);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  const remaining = calculateRemainingSeconds(props.expiresAt, nowMs);
  if (remaining === null) {
    return null;
  }

  if (remaining <= 0) {
    return <Badge variant="error">{props.expiredLabel}</Badge>;
  }

  return <Badge variant="warning">{props.formatLabel(formatCountdownMmSs(remaining))}</Badge>;
};

/**
 * Maps `SVC-5` checkout & mandate error codes into actionable localized banners.
 *
 * @param props - Error code, fallback message, and recovery callbacks.
 * @returns `InlineAlert` banner when an error is present, otherwise `null`.
 */
const CheckoutErrorBanner = (props: {
  errorCode: string | null;
  errorMessage: string | null;
  onDismiss: () => void;
  onGoManageSubscription: () => void;
  onOpenDirectDebitModal: () => void;
  onRefreshMandate: () => void;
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
  } else if (props.errorCode === 'INACTIVE_MANDATE') {
    message = t('err_inactive_mandate');
    actionLabel = t('dd_open_modal_btn');
    actionHandler = props.onOpenDirectDebitModal;
  } else if (props.errorCode === 'MANDATE_ALREADY_ACTIVE') {
    message = t('err_mandate_already_active');
    actionLabel = t('dd_refresh_status_btn');
    actionHandler = props.onRefreshMandate;
  } else if (props.errorCode === 'UNSUPPORTED_DIRECT_DEBIT_BANK') {
    message = t('err_unsupported_dd_bank');
  } else if (props.errorCode === 'INVALID_BANK_BIN') {
    message = t('err_invalid_bank_bin');
  } else if (props.errorCode === 'INVALID_PHONE_NUMBER') {
    message = t('err_invalid_phone_number');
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

const VIETQR_BANK_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  MBB: 'MBBank (MB)',
  MB: 'MBBank (MB)',
  VCB: 'Vietcombank (VCB)',
  BIDV: 'BIDV',
  TCB: 'Techcombank (TCB)',
  ACB: 'ACB',
  VPB: 'VPBank (VPB)',
  TPB: 'TPBank (TPB)',
  OCB: 'OCB',
  HDB: 'HDBank (HDB)',
  CTG: 'VietinBank (CTG)',
  STB: 'Sacombank (STB)',
  VIB: 'VIB',
  SHB: 'SHB',
  VBA: 'Agribank',
  AGRIBANK: 'Agribank',
};

/**
 * Formats a bank code/name returned by Tingee VietQR into a human-friendly bank display name.
 *
 * @param bankName - Raw bank code or name from backend VietQR payload.
 * @returns Readable bank name or `'Tingee VietQR'` fallback.
 */
const formatVietQrBankName = (bankName: string | null): string => {
  const trimmed = bankName?.trim();
  if (!trimmed) {
    return 'Tingee VietQR';
  }
  const upper = trimmed.toUpperCase();
  return VIETQR_BANK_DISPLAY_NAMES[upper] ?? trimmed;
};

/**
 * Renders the in-place pending payment & reconciliation panel (`V1-Payment-Pending.html`).
 *
 * @param props - Active checkout/reconciled order details, polling controls, and navigation callbacks.
 * @returns Pending verification view with live QR, countdown, and manual/auto reconciliation.
 */
const PaymentPendingPanel = (props: {
  orderCode: string;
  paymentMethod: CheckoutPaymentMethod;
  amountVnd: number;
  qrCodeUrl: string | null;
  bankName: string | null;
  qrAccount: string | null;
  transferContent: string;
  checkoutUrl: string | null;
  expiresAt: string | null;
  orderStatus: CheckoutOrderStatus;
  shouldAutoPoll: boolean;
  isReconciling: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
  onDismissError: () => void;
  onBack: () => void;
  onReconcileNow: () => void;
  onGoManageSubscription: () => void;
  onOpenDirectDebitModal: () => void;
  onRefreshMandate: () => void;
}) => {
  const t = useTranslations('Billing');
  const isTerminalFailed = isTerminalFailureStatus(props.orderStatus);
  const displayBankName = formatVietQrBankName(props.bankName);
  const hasExternalCheckoutUrl = Boolean(props.checkoutUrl?.startsWith('https://'));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <BackButton
        fallbackHref="/goi-cao-cap"
        label={t('pending_btn_change_method')}
        onClick={props.onBack}
      />

      {props.shouldAutoPoll && <OrderReconcilePoller onPoll={props.onReconcileNow} />}

      <CheckoutErrorBanner
        errorCode={props.errorCode}
        errorMessage={props.errorMessage}
        onDismiss={props.onDismissError}
        onGoManageSubscription={props.onGoManageSubscription}
        onOpenDirectDebitModal={props.onOpenDirectDebitModal}
        onRefreshMandate={props.onRefreshMandate}
      />

      {isTerminalFailed && (
        <InlineAlert
          variant="error"
          title={t('pending_terminal_failed_title', { status: props.orderStatus })}
          message={t('pending_terminal_failed_desc')}
          actionLabel={t('pending_btn_change_method')}
          onActionClick={props.onBack}
        />
      )}

      <section className="flex flex-col gap-5 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] sm:p-9">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <GigiMascot variant="thinking" size={104} className="shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold tracking-[0.12em] text-[#7A5300] uppercase">
                  {t('pending_code_prefix', { code: props.orderCode })}
                </span>
                <OrderExpiryCountdown
                  expiresAt={props.expiresAt}
                  formatLabel={(mmSs) => t('pending_countdown_badge', { time: mmSs })}
                  expiredLabel={t('sub_status_expired')}
                />
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1C1F26] sm:text-[28px]">
                {props.paymentMethod === 'DIRECT_DEBIT'
                  ? t('pending_dd_title')
                  : t('pending_title')}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed font-medium text-[#5B6170] sm:text-[15px]">
                {t('pending_subtitle')}
              </p>
            </div>
          </div>
        </div>

        {props.paymentMethod === 'BANK_TRANSFER' && !isTerminalFailed && (
          <div className="flex flex-col items-center gap-5 rounded-2xl border border-[#EFECE6] bg-[#F7F5F0]/70 p-4 sm:flex-row sm:items-start">
            <DynamicOrderQrBox qrCodeUrl={props.qrCodeUrl} ariaLabel={t('qr_code_aria')} />

            <div className="w-full flex-1 divide-y divide-[#E2DED6] text-sm">
              <div className="flex items-center justify-between gap-2 py-2">
                <span className="text-[#5B6170]">{t('bank_label')}</span>
                <span className="font-bold text-[#1C1F26]">{displayBankName}</span>
              </div>

              {props.qrAccount && (
                <div className="flex items-center justify-between gap-2 py-2">
                  <span className="text-[#5B6170]">{t('account_number_label')}</span>
                  <button
                    type="button"
                    aria-label={t('copy_aria')}
                    onClick={() => {
                      props.onCopyText('pending-account', props.qrAccount ?? '');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 font-mono font-bold text-[#1C1F26] hover:text-[#0E7C6B]"
                  >
                    <span>{props.qrAccount}</span>
                    <AppIcon name="copy" size={14} className="text-[#5B6170]" />
                    {props.copiedField === 'pending-account' && (
                      <span className="rounded bg-[#E2F1EE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0E7C6B]">
                        {t('copied_badge')}
                      </span>
                    )}
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 py-2">
                <span className="text-[#5B6170]">{t('amount_label')}</span>
                <button
                  type="button"
                  aria-label={t('copy_aria')}
                  onClick={() => {
                    props.onCopyText('pending-amount', String(props.amountVnd));
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#1C1F26] hover:text-[#0E7C6B]"
                >
                  <span>{formatCurrencyVnd(props.amountVnd)}</span>
                  <AppIcon name="copy" size={14} className="text-[#5B6170]" />
                  {props.copiedField === 'pending-amount' && (
                    <span className="rounded bg-[#E2F1EE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0E7C6B]">
                      {t('copied_badge')}
                    </span>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 py-2">
                <span className="text-[#5B6170]">{t('transfer_content_label')}</span>
                <button
                  type="button"
                  aria-label={t('copy_aria')}
                  onClick={() => {
                    props.onCopyText('pending-code', props.transferContent);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-right font-bold text-[#0E7C6B] hover:underline"
                >
                  <span>{props.transferContent}</span>
                  <AppIcon name="copy" size={14} className="shrink-0 text-[#5B6170]" />
                  {props.copiedField === 'pending-code' && (
                    <span className="rounded bg-[#E2F1EE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0E7C6B]">
                      {t('copied_badge')}
                    </span>
                  )}
                </button>
              </div>

              {hasExternalCheckoutUrl && props.checkoutUrl && (
                <div className="pt-2.5">
                  <a
                    href={props.checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E7C6B] hover:underline"
                  >
                    <AppIcon name="link" size={14} />
                    <span>{t('pending_open_checkout_link')}</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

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
            <Button variant="secondary" size="md" onClick={props.onBack}>
              {t('pending_btn_change_method')}
            </Button>
            <Button
              variant="ghost"
              size="md"
              isLoading={props.isReconciling}
              leftIcon={<AppIcon name="refresh" size={17} />}
              onClick={props.onReconcileNow}
            >
              {t('pending_btn_check_now')}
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
 * Renders honest VietQR Tingee pre-checkout summary inside Column 2 before creating a live `BANK_TRANSFER` order.
 *
 * @param props - Selected plan amount, expiry window, copied state, and copy callback.
 * @returns VietQR live-generation explanation and accurate summary rows.
 */
const VietQrTransferDetails = (props: {
  amountVnd: number;
  qrExpiresInMinutes: number;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
}) => {
  const t = useTranslations('Billing');

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3.5 rounded-2xl border border-[#0E7C6B]/25 bg-[#E2F1EE]/45 p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0E7C6B] text-white">
            <AppIcon name="wallet" size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-[#1C1F26]">{t('vietqr_ready_title')}</p>
            <p className="mt-1 text-xs leading-relaxed font-medium text-[#5B6170]">
              {t('vietqr_ready_desc')}
            </p>
          </div>
        </div>

        <div className="w-full divide-y divide-[#EFECE6] rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] px-4 text-sm">
          <div className="flex items-center justify-between gap-2 py-2.5">
            <span className="text-[#5B6170]">{t('bank_label')}</span>
            <span className="text-right text-xs font-semibold text-[#1C1F26]">
              {t('vietqr_account_on_create_note')}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 py-2.5">
            <span className="text-[#5B6170]">{t('amount_label')}</span>
            <button
              type="button"
              aria-label={t('copy_aria')}
              onClick={() => {
                props.onCopyText('amount', String(props.amountVnd));
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#1C1F26] hover:text-[#0E7C6B]"
            >
              <span>{formatCurrencyVnd(props.amountVnd)}</span>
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
            <span className="text-right text-xs font-semibold text-[#0E7C6B]">
              {t('vietqr_dynamic_note')}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl bg-[#FBF0D9] p-3.5 text-[13px] leading-relaxed text-[#7A5300]">
        <AppIcon name="clock" size={16} className="mt-0.5 shrink-0 text-[#7A5300]" />
        <span>
          {t.rich('qr_expiry_warning', {
            minutes: props.qrExpiresInMinutes,
            duration: (chunks) => <b>{chunks}</b>,
            exact: (chunks) => <b>{chunks}</b>,
          })}
        </span>
      </div>
    </>
  );
};

/**
 * Renders the Direct Debit Tingee mandate card and actions inside Column 2.
 *
 * @param props - Current mandate state, loading flags, mandate field error, and mandate actions.
 * @returns Connected mandate summary or bank-link onboarding callout.
 */
const DirectDebitMethodPanel = (props: {
  mandate: DirectDebitMandateStatusResponseDto | null;
  isDirectDebitLoading: boolean;
  mandateFieldError: string | undefined;
  onOpenAuthorizeModal: () => void;
  onRefreshMandate: () => void;
  onUnlinkMandate: () => void;
}) => {
  const t = useTranslations('Billing');
  const isActive = Boolean(props.mandate?.hasMandate && props.mandate.status === 'ACTIVE');
  const isPending = Boolean(props.mandate?.hasMandate && props.mandate.status === 'PENDING');

  if (isActive && props.mandate) {
    return (
      <div className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[#0E7C6B]/45 bg-[#E2F1EE]/55 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="success">{t('dd_active_badge')}</Badge>
              <span className="text-sm font-extrabold text-[#1C1F26]">
                {props.mandate.bankName ?? props.mandate.bankCode ?? 'Tingee'}
              </span>
            </div>
            {props.mandate.bankBin && (
              <span className="font-mono text-xs font-semibold text-[#0E7C6B]">
                {t('dd_bank_bin_label', { bin: props.mandate.bankBin })}
              </span>
            )}
          </div>

          <p className="text-xs font-semibold text-[#5B6170]">
            {t('dd_linked_account_line', {
              account: props.mandate.maskedAccount ?? props.mandate.maskedPhone ?? '—',
            })}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              variant="secondary"
              size="sm"
              disabled={props.isDirectDebitLoading}
              onClick={props.onOpenAuthorizeModal}
            >
              {t('dd_change_bank_btn')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              isLoading={props.isDirectDebitLoading}
              onClick={props.onUnlinkMandate}
            >
              {t('dd_unlink_btn')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isPending && props.mandate) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-[#F2B544] bg-[#FBF0D9]/65 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#1C1F26]">
            {props.mandate.bankName ?? 'Tingee Direct Debit'}
          </span>
          <Badge variant="warning">{t('dd_pending_badge')}</Badge>
        </div>
        <p className="text-xs leading-relaxed font-medium text-[#7A5300]">
          {t('dd_pending_panel_desc')}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {props.mandate.authorizationUrl && (
            <a
              href={props.mandate.authorizationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0E7C6B] px-4 text-xs font-bold text-white hover:bg-[#0A5F52]"
            >
              <AppIcon name="link" size={14} />
              <span>{t('dd_open_auth_url_btn')}</span>
            </a>
          )}
          <Button
            variant="secondary"
            size="sm"
            isLoading={props.isDirectDebitLoading}
            onClick={props.onRefreshMandate}
          >
            {t('dd_refresh_status_btn')}
          </Button>
          <Button variant="ghost" size="sm" onClick={props.onOpenAuthorizeModal}>
            {t('dd_change_bank_btn')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3 rounded-2xl bg-[#F7F5F0] p-4 text-sm leading-relaxed font-medium text-[#5B6170]">
        <AppIcon name="lock" size={18} className="mt-0.5 shrink-0 text-[#0E7C6B]" />
        <span>{t('dd_onboarding_desc')}</span>
      </div>

      {props.mandateFieldError && (
        <p className="text-xs font-semibold text-[#C2321F]" role="alert">
          {props.mandateFieldError}
        </p>
      )}
    </div>
  );
};

/**
 * Resolves Tailwind styling for the auto-renew switch track without nested ternaries.
 *
 * @param isDirectDebit - Whether Direct Debit payment method is currently selected.
 * @param isAutoRenew - Whether `autoRenewConsent` is checked.
 * @returns Switch track background and cursor utility classes.
 */
const resolveAutoRenewSwitchClass = (isDirectDebit: boolean, isAutoRenew: boolean): string => {
  if (!isDirectDebit) {
    return 'cursor-not-allowed bg-[#E2DED6] opacity-60';
  }
  if (isAutoRenew) {
    return 'cursor-pointer bg-[#0E7C6B]';
  }
  return 'cursor-pointer bg-[#C9C5BD]';
};

/**
 * Renders Column 3: Plan switcher (`PLUS` / `PRO`), pricing breakdown, promo input, and `autoRenewConsent` toggle.
 *
 * @param props - Paid plans, selected plan, coupon controls, and auto-renew bindings.
 * @returns Right-hand checkout summary section.
 */
const CheckoutOrderSummary = (props: {
  paidPlans: SubscriptionPlanDto[];
  selectedPlan: SubscriptionPlanDto;
  paymentMethod: CheckoutPaymentMethod;
  isLoading: boolean;
  couponInputProps: UseFormRegisterReturn;
  couponErrorMessage?: string;
  appliedCoupon: string | null;
  autoRenewEnabled: boolean;
  autoRenewErrorMessage?: string;
  onSelectPlanCode: (planCode: string) => void;
  onApplyCoupon: () => void;
  onToggleAutoRenew: () => void;
}) => {
  const t = useTranslations('Billing');
  const isDirectDebit = props.paymentMethod === 'DIRECT_DEBIT';
  const switchTrackClass = resolveAutoRenewSwitchClass(isDirectDebit, props.autoRenewEnabled);

  return (
    <section className="flex flex-col gap-3.5 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] lg:col-span-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold tracking-[0.12em] text-[#0E7C6B] uppercase">
          {t('order_eyebrow')}
        </span>
        <Badge variant={props.selectedPlan.tier === 'PRO' ? 'warning' : 'discount'}>
          {props.selectedPlan.tier}
        </Badge>
      </div>

      <div className="flex items-center gap-3">
        <FeatureIcon name="gift-card" size={44} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-[#1C1F26]">{props.selectedPlan.name}</p>
          <p className="text-xs font-medium text-[#5B6170]">
            {props.selectedPlan.billingCycleDays >= 365
              ? t('compare_cycle_365_days')
              : t('compare_cycle_30_days')}
          </p>
        </div>
      </div>

      {props.paidPlans.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {props.paidPlans.map((plan) => {
            const isCurrent = plan.code === props.selectedPlan.code;
            return (
              <button
                key={plan.code}
                type="button"
                disabled={props.isLoading}
                onClick={() => {
                  props.onSelectPlanCode(plan.code);
                }}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                  isCurrent
                    ? 'bg-[#0E7C6B] text-white'
                    : 'border border-[#DAD6CE] bg-[#F7F5F0] text-[#1C1F26] hover:bg-[#E2F1EE]'
                }`}
              >
                {plan.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-[#5B6170]">{t('order_price_label')}</span>
          <span className="font-bold text-[#1C1F26]">
            {formatCurrencyVnd(props.selectedPlan.price)}
          </span>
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
          {formatCurrencyVnd(props.selectedPlan.price)}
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
            {isDirectDebit ? t('autorenew_dd_desc') : t('autorenew_vietqr_disabled_desc')}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          disabled={!isDirectDebit || props.isLoading}
          aria-checked={isDirectDebit && props.autoRenewEnabled}
          aria-label={t('autorenew_title')}
          onClick={props.onToggleAutoRenew}
          className={`relative inline-flex h-6.5 w-11 shrink-0 rounded-full transition-colors ${switchTrackClass}`}
        >
          <span
            className={`mt-[3px] inline-block h-5 w-5 rounded-full bg-white transition-transform ${
              isDirectDebit && props.autoRenewEnabled ? 'translate-x-[21px]' : 'translate-x-[3px]'
            }`}
          />
        </button>
      </div>
      {props.autoRenewErrorMessage && (
        <p className="text-xs font-semibold text-[#C2321F]" role="alert">
          {props.autoRenewErrorMessage}
        </p>
      )}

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
 * Resolves the display order code across reconciled detail, active checkout, and query parameters.
 *
 * @param options - Order sources in priority order.
 * @returns Non-empty order code string.
 */
const resolvePendingOrderCode = (options: {
  orderDetail: CheckoutOrderDetailResponseDto | null;
  activeCheckout: CheckoutSubscriptionResponseDto | null;
  initialOrderId: string | undefined;
  initialPaymentId: string | undefined;
}): string => {
  if (options.orderDetail) {
    return options.orderDetail.orderCode;
  }
  if (options.activeCheckout) {
    return options.activeCheckout.orderCode;
  }
  return options.initialOrderId ?? options.initialPaymentId ?? 'GM-ORDER';
};

/**
 * Extracts the best available QR image URL or base64 data URI from a single checkout order record.
 *
 * @param source - Order detail or active checkout payload.
 * @returns QR image URL/data URI or `null`.
 */
const pickQrFromOrderSource = (
  source: CheckoutOrderDetailResponseDto | CheckoutSubscriptionResponseDto | null,
): string | null => {
  if (!source) {
    return null;
  }
  return (
    source.paymentLink?.qrCodeImage ??
    source.qrCodeImage ??
    source.paymentLink?.qrCodeUrl ??
    source.qrCodeUrl ??
    null
  );
};

/**
 * Resolves the live QR image URL/data URI from reconciled order detail or active checkout response.
 *
 * @param orderDetail - Reconciled order detail, if available.
 * @param activeCheckout - Newly created checkout order response, if available.
 * @returns Dynamic QR image URL/data URI or `null`.
 */
const resolvePendingQrCodeUrl = (
  orderDetail: CheckoutOrderDetailResponseDto | null,
  activeCheckout: CheckoutSubscriptionResponseDto | null,
): string | null => pickQrFromOrderSource(orderDetail) ?? pickQrFromOrderSource(activeCheckout);

/**
 * Resolves the receiving bank name returned by Tingee VietQR.
 *
 * @param orderDetail - Reconciled order detail, if available.
 * @param activeCheckout - Newly created checkout order response, if available.
 * @returns Bank code/name or `null`.
 */
const resolvePendingBankName = (
  orderDetail: CheckoutOrderDetailResponseDto | null,
  activeCheckout: CheckoutSubscriptionResponseDto | null,
): string | null =>
  orderDetail?.paymentLink?.bankName ??
  orderDetail?.bankName ??
  activeCheckout?.paymentLink?.bankName ??
  activeCheckout?.bankName ??
  null;

/**
 * Resolves the receiving account number returned by Tingee VietQR.
 *
 * @param orderDetail - Reconciled order detail, if available.
 * @param activeCheckout - Newly created checkout order response, if available.
 * @returns Account number string or `null`.
 */
const resolvePendingQrAccount = (
  orderDetail: CheckoutOrderDetailResponseDto | null,
  activeCheckout: CheckoutSubscriptionResponseDto | null,
): string | null =>
  orderDetail?.paymentLink?.qrAccount ??
  orderDetail?.qrAccount ??
  activeCheckout?.paymentLink?.qrAccount ??
  activeCheckout?.qrAccount ??
  null;

/**
 * Resolves the exact NAPAS transfer content returned by backend, falling back to `orderCode`.
 *
 * @param orderDetail - Reconciled order detail, if available.
 * @param activeCheckout - Newly created checkout order response, if available.
 * @param fallbackOrderCode - Resolved order code fallback.
 * @returns Transfer content string for manual bank transfer.
 */
const resolvePendingTransferContent = (
  orderDetail: CheckoutOrderDetailResponseDto | null,
  activeCheckout: CheckoutSubscriptionResponseDto | null,
  fallbackOrderCode: string,
): string =>
  orderDetail?.paymentLink?.transferContent ??
  orderDetail?.transferContent ??
  activeCheckout?.paymentLink?.transferContent ??
  activeCheckout?.transferContent ??
  fallbackOrderCode;

/**
 * Resolves the external Tingee hosted checkout URL (only valid `https://` links).
 *
 * @param orderDetail - Reconciled order detail, if available.
 * @param activeCheckout - Newly created checkout order response, if available.
 * @returns Hosted checkout URL or `null`.
 */
const resolvePendingCheckoutUrl = (
  orderDetail: CheckoutOrderDetailResponseDto | null,
  activeCheckout: CheckoutSubscriptionResponseDto | null,
): string | null => {
  const candidate =
    orderDetail?.paymentLink?.checkoutUrl ??
    orderDetail?.checkoutUrl ??
    activeCheckout?.paymentLink?.checkoutUrl ??
    activeCheckout?.checkoutUrl ??
    null;
  return candidate?.startsWith('https://') ? candidate : null;
};

/**
 * Resolves the ISO expiration timestamp from order detail or active checkout response.
 *
 * @param orderDetail - Reconciled order detail, if available.
 * @param activeCheckout - Newly created checkout order response, if available.
 * @returns ISO expiration string or `null`.
 */
const resolvePendingExpiresAt = (
  orderDetail: CheckoutOrderDetailResponseDto | null,
  activeCheckout: CheckoutSubscriptionResponseDto | null,
): string | null => {
  if (orderDetail) {
    return orderDetail.paymentLink?.expiresAt ?? orderDetail.expiresAt;
  }
  if (activeCheckout) {
    return activeCheckout.paymentLink?.expiresAt ?? activeCheckout.expiresAt;
  }
  return null;
};

/**
 * Resolves consolidated display properties for the pending reconciliation view.
 *
 * @param options - Active checkout response, reconciled order detail, and URL fallback identifiers.
 * @returns Unified order display state for `PaymentPendingPanel`.
 */
const resolvePendingViewData = (options: {
  activeCheckout: CheckoutSubscriptionResponseDto | null;
  orderDetail: CheckoutOrderDetailResponseDto | null;
  fallbackPlanPrice: number;
  initialOrderId: string | undefined;
  initialPaymentId: string | undefined;
}): {
  orderCode: string;
  paymentMethod: CheckoutPaymentMethod;
  amountVnd: number;
  qrCodeUrl: string | null;
  bankName: string | null;
  qrAccount: string | null;
  transferContent: string;
  checkoutUrl: string | null;
  expiresAt: string | null;
  orderStatus: CheckoutOrderStatus;
} => {
  const detail = options.orderDetail;
  const active = options.activeCheckout;
  const orderCode = resolvePendingOrderCode(options);

  return {
    orderCode,
    paymentMethod: detail?.paymentMethod ?? active?.paymentMethod ?? 'BANK_TRANSFER',
    amountVnd: detail?.amount ?? active?.amount ?? options.fallbackPlanPrice,
    qrCodeUrl: resolvePendingQrCodeUrl(detail, active),
    bankName: resolvePendingBankName(detail, active),
    qrAccount: resolvePendingQrAccount(detail, active),
    transferContent: resolvePendingTransferContent(detail, active, orderCode),
    checkoutUrl: resolvePendingCheckoutUrl(detail, active),
    expiresAt: resolvePendingExpiresAt(detail, active),
    orderStatus: detail?.status ?? active?.status ?? 'PENDING',
  };
};

/**
 * Renders the main 3-column checkout form (`V1-Checkout.html`) when not in pending reconciliation mode.
 *
 * @param props - Checkout state, form bindings, Mandate state, and user interaction handlers.
 * @returns Responsive 3-column checkout view.
 */
const CheckoutThreeColumnStep = (props: {
  selectedMethod: CheckoutPaymentMethod;
  activeMandateId: string;
  paidPlans: SubscriptionPlanDto[];
  selectedPlan: SubscriptionPlanDto;
  directDebitMandate: DirectDebitMandateStatusResponseDto | null;
  isLoading: boolean;
  isDirectDebitLoading: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  copiedField: string | null;
  couponInputProps: UseFormRegisterReturn;
  couponErrorMessage?: string;
  appliedCoupon: string | null;
  autoRenewEnabled: boolean;
  autoRenewErrorMessage?: string;
  mandateFieldError?: string;
  onFormSubmit: (event?: React.BaseSyntheticEvent) => void;
  onSelectMethod: (method: CheckoutPaymentMethod) => void;
  onPrimaryCheckoutClick: () => void;
  onCopyText: (fieldKey: string, value: string) => void;
  onDismissError: () => void;
  onGoManageSubscription: () => void;
  onOpenDirectDebitModal: () => void;
  onRefreshMandate: () => void;
  onUnlinkMandate: () => void;
  onSelectPlanCode: (planCode: string) => void;
  onApplyCoupon: () => void;
  onToggleAutoRenew: () => void;
}) => {
  const t = useTranslations('Billing');
  const isVietQrSelected = props.selectedMethod === 'BANK_TRANSFER';

  let primaryCtaText = t('btn_create_vietqr_order');
  if (!isVietQrSelected) {
    primaryCtaText = props.activeMandateId
      ? t('btn_pay_with_direct_debit')
      : t('dd_open_modal_btn');
  }

  const methodOptions: {
    id: CheckoutPaymentMethod;
    title: string;
    description: string;
  }[] = [
    {
      id: 'BANK_TRANSFER',
      title: t('method_vietqr_title'),
      description: t('method_vietqr_desc'),
    },
    {
      id: 'DIRECT_DEBIT',
      title: t('method_direct_debit_title'),
      description: t('method_direct_debit_desc'),
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
      <BackButton fallbackHref="/goi-cao-cap" label={t('back_to_plans')} />

      <div>
        <span className="text-xs font-bold tracking-[0.12em] text-[#0E7C6B] uppercase">
          {t('checkout_eyebrow')}
        </span>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-[34px] sm:leading-10">
          {t('checkout_title')}
        </h1>
      </div>

      <CheckoutErrorBanner
        errorCode={props.errorCode}
        errorMessage={props.errorMessage}
        onDismiss={props.onDismissError}
        onGoManageSubscription={props.onGoManageSubscription}
        onOpenDirectDebitModal={props.onOpenDirectDebitModal}
        onRefreshMandate={props.onRefreshMandate}
      />

      <form
        onSubmit={props.onFormSubmit}
        noValidate
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        <section className="flex flex-col gap-3.5 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] lg:col-span-3">
          <h2 className="text-xl font-bold tracking-tight text-[#1C1F26]">
            {t('method_section_title')}
          </h2>

          {methodOptions.map((methodOption) => {
            const isSelected = props.selectedMethod === methodOption.id;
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
                    props.onSelectMethod(methodOption.id);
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

        <section className="flex flex-col gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)] lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold tracking-tight text-[#1C1F26]">
              {isVietQrSelected ? t('scan_qr_title') : t('method_direct_debit_title')}
            </h2>
            <Badge variant="primary">TINGEE</Badge>
          </div>

          {isVietQrSelected ? (
            <VietQrTransferDetails
              amountVnd={props.selectedPlan.price}
              qrExpiresInMinutes={15}
              copiedField={props.copiedField}
              onCopyText={props.onCopyText}
            />
          ) : (
            <DirectDebitMethodPanel
              mandate={props.directDebitMandate}
              isDirectDebitLoading={props.isDirectDebitLoading}
              mandateFieldError={props.mandateFieldError}
              onOpenAuthorizeModal={props.onOpenDirectDebitModal}
              onRefreshMandate={props.onRefreshMandate}
              onUnlinkMandate={props.onUnlinkMandate}
            />
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={props.isLoading}
            loadingText={t('btn_processing')}
            onClick={props.onPrimaryCheckoutClick}
          >
            {primaryCtaText}
          </Button>
        </section>

        <CheckoutOrderSummary
          paidPlans={props.paidPlans}
          selectedPlan={props.selectedPlan}
          paymentMethod={props.selectedMethod}
          isLoading={props.isLoading}
          couponInputProps={props.couponInputProps}
          couponErrorMessage={props.couponErrorMessage}
          appliedCoupon={props.appliedCoupon}
          autoRenewEnabled={props.autoRenewEnabled}
          autoRenewErrorMessage={props.autoRenewErrorMessage}
          onSelectPlanCode={props.onSelectPlanCode}
          onApplyCoupon={props.onApplyCoupon}
          onToggleAutoRenew={props.onToggleAutoRenew}
        />
      </form>
    </div>
  );
};

/**
 * Resolves paid subscription plans from Redux catalog or falls back to `DEFAULT_SUBSCRIPTION_PLANS`.
 *
 * @param plans - Catalog plans currently loaded in Redux.
 * @returns Non-empty list of paid plans (`PLUS` / `PRO`).
 */
const resolvePaidCatalogPlans = (plans: SubscriptionPlanDto[]): SubscriptionPlanDto[] => {
  const catalogPaidPlans = plans.filter((plan) => plan.tier !== 'FREE' && plan.price > 0);
  if (catalogPaidPlans.length > 0) {
    return catalogPaidPlans;
  }
  return DEFAULT_SUBSCRIPTION_PLANS.filter((plan) => plan.tier !== 'FREE');
};

/**
 * Resolves the active `mandateId` string when the user already holds an `ACTIVE` Direct Debit mandate.
 *
 * @param mandate - Reconciled Direct Debit mandate status from Redux.
 * @returns Active `mandateId` string, or empty string when not active.
 */
const resolveActiveMandateId = (mandate: DirectDebitMandateStatusResponseDto | null): string => {
  if (mandate?.hasMandate && mandate.status === 'ACTIVE' && mandate.mandateId) {
    return mandate.mandateId;
  }
  return '';
};

/**
 * Resolves the currently selected paid plan from `paidPlans` with a safe non-null fallback.
 *
 * @param paidPlans - Available paid subscription plans.
 * @param selectedPlanCode - Selected plan code from form state.
 * @returns Matched paid plan or default Plus plan fallback.
 */
const resolveSelectedPaidPlan = (
  paidPlans: SubscriptionPlanDto[],
  selectedPlanCode: string,
): SubscriptionPlanDto =>
  paidPlans.find((plan) => plan.code === selectedPlanCode) ?? paidPlans[0] ?? FALLBACK_PLUS_PLAN;

/**
 * Determines whether the 5-second background reconciliation poller should remain active.
 *
 * @param options - Pending step state, order identifiers, verified payment status, and order status.
 * @returns `true` while waiting for backend verification on an active non-terminal order.
 */
const resolveShouldAutoPollOrder = (options: {
  isPendingStepOpen: boolean;
  orderDetailId: string | undefined;
  activeCheckoutId: string | undefined;
  initialOrderId: string | undefined;
  initialPaymentId: string | undefined;
  isVerified: boolean;
  orderStatus: CheckoutOrderStatus;
}): boolean => {
  if (!options.isPendingStepOpen || options.isVerified) {
    return false;
  }
  if (isTerminalFailureStatus(options.orderStatus)) {
    return false;
  }
  const trackableId =
    options.orderDetailId ??
    options.activeCheckoutId ??
    options.initialOrderId ??
    options.initialPaymentId;
  return Boolean(trackableId);
};

/**
 * Builds the optional Direct Debit status refresh query when URL search params contain mandate identifiers.
 *
 * @param initialMandateId - Optional `mandateId` from returnUrl.
 * @param initialProviderRequestId - Optional `providerRequestId` from returnUrl.
 * @returns Status query object when either identifier is present, otherwise `null`.
 */
const buildInitialMandateQuery = (
  initialMandateId: string | undefined,
  initialProviderRequestId: string | undefined,
): DirectDebitMandateStatusQueryDto | null => {
  if (!initialMandateId && !initialProviderRequestId) {
    return null;
  }
  return {
    mandateId: initialMandateId,
    providerRequestId: initialProviderRequestId,
    refreshFromProvider: 'true',
  };
};

/**
 * Renders the 3-column Premium checkout screen, in-place pending reconciliation panel,
 * Tingee Direct Debit authorization modal, and verified payment celebration modal.
 *
 * @param props - Initial query parameters (`planCode`, legacy `plan`, `orderId`, `paymentId`, `mandateId`, `providerRequestId`).
 * @returns Complete `/thanh-toan` client experience without creating extra pages.
 */
export const BillingCheckoutView = (props: {
  initialPlanCode?: string;
  initialLegacyPlan: PaidBillingPlanId;
  initialOrderId?: string;
  initialPaymentId?: string;
  initialMandateId?: string;
  initialProviderRequestId?: string;
}) => {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const billing = useAppSelector((state) => state.billing);
  const paidPlans = resolvePaidCatalogPlans(billing.plans);

  const resolvedDefaultPlanCode = resolveInitialPlanCode({
    initialPlanCode: props.initialPlanCode,
    selectedPlanCode: billing.selectedPlanCode,
    initialLegacyPlan: props.initialLegacyPlan,
    paidPlans,
  });

  const hasInitialOrderQuery = Boolean(props.initialOrderId ?? props.initialPaymentId);
  const initialMandateQuery = buildInitialMandateQuery(
    props.initialMandateId,
    props.initialProviderRequestId,
  );
  const hasInitialMandateQuery = initialMandateQuery !== null;

  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isPendingStepOpen, setIsPendingStepOpen] = useState(hasInitialOrderQuery);
  const [isDirectDebitModalOpen, setIsDirectDebitModalOpen] = useState(hasInitialMandateQuery);
  const [isMandateRedirectVerifyMode, setIsMandateRedirectVerifyMode] =
    useState(hasInitialMandateQuery);
  const [checkoutIdempotencyKey, setCheckoutIdempotencyKey] = useState(() =>
    createIdempotencyKey('chk'),
  );
  const [directDebitIdempotencyKey, setDirectDebitIdempotencyKey] = useState(() =>
    createIdempotencyKey('dd'),
  );
  const [dismissedSuccessOrderCode, setDismissedSuccessOrderCode] = useState<string | null>(null);

  const form = useForm<BillingCheckoutFormValues>({
    resolver: zodResolver(BillingCheckoutValidation),
    defaultValues: {
      planCode: resolvedDefaultPlanCode,
      paymentMethod: hasInitialMandateQuery ? 'DIRECT_DEBIT' : 'BANK_TRANSFER',
      provider: 'TINGEE',
      mandateId: '',
      autoRenewConsent: false,
      couponCode: '',
    },
  });

  useEffect(() => {
    const mandateQuery = buildInitialMandateQuery(
      props.initialMandateId,
      props.initialProviderRequestId,
    );

    void dispatch(fetchSubscriptionPlans());
    void dispatch(fetchMySubscription());
    void dispatch(fetchDirectDebitBanks());
    void dispatch(fetchDirectDebitMandateStatus(mandateQuery ?? undefined));

    if (props.initialOrderId) {
      void dispatch(reconcileCheckoutOrder({ orderId: props.initialOrderId, reconcile: true }));
    } else if (props.initialPaymentId) {
      void dispatch(reconcilePaymentStatus({ paymentId: props.initialPaymentId, reconcile: true }));
    }
  }, [
    dispatch,
    props.initialMandateId,
    props.initialOrderId,
    props.initialPaymentId,
    props.initialProviderRequestId,
  ]);

  const selectedPlanCode = useWatch({ control: form.control, name: 'planCode' });
  const selectedMethod = useWatch({ control: form.control, name: 'paymentMethod' });
  const autoRenewConsent = useWatch({ control: form.control, name: 'autoRenewConsent' });
  const couponInput = useWatch({ control: form.control, name: 'couponCode' });

  const activeMandateId = resolveActiveMandateId(billing.directDebitMandate);
  const selectedPlan = resolveSelectedPaidPlan(paidPlans, selectedPlanCode);

  const verifiedSummary = resolveVerifiedPaymentSummary({
    orderDetail: billing.checkoutOrderDetail,
    paymentStatus: billing.paymentStatusDetail,
    fallbackPlan: selectedPlan,
    subscriptionExpiresAt: billing.mySubscription?.expiresAt,
  });

  const isSuccessModalOpen =
    verifiedSummary !== null && dismissedSuccessOrderCode !== verifiedSummary.orderCode;

  const handleCopyText = (fieldKey: string, value: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedField(fieldKey);
  };

  const handleSelectPlanCode = (nextPlanCode: string) => {
    form.setValue('planCode', nextPlanCode, { shouldValidate: true });
    dispatch(selectSubscriptionPlanCode(nextPlanCode));
    const matched = paidPlans.find((plan) => plan.code === nextPlanCode);
    if (matched) {
      dispatch(selectBillingPlan(matched.billingCycleDays >= 365 ? 'yearly' : 'monthly'));
    }
    setCheckoutIdempotencyKey(createIdempotencyKey('chk'));
  };

  const handleSelectMethod = (method: CheckoutPaymentMethod) => {
    dispatch(clearBillingError());
    form.setValue('paymentMethod', method, { shouldValidate: false });
    if (method === 'BANK_TRANSFER') {
      form.setValue('autoRenewConsent', false, { shouldValidate: false });
      form.clearErrors(['mandateId', 'autoRenewConsent']);
    } else if (activeMandateId) {
      form.setValue('mandateId', activeMandateId, { shouldValidate: true });
      form.setValue('autoRenewConsent', true, { shouldValidate: false });
    }
    setCheckoutIdempotencyKey(createIdempotencyKey('chk'));
  };

  const handleOpenDirectDebitModal = () => {
    dispatch(resetDirectDebitAuthResult());
    setIsMandateRedirectVerifyMode(false);
    setDirectDebitIdempotencyKey(createIdempotencyKey('dd'));
    setIsDirectDebitModalOpen(true);
  };

  const handleApplyCoupon = async () => {
    const isValid = await form.trigger('couponCode');
    const trimmed = (couponInput ?? '').trim();
    setAppliedCoupon(isValid && trimmed.length > 0 ? trimmed.toUpperCase() : null);
  };

  const handleReconcileCurrentOrder = () => {
    const targetOrderId =
      billing.checkoutOrderDetail?.orderId ??
      billing.activeCheckout?.orderId ??
      props.initialOrderId;
    if (targetOrderId) {
      void dispatch(reconcileCheckoutOrder({ orderId: targetOrderId, reconcile: true }));
      return;
    }

    if (props.initialPaymentId) {
      void dispatch(reconcilePaymentStatus({ paymentId: props.initialPaymentId, reconcile: true }));
    }
  };

  const handleCheckoutSubmit = async (values: BillingCheckoutFormValues) => {
    const origin = typeof window === 'undefined' ? '' : window.location.origin;
    const baseReturnUrl = `${origin}/thanh-toan?planCode=${encodeURIComponent(values.planCode)}`;
    const result = await dispatch(
      createSubscriptionCheckout({
        planCode: values.planCode,
        provider: 'TINGEE',
        paymentMethod: values.paymentMethod,
        mandateId: values.paymentMethod === 'DIRECT_DEBIT' ? values.mandateId : undefined,
        autoRenewConsent: values.paymentMethod === 'DIRECT_DEBIT' ? values.autoRenewConsent : false,
        returnUrl: baseReturnUrl,
        cancelUrl: baseReturnUrl,
        idempotencyKey: checkoutIdempotencyKey,
      }),
    );

    if (result.payload && 'orderId' in result.payload) {
      setIsPendingStepOpen(true);
      void dispatch(reconcileCheckoutOrder({ orderId: result.payload.orderId, reconcile: true }));
      return;
    }

    if (
      result.payload &&
      'errorCode' in result.payload &&
      result.payload.errorCode === 'IDEMPOTENCY_KEY_REUSED'
    ) {
      setCheckoutIdempotencyKey(createIdempotencyKey('chk'));
    }
  };

  const handlePrimaryCheckoutClick = () => {
    if (selectedMethod === 'DIRECT_DEBIT') {
      if (!activeMandateId) {
        handleOpenDirectDebitModal();
        return;
      }
      form.setValue('mandateId', activeMandateId, { shouldValidate: true });
    } else {
      form.setValue('autoRenewConsent', false, { shouldValidate: false });
    }

    void form.handleSubmit(handleCheckoutSubmit)();
  };

  const handleAuthorizeSubmit = async (payload: AuthorizeDirectDebitMandateRequestDto) => {
    const result = await dispatch(authorizeDirectDebitMandate(payload));
    if (
      result.payload &&
      'errorCode' in result.payload &&
      result.payload.errorCode === 'IDEMPOTENCY_KEY_REUSED'
    ) {
      setDirectDebitIdempotencyKey(createIdempotencyKey('dd'));
    }
  };

  const handleUnlinkMandate = async () => {
    const result = await dispatch(
      unlinkDirectDebitMandate({
        mandateId: billing.directDebitMandate?.mandateId ?? undefined,
      }),
    );
    if (result.meta.requestStatus === 'fulfilled') {
      form.setValue('mandateId', '', { shouldValidate: false });
      form.setValue('autoRenewConsent', false, { shouldValidate: false });
    }
  };

  const pendingViewData = resolvePendingViewData({
    activeCheckout: billing.activeCheckout,
    orderDetail: billing.checkoutOrderDetail,
    fallbackPlanPrice: selectedPlan.price,
    initialOrderId: props.initialOrderId,
    initialPaymentId: props.initialPaymentId,
  });

  const shouldAutoPoll = resolveShouldAutoPollOrder({
    isPendingStepOpen,
    orderDetailId: billing.checkoutOrderDetail?.orderId,
    activeCheckoutId: billing.activeCheckout?.orderId,
    initialOrderId: props.initialOrderId,
    initialPaymentId: props.initialPaymentId,
    isVerified: verifiedSummary !== null,
    orderStatus: pendingViewData.orderStatus,
  });

  const refreshMandateFromProvider = () => {
    void dispatch(
      fetchDirectDebitMandateStatus({
        mandateId: billing.directDebitMandate?.mandateId ?? undefined,
        providerRequestId: billing.directDebitMandate?.providerRequestId ?? undefined,
        refreshFromProvider: 'true',
      }),
    );
  };

  return (
    <>
      {verifiedSummary && (
        <VerifiedSubscriptionSyncTrigger
          onSync={() => {
            void dispatch(fetchMySubscription());
          }}
        />
      )}

      {isPendingStepOpen ? (
        <PaymentPendingPanel
          orderCode={pendingViewData.orderCode}
          paymentMethod={pendingViewData.paymentMethod}
          amountVnd={pendingViewData.amountVnd}
          qrCodeUrl={pendingViewData.qrCodeUrl}
          bankName={pendingViewData.bankName}
          qrAccount={pendingViewData.qrAccount}
          transferContent={pendingViewData.transferContent}
          checkoutUrl={pendingViewData.checkoutUrl}
          expiresAt={pendingViewData.expiresAt}
          orderStatus={pendingViewData.orderStatus}
          shouldAutoPoll={shouldAutoPoll}
          isReconciling={billing.reconcileStatus === 'loading'}
          errorCode={billing.errorCode}
          errorMessage={billing.errorMessage}
          copiedField={copiedField}
          onCopyText={handleCopyText}
          onDismissError={() => {
            dispatch(clearBillingError());
          }}
          onBack={() => {
            dispatch(resetActiveCheckout());
            dispatch(clearBillingError());
            setCheckoutIdempotencyKey(createIdempotencyKey('chk'));
            setIsPendingStepOpen(false);
          }}
          onReconcileNow={handleReconcileCurrentOrder}
          onGoManageSubscription={() => {
            router.push('/quan-ly-goi');
          }}
          onOpenDirectDebitModal={handleOpenDirectDebitModal}
          onRefreshMandate={refreshMandateFromProvider}
        />
      ) : (
        <CheckoutThreeColumnStep
          selectedMethod={selectedMethod}
          activeMandateId={activeMandateId}
          paidPlans={paidPlans}
          selectedPlan={selectedPlan}
          directDebitMandate={billing.directDebitMandate}
          isLoading={billing.status === 'loading'}
          isDirectDebitLoading={billing.directDebitStatus === 'loading'}
          errorCode={billing.errorCode}
          errorMessage={billing.errorMessage}
          copiedField={copiedField}
          couponInputProps={form.register('couponCode')}
          couponErrorMessage={form.formState.errors.couponCode?.message}
          appliedCoupon={appliedCoupon}
          autoRenewEnabled={autoRenewConsent}
          autoRenewErrorMessage={form.formState.errors.autoRenewConsent?.message}
          mandateFieldError={form.formState.errors.mandateId?.message}
          onFormSubmit={(event) => {
            void form.handleSubmit(handleCheckoutSubmit)(event);
          }}
          onSelectMethod={handleSelectMethod}
          onPrimaryCheckoutClick={handlePrimaryCheckoutClick}
          onCopyText={handleCopyText}
          onDismissError={() => {
            dispatch(clearBillingError());
          }}
          onGoManageSubscription={() => {
            router.push('/quan-ly-goi');
          }}
          onOpenDirectDebitModal={handleOpenDirectDebitModal}
          onRefreshMandate={refreshMandateFromProvider}
          onUnlinkMandate={() => {
            void handleUnlinkMandate();
          }}
          onSelectPlanCode={handleSelectPlanCode}
          onApplyCoupon={() => {
            void handleApplyCoupon();
          }}
          onToggleAutoRenew={() => {
            if (selectedMethod === 'DIRECT_DEBIT') {
              form.setValue('autoRenewConsent', !autoRenewConsent, { shouldValidate: true });
            }
          }}
        />
      )}

      <DirectDebitAuthorizeModal
        isOpen={isDirectDebitModalOpen}
        planCode={selectedPlan.code}
        idempotencyKey={directDebitIdempotencyKey}
        initialVerifyFromMandate={isMandateRedirectVerifyMode}
        supportedBanks={billing.directDebitBanks}
        mandateStatus={billing.directDebitMandate}
        authResult={billing.directDebitAuthResult}
        directDebitStatus={billing.directDebitStatus}
        errorCode={billing.directDebitErrorCode}
        errorMessage={billing.directDebitErrorMessage}
        onClose={() => {
          setIsDirectDebitModalOpen(false);
          setIsMandateRedirectVerifyMode(false);
          dispatch(clearDirectDebitError());
        }}
        onDismissError={() => {
          dispatch(clearDirectDebitError());
        }}
        onReloadBanks={() => {
          void dispatch(fetchDirectDebitBanks());
        }}
        onSubmitAuthorize={(payload) => {
          void handleAuthorizeSubmit(payload);
        }}
        onRefreshStatus={(query) => {
          void dispatch(fetchDirectDebitMandateStatus(query));
        }}
      />

      <PaymentSuccessModal
        isOpen={isSuccessModalOpen}
        summary={verifiedSummary}
        onClose={() => {
          if (verifiedSummary) {
            setDismissedSuccessOrderCode(verifiedSummary.orderCode);
          }
        }}
      />
    </>
  );
};
