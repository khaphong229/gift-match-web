'use client';

/**
 * PricingPlanCard — Thẻ hiển thị từng gói thành viên (FREE / PLUS / PRO) từ SVC-5.
 *
 * Tuân thủ thiết kế V1-Premium.html kết hợp dữ liệu thực tế từ `SubscriptionPlanDto`:
 * - Nổi bật gói đề xuất (PLUS) trên nền tím indigo (#4F5BD5) và nút CTA màu mint (#CFE8D8)
 * - Hiển thị hạn mức hồ sơ người nhận, lượt quay miễn phí mỗi ngày và Gift Coin thưởng
 * - Hỗ trợ cả 2 thao tác: Nâng cấp gói trả phí (/thanh-toan?planCode=...) và Dùng thử miễn phí (Modal)
 */

import { useTranslations } from 'next-intl';
import { AppIcon, CheckIcon } from '@/components/icons';
import { Badge, CoinBadge } from '@/components/ui';
import type { SubscriptionPlanDto, SubscriptionTier } from '@/features/billing/types';
import {
  DEFAULT_SUBSCRIPTION_VAT_RATE,
  formatCoinAmount,
} from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/**
 * Định dạng nhãn chu kỳ thanh toán dựa trên số ngày `billingCycleDays` của gói.
 *
 * @param billingCycleDays - Số ngày trong một chu kỳ gói (0, 30, 365,...).
 * @param tier - Phân hạng gói hiện tại.
 * @param labels - Tập chuỗi dịch cho tháng, năm và số ngày tùy chỉnh.
 * @returns Chuỗi hậu tố chu kỳ hoặc `null` đối với gói miễn phí.
 */
