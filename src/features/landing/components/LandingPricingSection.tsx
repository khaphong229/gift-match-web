'use client';

/**
 * Section 5 — Bảng giá gói thành viên GiftMatch trên Landing Page (`#bang-gia`).
 * Tái sử dụng trực tiếp `PricingPlanCard` và `BillingTrustStrip` từ phân hệ Billing (`/goi-cao-cap`)
 * để đồng bộ 100% thiết kế, thuế VAT, quyền lợi gói và dữ liệu SVC-5 theo `docs/component-chung.md`.
 */

import { useEffect } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { BillingTrustStrip, PricingPlanCard } from '@/features/billing/components';
import { DEFAULT_SUBSCRIPTION_PLANS } from '@/features/billing/constants/billingPlans';
import { fetchSubscriptionPlans } from '@/features/billing/slices/billingSlice';
import type { SubscriptionPlanDto } from '@/features/billing/types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { ScrollReveal } from './ScrollReveal';

const resolveHighlightedPlanCode = (plans: readonly SubscriptionPlanDto[]): string | undefined => {
  const paidPlans = plans.filter((plan) => plan.tier !== 'FREE' && plan.price > 0);
  const preferred =
    paidPlans.find((plan) => plan.billingCycleDays === 30 || plan.tier === 'PLUS') ?? paidPlans[0];
  return preferred?.code;
};

/**
 * Hiển thị bảng giá 3 gói thành viên đồng bộ hoàn toàn với màn `/goi-cao-cap` và hợp đồng SVC-5.
 *
 * @param props - Class tuỳ chỉnh bổ sung và cờ đồng bộ bảng giá thực tế từ API.
 * @returns Section Gói thành viên gồm 3 `PricingPlanCard` cao bằng nhau và `BillingTrustStrip`.
 */
export const LandingPricingSection = (props: { className?: string; syncLivePlans?: boolean }) => {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const livePlans = useAppSelector((state) => state.billing.plans);

  useEffect(() => {
    if (props.syncLivePlans && livePlans.length === 0) {
      void dispatch(fetchSubscriptionPlans());
    }
  }, [dispatch, livePlans.length, props.syncLivePlans]);

  const displayPlans: readonly SubscriptionPlanDto[] =
    props.syncLivePlans && livePlans.length >= 2
      ? livePlans.slice(0, 3)
      : DEFAULT_SUBSCRIPTION_PLANS;
  const highlightedPlanCode = resolveHighlightedPlanCode(displayPlans);

  return (
    <section
      id="bang-gia"
      className={`scroll-mt-20 px-6 py-14 sm:px-12 lg:px-16 ${props.className ?? ''}`}
    >
      <div className="mx-auto flex max-w-[1220px] flex-col gap-7">
        <ScrollReveal variant="up">
          <header className="mx-auto flex max-w-[640px] flex-col items-center gap-2 text-center">
            <span className="text-xs font-bold tracking-wider text-gm-primary-ink uppercase">
              Gói thành viên
            </span>
            <h2 className="text-2xl leading-tight font-bold text-balance text-gm-ink sm:text-[28px] sm:leading-9">
              Bắt đầu miễn phí, nâng cấp khi bạn cần thêm
            </h2>
            <p className="text-sm/6 text-pretty text-gm-ink-secondary">
              Thanh toán VietQR an toàn · Kích hoạt tự động ngay sau khi chuyển khoản.
            </p>
          </header>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {displayPlans.map((plan, idx) => {
            const isFreePlan = plan.tier === 'FREE' || plan.price <= 0;
            const freeHref = isAuthenticated ? '/trang-chu' : '/dang-ky';
            const paidHref = isAuthenticated ? '/goi-cao-cap' : '/dang-nhap?redirect=/goi-cao-cap';

            return (
              <ScrollReveal key={plan.code} variant="scale" delayMs={idx * 100} className="h-full">
                <PricingPlanCard
                  plan={plan}
                  isCurrentPlan={false}
                  isHighlighted={highlightedPlanCode === plan.code}
                  canStartTrial={false}
                  ctaLabel={isFreePlan ? 'Bắt đầu miễn phí' : 'Nâng cấp gói này'}
                  ctaHref={isFreePlan ? freeHref : paidHref}
                />
              </ScrollReveal>
            );
          })}
        </div>

        <ScrollReveal variant="up" delayMs={250}>
          <BillingTrustStrip />
        </ScrollReveal>
      </div>
    </section>
  );
};
