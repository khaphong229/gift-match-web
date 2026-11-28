'use client';

/**
 * BillingCheckoutView — Màn hình thanh toán QR payOS 2 cột (`/thanh-toan`, `SVC-5`).
 *
 * Bố cục thống nhất:
 * - Cột trái: Mã QR payOS thực, thông tin chuyển khoản kèm sao chép nhanh, đếm ngược `expiresAt`,
 *   trạng thái đối soát tự động mỗi 5 giây (`reconcile=true`) và nút kiểm tra ngay.
 * - Cột phải: Bảng tính tiền chi tiết gồm Tiền gốc, Mã giảm giá, Thuế VAT và Giá cuối cùng,
 *   kèm nút mở hộp thoại nhập/đổi mã giảm giá để tạo lại mã QR theo giá mới.
 * - Chỉ mở `PaymentSuccessModal` khi backend xác thực `isVerifiedPaid === true`.
 */

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AppIcon, CheckIcon, FeatureIcon } from '@/components/icons';
import { BackButton, Badge, Button, InlineAlert, Toast } from '@/components/ui';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import {
  CLIENT_BILLING_CARD_CLASS,
  CLIENT_BILLING_CONTAINER_CLASS,
  CLIENT_BILLING_EYEBROW_CLASS,
  CLIENT_BILLING_PAGE_TITLE_CLASS,
} from '@/features/billing/constants/clientLayout';
import {
  clearBillingError,
  clearCheckoutVoucher,
  createSubscriptionCheckout,
  fetchMySubscription,
  fetchSubscriptionPlans,
  previewCheckoutVoucher,
  reconcileCheckoutOrder,
  reconcilePaymentStatus,
  selectBillingPlan,
  selectSubscriptionPlanCode,
} from '@/features/billing/slices/billingSlice';
import type {
  AppliedCheckoutVoucherDto,
  CheckoutOrderDetailResponseDto,
  CheckoutOrderStatus,
  CheckoutSubscriptionResponseDto,
  PaidBillingPlanId,
  PreviewCheckoutVoucherResponseDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionTier,
} from '@/features/billing/types';
import {
  calculateRemainingSeconds,
  calculateSubscriptionVatPricing,
  createIdempotencyKey,
  DEFAULT_SUBSCRIPTION_VAT_RATE,
  formatCountdownMmSs,
  formatDateTimeVi,
  isTerminalFailureStatus,
  resolveVerifiedPaymentSummary,
} from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { PaymentSuccessModal } from './PaymentSuccessModal';
import { SubscriptionManageModal } from './SubscriptionManageModal';
import { UpgradeVoucherModal } from './UpgradeVoucherModal';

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

const FALLBACK_PAID_PLAN: SubscriptionPlanDto = {
  id: 2,
  code: 'PRO_MONTHLY',
  tier: 'PRO',
  name: 'GiftMatch Pro',
  description: 'Trải nghiệm trọn vẹn với hạn mức cao, không quảng cáo và xu thưởng mỗi chu kỳ.',
  price: 149_000,
  currency: 'VND',
  billingCycleDays: 30,
  features: {
    maxRecipients: 100,
    dailyFreeSpins: 5,
    bonusCoins: 800,
    adFree: true,
    aiDeepInsights: true,
    prioritySupport: true,
  },
};

const VIETQR_BANK_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  MBB: 'MBBank (MB)',
  MB: 'MBBank (MB)',
  '970422': 'MBBank (MB)',
  VCB: 'Vietcombank (VCB)',
  '970436': 'Vietcombank (VCB)',
  BIDV: 'BIDV',
  '970418': 'BIDV',
  TCB: 'Techcombank (TCB)',
  '970407': 'Techcombank (TCB)',
  ACB: 'ACB',
  '970416': 'ACB',
  VPB: 'VPBank (VPB)',
  '970432': 'VPBank (VPB)',
  TPB: 'TPBank (TPB)',
  '970423': 'TPBank (TPB)',
  OCB: 'OCB',
  '970448': 'OCB',
  HDB: 'HDBank (HDB)',
  '970437': 'HDBank (HDB)',
  CTG: 'VietinBank (CTG)',
  '970415': 'VietinBank (CTG)',
  STB: 'Sacombank (STB)',
  '970403': 'Sacombank (STB)',
  VIB: 'VIB',
  '970441': 'VIB',
  SHB: 'SHB',
  '970443': 'SHB',
  VBA: 'Agribank',
  AGRIBANK: 'Agribank',
  '970405': 'Agribank',
};

type CheckoutOrderSource = CheckoutOrderDetailResponseDto | CheckoutSubscriptionResponseDto;

type ResolvedOrderQrData = {
  orderId: string;
  orderCode: string;
  amountVnd: number;
  qrCodeUrl: string | null;
  bankName: string | null;
  accountName: string | null;
  qrAccount: string | null;
  transferContent: string;
  expiresAt: string | null;
  orderStatus: CheckoutOrderStatus;
};

type ResolvedCheckoutPricing = {
  planName: string;
  planTier: SubscriptionTier;
  billingCycleDays: number;
  originalAmount: number;
  discountAmount: number;
  vatRate: number;
  taxAmount: number;
  finalAmount: number;
  originalTotalWithVat: number;
  appliedVoucher: AppliedCheckoutVoucherDto | null;
};

/**
 * Returns the first non-empty string in an ordered candidate list.
 *
 * @param values - Candidate nullable strings in priority order.
 * @returns First non-empty string, or `null`.
 */
