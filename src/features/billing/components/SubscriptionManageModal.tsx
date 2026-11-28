'use client';

/**
 * SubscriptionManageModal & SubscriptionManageContent — Hộp thoại và nội dung dùng chung
 * cho Quản lý gói thành viên, gia hạn qua QR payOS và lịch sử thanh toán (M09).
 *
 * Dùng trực tiếp trong `Modal` trên `/goi-cao-cap`, `/dashboard/user-profile`, `/thanh-toan`,
 * đồng thời tái sử dụng cho trang `/quan-ly-goi` mà không nhân bản logic.
 */

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, EmptyState, IconButton, Modal, Toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { CLIENT_BILLING_CARD_CLASS } from '@/features/billing/constants/clientLayout';
import {
  cancelUserSubscription,
  clearBillingError,
  fetchMySubscription,
} from '@/features/billing/slices/billingSlice';
import type {
  BillingPlanId,
  BillingTransaction,
  PaymentMethod,
  PaymentStatus,
  SubscriptionMeResponseDto,
  UserSubscription,
} from '@/features/billing/types';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/**
 * Determines whether the subscription is expired and eligible for manual QR renewal.
 *
 * @param options - Server subscription payload, normalized subscription snapshot, and reference timestamp.
 * @returns `true` when the user should see the QR renewal CTA.
 */
const resolveIsExpiredForRenewal = (options: {
  mySubscription: SubscriptionMeResponseDto | null;
  effectiveSubscription: UserSubscription;
  referenceTimeMs: number;
}): boolean => {
  if (options.mySubscription?.isPaidEntitlement) {
    return false;
  }

  if (
    options.mySubscription?.canRenew === true ||
    options.mySubscription?.status === 'EXPIRED' ||
    options.effectiveSubscription.status === 'expired'
  ) {
    return true;
  }

  if (!options.effectiveSubscription.expiresAt) {
    return false;
  }

  const expiresAtMs = new Date(options.effectiveSubscription.expiresAt).getTime();
  return Number.isFinite(expiresAtMs) && expiresAtMs <= options.referenceTimeMs;
};

/**
 * Resolves the target paid plan code used when initiating manual QR renewal.
 *
 * @param options - Server subscription payload and normalized subscription snapshot.
 * @returns Paid plan code (`PRO_MONTHLY`, `PRO_YEARLY`, etc.).
 */
const resolveRenewPlanCode = (options: {
  mySubscription: SubscriptionMeResponseDto | null;
  effectiveSubscription: UserSubscription;
}): string => {
  const lastExpired = options.mySubscription?.lastExpiredPlanCode;
  if (lastExpired && lastExpired.toUpperCase() !== 'FREE') {
    return lastExpired;
  }

  const currentCode = options.mySubscription?.planCode;
  if (currentCode && currentCode.toUpperCase() !== 'FREE') {
    return currentCode;
  }

  return options.effectiveSubscription.planId === 'yearly' ? 'PRO_YEARLY' : 'PRO_MONTHLY';
};

/**
 * Renders the localized status badge for a subscription payment transaction row.
 *
 * @param props - Normalized billing payment status.
 * @returns Styled `Badge` element.
 */
const PaymentStatusBadge = (props: { paymentStatus: PaymentStatus }) => {
  const t = useTranslations('Billing');

  if (props.paymentStatus === 'completed') {
    return <Badge variant="primary">{t('sub_status_completed')}</Badge>;
  }
  if (props.paymentStatus === 'pending') {
    return <Badge variant="warning">{t('sub_status_pending')}</Badge>;
  }
  if (props.paymentStatus === 'reconciling') {
    return <Badge variant="warning">{t('sub_status_reconciling')}</Badge>;
  }
  if (props.paymentStatus === 'invalid_content') {
    return <Badge variant="error">{t('sub_status_invalid_content')}</Badge>;
  }
  if (props.paymentStatus === 'rejected') {
    return <Badge variant="error">{t('sub_status_rejected')}</Badge>;
  }
  return <Badge variant="neutral">{t('sub_status_expired')}</Badge>;
};

/**
 * Renders the primary CTA button for the current subscription summary card.
 *
 * @param props - Renewal/active flags, target renewal plan code, and optional modal navigation hooks.
 * @returns Primary action link/button or `null` when the user already has an active paid plan.
 */
