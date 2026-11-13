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
import { Badge, Button, CoinBadge, EmptyState, InlineAlert } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { SUBSCRIPTION_FEATURE_FLAGS } from '@/features/billing/constants/billingPlans';
import {
  clearBillingError,
  fetchMySubscription,
  fetchSubscriptionPlans,
  resetTrialState,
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
 * Hiển thị thẻ tóm tắt quyền lợi gói hiện tại (`entitlement`) của người dùng.
 *
 * @param props - Thông tin quyền lợi, gói đăng ký hiện tại và các nút mở Modal nhanh.
 * @returns Khối banner tóm tắt quyền lợi hiện hành.
 */
const CurrentEntitlementBanner = (props: {
  entitlement: SubscriptionEntitlementDto;
  mySubscription: SubscriptionMeResponseDto | null;
  hasPlans: boolean;
  canStartTrial: boolean;
  onOpenComparison: () => void;
  onOpenTrial: () => void;
}) => {
  const t = useTranslations('Billing');
  const currentStatus: SubscriptionStatusView = props.mySubscription?.status ?? 'FREE';

  const getStatusBadgeConfig = (): {
    variant: 'success' | 'warning' | 'error' | 'neutral' | 'primary';
    label: string;
  } => {
    if (currentStatus === 'ACTIVE') {
      return { variant: 'success', label: t('status_active') };
    }
    if (currentStatus === 'PENDING_PAYMENT') {
      return { variant: 'warning', label: t('status_pending_payment') };
    }
    if (currentStatus === 'PAID_PENDING_SYNC') {
      return { variant: 'primary', label: t('status_paid_pending_sync') };
    }
    if (currentStatus === 'CANCELLED') {
      return { variant: 'warning', label: t('status_cancelled') };
    }
    if (currentStatus === 'EXPIRED') {
      return { variant: 'error', label: t('status_expired') };
    }
    return { variant: 'neutral', label: t('status_free') };
  };

  const statusBadge = getStatusBadgeConfig();

  return (
    <section className="flex flex-col gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-5 shadow-[0_8px_24px_rgba(28,31,38,0.05)] sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
          <FeatureIcon name="gift-card" size={52} className="shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-[0.1em] text-[#0E7C6B] uppercase">
                {t('entitlement_eyebrow')}
              </span>
              <Badge variant={resolveTierBadgeVariant(props.entitlement.tier)}>
                {props.entitlement.tier}
              </Badge>
              <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
            </div>

            <h2 className="mt-1 text-lg font-extrabold tracking-tight text-[#1C1F26] sm:text-xl">
              {props.entitlement.planName}
            </h2>

            {props.mySubscription?.expiresAt ? (
              <p className="mt-0.5 text-xs font-semibold text-[#5B6170]">
                {t('entitlement_expires_at', {
                  date: formatDateTimeVi(props.mySubscription.expiresAt),
                })}
                {props.mySubscription.autoRenew ? ` · ${t('entitlement_autorenew_on')}` : ''}
              </p>
            ) : (
              <p className="mt-0.5 text-xs font-semibold text-[#5B6170]">
                {t('entitlement_free_hint')}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-5 sm:justify-end">
          <div className="flex flex-wrap items-center gap-2.5 lg:flex-col lg:items-start">
            {props.hasPlans && (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<AppIcon name="compare" size={15} />}
                onClick={props.onOpenComparison}
              >
                {t('open_comparison_btn')}
              </Button>
            )}

            {props.canStartTrial && (
              <Button
                variant="accent"
                size="sm"
                leftIcon={<AppIcon name="sparkle" size={15} />}
                onClick={props.onOpenTrial}
              >
                {t('cta_start_trial')}
              </Button>
            )}

            <Link
              href="/quan-ly-goi"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-[#F7F5F0] px-3.5 text-xs font-bold text-[#0E7C6B] transition-colors hover:bg-[#E2F1EE]"
            >
              <AppIcon name="wallet" size={14} />
              <span>{t('manage_subscription_link')}</span>
            </Link>
          </div>

          <div className="hidden shrink-0 sm:block">
            <GigiMascot variant="coin" size={96} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 border-t border-[#EFECE6] pt-4 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl bg-[#F7F5F0] px-4 py-3">
          <FeatureIcon name="people" size={36} className="shrink-0" />
          <div>
            <p className="text-[11px] font-bold text-[#5B6170] uppercase">
              {t('entitlement_recipients_label')}
            </p>
            <p className="text-sm font-extrabold text-[#1C1F26]">
              {props.entitlement.maxRecipients < 0 || props.entitlement.maxRecipients >= 9999
                ? t('compare_unlimited')
                : t('entitlement_recipients_value', { count: props.entitlement.maxRecipients })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-[#F7F5F0] px-4 py-3">
          <FeatureIcon name="lucky-spin" size={36} className="shrink-0" />
          <div>
            <p className="text-[11px] font-bold text-[#5B6170] uppercase">
              {t('entitlement_spins_label')}
            </p>
            <p className="text-sm font-extrabold text-[#1C1F26]">
              {t('entitlement_spins_value', { count: props.entitlement.dailyFreeSpins })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-[#F7F5F0] px-4 py-3">
          <FeatureIcon name="coin" size={36} className="shrink-0" />
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-bold text-[#5B6170] uppercase">
              {t('entitlement_coins_label')}
            </p>
            <CoinBadge amount={props.entitlement.bonusCoins} size="sm" showPlus />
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
        className="grid grid-cols-1 gap-6 pt-2 lg:grid-cols-3"
      >
        {[1, 2, 3].map((placeholderId) => (
          <div
            key={placeholderId}
            className="h-[420px] animate-pulse rounded-[32px] border border-[#DAD6CE] bg-white p-7"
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
    <div className="grid grid-cols-1 gap-6 pt-2 lg:grid-cols-3">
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
  const errorMessage = useAppSelector((state) => state.billing.errorMessage);
  const trialStatus = useAppSelector((state) => state.billing.trialStatus);
  const trialErrorCode = useAppSelector((state) => state.billing.trialErrorCode);
  const trialErrorMessage = useAppSelector((state) => state.billing.trialErrorMessage);
  const trialResult = useAppSelector((state) => state.billing.trialResult);

  const [isTrialModalOpen, setIsTrialModalOpen] = useState(false);
  const [trialModalPlanCode, setTrialModalPlanCode] = useState('PLUS_MONTHLY');
  const [trialIdempotencyKey, setTrialIdempotencyKey] = useState('');
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);

  useEffect(() => {
    void dispatch(fetchSubscriptionPlans());
    void dispatch(fetchMySubscription());
  }, [dispatch]);

  const handleRefreshAll = () => {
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
    dispatch(selectSubscriptionPlanCode(plan.code));
    router.push(`/thanh-toan?planCode=${encodeURIComponent(plan.code)}`);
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8 lg:py-10">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-bold tracking-[0.1em] text-[#0B6B5D] uppercase">
          {t('plans_eyebrow')}
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#1C1F26] sm:text-5xl">
          {t('plans_title')}
        </h1>
        <p className="text-base font-semibold text-[#5B6170]">{t('plans_subtitle')}</p>
      </div>

      {/* Cảnh báo lỗi tải dữ liệu */}
      {status === 'failed' && errorMessage && (
        <InlineAlert
          variant="error"
          title={t('error_banner_title')}
          message={errorMessage}
          actionLabel={t('retry_load_btn')}
          onActionClick={handleRefreshAll}
          onClose={() => {
            dispatch(clearBillingError());
          }}
        />
      )}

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
        hasPlans={plans.length > 0}
        canStartTrial={canStartTrial}
        onOpenComparison={() => {
          setIsComparisonOpen(true);
        }}
        onOpenTrial={() => {
          handleOpenTrialModal(highlightedPlan);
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
        mandate={mySubscription?.mandate ?? null}
        trialStatus={trialStatus}
        trialErrorCode={trialErrorCode}
        trialErrorMessage={trialErrorMessage}
        trialResult={trialResult}
        onClose={handleCloseTrialModal}
        onSubmitTrial={(payload) => {
          void handleSubmitTrial(payload);
        }}
        onUpgradeInstead={(planCode) => {
          handleCloseTrialModal();
          dispatch(selectSubscriptionPlanCode(planCode));
          router.push(`/thanh-toan?planCode=${encodeURIComponent(planCode)}`);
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
    </div>
  );
};
