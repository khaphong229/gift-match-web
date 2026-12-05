'use client';

/**
 * BillingPlansView — Màn hình Bảng giá Gói Cao Cấp (`FREE` / `PLUS` / `PRO`),
 * Quyền lợi Gói hiện tại & Kích hoạt Dùng thử (Trial) trên `/goi-cao-cap`.
 *
 * Kết nối trực tiếp hợp đồng SVC-5:
 * - `GET /subscriptions/plans`: Danh sách gói FREE / PLUS / PRO
 * - `GET /subscriptions/me`: Quyền lợi `entitlement`, `syncStatus` và đơn chờ `pendingPayment`
 * - `POST /subscriptions/trial`: Kích hoạt dùng thử miễn phí trong `StartTrialModal`
 * - Đối chiếu chi tiết tính năng trong `PlanComparisonModal`
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, Card, EmptyState, InlineAlert, StatCard } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { SUBSCRIPTION_FEATURE_FLAGS } from '@/features/billing/constants/billingPlans';
import {
  CLIENT_BILLING_CONTAINER_CLASS,
  CLIENT_BILLING_EYEBROW_CLASS,
  CLIENT_BILLING_PAGE_TITLE_CLASS,
} from '@/features/billing/constants/clientLayout';
import {
  clearBillingError,
  clearCheckoutVoucher,
  clearTrialError,
  createSubscriptionCheckout,
  fetchMySubscription,
  fetchSubscriptionPlans,
  previewCheckoutVoucher,
  reconcileCheckoutOrder,
  resetActiveCheckout,
  resetTrialState,
  selectBillingPlan,
  selectSubscriptionPlanCode,
  startSubscriptionTrial,
} from '@/features/billing/slices/billingSlice';
import type {
  StartSubscriptionTrialRequestDto,
  SubscriptionEntitlementDto,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionStatusView,
  SubscriptionTier,
} from '@/features/billing/types';
import {
  createIdempotencyKey,
  formatCoinAmount,
  formatDateTimeVi,
} from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { PlanComparisonModal } from './PlanComparisonModal';
import { PricingPlanCard } from './PricingPlanCard';
import { StartTrialModal } from './StartTrialModal';
import { SubscriptionManageModal } from './SubscriptionManageModal';
import { UpgradeVoucherModal } from './UpgradeVoucherModal';

/**
 * Normalizes a raw subscription tier from local Auth user data before `/subscriptions/me` settles.
 *
 * @param rawTier - Raw tier string stored on `AuthUser`.
 * @returns Normalized `SubscriptionTier`.
 */
const resolveFallbackTier = (rawTier: string | undefined): SubscriptionTier => {
  if (rawTier === 'PRO') {
    return 'PRO';
  }
  if (rawTier === 'PLUS') {
    return 'PLUS';
  }
  return 'FREE';
};

/**
 * Maps a subscription tier to its standardized `Badge` variant.
 *
 * @param tier - Subscription tier (`FREE` / `PLUS` / `PRO`).
 * @returns `Badge` variant name.
 */
const resolveTierBadgeVariant = (tier: SubscriptionTier): 'primary' | 'neutral' => {
  if (tier === 'PLUS') {
    return 'primary';
  }
  return 'neutral';
};

/**
 * Builds the effective subscription entitlement from backend state or default free plan fallback.
 *
 * @param options - User subscription payload, catalog free plan, fallback tier, and default name.
 * @returns Display-ready `SubscriptionEntitlementDto`.
 */
const buildEffectiveEntitlement = (options: {
  mySubscription: SubscriptionMeResponseDto | null;
  freePlan: SubscriptionPlanDto | undefined;
  fallbackTier: SubscriptionTier;
  defaultFreeName: string;
}): SubscriptionEntitlementDto => {
  if (options.mySubscription) {
    return options.mySubscription.entitlement;
  }

  const defaultFeatures = options.freePlan?.features ?? {
    maxRecipients: 5,
    dailyFreeSpins: 1,
    bonusCoins: 0,
  };

  return {
    tier: options.fallbackTier,
    planCode: options.freePlan?.code ?? 'FREE',
    planName: options.freePlan?.name ?? options.defaultFreeName,
    maxRecipients: defaultFeatures.maxRecipients,
    dailyFreeSpins: defaultFeatures.dailyFreeSpins,
    bonusCoins: defaultFeatures.bonusCoins,
    features: defaultFeatures,
    isActive: true,
    isPaid: options.fallbackTier !== 'FREE',
    source: 'DEFAULT_FREE',
  };
};

