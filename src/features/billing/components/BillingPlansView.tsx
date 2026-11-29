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

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppIcon, FeatureIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, InlineAlert, Toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { SUBSCRIPTION_FEATURE_FLAGS } from '@/features/billing/constants/billingPlans';
import {
  CLIENT_BILLING_CARD_CLASS,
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
import { createIdempotencyKey, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { PlanComparisonModal } from './PlanComparisonModal';
import { PricingPlanCard } from './PricingPlanCard';
import { StartTrialModal } from './StartTrialModal';
import { SubscriptionManageModal } from './SubscriptionManageModal';
import { UpgradeVoucherModal } from './UpgradeVoucherModal';

/**
 * Chuẩn hóa phân hạng từ hồ sơ Auth cục bộ trước khi API `/subscriptions/me` phản hồi.
 *
 * @param rawTier - Chuỗi phân hạng lưu trên đối tượng `AuthUser`.
 * @returns Phân hạng `SubscriptionTier` hợp lệ.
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
 * Ánh xạ phân hạng gói sang biến thể màu của `Badge`.
 *
 * @param tier - Phân hạng gói (`FREE` / `PLUS` / `PRO`).
 * @returns Tên biến thể màu `Badge`.
 */
const resolveTierBadgeVariant = (tier: SubscriptionTier): 'warning' | 'discount' | 'neutral' => {
  if (tier === 'PRO') {
    return 'warning';
  }
  if (tier === 'PLUS') {
    return 'discount';
  }
  return 'neutral';
};

/**
 * Tổng hợp quyền lợi hiệu lực hiện tại từ `mySubscription` hoặc gói miễn phí mặc định.
 *
 * @param options - Trạng thái gói của user, gói miễn phí từ danh mục và phân hạng dự phòng.
 * @returns Đối tượng quyền lợi `SubscriptionEntitlementDto` sẵn sàng hiển thị.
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
 * Xác định mã gói `planCode` đang áp dụng để đánh dấu thẻ gói hiện tại.
 *
 * @param options - Dữ liệu gói hiện tại, danh sách gói và phân hạng dự phòng.
 * @returns Mã gói `planCode` đang hoạt động.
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
 * Renders the localized status badge for the current user subscription entitlement.
 *
 * @param props - Normalized subscription status view.
 * @returns Styled `Badge` element.
 */
const EntitlementStatusBadge = (props: { status: SubscriptionStatusView }) => {
  const t = useTranslations('Billing');

  if (props.status === 'ACTIVE') {
    return <Badge variant="success">{t('status_active')}</Badge>;
  }
  if (props.status === 'PENDING_PAYMENT') {
    return <Badge variant="warning">{t('status_pending_payment')}</Badge>;
  }
  if (props.status === 'PAID_PENDING_SYNC') {
    return <Badge variant="primary">{t('status_paid_pending_sync')}</Badge>;
  }
  if (props.status === 'CANCELLED') {
    return <Badge variant="warning">{t('status_cancelled')}</Badge>;
  }
  if (props.status === 'EXPIRED') {
    return <Badge variant="error">{t('status_expired')}</Badge>;
  }
  return <Badge variant="neutral">{t('status_free')}</Badge>;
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
 * Hiển thị thẻ tóm tắt quyền lợi gói hiện tại (`entitlement`) của người dùng.
 *
 * @param props - Thông tin quyền lợi, gói đăng ký hiện tại và các nút mở Modal nhanh.
 * @returns Khối banner tóm tắt quyền lợi hiện hành.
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
  const t = useTranslations('Billing');
  const currentStatus: SubscriptionStatusView = props.mySubscription?.status ?? 'FREE';
  const { isExpiredForRenewal, renewTargetPlanCode } = resolveEntitlementRenewalState(
    props.mySubscription,
    props.referenceTimeMs,
  );

  return (
    <section className={`flex flex-col gap-5 ${CLIENT_BILLING_CARD_CLASS}`}>
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center sm:gap-5">
          <FeatureIcon name="gift-card" size={64} className="shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={CLIENT_BILLING_EYEBROW_CLASS}>{t('entitlement_eyebrow')}</span>
              <Badge variant={resolveTierBadgeVariant(props.entitlement.tier)}>
                {props.entitlement.tier}
              </Badge>
              <EntitlementStatusBadge status={currentStatus} />
            </div>

            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#23272D] sm:text-2xl lg:text-[26px]">
              {props.entitlement.planName}
            </h2>

            {props.mySubscription?.expiresAt ? (
              <p className="mt-1 text-sm font-semibold text-[#7D828A]">
                {isExpiredForRenewal
                  ? t('entitlement_expired_at', {
                      date: formatDateTimeVi(props.mySubscription.expiresAt),
                    })
                  : `${t('entitlement_expires_at', {
                      date: formatDateTimeVi(props.mySubscription.expiresAt),
                    })} · ${t('entitlement_renewal_reminder_hint')}`}
              </p>
            ) : (
              <p className="mt-1 text-sm font-semibold text-[#7D828A]">
                {t('entitlement_free_hint')}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-6 sm:justify-end">
          <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-stretch">
            {isExpiredForRenewal && (
              <Link
                href={`/thanh-toan?planCode=${encodeURIComponent(renewTargetPlanCode)}&renew=1`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#D95D4C]"
              >
                <AppIcon name="refresh" size={16} />
                <span>{t('cta_renew_qr')}</span>
              </Link>
            )}

            {props.hasPlans && (
              <Button
                variant="secondary"
                size="md"
                leftIcon={<AppIcon name="compare" size={17} />}
                onClick={props.onOpenComparison}
              >
                {t('open_comparison_btn')}
              </Button>
            )}

            {props.canStartTrial && (
              <Button
                variant="accent"
                size="md"
                leftIcon={<AppIcon name="sparkle" size={17} />}
                onClick={props.onOpenTrial}
              >
                {t('cta_start_trial')}
              </Button>
            )}

            <button
              type="button"
              onClick={props.onOpenManage}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-5 text-sm font-bold text-[#EF6B5B] transition-colors hover:bg-[#FDE8E1]"
            >
              <AppIcon name="wallet" size={16} />
              <span>{t('manage_subscription_link')}</span>
            </button>
          </div>

          <div className="hidden shrink-0 sm:block">
            <GigiMascot variant="coin" size={112} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-[#F3EFE6] pt-5 sm:grid-cols-3">
        <div className="flex items-center gap-3.5 rounded-2xl bg-[#FCF9F2] px-5 py-4">
          <FeatureIcon name="people" size={44} className="shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#7D828A] uppercase">
              {t('entitlement_recipients_label')}
            </p>
            <p className="mt-0.5 text-base font-extrabold text-[#23272D] sm:text-lg">
              {props.entitlement.maxRecipients < 0 || props.entitlement.maxRecipients >= 9999
                ? t('compare_unlimited')
                : t('entitlement_recipients_value', { count: props.entitlement.maxRecipients })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl bg-[#FCF9F2] px-5 py-4">
          <FeatureIcon name="lucky-spin" size={44} className="shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#7D828A] uppercase">
              {t('entitlement_spins_label')}
            </p>
            <p className="mt-0.5 text-base font-extrabold text-[#23272D] sm:text-lg">
              {t('entitlement_spins_value', { count: props.entitlement.dailyFreeSpins })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl bg-[#FCF9F2] px-5 py-4">
          <FeatureIcon name="coin" size={44} className="shrink-0" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs font-bold text-[#7D828A] uppercase">
              {t('entitlement_coins_label')}
            </p>
            <CoinBadge amount={props.entitlement.bonusCoins} size="md" showPlus />
          </div>
        </div>
      </div>
    </section>
  );
};

/**
 * Hiển thị lưới các thẻ gói thành viên hoặc khung tải/trống tương ứng.
 *
 * @param props - Trạng thái tải, danh sách gói và các hàm xử lý chọn gói hoặc mở dùng thử.
 * @returns Khu vực danh sách gói thành viên 3 cột.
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
  const t = useTranslations('Billing');

  if (props.isLoading && props.plans.length === 0) {
    return (
      <div
        aria-busy="true"
        aria-label={t('plans_loading_aria')}
        className="grid grid-cols-1 gap-6 pt-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-7"
      >
        {[1, 2, 3].map((placeholderId) => (
          <div
            key={placeholderId}
            className="h-[480px] animate-pulse rounded-[32px] border border-[#ECE6DA] bg-white p-8"
          />
        ))}
      </div>
    );
  }

  if (props.plans.length === 0) {
    return (
      <EmptyState
        title={t('plans_empty_title')}
        description={t('plans_empty_desc')}
        mascotVariant="empty"
        mascotSize={132}
        actionLabel={t('retry_load_btn')}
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
 * Hiển thị trang Bảng giá Gói Cao Cấp, Quyền lợi Gói hiện tại & Kích hoạt Dùng thử.
 *
 * @returns Giao diện chọn gói thành viên trên `/goi-cao-cap`.
 */
export const BillingPlansView = () => {
  const t = useTranslations('Billing');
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
    defaultFreeName: t('plan_free_name'),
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

  return (
    <div className={CLIENT_BILLING_CONTAINER_CLASS}>
      {/* Header */}
      <div>
        <span className={CLIENT_BILLING_EYEBROW_CLASS}>{t('plans_eyebrow')}</span>
        <h1 className={CLIENT_BILLING_PAGE_TITLE_CLASS}>{t('plans_title')}</h1>
      </div>

      {/* Thông báo lỗi tải dữ liệu */}
      <Toast
        isOpen={
          !upgradeModalPlan && !isManageModalOpen && status === 'failed' && Boolean(errorMessage)
        }
        variant="error"
        title={t('error_banner_title')}
        message={errorMessage ?? ''}
        actionLabel={t('retry_load_btn')}
        onActionClick={handleRefreshAll}
        onClose={() => {
          dispatch(clearBillingError());
        }}
      />

      {/* Cảnh báo đơn thanh toán đang chờ hoàn tất */}
      {pendingPayment && (
        <InlineAlert
          variant="warning"
          title={t('pending_payment_alert_title', { orderCode: pendingPayment.orderCode })}
          message={t('pending_payment_alert_desc', {
            planCode: pendingPayment.planCode,
            amount: formatCurrencyVnd(pendingPayment.amount),
            expiresAt: formatDateTimeVi(pendingPayment.expiresAt),
          })}
          actionLabel={t('pending_payment_continue_cta')}
          onActionClick={() => {
            router.push(`/thanh-toan?orderId=${encodeURIComponent(pendingPayment.orderCode)}`);
          }}
        />
      )}

      {/* Thông báo đồng bộ quyền lợi */}
      {isPendingSync && (
        <InlineAlert
          variant="info"
          title={t('sync_pending_title')}
          message={t('sync_pending_desc')}
        />
      )}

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
