'use client';

/**
 * PricingPlanCard — Thẻ hiển thị thông tin từng gói thành viên (Free / Monthly / Yearly).
 *
 * Tuân thủ thiết kế V1-Premium.html:
 * - Gói Monthly nổi bật với nền tím indigo (#4F5BD5) và nút CTA màu mint (#CFE8D8)
 * - Gói Yearly có huy hiệu tiết kiệm 33% ở góc phải trên
 * - Gói hiện tại đang kích hoạt sẽ khóa nút thao tác
 */

import { useTranslations } from 'next-intl';
import { CheckIcon } from '@/components/icons';
import { Badge } from '@/components/ui';
import type { BillingPlan, BillingPlanId, PaidBillingPlanId } from '@/features/billing/types';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/**
 * Hiển thị thẻ gói cước cùng danh sách quyền lợi và nút hành động tương ứng.
 *
 * @param props - Thuộc tính gói cước, cờ gói hiện tại và hàm xử lý chọn nâng cấp.
 * @returns Phần tử thẻ gói thành viên.
 */
export const PricingPlanCard = (props: {
  plan: BillingPlan;
  isCurrentPlan: boolean;
  onSelectPlan: (planId: PaidBillingPlanId) => void;
}) => {
  const t = useTranslations('Billing');
  const isHighlighted = Boolean(props.plan.isHighlighted);

  const getPlanName = (planId: BillingPlanId) => {
    if (planId === 'free') {
      return t('plan_free_name');
    }
    if (planId === 'monthly') {
      return t('plan_monthly_name');
    }
    return t('plan_yearly_name');
  };

  const getPeriodLabel = (planId: BillingPlanId) => {
    if (planId === 'monthly') {
      return t('period_month');
    }
    if (planId === 'yearly') {
      return t('period_year');
    }
    return null;
  };

  const features =
    props.plan.id === 'free'
      ? [t('free_feat_1'), t('free_feat_2'), t('free_feat_3'), t('free_feat_4')]
      : [
          t('pro_feat_1'),
          t('pro_feat_2'),
          t('pro_feat_3'),
          t('pro_feat_4'),
          t('pro_feat_5'),
          t('pro_feat_6'),
        ];

  const periodLabel = getPeriodLabel(props.plan.id);

  const handleActionClick = () => {
    if (props.plan.id === 'free' || props.isCurrentPlan) {
      return;
    }
    props.onSelectPlan(props.plan.id);
  };

  const getCtaLabel = () => {
    if (props.isCurrentPlan) {
      return t('cta_current_plan');
    }
    if (props.plan.id === 'free') {
      return t('plan_free_name');
    }
    if (props.plan.hasTrial) {
      return t('cta_trial_7_days');
    }
    return t('cta_upgrade_plan');
  };

  const isDisabled = props.isCurrentPlan || props.plan.id === 'free';

  const getButtonStyleClass = () => {
    if (isDisabled) {
      return 'cursor-not-allowed border-2 border-[#E2DED6] bg-[#EFECE6] text-[#5B6170]';
    }
    if (isHighlighted) {
      return 'cursor-pointer border border-[#DAD6CE] bg-[#CFE8D8] text-[#1C1F26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] hover:bg-[#BFE0CB] active:scale-[0.98]';
    }
    return 'cursor-pointer border border-[#0E7C6B] bg-[#0E7C6B] text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] hover:bg-[#0A5F52] active:scale-[0.98]';
  };

  return (
    <div
      className={`relative flex flex-col gap-3.5 rounded-[32px] border border-[#DAD6CE] p-7 transition-transform ${
        isHighlighted
          ? 'bg-[#4F5BD5] text-white shadow-[0_12px_32px_rgba(28,31,38,0.12)]'
          : 'bg-white text-[#1C1F26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)]'
      }`}
    >
      {typeof props.plan.savingsPercent === 'number' && props.plan.savingsPercent > 0 && (
        <div className="absolute -top-3.5 right-6">
          <Badge variant="score" className="rounded-[10px] px-2.5 py-0.5 text-xs">
            {t('savings_badge', { percent: props.plan.savingsPercent })}
          </Badge>
        </div>
      )}

      <h2
        className={`text-[28px] leading-[30px] font-bold tracking-tight ${
          isHighlighted ? 'text-white' : 'text-[#1C1F26]'
        }`}
      >
        {getPlanName(props.plan.id)}
      </h2>

      <div className="flex items-baseline gap-1.5">
        <span
          className={`text-[40px] leading-[56px] font-bold ${
            isHighlighted ? 'text-white' : 'text-[#1C1F26]'
          }`}
        >
          {formatCurrencyVnd(props.plan.priceVnd)}
        </span>
        {periodLabel && (
          <span
            className={`text-[15px] font-bold ${
              isHighlighted ? 'text-[#DCE2F5]' : 'text-[#5B6170]'
            }`}
          >
            {periodLabel}
          </span>
        )}
      </div>

      <ul className="flex flex-col gap-3 py-1">
        {features.map((featureText) => (
          <li key={featureText} className="flex items-start gap-2">
            <CheckIcon
              size={16}
              strokeWidth={2.4}
              className={`mt-0.5 shrink-0 ${isHighlighted ? 'text-[#CFE8D8]' : 'text-[#2E6B45]'}`}
            />
            <span
              className={`text-sm leading-5 font-semibold ${
                isHighlighted ? 'text-white' : 'text-[#1C1F26]'
              }`}
            >
              {featureText}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-3">
        <button
          type="button"
          disabled={isDisabled}
          onClick={handleActionClick}
          className={`flex h-[46px] w-full items-center justify-center rounded-full px-6 text-[15px] font-bold transition-all ${getButtonStyleClass()}`}
        >
          {getCtaLabel()}
        </button>
      </div>
    </div>
  );
};