/**
 * Resolves the currently active `planCode` used to highlight the user's current plan card.
 *
 * @param options - Current subscription payload, catalog plans, free plan, and fallback tier.
 * @returns Active subscription `planCode`.
 */
const resolveActivePlanCode = (options: {
  mySubscription: SubscriptionMeResponseDto | null;
  plans: SubscriptionPlanDto[];
  freePlan: SubscriptionPlanDto | undefined;
  fallbackTier: SubscriptionTier;
}): string => {
  if (options.mySubscription) {
    if (options.mySubscription.hasActiveEntitlement) {
      return options.mySubscription.planCode;
    }
    return options.freePlan?.code ?? 'FREE';
  }

  const matchedByTier = options.plans.find((plan) => plan.tier === options.fallbackTier);
  return matchedByTier?.code ?? 'FREE';
};

/**
 * Renders the status badge for the current user subscription entitlement.
 *
 * @param props - Normalized subscription status view.
 * @returns Styled `Badge` element.
 */
const EntitlementStatusBadge = (props: { status: SubscriptionStatusView }) => {
  if (props.status === 'ACTIVE') {
    return <Badge variant="primary">Đang hoạt động</Badge>;
  }
  if (props.status === 'PENDING_PAYMENT') {
    return <Badge variant="neutral">Chờ thanh toán</Badge>;
  }
  if (props.status === 'PAID_PENDING_SYNC') {
    return <Badge variant="primary">Đang đồng bộ quyền lợi</Badge>;
  }
  if (props.status === 'CANCELLED') {
    return <Badge variant="neutral">Đã hủy gia hạn</Badge>;
  }
  if (props.status === 'EXPIRED') {
    return <Badge variant="error">Đã hết hạn</Badge>;
  }
  return <Badge variant="neutral">Gói miễn phí</Badge>;
};

/**
 * Resolves whether the entitlement banner should show the manual QR renewal CTA and target plan code.
 *
 * @param mySubscription - Current subscription status payload from backend.
 * @param referenceTimeMs - Stable epoch timestamp used for expiry comparison.
 * @returns Renewal flag and target plan code.
 */
const resolveEntitlementRenewalState = (
  mySubscription: SubscriptionMeResponseDto | null,
  referenceTimeMs: number,
): { isExpiredForRenewal: boolean; renewTargetPlanCode: string } => {
  let renewTargetPlanCode = 'PRO_MONTHLY';
  if (
    mySubscription?.lastExpiredPlanCode &&
    mySubscription.lastExpiredPlanCode.toUpperCase() !== 'FREE'
  ) {
    renewTargetPlanCode = mySubscription.lastExpiredPlanCode;
  } else if (mySubscription?.planCode && mySubscription.planCode.toUpperCase() !== 'FREE') {
    renewTargetPlanCode = mySubscription.planCode;
  }

  if (!mySubscription || mySubscription.isPaidEntitlement) {
    return { isExpiredForRenewal: false, renewTargetPlanCode };
  }

  if (mySubscription.canRenew === true || mySubscription.status === 'EXPIRED') {
    return { isExpiredForRenewal: true, renewTargetPlanCode };
  }

  if (!mySubscription.expiresAt) {
    return { isExpiredForRenewal: false, renewTargetPlanCode };
  }

  const expiresAtMs = new Date(mySubscription.expiresAt).getTime();
  return {
    isExpiredForRenewal: Number.isFinite(expiresAtMs) && expiresAtMs <= referenceTimeMs,
    renewTargetPlanCode,
  };
};

/**
 * Renders the current subscription entitlement summary banner with KPI stat cards and quick actions.
 *
 * @param props - Effective entitlement, backend subscription state, and modal trigger callbacks.
 * @returns Entitlement overview card section.
 */