const pickFirstString = (values: (string | null | undefined)[]): string | null => {
  for (const value of values) {
    if (typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return null;
};

/**
 * Returns the first finite number in an ordered candidate list.
 *
 * @param values - Candidate numbers in priority order.
 * @param fallback - Default numeric value when all candidates are undefined.
 * @returns First defined finite number, or `fallback`.
 */
const pickFirstNumber = (values: (number | undefined)[], fallback: number): number => {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  return fallback;
};

/**
 * Resolves the initial paid `planCode` from URL params, Redux selection, or legacy cycle hint.
 *
 * @param options - Route planCode, stored planCode, legacy cycle ID, and paid catalog plans.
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

  return options.paidPlans[0]?.code ?? 'PRO_MONTHLY';
};

/**
 * Formats a bank code, BIN, or name returned by payOS into a readable bank display name.
 *
 * @param bankName - Raw bank code, BIN, or name from backend payload.
 * @returns Readable bank name or `'payOS VietQR'` fallback.
 */
const formatPayosBankName = (bankName: string | null): string => {
  const trimmed = bankName?.trim();
  if (!trimmed) {
    return 'payOS VietQR';
  }
  const upper = trimmed.toUpperCase();
  return VIETQR_BANK_DISPLAY_NAMES[upper] ?? trimmed;
};

/**
 * Returns the paid subscription catalog from Redux state or the default fallback list.
 *
 * @param plans - Public catalog plans loaded from the backend.
 * @returns Array of paid subscription plans.
 */
const resolvePaidCatalogPlans = (plans: SubscriptionPlanDto[]): SubscriptionPlanDto[] => {
  const catalogPaidPlans = plans.filter((plan) => plan.tier !== 'FREE' && plan.price > 0);
  if (catalogPaidPlans.length > 0) {
    return catalogPaidPlans;
  }
  return DEFAULT_SUBSCRIPTION_PLANS.filter((plan) => plan.tier !== 'FREE');
};

/**
 * Finds the selected paid plan matching `planCode` with a safe fallback.
 *
 * @param paidPlans - Paid subscription plans.
 * @param planCode - Target plan code.
 * @returns Matching `SubscriptionPlanDto`.
 */
const resolveSelectedPaidPlan = (
  paidPlans: SubscriptionPlanDto[],
  planCode: string,
): SubscriptionPlanDto =>
  paidPlans.find((plan) => plan.code.toUpperCase() === planCode.toUpperCase()) ??
  paidPlans[0] ??
  FALLBACK_PAID_PLAN;

/**
 * Checks whether an order object matches the current route's `orderId` or selected `planCode`.
 *
 * @param options - Candidate order, route `orderId`, and target `planCode`.
 * @returns Matching order when valid for the route, otherwise `null`.
 */
const matchRouteOrder = <T extends CheckoutOrderSource>(options: {
  order: T | null;
  routeOrderId: string | undefined;
  planCode: string;
}): T | null => {
  if (!options.order) {
    return null;
  }
  if (options.routeOrderId) {
    const isIdMatch =
      options.order.orderId === options.routeOrderId ||
      options.order.orderCode === options.routeOrderId;
    return isIdMatch ? options.order : null;
  }
  return options.order.planCode.toUpperCase() === options.planCode.toUpperCase()
    ? options.order
    : null;
};

/**
 * Extracts normalized transfer and QR fields from a single checkout order record.
 *
 * @param order - Single checkout response or detail object.
 * @returns Extracted nullable payment link metadata.
 */
const extractSingleOrderTransferFields = (order: CheckoutOrderSource | null) => {
  if (!order) {
    return null;
  }
  const link = order.paymentLink;
  return {
    qrCodeUrl: pickFirstString([
      link?.qrCodeImage,
      order.qrCodeImage,
      link?.qrCodeUrl,
      order.qrCodeUrl,
    ]),
    bankName: pickFirstString([link?.bankName, order.bankName, link?.bankBin, order.bankBin]),
    accountName: pickFirstString([link?.accountName, order.accountName]),
    qrAccount: pickFirstString([link?.qrAccount, order.qrAccount]),
    transferContent: pickFirstString([link?.transferContent, order.transferContent]),
    expiresAt: pickFirstString([link?.expiresAt, order.expiresAt]),
  };
};

/**
 * Resolves live QR and bank transfer metadata from matched order detail or active checkout.
 *
 * @param options - Matched order detail and active checkout objects.
 * @returns Structured QR transfer payload, or `null` when no order is loaded yet.
 */
const resolveOrderQrData = (options: {
  orderDetail: CheckoutOrderDetailResponseDto | null;
  activeCheckout: CheckoutSubscriptionResponseDto | null;
}): ResolvedOrderQrData | null => {
  const primary = options.orderDetail ?? options.activeCheckout;
  if (!primary) {
    return null;
  }

  const detailFields = extractSingleOrderTransferFields(options.orderDetail);
  const activeFields = extractSingleOrderTransferFields(options.activeCheckout);

  return {
    orderId: primary.orderId,
    orderCode: primary.orderCode,
    amountVnd: primary.amount,
    qrCodeUrl: pickFirstString([detailFields?.qrCodeUrl, activeFields?.qrCodeUrl]),
    bankName: pickFirstString([detailFields?.bankName, activeFields?.bankName]),
    accountName: pickFirstString([detailFields?.accountName, activeFields?.accountName]),
    qrAccount: pickFirstString([detailFields?.qrAccount, activeFields?.qrAccount]),
    transferContent:
      pickFirstString([detailFields?.transferContent, activeFields?.transferContent]) ??
      primary.orderCode,
    expiresAt: pickFirstString([detailFields?.expiresAt, activeFields?.expiresAt]),
    orderStatus: primary.status,
  };
};

/**
 * Computes pricing breakdown from an active or reconciled backend checkout order.
 *
 * @param order - Active checkout or reconciled order detail DTO.
 * @param selectedPlan - Selected fallback subscription plan.
 * @returns Pricing breakdown aligned with the order's actual payable amount.
 */
const resolveOrderPricing = (
  order: CheckoutOrderSource,
  selectedPlan: SubscriptionPlanDto,
): ResolvedCheckoutPricing => {
  const appliedVoucher = order.appliedVoucher ?? null;
  const snapshot = order.planSnapshot;
  const originalAmount = pickFirstNumber(
    [order.originalAmount, appliedVoucher?.originalAmount, snapshot.price],
    selectedPlan.price,
  );
  const finalAmount = order.amount;
  const resolvedVatRate = pickFirstNumber(
    [order.vatRate, appliedVoucher?.vatRate],
    typeof order.vatAmount === 'number'
      ? 0
      : (selectedPlan.vatRate ?? DEFAULT_SUBSCRIPTION_VAT_RATE),
  );
  const discountAmount = pickFirstNumber([order.discountAmount, appliedVoucher?.discountAmount], 0);
  const computed = calculateSubscriptionVatPricing({
    originalAmount,
    discountAmount,
    vatRate: resolvedVatRate,
  });
  const taxAmount = pickFirstNumber(
    [order.vatAmount, appliedVoucher?.vatAmount],
    Math.max(0, finalAmount - Math.max(0, originalAmount - discountAmount)),
  );

  return {
    planName: snapshot.planName,
    planTier: snapshot.tier,
    billingCycleDays: snapshot.billingCycleDays,
    originalAmount,
    discountAmount,
    vatRate: resolvedVatRate,
    taxAmount,
    finalAmount,
    originalTotalWithVat: computed.originalTotalWithVat,
    appliedVoucher,
  };
};

/**
 * Computes itemized pricing breakdown (original price, discount, tax, final price) for the right panel.
 *
 * @param options - Matched order detail, active checkout, optional voucher preview, and selected plan.
 * @returns Consistent pricing breakdown synchronized with the live QR amount.
 */
const resolveCheckoutPricing = (options: {
  orderDetail: CheckoutOrderDetailResponseDto | null;
  activeCheckout: CheckoutSubscriptionResponseDto | null;
  voucherPreview: PreviewCheckoutVoucherResponseDto | null;
  selectedPlan: SubscriptionPlanDto;
}): ResolvedCheckoutPricing => {
  const orderSource = options.orderDetail ?? options.activeCheckout;
  if (orderSource) {
    return resolveOrderPricing(orderSource, options.selectedPlan);
  }

  const isPreviewForPlan =
    options.voucherPreview?.planCode.toUpperCase() === options.selectedPlan.code.toUpperCase();
  const preview = isPreviewForPlan ? options.voucherPreview : null;
  const originalAmount = preview?.originalAmount ?? options.selectedPlan.price;
  const discountAmount = preview?.discountAmount ?? 0;
  const vatRate = preview?.vatRate ?? options.selectedPlan.vatRate ?? DEFAULT_SUBSCRIPTION_VAT_RATE;
  const computed = calculateSubscriptionVatPricing({
    originalAmount,
    discountAmount,
    vatRate,
  });
  const taxAmount = preview?.vatAmount ?? computed.vatAmount;
  const finalAmount =
    preview && preview.vatAmount !== undefined ? preview.finalAmount : computed.finalAmount;

  return {
    planName: options.selectedPlan.name,
    planTier: options.selectedPlan.tier,
    billingCycleDays: options.selectedPlan.billingCycleDays,
    originalAmount,
    discountAmount,
    vatRate: computed.vatRate,
    taxAmount,
    finalAmount,
    originalTotalWithVat: computed.originalTotalWithVat,
    appliedVoucher: preview?.voucher ?? null,
  };
};

/**
 * Checks whether the user currently has an active paid entitlement on the selected plan.
 *
 * @param mySubscription - Current user subscription status from `/subscriptions/me`.
 * @param planCode - Selected target plan code.
 * @returns `true` when the user already holds this plan actively and cannot repurchase it yet.
 */
const checkIsPlanCurrentlyActive = (
  mySubscription: SubscriptionMeResponseDto | null,
  planCode: string,
): boolean => {
  if (!mySubscription || !mySubscription.isPaidEntitlement) {
    return false;
  }
  if (mySubscription.canRenew === true || mySubscription.status === 'EXPIRED') {
    return false;
  }
  return mySubscription.planCode.toUpperCase() === planCode.toUpperCase();
};

/**
 * Resolves whether the current checkout session should be marked as a renewal order.
 *
 * @param options - Subscription snapshot, route renewal hint, and active-plan guard flag.
 * @returns `true` when checkout represents a subscription renewal.
 */
const resolveIsEffectiveRenewal = (options: {
  mySubscription: SubscriptionMeResponseDto | null;
  isRenewalFlow: boolean;
  isPlanCurrentlyActive: boolean;
}): boolean => {
  if (options.isPlanCurrentlyActive) {
    return false;
  }
  if (options.isRenewalFlow) {
    return true;
  }
  return (
    (options.mySubscription?.canRenew ?? false) || options.mySubscription?.status === 'EXPIRED'
  );
};

/**
 * Builds the `/thanh-toan` return/replace URL with `planCode`, optional `orderId`, and `renew` flags.
 *
 * @param options - URL parts for checkout navigation.
 * @returns Relative or absolute checkout URL string.
 */
const buildCheckoutRouteUrl = (options: {
  origin?: string;
  orderId?: string;
  planCode: string;
  isRenewal: boolean;
}): string => {
  const params = new URLSearchParams();
  if (options.orderId) {
    params.set('orderId', options.orderId);
  }
  params.set('planCode', options.planCode);
  if (options.isRenewal) {
    params.set('renew', '1');
  }
  return `${options.origin ?? ''}/thanh-toan?${params.toString()}`;
};

/**
 * Resolves the localized billing cycle label for the pricing summary card.
 *
 * @param billingCycleDays - Number of days in the billing cycle.
 * @param labels - Localized cycle label strings.
 * @returns Human-readable billing cycle text.
 */
const resolveCycleLabel = (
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
 * Renders the decorative VietQR fallback SVG graphic when a live QR image URL is not yet available.
 *
 * @param props - Accessible label describing the QR graphic.
 * @returns Styled SVG QR box.
 */
const VietQrGraphic = (props: { ariaLabel: string }) => (
  <div
    aria-label={props.ariaLabel}
    className="shrink-0 rounded-2xl border border-[#DAD6CE] bg-white p-4 shadow-xs"
  >
    <svg
      width="256"
      height="256"
      viewBox="0 0 184 184"
      aria-hidden="true"
      className="block h-56 w-56 sm:h-64 sm:w-64"
    >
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
 * Renders the live payOS QR image (`unoptimized`) or falls back to `VietQrGraphic`.
 *
 * @param props - Optional external QR image URL and accessible label.
 * @returns QR image container element.
 */
const DynamicOrderQrBox = (props: { qrCodeUrl: string | null; ariaLabel: string }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (props.qrCodeUrl && failedUrl !== props.qrCodeUrl) {
    return (
      <div className="shrink-0 rounded-2xl border border-[#DAD6CE] bg-white p-4 shadow-xs">
        <Image
          src={props.qrCodeUrl}
          alt={props.ariaLabel}
          width={256}
          height={256}
          unoptimized
          onError={() => {
            setFailedUrl(props.qrCodeUrl);
          }}
          className="h-56 w-56 rounded-lg object-contain sm:h-64 sm:w-64"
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
 * Maps `SVC-5` checkout error codes into actionable localized toast banners.
 *
 * @param props - Error code, fallback message, and recovery callbacks.
 * @returns `Toast` when an error is present, otherwise `null`.
 */
const CheckoutErrorBanner = (props: {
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
    <Toast
      isOpen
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
 * Renders bank transfer account rows next to the live payOS QR code with copy buttons.
 *
 * @param props - Active QR order data, copy state, and copy callback.
 * @returns Divided list of bank transfer details.
 */
const QrTransferDetailsList = (props: {
  orderData: ResolvedOrderQrData;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
}) => {
  const t = useTranslations('Billing');
  const displayBankName = formatPayosBankName(props.orderData.bankName);

  return (
    <div className="w-full min-w-0 flex-1 divide-y divide-[#E2DED6] text-[15px] sm:text-base">
      <div className="flex items-center justify-between gap-3 py-3">
        <span className="text-[#5B6170]">{t('bank_label')}</span>
        <span className="text-right font-bold text-[#1C1F26]">{displayBankName}</span>
      </div>

      {props.orderData.accountName && (
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="text-[#5B6170]">{t('account_holder_label')}</span>
          <span className="text-right font-bold text-[#1C1F26]">{props.orderData.accountName}</span>
        </div>
      )}

      {props.orderData.qrAccount && (
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="text-[#5B6170]">{t('account_number_label')}</span>
          <button
            type="button"
            aria-label={t('copy_aria')}
            onClick={() => {
              props.onCopyText('qr-account', props.orderData.qrAccount ?? '');
            }}
            className="inline-flex cursor-pointer items-center gap-2 font-mono font-bold text-[#1C1F26] hover:text-[#0E7C6B]"
          >
            <span>{props.orderData.qrAccount}</span>
            <AppIcon name="copy" size={16} className="text-[#5B6170]" />
            {props.copiedField === 'qr-account' && (
              <span className="rounded bg-[#E2F1EE] px-2 py-0.5 text-xs font-extrabold text-[#0E7C6B]">
                {t('copied_badge')}
              </span>
            )}
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 py-3">
        <span className="text-[#5B6170]">{t('amount_label')}</span>
        <button
          type="button"
          aria-label={t('copy_aria')}
          onClick={() => {
            props.onCopyText('qr-amount', String(props.orderData.amountVnd));
          }}
          className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#1C1F26] hover:text-[#0E7C6B]"
        >
          <span>{formatCurrencyVnd(props.orderData.amountVnd)}</span>
          <AppIcon name="copy" size={16} className="text-[#5B6170]" />
          {props.copiedField === 'qr-amount' && (
            <span className="rounded bg-[#E2F1EE] px-2 py-0.5 text-xs font-extrabold text-[#0E7C6B]">
              {t('copied_badge')}
            </span>
          )}
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 py-3">
        <span className="text-[#5B6170]">{t('transfer_content_label')}</span>
        <button
          type="button"
          aria-label={t('copy_aria')}
          onClick={() => {
            props.onCopyText('qr-content', props.orderData.transferContent);
          }}
          className="inline-flex cursor-pointer items-center gap-2 text-right font-bold text-[#0E7C6B] hover:underline"
        >
          <span className="break-all">{props.orderData.transferContent}</span>
          <AppIcon name="copy" size={16} className="shrink-0 text-[#5B6170]" />
          {props.copiedField === 'qr-content' && (
            <span className="rounded bg-[#E2F1EE] px-2 py-0.5 text-xs font-extrabold text-[#0E7C6B]">
              {t('copied_badge')}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

/**
 * Renders the 3-step live payment reconciliation indicator below the QR box.
 *
 * @returns Compact reconciliation progress steps.
 */
const ReconciliationStepsList = () => {
  const t = useTranslations('Billing');

  return (
    <div className="flex flex-col gap-3 border-y border-[#EFECE6] py-4">
      <div className="flex items-center gap-3.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0E7C6B] text-white">
          <CheckIcon size={14} />
        </span>
        <span className="flex-1 text-[15px] font-medium text-[#1C1F26] sm:text-base">
          {t('pending_step_1')}
        </span>
      </div>

      <div className="flex items-center gap-3.5">
        <span className="h-7 w-7 shrink-0 animate-pulse rounded-full bg-[#F2B544]" />
        <span className="flex-1 text-[15px] font-bold text-[#1C1F26] sm:text-base">
          {t('pending_step_2')}
        </span>
      </div>

      <div className="flex items-center gap-3.5">
        <span className="h-7 w-7 shrink-0 rounded-full bg-[#DAD6CE]" />
        <span className="flex-1 text-[15px] font-medium text-[#5B6170] sm:text-base">
          {t('pending_step_3')}
        </span>
      </div>
    </div>
  );
};

/**
 * Renders the dynamic body of the QR payment card according to loading, failure, or active order state.
 *
 * @param props - Active QR order data, loading/error states, copy state, and action callbacks.
 * @returns Body content inside the QR payment section.
 */
const CheckoutQrCardBody = (props: {
  orderData: ResolvedOrderQrData | null;
  isLoadingQr: boolean;
  isReconciling: boolean;
  isPlanAlreadyActive: boolean;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
  onReconcileNow: () => void;
  onRegenerateQr: () => void;
  onGoManageSubscription: () => void;
}) => {
  const t = useTranslations('Billing');

  if (props.isLoadingQr && !props.orderData) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] px-6 py-12 text-center">
        <div className="h-56 w-56 animate-pulse rounded-2xl bg-[#E9E6DE] sm:h-64 sm:w-64" />
        <p className="text-base font-semibold text-[#5B6170]">{t('checkout_generating_qr')}</p>
      </div>
    );
  }

  if (props.orderData && isTerminalFailureStatus(props.orderData.orderStatus)) {
    return (
      <InlineAlert
        variant="error"
        title={t('pending_terminal_failed_title', { status: props.orderData.orderStatus })}
        message={t('pending_terminal_failed_desc')}
        actionLabel={t('checkout_retry_qr_btn')}
        onActionClick={props.onRegenerateQr}
      />
    );
  }

  if (props.orderData) {
    return (
      <>
        <div className="flex flex-col items-center gap-6 rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-5 sm:p-6 md:flex-row md:items-center lg:gap-7">
          <DynamicOrderQrBox qrCodeUrl={props.orderData.qrCodeUrl} ariaLabel={t('qr_code_aria')} />
          <QrTransferDetailsList
            orderData={props.orderData}
            copiedField={props.copiedField}
            onCopyText={props.onCopyText}
          />
        </div>

        <ReconciliationStepsList />

        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#C2321F]/40 bg-[#FCE8E2] p-4 text-sm leading-relaxed font-semibold text-[#C2321F] sm:text-[15px]"
        >
          <AppIcon name="alert" size={18} className="mt-0.5 shrink-0 text-[#C2321F]" />
          <span>{t('pending_help_note')}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="secondary"
            size="md"
            className="h-12 px-6 text-[15px]"
            isLoading={props.isReconciling}
            leftIcon={<AppIcon name="refresh" size={18} />}
            onClick={props.onReconcileNow}
          >
            {t('pending_btn_check_now')}
          </Button>

          <Link
            href="/trang-chu"
            className="inline-flex h-12 items-center justify-center rounded-full bg-[#0E7C6B] px-7 text-[15px] font-bold text-white transition-colors hover:bg-[#0A5F52]"
          >
            {t('pending_btn_home')}
          </Link>
        </div>
      </>
    );
  }

  if (props.isPlanAlreadyActive) {
    return (
      <div className="flex justify-start">
        <Button variant="primary" size="md" onClick={props.onGoManageSubscription}>
          {t('err_plan_already_active_cta')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-[#EFECE6] bg-[#FAF9F6] p-5">
      <Button
        variant="primary"
        size="md"
        leftIcon={<AppIcon name="refresh" size={17} />}
        onClick={props.onRegenerateQr}
      >
        {t('checkout_retry_qr_btn')}
      </Button>
    </div>
  );
};

/**
 * Renders the left-hand payOS QR code and live reconciliation card.
 *
 * @param props - Active QR order data, loading/error states, copy state, and action callbacks.
 * @returns Left column QR payment section.
 */
const CheckoutQrCard = (props: {
  orderData: ResolvedOrderQrData | null;
  isLoadingQr: boolean;
  isReconciling: boolean;
  isPlanAlreadyActive: boolean;
  copiedField: string | null;
  onCopyText: (fieldKey: string, value: string) => void;
  onReconcileNow: () => void;
  onRegenerateQr: () => void;
  onGoManageSubscription: () => void;
}) => {
  const t = useTranslations('Billing');

  return (
    <section className={`flex min-w-0 flex-col gap-6 lg:col-span-7 ${CLIENT_BILLING_CARD_CLASS}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight text-[#1C1F26] sm:text-2xl">
          {t('scan_qr_title')}
        </h2>

        {props.orderData && (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold tracking-[0.1em] text-[#7A5300] uppercase sm:text-[13px]">
              {t('pending_code_prefix', { code: props.orderData.orderCode })}
            </span>
            <OrderExpiryCountdown
              expiresAt={props.orderData.expiresAt}
              formatLabel={(mmSs) => t('pending_countdown_badge', { time: mmSs })}
              expiredLabel={t('sub_status_expired')}
            />
          </div>
        )}
      </div>

      <CheckoutQrCardBody
        orderData={props.orderData}
        isLoadingQr={props.isLoadingQr}
        isReconciling={props.isReconciling}
        isPlanAlreadyActive={props.isPlanAlreadyActive}
        copiedField={props.copiedField}
        onCopyText={props.onCopyText}
        onReconcileNow={props.onReconcileNow}
        onRegenerateQr={props.onRegenerateQr}
        onGoManageSubscription={props.onGoManageSubscription}
      />
    </section>
  );
};

/**
 * Renders the right-hand itemized price breakdown panel (original price, discount, tax, final price).
 *
 * @param props - Resolved pricing breakdown, renewal flag, editability, and voucher modal trigger.
 * @returns Right column order calculation section.
 */
const CheckoutPriceSummaryCard = (props: {
  pricing: ResolvedCheckoutPricing;
  isRenewal: boolean;
  canEditVoucher: boolean;
  onOpenVoucherModal: () => void;
}) => {
  const t = useTranslations('Billing');
  const hasDiscount = props.pricing.discountAmount > 0;
  const cycleLabel = resolveCycleLabel(props.pricing.billingCycleDays, {
    yearly: t('compare_cycle_365_days'),
    monthly: t('compare_cycle_30_days'),
    customDays: t('compare_cycle_days', { days: props.pricing.billingCycleDays }),
  });

  return (
    <section
      className={`flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:col-span-5 ${CLIENT_BILLING_CARD_CLASS}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={CLIENT_BILLING_EYEBROW_CLASS}>{t('order_eyebrow')}</span>
        <div className="flex items-center gap-1.5">
          {props.isRenewal && <Badge variant="primary">{t('checkout_renewal_badge')}</Badge>}
          <Badge variant={props.pricing.planTier === 'PRO' ? 'warning' : 'discount'}>
            {props.pricing.planTier}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <FeatureIcon name="gift-card" size={54} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-extrabold text-[#1C1F26] sm:text-xl">
            {props.pricing.planName}
          </p>
          <p className="mt-0.5 text-sm font-medium text-[#5B6170]">{cycleLabel}</p>
        </div>
      </div>

      <div className="h-px bg-[#EFECE6]" />

      {/* Bảng tính tiền: Tiền gốc -> Mã giảm giá -> Thuế -> Giá cuối cùng */}
      <div className="flex flex-col gap-3.5 text-[15px] sm:text-base">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#5B6170]">{t('order_price_label')}</span>
          <span className="font-bold text-[#1C1F26]">
            {formatCurrencyVnd(props.pricing.originalAmount)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-[#5B6170]">{t('order_discount_label')}</span>
            {props.pricing.appliedVoucher && (
              <span className="rounded-full bg-[#E2F1EE] px-2.5 py-0.5 text-xs font-bold text-[#0E7C6B]">
                {props.pricing.appliedVoucher.code}
              </span>
            )}
          </div>
          <span
            className={`shrink-0 font-bold ${hasDiscount ? 'text-[#0E7C6B]' : 'text-[#1C1F26]'}`}
          >
            {hasDiscount
              ? `-${formatCurrencyVnd(props.pricing.discountAmount)}`
              : formatCurrencyVnd(0)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[#5B6170]">
            {t('order_vat_label', { percent: Math.round(props.pricing.vatRate * 100) })}
          </span>
          <span className="font-bold text-[#1C1F26]">
            {formatCurrencyVnd(props.pricing.taxAmount)}
          </span>
        </div>
      </div>

      <div className="h-px bg-[#EFECE6]" />

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-lg font-bold text-[#1C1F26]">{t('order_total_label')}</span>
        <div className="flex items-baseline gap-2.5">
          {hasDiscount && (
            <span className="text-base font-semibold text-[#8A8F9B] line-through">
              {formatCurrencyVnd(props.pricing.originalTotalWithVat)}
            </span>
          )}
          <span className="text-3xl font-extrabold text-[#0E7C6B] sm:text-[32px]">
            {formatCurrencyVnd(props.pricing.finalAmount)}
          </span>
        </div>
      </div>

      {props.canEditVoucher && (
        <Button
          variant="secondary"
          size="md"
          fullWidth
          className="h-12 text-[15px]"
          onClick={props.onOpenVoucherModal}
        >
          {t('voucher_modal_change_btn')}
        </Button>
      )}
    </section>
  );
};

/**
 * Automatically creates a payOS QR checkout order once when `/thanh-toan?planCode=...` is opened directly without an `orderId`.
 *
 * @param options - Readiness flags, selected plan details, and dispatch/navigation hooks.
 */
const useAutoCreateCheckoutOrder = (options: {
  shouldCreate: boolean;
  planCode: string;
  isRenewal: boolean;
  couponCode: string | undefined;
  idempotencyKey: string;
}) => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const attemptedKeyRef = useRef<string | null>(null);
  const autoKey = `${options.planCode}:${options.isRenewal ? 'renew' : 'new'}`;

  useEffect(() => {
    if (!options.shouldCreate || attemptedKeyRef.current === autoKey) {
      return;
    }

    attemptedKeyRef.current = autoKey;
    const runAutoCreate = async () => {
      const origin = typeof window === 'undefined' ? '' : window.location.origin;
      const baseReturnUrl = buildCheckoutRouteUrl({
        origin,
        planCode: options.planCode,
        isRenewal: options.isRenewal,
      });
      const result = await dispatch(
        createSubscriptionCheckout({
          planCode: options.planCode,
          provider: 'PAYOS',
          paymentMethod: 'BANK_TRANSFER',
          isRenewal: options.isRenewal,
          couponCode: options.couponCode,
          returnUrl: baseReturnUrl,
          cancelUrl: baseReturnUrl,
          idempotencyKey: options.idempotencyKey,
        }),
      );

      if (result.payload && 'orderId' in result.payload) {
        const order = result.payload;
        const isPaidImmediately = order.status === 'PAID' || order.status === 'PAID_PENDING_SYNC';
        router.replace(
          buildCheckoutRouteUrl({
            orderId: order.orderId,
            planCode: options.planCode,
            isRenewal: options.isRenewal,
          }),
        );
        void dispatch(
          reconcileCheckoutOrder({
            orderId: order.orderId,
            reconcile: !isPaidImmediately,
          }),
        );
      }
    };

    void runAutoCreate();
  }, [
    autoKey,
    dispatch,
    options.couponCode,
    options.idempotencyKey,
    options.isRenewal,
    options.planCode,
    options.shouldCreate,
    router,
  ]);
};

/**
 * Loads plans, current subscription status, and any order/payment specified in the route query.
 *
 * @param options - Optional initial `orderId` and `paymentId` query parameters.
 * @returns `true` once the initial `/subscriptions/me` fetch has settled.
 */
const useCheckoutInitialLoad = (options: {
  initialOrderId: string | undefined;
  initialPaymentId: string | undefined;
}): boolean => {
  const dispatch = useAppDispatch();
  const [hasLoadedSubscription, setHasLoadedSubscription] = useState(false);

  useEffect(() => {
    const loadInitialState = async () => {
      void dispatch(fetchSubscriptionPlans());
      try {
        await dispatch(fetchMySubscription());
      } finally {
        setHasLoadedSubscription(true);
      }
    };

    void loadInitialState();

    if (options.initialOrderId) {
      void dispatch(reconcileCheckoutOrder({ orderId: options.initialOrderId, reconcile: true }));
    } else if (options.initialPaymentId) {
      void dispatch(
        reconcilePaymentStatus({ paymentId: options.initialPaymentId, reconcile: true }),
      );
    }
  }, [dispatch, options.initialOrderId, options.initialPaymentId]);

  return hasLoadedSubscription;
};

/**
 * Renders top-level active plan warning, renewal info banner, and checkout error toast.
 *
 * @param props - Active-plan guard flags, renewal state, subscription expiry, and error handlers.
 * @returns Status alert stack above the 2-column checkout grid.
 */
const CheckoutStatusAlerts = (props: {
  showActivePlanWarning: boolean;
  expiresAt: string | null | undefined;
  isEffectiveRenewal: boolean;
  showErrorToast: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  onDismissError: () => void;
  onGoManageSubscription: () => void;
}) => {
  const t = useTranslations('Billing');

  return (
    <>
      {props.showActivePlanWarning && (
        <InlineAlert
          variant="warning"
          title={t('checkout_plan_active_no_renew_title')}
          message={t('checkout_plan_active_no_renew_desc', {
            date: props.expiresAt ? formatDateTimeVi(props.expiresAt) : '',
          })}
        />
      )}

      {props.isEffectiveRenewal && (
        <InlineAlert
          variant="info"
          title={t('checkout_renewal_badge')}
          message={t('checkout_renewal_notice')}
        />
      )}

      {props.showErrorToast && (
        <CheckoutErrorBanner
          errorCode={props.errorCode}
          errorMessage={props.errorMessage}
          onDismiss={props.onDismissError}
          onGoManageSubscription={props.onGoManageSubscription}
        />
      )}
    </>
  );
};

/**
 * Computes checkout modal visibility, polling, loading, and auto-order creation flags.
 *
 * @param options - Current billing slice status, route params, active order data, and verified summary.
 * @returns Normalized boolean flags driving `BillingCheckoutView` lifecycle effects.
 */
const resolveCheckoutLifecycleFlags = (options: {
  billingStatus: string;
  reconcileStatus: string;
  hasLoadedSubscription: boolean;
  initialOrderId?: string;
  initialPaymentId?: string;
  orderData: ResolvedOrderQrData | null;
  isPlanCurrentlyActive: boolean;
  verifiedSummary: ReturnType<typeof resolveVerifiedPaymentSummary>;
  dismissedSuccessOrderCode: string | null;
}) => {
  const hasRouteOrderParam = Boolean(options.initialOrderId ?? options.initialPaymentId);
  const isSuccessModalOpen =
    options.verifiedSummary !== null &&
    options.dismissedSuccessOrderCode !== options.verifiedSummary.orderCode;
  const shouldAutoPoll = Boolean(
    options.orderData &&
    !options.verifiedSummary &&
    !isTerminalFailureStatus(options.orderData.orderStatus),
  );
  const isLoadingQr =
    options.billingStatus === 'loading' ||
    (hasRouteOrderParam && !options.orderData && options.reconcileStatus === 'loading');
  const shouldAutoCreateOrder =
    options.hasLoadedSubscription &&
    !hasRouteOrderParam &&
    !options.orderData &&
    !options.isPlanCurrentlyActive &&
    options.billingStatus !== 'loading';

  return { isSuccessModalOpen, shouldAutoPoll, isLoadingQr, shouldAutoCreateOrder };
};

/**
 * Renders the 2-column Premium payOS QR checkout screen on `/thanh-toan`
 * with live QR & transfer details on the left and itemized pricing breakdown on the right.
 *
 * @param props - Initial query parameters (`planCode`, legacy `plan`, `orderId`, `paymentId`, `renew`).
 * @returns Unified QR checkout experience with verified payment celebration modal.
 */
export const BillingCheckoutView = (props: {
  initialPlanCode?: string;
  initialLegacyPlan: PaidBillingPlanId;
  initialOrderId?: string;
  initialPaymentId?: string;
  initialIsRenewal?: boolean;
}) => {
  const t = useTranslations('Billing');
  const router = useRouter();
  const dispatch = useAppDispatch();

  const billing = useAppSelector((state) => state.billing);
  const paidPlans = resolvePaidCatalogPlans(billing.plans);

  const targetPlanCode = resolveInitialPlanCode({
    initialPlanCode: props.initialPlanCode,
    selectedPlanCode: billing.selectedPlanCode,
    initialLegacyPlan: props.initialLegacyPlan,
    paidPlans,
  });
  const selectedPlan = resolveSelectedPaidPlan(paidPlans, targetPlanCode);

  const hasLoadedSubscription = useCheckoutInitialLoad({
    initialOrderId: props.initialOrderId,
    initialPaymentId: props.initialPaymentId,
  });
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [dismissedSuccessOrderCode, setDismissedSuccessOrderCode] = useState<string | null>(null);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [voucherModalSubmittingAction, setVoucherModalSubmittingAction] = useState<
    'skip' | 'continue' | null
  >(null);
  const [checkoutIdempotencyKey, setCheckoutIdempotencyKey] = useState(() =>
    createIdempotencyKey('chk'),
  );

  const matchedOrderDetail = matchRouteOrder({
    order: billing.checkoutOrderDetail,
    routeOrderId: props.initialOrderId,
    planCode: selectedPlan.code,
  });
  const matchedActiveCheckout = matchRouteOrder({
    order: billing.activeCheckout,
    routeOrderId: props.initialOrderId,
    planCode: selectedPlan.code,
  });
  const orderData = resolveOrderQrData({
    orderDetail: matchedOrderDetail,
    activeCheckout: matchedActiveCheckout,
  });
  const pricing = resolveCheckoutPricing({
    orderDetail: matchedOrderDetail,
    activeCheckout: matchedActiveCheckout,
    voucherPreview: billing.voucherPreview,
    selectedPlan,
  });

  const isSelectedPlanCurrentlyActive = checkIsPlanCurrentlyActive(
    billing.mySubscription,
    selectedPlan.code,
  );
  const isEffectiveRenewal = resolveIsEffectiveRenewal({
    mySubscription: billing.mySubscription,
    isRenewalFlow: Boolean(props.initialIsRenewal),
    isPlanCurrentlyActive: isSelectedPlanCurrentlyActive,
  });
  const verifiedSummary = resolveVerifiedPaymentSummary({
    orderDetail: matchedOrderDetail,
    paymentStatus: billing.paymentStatusDetail,
    fallbackPlan: selectedPlan,
    subscriptionExpiresAt: billing.mySubscription?.expiresAt,
  });
  const { isSuccessModalOpen, shouldAutoPoll, isLoadingQr, shouldAutoCreateOrder } =
    resolveCheckoutLifecycleFlags({
      billingStatus: billing.status,
      reconcileStatus: billing.reconcileStatus,
      hasLoadedSubscription,
      initialOrderId: props.initialOrderId,
      initialPaymentId: props.initialPaymentId,
      orderData,
      isPlanCurrentlyActive: isSelectedPlanCurrentlyActive,
      verifiedSummary,
      dismissedSuccessOrderCode,
    });

  useAutoCreateCheckoutOrder({
    shouldCreate: shouldAutoCreateOrder,
    planCode: selectedPlan.code,
    isRenewal: isEffectiveRenewal,
    couponCode: pricing.appliedVoucher?.code,
    idempotencyKey: checkoutIdempotencyKey,
  });

  const createOrderForPlan = async (options: {
    couponCode?: string;
    idempotencyKey: string;
  }): Promise<boolean> => {
    const origin = typeof window === 'undefined' ? '' : window.location.origin;
    const baseReturnUrl = buildCheckoutRouteUrl({
      origin,
      planCode: selectedPlan.code,
      isRenewal: isEffectiveRenewal,
    });
    const result = await dispatch(
      createSubscriptionCheckout({
        planCode: selectedPlan.code,
        provider: 'PAYOS',
        paymentMethod: 'BANK_TRANSFER',
        isRenewal: isEffectiveRenewal,
        couponCode: options.couponCode,
        returnUrl: baseReturnUrl,
        cancelUrl: baseReturnUrl,
        idempotencyKey: options.idempotencyKey,
      }),
    );

    if (result.payload && 'orderId' in result.payload) {
      const order = result.payload;
      const isPaidImmediately = order.status === 'PAID' || order.status === 'PAID_PENDING_SYNC';
      router.replace(
        buildCheckoutRouteUrl({
          orderId: order.orderId,
          planCode: selectedPlan.code,
          isRenewal: isEffectiveRenewal,
        }),
      );
      void dispatch(
        reconcileCheckoutOrder({
          orderId: order.orderId,
          reconcile: !isPaidImmediately,
        }),
      );
      return true;
    }

    if (
      result.payload &&
      'errorCode' in result.payload &&
      result.payload.errorCode === 'IDEMPOTENCY_KEY_REUSED'
    ) {
      setCheckoutIdempotencyKey(createIdempotencyKey('chk'));
    }

    return false;
  };

  const handleCopyText = (fieldKey: string, value: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedField(fieldKey);
  };

  const handleReconcileCurrentOrder = () => {
    const targetOrderId = orderData?.orderId ?? props.initialOrderId;
    if (targetOrderId) {
      void dispatch(reconcileCheckoutOrder({ orderId: targetOrderId, reconcile: true }));
      return;
    }

    if (props.initialPaymentId) {
      void dispatch(reconcilePaymentStatus({ paymentId: props.initialPaymentId, reconcile: true }));
    }
  };

  const handleRegenerateQr = () => {
    const freshKey = createIdempotencyKey('chk');
    setCheckoutIdempotencyKey(freshKey);
    dispatch(clearBillingError());
    void createOrderForPlan({
      couponCode: pricing.appliedVoucher?.code,
      idempotencyKey: freshKey,
    });
  };

  const handleOpenVoucherModal = () => {
    dispatch(clearBillingError());
    dispatch(selectSubscriptionPlanCode(selectedPlan.code));
    dispatch(selectBillingPlan(selectedPlan.billingCycleDays >= 365 ? 'yearly' : 'monthly'));
    setCheckoutIdempotencyKey(createIdempotencyKey('chk'));
    setVoucherModalSubmittingAction(null);
    setIsVoucherModalOpen(true);
  };

  const handlePreviewModalVoucher = async (couponCode: string): Promise<boolean> => {
    const result = await dispatch(
      previewCheckoutVoucher({
        planCode: selectedPlan.code,
        couponCode,
      }),
    );
    setCheckoutIdempotencyKey(createIdempotencyKey('chk'));
    return result.meta.requestStatus === 'fulfilled';
  };

  const handleSubmitModalVoucher = async (options: {
    action: 'skip' | 'continue';
    couponCode?: string;
  }) => {
    setVoucherModalSubmittingAction(options.action);
    const freshKey = createIdempotencyKey('chk');
    setCheckoutIdempotencyKey(freshKey);
    const created = await createOrderForPlan({
      couponCode: options.couponCode,
      idempotencyKey: freshKey,
    });
    setVoucherModalSubmittingAction(null);
    if (created) {
      setIsVoucherModalOpen(false);
    }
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

      {shouldAutoPoll && <OrderReconcilePoller onPoll={handleReconcileCurrentOrder} />}

      <div className={CLIENT_BILLING_CONTAINER_CLASS}>
        <BackButton fallbackHref="/goi-cao-cap" label={t('back_to_plans')} />

        <div>
          <span className={CLIENT_BILLING_EYEBROW_CLASS}>{t('checkout_eyebrow')}</span>
          <h1 className={CLIENT_BILLING_PAGE_TITLE_CLASS}>{t('checkout_title')}</h1>
        </div>

        <CheckoutStatusAlerts
          showActivePlanWarning={isSelectedPlanCurrentlyActive && !orderData}
          expiresAt={billing.mySubscription?.expiresAt}
          isEffectiveRenewal={isEffectiveRenewal}
          showErrorToast={!isVoucherModalOpen && !isManageModalOpen}
          errorCode={billing.errorCode}
          errorMessage={billing.errorMessage}
          onDismissError={() => {
            dispatch(clearBillingError());
          }}
          onGoManageSubscription={() => {
            setIsManageModalOpen(true);
          }}
        />

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <CheckoutQrCard
            orderData={orderData}
            isLoadingQr={isLoadingQr}
            isReconciling={billing.reconcileStatus === 'loading'}
            isPlanAlreadyActive={isSelectedPlanCurrentlyActive}
            copiedField={copiedField}
            onCopyText={handleCopyText}
            onReconcileNow={handleReconcileCurrentOrder}
            onRegenerateQr={handleRegenerateQr}
            onGoManageSubscription={() => {
              setIsManageModalOpen(true);
            }}
          />

          <CheckoutPriceSummaryCard
            pricing={pricing}
            isRenewal={isEffectiveRenewal}
            canEditVoucher={!verifiedSummary && !isSelectedPlanCurrentlyActive}
            onOpenVoucherModal={handleOpenVoucherModal}
          />
        </div>
      </div>

      <UpgradeVoucherModal
        isOpen={isVoucherModalOpen}
        plan={selectedPlan}
        initialCode={pricing.appliedVoucher?.code}
        isSubmitting={voucherModalSubmittingAction !== null}
        submittingAction={voucherModalSubmittingAction}
        isVoucherLoading={billing.voucherPreviewStatus === 'loading'}
        voucherPreview={billing.voucherPreview}
        voucherErrorMessage={billing.voucherPreviewErrorMessage}
        checkoutErrorCode={billing.errorCode}
        checkoutErrorMessage={billing.errorMessage}
        onClose={() => {
          if (voucherModalSubmittingAction === null) {
            setIsVoucherModalOpen(false);
          }
        }}
        onPreviewVoucher={handlePreviewModalVoucher}
        onClearVoucher={() => {
          dispatch(clearCheckoutVoucher());
          setCheckoutIdempotencyKey(createIdempotencyKey('chk'));
        }}
        onDismissCheckoutError={() => {
          dispatch(clearBillingError());
        }}
        onSkip={() => {
          void handleSubmitModalVoucher({ action: 'skip' });
        }}
        onContinue={(couponCode) => {
          void handleSubmitModalVoucher({ action: 'continue', couponCode });
        }}
        onGoManageSubscription={() => {
          setIsVoucherModalOpen(false);
          setIsManageModalOpen(true);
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
        onManageSubscription={() => {
          if (verifiedSummary) {
            setDismissedSuccessOrderCode(verifiedSummary.orderCode);
          }
          setIsManageModalOpen(true);
        }}
      />

      <SubscriptionManageModal
        isOpen={isManageModalOpen}
        onClose={() => {
          setIsManageModalOpen(false);
        }}
      />
    </>
  );
};