const resolvePeriodLabel = (
  billingCycleDays: number,
  tier: SubscriptionTier,
  labels: { month: string; year: string; customDays: string },
): string | null => {
  if (tier === 'FREE' || billingCycleDays <= 0) {
    return null;
  }
  if (billingCycleDays === 30) {
    return labels.month;
  }
  if (billingCycleDays === 365) {
    return labels.year;
  }
  return labels.customDays;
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
 * Xây dựng danh sách dòng quyền lợi hiển thị trên thẻ gói thành viên.
 *
 * @param options - Dữ liệu gói cước và tập nhãn đa ngữ đã định dạng.
 * @returns Mảng chuỗi mô tả tính năng theo thứ tự ưu tiên.
 */
const buildPlanFeatureItems = (options: {
  plan: SubscriptionPlanDto;
  labels: {
    recipientsUnlimited: string;
    recipientsCount: string;
    dailySpins: string;
    bonusCoins: string;
    noBonusCoins: string;
    adFree: string;
    adSupported: string;
    aiDeep: string;
    prioritySupport: string;
  };
}): string[] => {
  const { features, tier } = options.plan;
  const isUnlimitedRecipients = features.maxRecipients < 0 || features.maxRecipients >= 9999;
  const maxRecipientsText = isUnlimitedRecipients
    ? options.labels.recipientsUnlimited
    : options.labels.recipientsCount;

  const bonusCoinsText =
    features.bonusCoins > 0 ? options.labels.bonusCoins : options.labels.noBonusCoins;
  const isAdFree = typeof features.adFree === 'boolean' ? features.adFree : tier !== 'FREE';
  const hasDeepAi =
    typeof features.aiDeepInsights === 'boolean' ? features.aiDeepInsights : tier !== 'FREE';
  const hasPrioritySupport =
    typeof features.prioritySupport === 'boolean' ? features.prioritySupport : tier === 'PRO';

  const items: string[] = [
    maxRecipientsText,
    options.labels.dailySpins,
    bonusCoinsText,
    isAdFree ? options.labels.adFree : options.labels.adSupported,
  ];

  if (hasDeepAi) {
    items.push(options.labels.aiDeep);
  }

  if (hasPrioritySupport) {
    items.push(options.labels.prioritySupport);
  }

  return items;
};

/**
 * Xác định chuỗi class Tailwind cho nút hành động chính trên thẻ gói.
 *
 * @param options - Trạng thái vô hiệu hóa và cờ gói nổi bật.
 * @returns Chuỗi class định kiểu nút bấm.
 */
const resolvePrimaryButtonClass = (options: {
  isDisabled: boolean;
  isHighlighted: boolean;
}): string => {
  if (options.isDisabled) {
    return 'cursor-not-allowed border-2 border-[#E2DED6] bg-[#EFECE6] text-[#5B6170]';
  }
  if (options.isHighlighted) {
    return 'cursor-pointer border border-[#DAD6CE] bg-[#CFE8D8] text-[#1C1F26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] hover:bg-[#BFE0CB] active:scale-[0.98]';
  }
  return 'cursor-pointer border border-[#0E7C6B] bg-[#0E7C6B] text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] hover:bg-[#0A5F52] active:scale-[0.98]';
};

/**
 * Hiển thị nhãn ruy-băng góc trên bên phải của thẻ gói thành viên.
 *
 * @param props - Trạng thái gói hiện tại, gói đề xuất và phân hạng gói.
 * @returns Huy hiệu nổi hoặc `null` nếu không áp dụng.
 */
const PlanRibbonBadge = (props: {
  isCurrentPlan: boolean;
  isHighlighted: boolean;
  tier: SubscriptionTier;
  currentLabel: string;
  popularLabel: string;
  vipLabel: string;
}) => {
  if (props.isCurrentPlan) {
    return (
      <div className="absolute -top-3.5 right-6">
        <Badge variant="success" className="rounded-[10px] px-2.5 py-0.5 text-xs">
          {props.currentLabel}
        </Badge>
      </div>
    );
  }

  if (props.isHighlighted) {
    return (
      <div className="absolute -top-3.5 right-6">
        <Badge variant="score" className="rounded-[10px] px-2.5 py-0.5 text-xs">
          {props.popularLabel}
        </Badge>
      </div>
    );
  }

  if (props.tier === 'PRO') {
    return (
      <div className="absolute -top-3.5 right-6">
        <Badge variant="tag" className="rounded-[10px] px-2.5 py-0.5 text-xs">
          {props.vipLabel}
        </Badge>
      </div>
    );
  }

  return null;
};

/**
 * Hiển thị thẻ gói thành viên cùng danh sách quyền lợi định lượng và các nút thao tác.
 *
 * @param props - Cấu hình gói cước, trạng thái gói hiện tại, điều kiện dùng thử và callback hành động.
 * @returns Phần tử thẻ gói thành viên.
 */
export const PricingPlanCard = (props: {
  plan: SubscriptionPlanDto;
  isCurrentPlan: boolean;
  isHighlighted: boolean;
  canStartTrial: boolean;
  onUpgradePlan: (plan: SubscriptionPlanDto) => void;
  onOpenTrial: (plan: SubscriptionPlanDto) => void;
}) => {
  const t = useTranslations('Billing');
  const isFreePlan = props.plan.tier === 'FREE' || props.plan.price <= 0;
  const isUpgradeDisabled = props.isCurrentPlan || isFreePlan;
  const showTrialButton = props.canStartTrial && !isUpgradeDisabled;

  const periodLabel = resolvePeriodLabel(props.plan.billingCycleDays, props.plan.tier, {
    month: t('period_month'),
    year: t('period_year'),
    customDays: t('period_days', { days: props.plan.billingCycleDays }),
  });

  const featureItems = buildPlanFeatureItems({
    plan: props.plan,
    labels: {
      recipientsUnlimited: t('feat_recipients_unlimited'),
      recipientsCount: t('feat_max_recipients', { count: props.plan.features.maxRecipients }),
      dailySpins: t('feat_daily_spins', { count: props.plan.features.dailyFreeSpins }),
      bonusCoins: t('feat_bonus_coins', {
        coins: formatCoinAmount(props.plan.features.bonusCoins),
      }),
      noBonusCoins: t('feat_no_bonus_coins'),
      adFree: t('feat_ad_free'),
      adSupported: t('feat_ad_supported'),
      aiDeep: t('feat_ai_deep'),
      prioritySupport: t('feat_priority_support'),
    },
  });

  let primaryCtaLabel = t('cta_upgrade_plan');
  if (props.isCurrentPlan) {
    primaryCtaLabel = t('cta_current_plan');
  } else if (isFreePlan) {
    primaryCtaLabel = t('plan_free_name');
  }

  const cardSurfaceClass = props.isHighlighted
    ? 'bg-[#4F5BD5] text-white shadow-[0_12px_32px_rgba(28,31,38,0.12)]'
    : 'bg-white text-[#1C1F26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)]';
  const primaryTextClass = props.isHighlighted ? 'text-white' : 'text-[#1C1F26]';
  const mutedTextClass = props.isHighlighted ? 'text-[#DCE2F5]' : 'text-[#5B6170]';
  const checkIconClass = props.isHighlighted ? 'text-[#CFE8D8]' : 'text-[#2E6B45]';
  const trialButtonClass = props.isHighlighted
    ? 'border-white/35 bg-white/12 text-white hover:bg-white/20'
    : 'border-[#DAD6CE] bg-[#F7F5F0] text-[#0E7C6B] hover:bg-[#E2F1EE]';

  return (
    <div
      className={`relative flex min-w-0 flex-col gap-4 rounded-[32px] border border-[#DAD6CE] p-7 transition-transform sm:p-8 lg:p-9 ${cardSurfaceClass}`}
    >
      <PlanRibbonBadge
        isCurrentPlan={props.isCurrentPlan}
        isHighlighted={props.isHighlighted}
        tier={props.plan.tier}
        currentLabel={t('cta_current_plan')}
        popularLabel={t('badge_popular_plan')}
        vipLabel={t('badge_vip_plan')}
      />

      <div className="flex items-center justify-between gap-2">
        <Badge variant={resolveTierBadgeVariant(props.plan.tier)}>{props.plan.tier}</Badge>
        {props.plan.features.bonusCoins > 0 && (
          <CoinBadge amount={props.plan.features.bonusCoins} size="md" showPlus />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <h2
          className={`text-[28px] leading-[34px] font-bold tracking-tight sm:text-[32px] sm:leading-[38px] ${primaryTextClass}`}
        >
          {props.plan.name}
        </h2>
        {props.plan.description && (
          <p className={`text-sm leading-relaxed font-medium ${mutedTextClass}`}>
            {props.plan.description}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span
            className={`text-[42px] leading-[50px] font-extrabold sm:text-[48px] sm:leading-[56px] ${primaryTextClass}`}
          >
            {formatCurrencyVnd(props.plan.price)}
          </span>
          {periodLabel && (
            <span className={`text-base font-bold sm:text-lg ${mutedTextClass}`}>
              {periodLabel}
            </span>
          )}
        </div>
        {!isFreePlan && (
          <span className={`text-xs font-medium sm:text-[13px] ${mutedTextClass}`}>
            {t('plan_price_excl_vat', {
              percent: Math.round((props.plan.vatRate ?? DEFAULT_SUBSCRIPTION_VAT_RATE) * 100),
            })}
          </span>
        )}
      </div>

      <ul className="flex flex-col gap-3 py-2">
        {featureItems.map((featureText) => (
          <li key={featureText} className="flex items-start gap-2.5">
            <CheckIcon
              size={18}
              strokeWidth={2.5}
              className={`mt-0.5 shrink-0 ${checkIconClass}`}
            />
            <span
              className={`text-[15px] leading-6 font-semibold sm:text-base ${primaryTextClass}`}
            >
              {featureText}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 pt-4">
        <button
          type="button"
          disabled={isUpgradeDisabled}
          onClick={() => {
            if (!isUpgradeDisabled) {
              props.onUpgradePlan(props.plan);
            }
          }}
          className={`flex h-13 w-full items-center justify-center rounded-full px-6 text-base font-bold transition-all ${resolvePrimaryButtonClass(
            {
              isDisabled: isUpgradeDisabled,
              isHighlighted: props.isHighlighted,
            },
          )}`}
        >
          {primaryCtaLabel}
        </button>

        {showTrialButton && (
          <button
            type="button"
            onClick={() => {
              props.onOpenTrial(props.plan);
            }}
            className={`inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-5 text-sm font-bold transition-colors ${trialButtonClass}`}
          >
            <AppIcon name="sparkle" size={16} />
            <span>{t('cta_start_trial')}</span>
          </button>
        )}
      </div>
    </div>
  );
};