const CurrentPlanPrimaryAction = (props: {
  isExpiredForRenewal: boolean;
  isPaidActive: boolean;
  renewPlanCode: string;
  onCloseModal?: () => void;
  onExplorePlans?: () => void;
}) => {
  const t = useTranslations('Billing');

  if (props.isExpiredForRenewal) {
    return (
      <Link
        href={`/thanh-toan?planCode=${encodeURIComponent(props.renewPlanCode)}&renew=1`}
        onClick={props.onCloseModal}
        className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#0E7C6B] px-6 text-sm font-bold text-white transition-colors hover:bg-[#0A5F52]"
      >
        {t('sub_renew_qr_btn')}
      </Link>
    );
  }

  if (props.isPaidActive) {
    return null;
  }

  if (props.onExplorePlans) {
    return (
      <button
        type="button"
        onClick={props.onExplorePlans}
        className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0E7C6B] px-6 text-sm font-bold text-white transition-colors hover:bg-[#0A5F52]"
      >
        {t('sub_upgrade_pro_cta')}
      </button>
    );
  }

  return (
    <Link
      href="/goi-cao-cap"
      onClick={props.onCloseModal}
      className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#0E7C6B] px-6 text-sm font-bold text-white transition-colors hover:bg-[#0A5F52]"
    >
      {t('sub_upgrade_pro_cta')}
    </Link>
  );
};

/**
 * Renders the current subscription status card with renewal, yearly upgrade, and cancel controls.
 *
 * @param props - Normalized subscription details, derived state flags, and action handlers.
 * @returns Current subscription summary card.
 */
const CurrentSubscriptionCard = (props: {
  effectiveSubscription: UserSubscription;
  planHeading: string;
  formattedExpiresAt: string | null;
  isExpiredForRenewal: boolean;
  isPaidActive: boolean;
  renewPlanCode: string;
  isLoading: boolean;
  isModal: boolean;
  onCancelPlan: () => void;
  onCloseModal?: () => void;
  onExplorePlans?: () => void;
}) => {
  const t = useTranslations('Billing');
  const showPaidControls =
    props.isPaidActive &&
    (props.effectiveSubscription.planId === 'monthly' ||
      props.effectiveSubscription.status === 'active');

  const cardSurfaceClass = props.isModal
    ? 'rounded-2xl border border-[#E2DED6] bg-[#FAF8F4]/70 p-5 sm:p-6'
    : CLIENT_BILLING_CARD_CLASS;

  return (
    <section className={`flex flex-col gap-5 ${cardSurfaceClass}`}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4 sm:items-center sm:gap-5">
          <FeatureIcon name="gift-card" size={60} className="shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold tracking-[0.12em] text-[#0E7C6B] uppercase">
                {t('sub_current_eyebrow')}
              </span>
              {props.effectiveSubscription.status === 'canceled' && (
                <Badge variant="warning">{t('sub_status_canceled_badge')}</Badge>
              )}
            </div>
            <h3 className="mt-1 text-xl font-extrabold tracking-tight text-[#1C1F26] sm:text-2xl">
              {props.planHeading}
            </h3>
            <p className="mt-1 text-sm font-medium text-[#5B6170] sm:text-[15px]">
              {props.formattedExpiresAt
                ? t.rich('sub_expires_desc', {
                    date: () => (
                      <b className="font-bold text-[#1C1F26]">{props.formattedExpiresAt}</b>
                    ),
                  })
                : t('sub_free_desc')}
            </p>
          </div>
        </div>

        <CurrentPlanPrimaryAction
          isExpiredForRenewal={props.isExpiredForRenewal}
          isPaidActive={props.isPaidActive}
          renewPlanCode={props.renewPlanCode}
          onCloseModal={props.onCloseModal}
          onExplorePlans={props.onExplorePlans}
        />
      </div>

      {showPaidControls && (
        <div className="flex flex-wrap items-center gap-3">
          {props.effectiveSubscription.planId === 'monthly' && (
            <Link
              href="/thanh-toan?planCode=PRO_YEARLY"
              onClick={props.onCloseModal}
              className="inline-flex h-10.5 items-center justify-center rounded-full bg-[#F2B544] px-5 text-sm font-bold text-[#1C1F26] transition-colors hover:bg-[#E0A334]"
            >
              {t('sub_upgrade_yearly_cta')}
            </Link>
          )}
          {props.effectiveSubscription.status === 'active' && (
            <Button
              variant="ghost"
              size="md"
              isLoading={props.isLoading}
              onClick={props.onCancelPlan}
            >
              {t('sub_cancel_btn')}
            </Button>
          )}
        </div>
      )}
    </section>
  );
};

/**
 * Renders the payment history table card with horizontal scroll support and invoice links.
 *
 * @param props - Transaction items, display label resolvers, modal flag, and explore-plans handler.
 * @returns Payment history section element.
 */
