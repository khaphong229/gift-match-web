'use client';

/**
 * BillingCheckoutView — Màn hình thanh toán QR payOS 2 cột (`/thanh-toan`).
 *
 * Bố cục thống nhất:
 * - Cột trái (`BillingQrCard`): Mã QR payOS thực, thông tin chuyển khoản kèm sao chép nhanh,
 *   đếm ngược `expiresAt`, trạng thái đối soát tự động mỗi 5 giây (`reconcile=true`) và nút kiểm tra ngay.
 * - Cột phải (`BillingOrderSummaryCard`): Bảng tính tiền chi tiết gồm Tiền gốc, Mã giảm giá,
 *   Thuế VAT và Giá cuối cùng, kèm nút mở hộp thoại nhập/đổi mã giảm giá để tạo lại mã QR theo giá mới.
 * - Chỉ mở `PaymentSuccessModal` khi backend xác thực `isVerifiedPaid === true`.
 */

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AppIcon, CheckIcon } from '@/components/icons';
import { BackButton, InlineAlert } from '@/components/ui';
import { UserPageHeader } from '@/components/user';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import { CLIENT_BILLING_CONTAINER_CLASS } from '@/features/billing/constants/clientLayout';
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
  CheckoutOrderDetailResponseDto,
  CheckoutSubscriptionResponseDto,
  PaidBillingPlanId,
  PreviewCheckoutVoucherResponseDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
} from '@/features/billing/types';
import {
  calculateSubscriptionVatPricing,
  createIdempotencyKey,
  DEFAULT_SUBSCRIPTION_VAT_RATE,
  formatDateTimeVi,
  isTerminalFailureStatus,
  resolveVerifiedPaymentSummary,
} from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import type { ResolvedCheckoutPricing } from './BillingOrderSummaryCard';
import { BillingOrderSummaryCard } from './BillingOrderSummaryCard';
import type { ResolvedOrderQrData } from './BillingQrCard';
import { BillingQrCard } from './BillingQrCard';
import { PaymentSuccessModal } from './PaymentSuccessModal';
import { SubscriptionManageModal } from './SubscriptionManageModal';
import { UpgradeVoucherModal } from './UpgradeVoucherModal';

const RECONCILE_POLL_INTERVAL_MS = 5000;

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

type CheckoutOrderSource = CheckoutOrderDetailResponseDto | CheckoutSubscriptionResponseDto;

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
    bonusCoins: snapshot.features.bonusCoins,
    features: snapshot.features,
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
    bonusCoins: options.selectedPlan.features.bonusCoins,
    features: options.selectedPlan.features,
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
 * Renders the 3-step horizontal checkout progress stepper pills.
 *
 * @param props - Whether payment verification has completed step 3.
 * @returns Accessible horizontal stepper indicator.
 */