const CurrentEntitlementBanner = (props: {
  entitlement: SubscriptionEntitlementDto;
  mySubscription: SubscriptionMeResponseDto | null;
  referenceTimeMs: number;
  hasPlans: boolean;
  canStartTrial: boolean;
  onOpenComparison: () => void;
  onOpenTrial: () => void;
  onOpenManage: () => void;
}) => {
  const currentStatus: SubscriptionStatusView = props.mySubscription?.status ?? 'FREE';
  const { isExpiredForRenewal, renewTargetPlanCode } = resolveEntitlementRenewalState(
    props.mySubscription,
    props.referenceTimeMs,
  );
  const recipientsValue =
    props.entitlement.maxRecipients < 0 || props.entitlement.maxRecipients >= 9999
      ? 'Không giới hạn'
      : `Tối đa ${props.entitlement.maxRecipients} hồ sơ`;
  const bonusCoinsValue =
    props.entitlement.bonusCoins > 0
      ? `+${formatCoinAmount(props.entitlement.bonusCoins)} xu`
      : '0 xu';

  return (
    <Card as="section" radius="lg" padding="lg" className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center sm:gap-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
            <AppIcon name="crown" size={22} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={CLIENT_BILLING_EYEBROW_CLASS}>Quyền lợi gói hiện tại</span>
              <Badge variant={resolveTierBadgeVariant(props.entitlement.tier)}>
                {props.entitlement.tier}
              </Badge>
              <EntitlementStatusBadge status={currentStatus} />
            </div>

            <h2 className="mt-1 text-xl font-semibold tracking-tight text-gm-ink sm:text-2xl">
              {props.entitlement.planName}
            </h2>

            {props.mySubscription?.expiresAt ? (
              <p className="mt-1 text-sm font-medium text-gm-ink-muted">
                {isExpiredForRenewal
                  ? `Đã hết hạn vào ${formatDateTimeVi(props.mySubscription.expiresAt)}`
                  : `Hiệu lực đến ${formatDateTimeVi(props.mySubscription.expiresAt)} · Gửi email nhắc gia hạn trước 3 ngày`}
              </p>
            ) : (
              <p className="mt-1 text-sm font-medium text-gm-ink-muted">
                Bạn đang sử dụng gói mặc định miễn phí. Dùng thử hoặc nâng cấp để mở khóa trọn bộ
                đặc quyền.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-6 sm:justify-end">
          <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-stretch">
            {isExpiredForRenewal && (
              <Link
                href={`/thanh-toan?planCode=${encodeURIComponent(renewTargetPlanCode)}&renew=1`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gm-primary px-5 text-sm font-bold text-white transition-colors hover:bg-gm-primary-hover"
              >
                <AppIcon name="refresh" size={16} />
                <span>Gia hạn gói qua QR</span>
              </Link>
            )}

            {props.hasPlans && (
              <Button
                variant="secondary"
                size="md"
                leftIcon={<AppIcon name="compare" size={17} />}
                onClick={props.onOpenComparison}
              >
                Xem bảng đối chiếu chi tiết quyền lợi
              </Button>
            )}

            {props.canStartTrial && (
              <Button
                variant="accent"
                size="md"
                leftIcon={<AppIcon name="sparkle" size={17} />}
                onClick={props.onOpenTrial}
              >
                Dùng thử miễn phí
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              leftIcon={<AppIcon name="wallet" size={16} />}
              onClick={props.onOpenManage}
            >
              Quản lý gói &amp; lịch sử thanh toán
            </Button>
          </div>

          <div className="hidden shrink-0 sm:block">
            <GigiMascot variant="coin" size={112} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-gm-outline pt-5 sm:grid-cols-3">
        <StatCard
          label="Hồ sơ người nhận"
          value={recipientsValue}
          icon={<AppIcon name="users" size={18} />}
        />

        <StatCard
          label="Vòng quay mỗi ngày"
          value={`${props.entitlement.dailyFreeSpins} lượt/ngày`}
          icon={<AppIcon name="wheel" size={18} />}
        />

        <StatCard
          label="Xu thưởng định kỳ"
          value={bonusCoinsValue}
          icon={<AppIcon name="coin" size={18} />}
        />
      </div>
    </Card>
  );
};

/**
 * Renders the 3-column pricing plan grid or its loading skeleton / empty state fallback.
 *
 * @param props - Loading flag, plan catalog, active/highlighted codes, and upgrade/trial callbacks.
 * @returns Subscription plan grid section.
 */
const SubscriptionPlansGrid = (props: {
  isLoading: boolean;
  plans: SubscriptionPlanDto[];
  currentPlanCode: string;
  highlightedPlanCode: string | undefined;
  canStartTrial: boolean;
  onRetry: () => void;
  onUpgradePlan: (plan: SubscriptionPlanDto) => void;
  onOpenTrial: (plan: SubscriptionPlanDto) => void;
}) => {
  if (props.isLoading && props.plans.length === 0) {
    return (
      <div
        aria-busy="true"
        aria-label="Đang tải danh sách gói thành viên"
        className="grid grid-cols-1 gap-6 pt-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-7"
      >
        {[1, 2, 3].map((placeholderId) => (
          <Card
            key={placeholderId}
            radius="lg"
            padding="lg"
            className="h-120 animate-pulse motion-reduce:animate-none"
          >
            <span className="sr-only">Đang tải gói thành viên</span>
          </Card>
        ))}
      </div>
    );
  }

  if (props.plans.length === 0) {
    return (
      <EmptyState
        title="Chưa tải được danh sách gói thành viên"
        description="GiGi chưa thể đồng bộ bảng giá từ hệ thống lúc này. Bạn hãy thử tải lại nhé."
        mascotVariant="empty"
        mascotSize={132}
        actionLabel="Tải lại danh sách gói"
        onActionClick={props.onRetry}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 pt-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
      {props.plans.map((plan) => (
        <PricingPlanCard
          key={plan.code}
          plan={plan}
          isCurrentPlan={props.currentPlanCode === plan.code}
          isHighlighted={props.highlightedPlanCode === plan.code}
          canStartTrial={props.canStartTrial}
          onUpgradePlan={props.onUpgradePlan}
          onOpenTrial={props.onOpenTrial}
        />
      ))}
    </div>
  );
};

/**
 * Renders top-level overview error, pending payment warning, and entitlement sync alerts.
 *
 * @param props - Visibility flags, error/pending-payment details, and recovery callbacks.
 * @returns Stacked `InlineAlert` elements for the plans screen.
 */
const BillingOverviewAlerts = (props: {
  showOverviewError: boolean;
  errorMessage: string | null;
  pendingPayment: SubscriptionMeResponseDto['pendingPayment'];
  isPendingSync: boolean;
  onRefreshAll: () => void;
  onDismissError: () => void;
  onContinuePendingPayment: (orderCode: string) => void;
}) => (
  <>
    {props.showOverviewError && (
      <InlineAlert
        variant="error"
        title="Thông báo đồng bộ thanh toán"
        message={props.errorMessage ?? ''}
        actionLabel="Tải lại danh sách gói"
        onActionClick={props.onRefreshAll}
        onClose={props.onDismissError}
      />
    )}

    {props.pendingPayment && (
      <InlineAlert
        variant="warning"
        title={`Đơn thanh toán ${props.pendingPayment.orderCode} đang chờ hoàn tất`}
        message={`Gói ${props.pendingPayment.planCode} (${formatCurrencyVnd(props.pendingPayment.amount)}) đang chờ xác nhận thanh toán trước ${formatDateTimeVi(props.pendingPayment.expiresAt)}.`}
        actionLabel="Tiếp tục thanh toán"
        onActionClick={() => {
          props.onContinuePendingPayment(props.pendingPayment?.orderCode ?? '');
        }}
      />
    )}

    {props.isPendingSync && (
      <InlineAlert
        variant="info"
        title="Quyền lợi gói đang được đồng bộ"
        message="Hệ thống đã ghi nhận gói mới và đang cập nhật hạn mức sang tài khoản của bạn trong giây lát."
      />
    )}
  </>
);

/**
 * Renders the GiftMatch Premium plans pricing, current entitlement banner, and trial/voucher modals.
 *
 * @returns Client membership pricing view on `/goi-cao-cap`.
 */
export const BillingPlansView = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const auth = useAuth();

  const plans = useAppSelector((state) => state.billing.plans);
  const mySubscription = useAppSelector((state) => state.billing.mySubscription);
  const status = useAppSelector((state) => state.billing.status);
  const errorCode = useAppSelector((state) => state.billing.errorCode);
  const errorMessage = useAppSelector((state) => state.billing.errorMessage);
  const trialStatus = useAppSelector((state) => state.billing.trialStatus);
  const trialErrorCode = useAppSelector((state) => state.billing.trialErrorCode);
  const trialErrorMessage = useAppSelector((state) => state.billing.trialErrorMessage);
  const trialResult = useAppSelector((state) => state.billing.trialResult);
  const voucherPreview = useAppSelector((state) => state.billing.voucherPreview);
  const voucherPreviewStatus = useAppSelector((state) => state.billing.voucherPreviewStatus);
  const voucherPreviewErrorMessage = useAppSelector(
    (state) => state.billing.voucherPreviewErrorMessage,
  );

  const [isTrialModalOpen, setIsTrialModalOpen] = useState(false);
  const [trialModalPlanCode, setTrialModalPlanCode] = useState('PLUS_MONTHLY');
  const [trialIdempotencyKey, setTrialIdempotencyKey] = useState('');
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [referenceTimeMs, setReferenceTimeMs] = useState<number>(() => Date.now());
  const [upgradeModalPlan, setUpgradeModalPlan] = useState<SubscriptionPlanDto | null>(null);
  const [upgradeIdempotencyKey, setUpgradeIdempotencyKey] = useState('');
  const [upgradeSubmittingAction, setUpgradeSubmittingAction] = useState<
    'skip' | 'continue' | null
  >(null);

  useEffect(() => {
    let isActive = true;
    const loadBillingOverview = async () => {
      await Promise.all([dispatch(fetchSubscriptionPlans()), dispatch(fetchMySubscription())]);
      if (isActive) {
        setReferenceTimeMs(Date.now());
      }
    };
    void loadBillingOverview();
    return () => {
      isActive = false;
    };
  }, [dispatch]);

  const handleRefreshAll = () => {
    setReferenceTimeMs(Date.now());
    void dispatch(fetchSubscriptionPlans());
    void dispatch(fetchMySubscription());
  };

  const fallbackTier = resolveFallbackTier(auth.user?.subscriptionTier ?? auth.user?.tier);
  const freePlan = plans.find((plan) => plan.tier === 'FREE');
  const paidPlans = plans.filter((plan) => plan.tier !== 'FREE' && plan.price > 0);
  const highlightedPlan = paidPlans.find((plan) => plan.tier === 'PLUS') ?? paidPlans[0];

  const effectiveEntitlement = buildEffectiveEntitlement({
    mySubscription,
    freePlan,
    fallbackTier,
    defaultFreeName: 'Miễn phí',
  });

  const currentPlanCode = resolveActivePlanCode({
    mySubscription,
    plans,
    freePlan,
    fallbackTier,
  });

  const isEligibleForTrial = mySubscription
    ? !mySubscription.isPaidEntitlement
    : fallbackTier === 'FREE';
  const canStartTrial =
    SUBSCRIPTION_FEATURE_FLAGS.enableFreeTrial && paidPlans.length > 0 && isEligibleForTrial;

  const handleUpgradePlan = (plan: SubscriptionPlanDto) => {
    dispatch(clearBillingError());
    dispatch(clearCheckoutVoucher());
    dispatch(resetActiveCheckout());
    dispatch(selectSubscriptionPlanCode(plan.code));
    dispatch(selectBillingPlan(plan.billingCycleDays >= 365 ? 'yearly' : 'monthly'));
    setUpgradeIdempotencyKey(createIdempotencyKey('chk'));
    setUpgradeSubmittingAction(null);
    setUpgradeModalPlan(plan);
  };

  const handleCloseUpgradeModal = () => {
    if (upgradeSubmittingAction !== null) {
      return;
    }
    setUpgradeModalPlan(null);
    dispatch(clearCheckoutVoucher());
    dispatch(clearBillingError());
  };

  const handlePreviewUpgradeVoucher = async (couponCode: string): Promise<boolean> => {
    if (!upgradeModalPlan) {
      return false;
    }
    const result = await dispatch(
      previewCheckoutVoucher({
        planCode: upgradeModalPlan.code,
        couponCode,
      }),
    );
    setUpgradeIdempotencyKey(createIdempotencyKey('chk'));
    return result.meta.requestStatus === 'fulfilled';
  };

  const handleProceedUpgradeCheckout = async (options: {
    action: 'skip' | 'continue';
    couponCode?: string;
  }) => {
    if (!upgradeModalPlan) {
      return;
    }

    setUpgradeSubmittingAction(options.action);
    const origin = typeof window === 'undefined' ? '' : window.location.origin;
    const baseReturnUrl = `${origin}/thanh-toan?planCode=${encodeURIComponent(upgradeModalPlan.code)}`;
    const result = await dispatch(
      createSubscriptionCheckout({
        planCode: upgradeModalPlan.code,
        provider: 'PAYOS',
        paymentMethod: 'BANK_TRANSFER',
        isRenewal: false,
        couponCode: options.couponCode,
        returnUrl: baseReturnUrl,
        cancelUrl: baseReturnUrl,
        idempotencyKey: upgradeIdempotencyKey,
      }),
    );
    setUpgradeSubmittingAction(null);

    if (result.payload && 'orderId' in result.payload) {
      const order = result.payload;
      const isPaidImmediately = order.status === 'PAID' || order.status === 'PAID_PENDING_SYNC';
      const targetUrl = `/thanh-toan?orderId=${encodeURIComponent(order.orderId)}&planCode=${encodeURIComponent(upgradeModalPlan.code)}`;
      setUpgradeModalPlan(null);
      if (isPaidImmediately) {
        void dispatch(reconcileCheckoutOrder({ orderId: order.orderId, reconcile: false }));
      }
      router.push(targetUrl);
      return;
    }

    if (
      result.payload &&
      'errorCode' in result.payload &&
      result.payload.errorCode === 'IDEMPOTENCY_KEY_REUSED'
    ) {
      setUpgradeIdempotencyKey(createIdempotencyKey('chk'));
    }
  };

  const handleOpenTrialModal = (plan?: SubscriptionPlanDto) => {
    if (!SUBSCRIPTION_FEATURE_FLAGS.enableFreeTrial) {
      return;
    }
    const targetPlan = plan ?? highlightedPlan;
    if (!targetPlan) {
      return;
    }
    dispatch(resetTrialState());
    setTrialModalPlanCode(targetPlan.code);
    setTrialIdempotencyKey(createIdempotencyKey('trial'));
    setIsTrialModalOpen(true);
  };

  const handleCloseTrialModal = () => {
    setIsTrialModalOpen(false);
    dispatch(resetTrialState());
  };

  const handleSubmitTrial = async (payload: StartSubscriptionTrialRequestDto) => {
    const result = await dispatch(startSubscriptionTrial(payload));
    if (result.meta.requestStatus === 'fulfilled') {
      void dispatch(fetchMySubscription());
    }
  };

  const pendingPayment = mySubscription?.pendingPayment ?? null;
  const isPendingSync =
    mySubscription?.syncStatus === 'PENDING_SYNC' || mySubscription?.status === 'PAID_PENDING_SYNC';
  const showOverviewError =
    !upgradeModalPlan && !isManageModalOpen && status === 'failed' && Boolean(errorMessage);

  return (
    <div className={CLIENT_BILLING_CONTAINER_CLASS}>
      {/* Header */}
      <div>
        <span className={CLIENT_BILLING_EYEBROW_CLASS}>Gói thành viên</span>
        <h1 className={CLIENT_BILLING_PAGE_TITLE_CLASS}>GiftMatch Premium</h1>
      </div>

      {/* Thông báo trạng thái tải dữ liệu, đơn chờ thanh toán và đồng bộ quyền lợi */}
      <BillingOverviewAlerts
        showOverviewError={showOverviewError}
        errorMessage={errorMessage}
        pendingPayment={pendingPayment}
        isPendingSync={isPendingSync}
        onRefreshAll={handleRefreshAll}
        onDismissError={() => {
          dispatch(clearBillingError());
        }}
        onContinuePendingPayment={(orderCode) => {
          router.push(`/thanh-toan?orderId=${encodeURIComponent(orderCode)}`);
        }}
      />

      {/* Banner tóm tắt quyền lợi gói đang dùng */}
      <CurrentEntitlementBanner
        entitlement={effectiveEntitlement}
        mySubscription={mySubscription}
        referenceTimeMs={referenceTimeMs}
        hasPlans={plans.length > 0}
        canStartTrial={canStartTrial}
        onOpenComparison={() => {
          setIsComparisonOpen(true);
        }}
        onOpenTrial={() => {
          handleOpenTrialModal(highlightedPlan);
        }}
        onOpenManage={() => {
          setIsManageModalOpen(true);
        }}
      />

      {/* Lưới 3 gói thành viên (FREE / PLUS / PRO) */}
      <SubscriptionPlansGrid
        isLoading={status === 'loading'}
        plans={plans}
        currentPlanCode={currentPlanCode}
        highlightedPlanCode={highlightedPlan?.code}
        canStartTrial={canStartTrial}
        onRetry={handleRefreshAll}
        onUpgradePlan={handleUpgradePlan}
        onOpenTrial={handleOpenTrialModal}
      />

      {/* Modal Kích hoạt Dùng thử miễn phí */}
      <StartTrialModal
        isOpen={isTrialModalOpen}
        paidPlans={paidPlans}
        initialPlanCode={trialModalPlanCode}
        idempotencyKey={trialIdempotencyKey}
        trialStatus={trialStatus}
        trialErrorCode={trialErrorCode}
        trialErrorMessage={trialErrorMessage}
        trialResult={trialResult}
        onClose={handleCloseTrialModal}
        onDismissError={() => {
          dispatch(clearTrialError());
        }}
        onSubmitTrial={(payload) => {
          void handleSubmitTrial(payload);
        }}
        onUpgradeInstead={(planCode) => {
          handleCloseTrialModal();
          const matchedPlan = plans.find((plan) => plan.code === planCode);
          if (matchedPlan) {
            handleUpgradePlan(matchedPlan);
            return;
          }
          dispatch(selectSubscriptionPlanCode(planCode));
          router.push(`/thanh-toan?planCode=${encodeURIComponent(planCode)}`);
        }}
        onManageSubscription={() => {
          handleCloseTrialModal();
          setIsManageModalOpen(true);
        }}
      />

      {/* Modal Nhập mã giảm giá trước khi sang trang QR thanh toán */}
      <UpgradeVoucherModal
        isOpen={upgradeModalPlan !== null}
        plan={upgradeModalPlan}
        isSubmitting={upgradeSubmittingAction !== null}
        submittingAction={upgradeSubmittingAction}
        isVoucherLoading={voucherPreviewStatus === 'loading'}
        voucherPreview={voucherPreview}
        voucherErrorMessage={voucherPreviewErrorMessage}
        checkoutErrorCode={errorCode}
        checkoutErrorMessage={errorMessage}
        onClose={handleCloseUpgradeModal}
        onPreviewVoucher={handlePreviewUpgradeVoucher}
        onClearVoucher={() => {
          dispatch(clearCheckoutVoucher());
          setUpgradeIdempotencyKey(createIdempotencyKey('chk'));
        }}
        onDismissCheckoutError={() => {
          dispatch(clearBillingError());
        }}
        onSkip={() => {
          void handleProceedUpgradeCheckout({ action: 'skip' });
        }}
        onContinue={(couponCode) => {
          void handleProceedUpgradeCheckout({ action: 'continue', couponCode });
        }}
        onGoManageSubscription={() => {
          setUpgradeModalPlan(null);
          dispatch(clearBillingError());
          setIsManageModalOpen(true);
        }}
      />

      {/* Modal Bảng đối chiếu chi tiết quyền lợi */}
      <PlanComparisonModal
        isOpen={isComparisonOpen}
        plans={plans}
        currentPlanCode={currentPlanCode}
        canStartTrial={canStartTrial}
        onClose={() => {
          setIsComparisonOpen(false);
        }}
        onUpgradePlan={handleUpgradePlan}
        onOpenTrial={handleOpenTrialModal}
      />

      {/* Modal Quản lý gói & lịch sử thanh toán */}
      <SubscriptionManageModal
        isOpen={isManageModalOpen}
        onClose={() => {
          setIsManageModalOpen(false);
        }}
        onExplorePlans={() => {
          setIsManageModalOpen(false);
        }}
      />
    </div>
  );
};