const PaymentHistoryTableCard = (props: {
  transactions: BillingTransaction[];
  isModal: boolean;
  resolvePlanHeading: (planId: BillingPlanId) => string;
  resolveMethodLabel: (method: PaymentMethod) => string;
  onExplorePlans: () => void;
}) => {
  const t = useTranslations('Billing');
  const cardSurfaceClass = props.isModal
    ? 'rounded-2xl border border-[#DAD6CE] bg-white'
    : 'rounded-[28px] border border-[#DAD6CE] bg-white shadow-[0_8px_28px_rgba(28,31,38,0.06)]';

  return (
    <section className={`w-full min-w-0 overflow-hidden ${cardSurfaceClass}`}>
      <div className="border-b border-[#E2DED6] bg-[#FAF8F4]/60 px-5 py-4 sm:px-6">
        <h3 className="text-lg font-extrabold tracking-tight text-[#1C1F26] sm:text-xl">
          {t('sub_history_title')}
        </h3>
      </div>

      {props.transactions.length === 0 ? (
        <div className="p-6 sm:p-8">
          <EmptyState
            title={t('sub_history_empty_title')}
            description={t('sub_history_empty_desc')}
            mascotVariant="coin"
            mascotSize={120}
            actionLabel={t('sub_upgrade_pro_cta')}
            onActionClick={props.onExplorePlans}
            className="border-dashed py-8 shadow-none"
          />
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm sm:text-[15px]">
            <thead>
              <tr className="border-b border-[#E2DED6] bg-[#F7F5F0]/85 text-xs font-bold tracking-wider text-[#5B6170] uppercase">
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap first:pl-5 sm:first:pl-6">
                  {t('sub_col_date')}
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  {t('sub_col_plan')}
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  {t('sub_col_method')}
                </th>
                <th scope="col" className="px-4 py-3.5 text-right whitespace-nowrap">
                  {t('sub_col_amount')}
                </th>
                <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                  {t('sub_col_status')}
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-right whitespace-nowrap last:pr-5 sm:last:pr-6"
                >
                  <span className="sr-only">{t('sub_invoice_link')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {props.transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#F7F5F0]/60">
                  <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-[#1C1F26] first:pl-5 sm:first:pl-6">
                    {tx.createdAt}
                  </td>
                  <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-[#1C1F26]">
                    {props.resolvePlanHeading(tx.planId)}
                  </td>
                  <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-[#5B6170]">
                    {props.resolveMethodLabel(tx.method)}
                  </td>
                  <td className="px-4 py-3.5 text-right align-middle font-bold whitespace-nowrap text-[#1C1F26]">
                    {formatCurrencyVnd(tx.amountVnd)}
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                    <PaymentStatusBadge paymentStatus={tx.status} />
                  </td>
                  <td className="px-4 py-3.5 text-right align-middle text-xs font-bold whitespace-nowrap last:pr-5 sm:last:pr-6">
                    {tx.invoiceUrl ? (
                      <div className="flex items-center justify-end">
                        <IconButton
                          icon="file-text"
                          variant="primary"
                          label={t('sub_invoice_link')}
                          href={tx.invoiceUrl}
                          target="_blank"
                        />
                      </div>
                    ) : (
                      <span className="text-[#A9AEB8]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

/**
 * Renders the shared subscription management, renewal, and payment history body
 * used inside both `SubscriptionManageModal` and the `/quan-ly-goi` page.
 *
 * @param props - Optional modal display mode and navigation/close callbacks.
 * @returns Subscription management cards stack.
 */
export const SubscriptionManageContent = (props: {
  isModal?: boolean;
  onCloseModal?: () => void;
  onExplorePlans?: () => void;
}) => {
  const t = useTranslations('Billing');
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const mySubscription = useAppSelector((state) => state.billing.mySubscription);
  const subscription = useAppSelector((state) => state.billing.subscription);
  const transactions = useAppSelector((state) => state.billing.transactions);
  const status = useAppSelector((state) => state.billing.status);
  const errorMessage = useAppSelector((state) => state.billing.errorMessage);
  const [referenceTimeMs, setReferenceTimeMs] = useState<number>(() => Date.now());

  const isLoading = status === 'loading';
  const isModal = Boolean(props.isModal);

  useEffect(() => {
    let isActive = true;
    const loadSubscription = async () => {
      await dispatch(fetchMySubscription());
      if (isActive) {
        setReferenceTimeMs(Date.now());
      }
    };
    void loadSubscription();
    return () => {
      isActive = false;
    };
  }, [dispatch]);

  const effectiveSubscription: UserSubscription = subscription ?? {
    planId: user?.tier === 'PRO' ? 'monthly' : 'free',
    planCode: mySubscription?.planCode,
    planName: mySubscription?.planName,
    status: 'active',
    expiresAt: mySubscription?.expiresAt ?? null,
    paymentMethod: 'vietqr',
  };

  const isExpiredForRenewal = resolveIsExpiredForRenewal({
    mySubscription,
    effectiveSubscription,
    referenceTimeMs,
  });
  const isPaidActive =
    !isExpiredForRenewal &&
    effectiveSubscription.planId !== 'free' &&
    effectiveSubscription.status !== 'expired';
  const renewPlanCode = resolveRenewPlanCode({
    mySubscription,
    effectiveSubscription,
  });
  const formattedExpiresAt = effectiveSubscription.expiresAt
    ? formatDateTimeVi(effectiveSubscription.expiresAt)
    : null;

  const resolvePlanHeading = (planId: BillingPlanId) => {
    if (effectiveSubscription.planName && effectiveSubscription.planId === planId) {
      return effectiveSubscription.planName;
    }
    if (planId === 'monthly') {
      return t('sub_plan_monthly_heading');
    }
    if (planId === 'yearly') {
      return t('sub_plan_yearly_heading');
    }
    return t('sub_plan_free_heading');
  };

  const resolveMethodLabel = (method: PaymentMethod) => {
    if (method === 'ewallet') {
      return t('sub_method_ewallet');
    }
    if (method === 'card') {
      return t('sub_method_card');
    }
    return t('sub_method_vietqr');
  };

  const handleCancelPlan = async () => {
    const result = await dispatch(cancelUserSubscription());
    if (result.meta.requestStatus === 'fulfilled') {
      void dispatch(fetchMySubscription());
    }
  };

  const handleExplorePlans = () => {
    if (props.onExplorePlans) {
      props.onExplorePlans();
      return;
    }
    props.onCloseModal?.();
    router.push('/goi-cao-cap');
  };

  const policySurfaceClass = isModal
    ? 'rounded-2xl border border-[#E2DED6] bg-[#FAF8F4]/70 p-4 sm:p-5'
    : CLIENT_BILLING_CARD_CLASS;

  return (
    <div className="flex flex-col gap-5">
      <Toast
        isOpen={status === 'failed' && Boolean(errorMessage)}
        variant="info"
        title={t('error_banner_title')}
        message={errorMessage ?? ''}
        onClose={() => {
          dispatch(clearBillingError());
        }}
      />

      <CurrentSubscriptionCard
        effectiveSubscription={effectiveSubscription}
        planHeading={resolvePlanHeading(effectiveSubscription.planId)}
        formattedExpiresAt={formattedExpiresAt}
        isExpiredForRenewal={isExpiredForRenewal}
        isPaidActive={isPaidActive}
        renewPlanCode={renewPlanCode}
        isLoading={isLoading}
        isModal={isModal}
        onCancelPlan={() => {
          void handleCancelPlan();
        }}
        onCloseModal={props.onCloseModal}
        onExplorePlans={props.onExplorePlans}
      />

      <PaymentHistoryTableCard
        transactions={transactions}
        isModal={isModal}
        resolvePlanHeading={resolvePlanHeading}
        resolveMethodLabel={resolveMethodLabel}
        onExplorePlans={handleExplorePlans}
      />

      <section className={policySurfaceClass}>
        <div className="flex items-start gap-3">
          <AppIcon name="info" size={19} className="mt-0.5 shrink-0 text-[#5B6170]" />
          <p className="text-sm leading-relaxed font-medium text-[#5B6170]">
            {t.rich('sub_cancel_policy', {
              bold: (chunks) => <b className="font-bold text-[#1C1F26]">{chunks}</b>,
            })}
          </p>
        </div>
      </section>
    </div>
  );
};

/**
 * Renders the Subscription Management & Payment History dialog (`Quản lý gói & gia hạn`).
 *
 * @param props - Visibility state, close handler, and optional explore-plans handler.
 * @returns Accessible `Modal` containing current subscription controls and payment history.
 */
export const SubscriptionManageModal = (props: {
  isOpen: boolean;
  onClose: () => void;
  onExplorePlans?: () => void;
}) => {
  const t = useTranslations('Billing');

  return (
    <Modal isOpen={props.isOpen} onClose={props.onClose} size="xl" title={t('sub_title')}>
      <SubscriptionManageContent
        isModal
        onCloseModal={props.onClose}
        onExplorePlans={props.onExplorePlans}
      />
    </Modal>
  );
};
