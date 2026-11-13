'use client';

/**
 * BillingPlansView — Màn hình danh sách gói thành viên GiftMatch Premium (M09).
 *
 * Kết nối Redux store (billing + auth) để đồng bộ danh sách gói, xác định gói hiện tại
 * và điều hướng người dùng sang luồng thanh toán (/thanh-toan) hoặc quản lý gói (/quan-ly-goi).
 */

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppIcon, GigiMascot } from '@/components/icons';
import { InlineAlert } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  clearBillingError,
  fetchBillingOverview,
  selectBillingPlan,
} from '@/features/billing/slices/billingSlice';
import type { BillingPlanId, PaidBillingPlanId } from '@/features/billing/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { PricingPlanCard } from './PricingPlanCard';

/**
 * Hiển thị trang so sánh 3 gói thành viên (Miễn phí, Premium tháng, Premium năm).
 *
 * @returns Giao diện chọn gói thành viên GiftMatch Premium.
 */
export const BillingPlansView = () => {
  const t = useTranslations('Billing');
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const plans = useAppSelector((state) => state.billing.plans);
  const subscription = useAppSelector((state) => state.billing.subscription);
  const status = useAppSelector((state) => state.billing.status);
  const errorMessage = useAppSelector((state) => state.billing.errorMessage);

  useEffect(() => {
    void dispatch(fetchBillingOverview());
  }, [dispatch]);

  const resolveCurrentPlanId = (): BillingPlanId => {
    if (subscription && subscription.status !== 'expired') {
      return subscription.planId;
    }
    if (user?.tier === 'PRO') {
      return 'monthly';
    }
    return 'free';
  };

  const currentPlanId = resolveCurrentPlanId();

  const handleSelectPlan = (planId: PaidBillingPlanId) => {
    dispatch(selectBillingPlan(planId));
    router.push(`/thanh-toan?plan=${planId}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4 py-8 sm:px-8 lg:py-10">
      {/* Header + Mascot */}
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold tracking-[0.1em] text-[#0B6B5D] uppercase">
            {t('plans_eyebrow')}
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#1C1F26] sm:text-5xl">
            {t('plans_title')}
          </h1>
          <p className="text-base font-semibold text-[#5B6170]">{t('plans_subtitle')}</p>
          <div className="pt-1">
            <Link
              href="/quan-ly-goi"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-white px-4 py-1.5 text-xs font-bold text-[#0E7C6B] shadow-2xs transition-colors hover:bg-[#E2F1EE]"
            >
              <AppIcon name="wallet" size={15} />
              <span>{t('manage_subscription_link')}</span>
            </Link>
          </div>
        </div>

        <div className="hidden shrink-0 sm:block">
          <GigiMascot variant="coin" size={132} />
        </div>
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

      {/* 3-Column Pricing Grid */}
      <div className="grid grid-cols-1 gap-6 pt-2 lg:grid-cols-3">
        {plans.map((plan) => (
          <PricingPlanCard
            key={plan.id}
            plan={plan}
            isCurrentPlan={currentPlanId === plan.id}
            onSelectPlan={handleSelectPlan}
          />
        ))}
      </div>

      {/* Footer Note */}
      <p className="pt-2 text-center text-[13px] font-semibold text-[#5B6170]">
        {t.rich('plans_footer_note', {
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
    </div>
  );
};
