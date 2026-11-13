'use client';

/**
 * SubscriptionManageView — Màn hình quản lý gói thành viên, tự động gia hạn & lịch sử giao dịch (M09).
 *
 * Theo chuẩn thiết kế V1-Subscription.html:
 * - Hiển thị gói hiện tại (Free / Premium Tháng / Premium Năm)
 * - Công tắc bật/tắt tự động gia hạn (toggleSubscriptionAutoRenew) và hủy gói (cancelUserSubscription)
 * - Bảng lịch sử giao dịch đối soát kèm trạng thái và liên kết hóa đơn
 */

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppIcon, ArrowLeftIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, EmptyState, InlineAlert } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  cancelUserSubscription,
  clearBillingError,
  fetchBillingOverview,
  toggleSubscriptionAutoRenew,
} from '@/features/billing/slices/billingSlice';
import type {
  BillingPlanId,
  BillingTransaction,
  PaymentMethod,
  PaymentStatus,
  UserSubscription,
} from '@/features/billing/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/**
 * Hiển thị trang quản lý gói thành viên hiện tại, gia hạn tự động và lịch sử thanh toán.
 *
 * @returns Phần tử giao diện Quản lý gói & gia hạn.
 */
export const SubscriptionManageView = () => {
  const t = useTranslations('Billing');
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const subscription = useAppSelector((state) => state.billing.subscription);
  const transactions = useAppSelector((state) => state.billing.transactions);
  const status = useAppSelector((state) => state.billing.status);
  const errorMessage = useAppSelector((state) => state.billing.errorMessage);

  const isLoading = status === 'loading';

  useEffect(() => {
    void dispatch(fetchBillingOverview());
  }, [dispatch]);

  const effectiveSubscription: UserSubscription = subscription ?? {
    planId: user?.tier === 'PRO' ? 'monthly' : 'free',
    status: 'active',
    expiresAt: null,
    autoRenew: false,
    paymentMethod: 'vietqr',
  };

  const isPaidActive =
    effectiveSubscription.planId !== 'free' && effectiveSubscription.status !== 'expired';

  const getPlanHeading = (planId: BillingPlanId) => {
    if (planId === 'monthly') {
      return t('sub_plan_monthly_heading');
    }
    if (planId === 'yearly') {
      return t('sub_plan_yearly_heading');
    }
    return t('sub_plan_free_heading');
  };

  const getMethodLabel = (method: PaymentMethod) => {
    if (method === 'ewallet') {
      return t('sub_method_ewallet');
    }
    if (method === 'card') {
      return t('sub_method_card');
    }
    return t('sub_method_vietqr');
  };

  const renderStatusBadge = (paymentStatus: PaymentStatus) => {
    if (paymentStatus === 'completed') {
      return <Badge variant="primary">{t('sub_status_completed')}</Badge>;
    }
    if (paymentStatus === 'pending') {
      return <Badge variant="warning">{t('sub_status_pending')}</Badge>;
    }
    if (paymentStatus === 'reconciling') {
      return <Badge variant="warning">{t('sub_status_reconciling')}</Badge>;
    }
    if (paymentStatus === 'invalid_content') {
      return <Badge variant="error">{t('sub_status_invalid_content')}</Badge>;
    }
    if (paymentStatus === 'rejected') {
      return <Badge variant="error">{t('sub_status_rejected')}</Badge>;
    }
    return <Badge variant="neutral">{t('sub_status_expired')}</Badge>;
  };

  const handleToggleAutoRenew = () => {
    void dispatch(toggleSubscriptionAutoRenew(!effectiveSubscription.autoRenew));
  };

  const handleCancelPlan = () => {
    void dispatch(cancelUserSubscription());
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-8">
      <Link
        href="/dashboard/user-profile"
        className="inline-flex h-9.5 items-center gap-1.5 self-start rounded-full border border-[#E2DED6] bg-white pr-3.5 pl-2.5 text-sm font-semibold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
      >
        <ArrowLeftIcon size={17} />
        <span>{t('sub_back_account')}</span>
      </Link>

      <div>
        <span className="text-xs font-bold tracking-[0.12em] text-[#0E7C6B] uppercase">
          {t('sub_eyebrow')}
        </span>
        <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-[34px] sm:leading-10">
          {t('sub_title')}
        </h1>
      </div>

      {status === 'failed' && errorMessage && (
        <InlineAlert
          variant="info"
          title={t('error_banner_title')}
          message={errorMessage}
          onClose={() => {
            dispatch(clearBillingError());
          }}
        />
      )}

      {/* Thẻ gói hiện tại */}
      <section className="flex flex-col gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <FeatureIcon name="gift-card" size={56} className="shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold tracking-[0.12em] text-[#0E7C6B] uppercase">
                  {t('sub_current_eyebrow')}
                </span>
                {effectiveSubscription.status === 'canceled' && (
                  <Badge variant="warning">{t('sub_status_canceled_badge')}</Badge>
                )}
              </div>
              <h2 className="mt-0.5 text-xl font-bold tracking-tight text-[#1C1F26] sm:text-2xl">
                {getPlanHeading(effectiveSubscription.planId)}
              </h2>
              <p className="mt-1 text-sm font-medium text-[#5B6170]">
                {effectiveSubscription.expiresAt
                  ? t.rich('sub_expires_desc', {
                      date: () => (
                        <b className="font-bold text-[#1C1F26]">
                          {effectiveSubscription.expiresAt}
                        </b>
                      ),
                    })
                  : t('sub_free_desc')}
              </p>
            </div>
          </div>

          {effectiveSubscription.planId === 'monthly' ? (
            <Link
              href="/thanh-toan?plan=yearly"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#F2B544] px-4 text-sm font-bold text-[#1C1F26] transition-colors hover:bg-[#E0A334]"
            >
              {t('sub_upgrade_yearly_cta')}
            </Link>
          ) : (
            <Link
              href="/goi-cao-cap"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#0E7C6B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#0A5F52]"
            >
              {t('sub_upgrade_pro_cta')}
            </Link>
          )}
        </div>

        {isPaidActive && (
          <>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F7F5F0] p-4">
              <div className="flex-1">
                <p className="text-sm font-bold text-[#1C1F26]">{t('autorenew_title')}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed font-medium text-[#5B6170]">
                  {t('sub_autorenew_desc')}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                disabled={isLoading}
                aria-checked={effectiveSubscription.autoRenew}
                aria-label={t('autorenew_title')}
                onClick={handleToggleAutoRenew}
                className={`relative inline-flex h-6.5 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-60 ${
                  effectiveSubscription.autoRenew ? 'bg-[#0E7C6B]' : 'bg-[#C9C5BD]'
                }`}
              >
                <span
                  className={`mt-[3px] inline-block h-5 w-5 rounded-full bg-white transition-transform ${
                    effectiveSubscription.autoRenew ? 'translate-x-[21px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  router.push(
                    `/thanh-toan?plan=${effectiveSubscription.planId === 'yearly' ? 'yearly' : 'monthly'}`,
                  );
                }}
              >
                {t('sub_change_method_btn')}
              </Button>
              {effectiveSubscription.status === 'active' && (
                <Button variant="ghost" size="sm" isLoading={isLoading} onClick={handleCancelPlan}>
                  {t('sub_cancel_btn')}
                </Button>
              )}
            </div>
          </>
        )}
      </section>

      {/* Lịch sử thanh toán */}
      <section className="flex flex-col gap-4 rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)]">
        <h2 className="text-xl font-bold tracking-tight text-[#1C1F26]">
          {t('sub_history_title')}
        </h2>

        {transactions.length === 0 ? (
          <EmptyState
            title={t('sub_history_empty_title')}
            description={t('sub_history_empty_desc')}
            mascotVariant="coin"
            mascotSize={120}
            actionLabel={t('sub_upgrade_pro_cta')}
            onActionClick={() => {
              router.push('/goi-cao-cap');
            }}
            className="border-dashed py-8 shadow-none"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#F7F5F0] text-xs font-bold text-[#5B6170]">
                  <th scope="col" className="rounded-l-xl px-3.5 py-2.5">
                    {t('sub_col_date')}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5">
                    {t('sub_col_plan')}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5">
                    {t('sub_col_method')}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5">
                    {t('sub_col_amount')}
                  </th>
                  <th scope="col" className="px-3.5 py-2.5">
                    {t('sub_col_status')}
                  </th>
                  <th scope="col" className="rounded-r-xl px-3.5 py-2.5">
                    <span className="sr-only">{t('sub_invoice_link')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {transactions.map((tx: BillingTransaction) => (
                  <tr key={tx.id}>
                    <td className="px-3.5 py-3 font-medium whitespace-nowrap text-[#1C1F26]">
                      {tx.createdAt}
                    </td>
                    <td className="px-3.5 py-3 font-medium whitespace-nowrap text-[#1C1F26]">
                      {getPlanHeading(tx.planId)}
                    </td>
                    <td className="px-3.5 py-3 font-medium whitespace-nowrap text-[#5B6170]">
                      {getMethodLabel(tx.method)}
                    </td>
                    <td className="px-3.5 py-3 font-bold whitespace-nowrap text-[#1C1F26]">
                      {formatCurrencyVnd(tx.amountVnd)}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      {renderStatusBadge(tx.status)}
                    </td>
                    <td className="px-3.5 py-3 text-right text-xs font-bold whitespace-nowrap">
                      {tx.invoiceUrl ? (
                        <a
                          href={tx.invoiceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#0E7C6B] hover:underline"
                        >
                          {t('sub_invoice_link')}
                        </a>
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

      {/* Ghi chú chính sách hủy gói */}
      <section className="rounded-[24px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_24px_rgba(28,31,38,0.05)]">
        <div className="flex items-start gap-3.5">
          <AppIcon name="info" size={20} className="mt-0.5 shrink-0 text-[#5B6170]" />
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