const CheckoutStepper = (props: { isVerified: boolean }) => (
  <nav aria-label="Tiến trình thanh toán" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gm-outline bg-gm-surface px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-gm-ink-secondary sm:px-3 sm:py-1.5 sm:text-xs">
      <CheckIcon size={13} strokeWidth={2.5} className="shrink-0 text-gm-success" />
      <span>1. Chọn gói</span>
    </span>

    <span className="inline-flex items-center gap-1.5 sm:gap-2">
      <AppIcon name="chevron-right" size={14} className="shrink-0 text-gm-ink-muted" />
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gm-primary-soft px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-gm-primary-ink sm:px-3 sm:py-1.5 sm:text-xs">
        <span>2. Quét mã VietQR</span>
      </span>
    </span>

    <span className="inline-flex items-center gap-1.5 sm:gap-2">
      <AppIcon name="chevron-right" size={14} className="shrink-0 text-gm-ink-muted" />
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] whitespace-nowrap sm:px-3 sm:py-1.5 sm:text-xs ${
          props.isVerified
            ? 'bg-gm-success-soft font-bold text-gm-success'
            : 'bg-gm-surface-muted font-semibold text-gm-ink-muted'
        }`}
      >
        {props.isVerified && <CheckIcon size={13} strokeWidth={2.5} className="shrink-0" />}
        <span>3. Kích hoạt</span>
      </span>
    </span>
  </nav>
);

/**
 * Maps billing checkout error codes into an actionable inline error alert.
 *
 * @param props - Error code, fallback message, and recovery callbacks.
 * @returns `InlineAlert` when an error is present, otherwise `null`.
 */
const CheckoutErrorBanner = (props: {
  errorCode: string | null;
  errorMessage: string | null;
  onDismiss: () => void;
  onGoManageSubscription: () => void;
}) => {
  if (!props.errorCode && !props.errorMessage) {
    return null;
  }

  let message = props.errorMessage ?? 'Không thể xử lý yêu cầu thanh toán lúc này.';
  let actionLabel: string | undefined;
  let actionHandler: (() => void) | undefined;

  if (props.errorCode === 'PLAN_ALREADY_ACTIVE') {
    message = 'Tài khoản của bạn đang có hiệu lực trên gói này.';
    actionLabel = 'Quản lý gói';
    actionHandler = props.onGoManageSubscription;
  } else if (props.errorCode === 'IDEMPOTENCY_KEY_REUSED') {
    message = 'Phiên giao dịch trước đã được ghi nhận, mã yêu cầu mới vừa được làm mới.';
  }

  return (
    <InlineAlert
      variant="error"
      title="Thông báo đồng bộ thanh toán"
      message={message}
      actionLabel={actionLabel}
      onActionClick={actionHandler}
      onClose={props.onDismiss}
    />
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
 * Renders top-level active plan warning, renewal info banner, and checkout error alert.
 *
 * @param props - Active-plan guard flags, renewal state, subscription expiry, and error handlers.
 * @returns Status alert stack above the 2-column checkout grid.
 */
const CheckoutStatusAlerts = (props: {
  showActivePlanWarning: boolean;
  expiresAt: string | null | undefined;
  isEffectiveRenewal: boolean;
  showErrorAlert: boolean;
  errorCode: string | null;
  errorMessage: string | null;
  onDismissError: () => void;
  onGoManageSubscription: () => void;
}) => (
  <>
    {props.showActivePlanWarning && (
      <InlineAlert
        variant="warning"
        title="Gói hiện tại vẫn đang còn hiệu lực"
        message={`Tài khoản của bạn đang sử dụng gói này đến ${props.expiresAt ? formatDateTimeVi(props.expiresAt) : ''}. Bạn có thể gia hạn khi gói hết hạn hoặc chọn nâng cấp lên gói khác.`}
      />
    )}

    {props.isEffectiveRenewal && (
      <InlineAlert
        variant="info"
        title="Gia hạn gói"
        message="Quét mã VietQR payOS để gia hạn thêm chu kỳ mới cho gói thành viên của bạn."
      />
    )}

    {props.showErrorAlert && (
      <CheckoutErrorBanner
        errorCode={props.errorCode}
        errorMessage={props.errorMessage}
        onDismiss={props.onDismissError}
        onGoManageSubscription={props.onGoManageSubscription}
      />
    )}
  </>
);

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
  hasExplicitPlanTarget: boolean;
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
    options.hasExplicitPlanTarget &&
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
  hasExplicitRouteTarget?: boolean;
}) => {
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
  const hasExplicitPlanTarget =
    (props.hasExplicitRouteTarget ?? true) || Boolean(billing.selectedPlanCode);

  const { isSuccessModalOpen, shouldAutoPoll, isLoadingQr, shouldAutoCreateOrder } =
    resolveCheckoutLifecycleFlags({
      billingStatus: billing.status,
      reconcileStatus: billing.reconcileStatus,
      hasLoadedSubscription,
      hasExplicitPlanTarget,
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackButton fallbackHref="/goi-cao-cap" label="Quay lại · Chọn gói" />
          <CheckoutStepper isVerified={verifiedSummary !== null} />
        </div>

        <UserPageHeader
          title={`Thanh toán ${selectedPlan.name}`}
          description="Quét mã VietQR bằng ứng dụng ngân hàng bất kỳ — hệ thống tự động đối soát và kích hoạt ngay."
        />

        <CheckoutStatusAlerts
          showActivePlanWarning={isSelectedPlanCurrentlyActive && !orderData}
          expiresAt={billing.mySubscription?.expiresAt}
          isEffectiveRenewal={isEffectiveRenewal}
          showErrorAlert={!isVoucherModalOpen && !isManageModalOpen}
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
          <BillingQrCard
            orderData={orderData}
            isLoadingQr={isLoadingQr}
            isReconciling={billing.reconcileStatus === 'loading'}
            isPlanAlreadyActive={isSelectedPlanCurrentlyActive}
            copiedField={copiedField}
            onCopyText={handleCopyText}
            onManualReconcile={handleReconcileCurrentOrder}
            onRegenerateOrder={handleRegenerateQr}
            onGoManageSubscription={() => {
              setIsManageModalOpen(true);
            }}
          />

          <BillingOrderSummaryCard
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
