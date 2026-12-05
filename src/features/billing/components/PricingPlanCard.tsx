'use client';

/**
 * PricingPlanCard — Thẻ hiển thị từng gói thành viên (FREE / PLUS / PRO) từ SVC-5.
 *
 * Dùng surface `Card` và nút `Button` theo token hệ thống `gm-*`:
 * - Nổi bật gói đề xuất (PLUS) bằng biến thể `Card` elevated và CTA `primary` duy nhất trên khung nhìn
 * - Hiển thị hạn mức hồ sơ người nhận, lượt quay miễn phí mỗi ngày và Gift Coin thưởng
 * - Hỗ trợ cả 2 thao tác: Nâng cấp gói trả phí và Dùng thử miễn phí (Modal)
 */

import { AppIcon, CheckIcon } from '@/components/icons';
import { Badge, Button, Card, CoinBadge } from '@/components/ui';
import type { SubscriptionPlanDto, SubscriptionTier } from '@/features/billing/types';
import {
  DEFAULT_SUBSCRIPTION_VAT_RATE,
  formatCoinAmount,
} from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/**
 * Resolves the Vietnamese billing period suffix based on cycle days and tier.
 *
 * @param billingCycleDays - Number of days in one billing cycle (0, 30, 365, ...).
 * @param tier - Subscription tier of the plan.
 * @returns Period suffix string or `null` for free plans.
 */
const resolvePeriodLabel = (billingCycleDays: number, tier: SubscriptionTier): string | null => {
  if (tier === 'FREE' || billingCycleDays <= 0) {
    return null;
  }
  if (billingCycleDays === 30) {
    return '/tháng';
  }
  if (billingCycleDays === 365) {
    return '/năm';
  }
  return `/${billingCycleDays} ngày`;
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
 * Builds the ordered list of plan perk bullet lines for a pricing card.
 *
 * @param plan - Subscription plan DTO from backend catalog.
 * @returns Ordered feature strings for rendering.
 */
const buildPlanFeatureItems = (plan: SubscriptionPlanDto): string[] => {
  const { features, tier } = plan;
  const isUnlimitedRecipients = features.maxRecipients < 0 || features.maxRecipients >= 9999;
  const maxRecipientsText = isUnlimitedRecipients
    ? 'Hồ sơ người nhận không giới hạn'
    : `Tối đa ${features.maxRecipients} hồ sơ người nhận quà`;

  const bonusCoinsText =
    features.bonusCoins > 0
      ? `Tặng thêm ${formatCoinAmount(features.bonusCoins)} Gift Coin mỗi chu kỳ`
      : 'Nhận Gift Coin qua nhiệm vụ hằng ngày';
  const isAdFree = typeof features.adFree === 'boolean' ? features.adFree : tier !== 'FREE';
  const hasDeepAi =
    typeof features.aiDeepInsights === 'boolean' ? features.aiDeepInsights : tier !== 'FREE';
  const hasPrioritySupport =
    typeof features.prioritySupport === 'boolean' ? features.prioritySupport : tier === 'PRO';

  const items: string[] = [
    maxRecipientsText,
    `${features.dailyFreeSpins} lượt Vòng quay may mắn miễn phí/ngày`,
    bonusCoinsText,
    isAdFree ? 'Trải nghiệm không quảng cáo' : 'Có hiển thị quảng cáo',
  ];

  if (hasDeepAi) {
    items.push('Gợi ý AI chuyên sâu theo lịch sử tặng quà');
  }

  if (hasPrioritySupport) {
    items.push('Ưu tiên hỗ trợ thành viên VIP');
  }

  return items;
};

/**
 * Renders the top-right floating ribbon badge on a pricing card when applicable.
 *
 * @param props - Current-plan flag, highlight flag, and plan tier.
 * @returns Ribbon badge element or `null`.
 */
const PlanRibbonBadge = (props: {
  isCurrentPlan: boolean;
  isHighlighted: boolean;
  tier: SubscriptionTier;
}) => {
  if (props.isCurrentPlan) {
    return (
      <div className="absolute -top-3.5 right-6">
        <Badge variant="neutral" className="px-3 py-1 text-xs font-semibold">
          Đang dùng
        </Badge>
      </div>
    );
  }

  if (props.isHighlighted) {
    return (
      <div className="absolute -top-3.5 right-6">
        <Badge variant="time" className="px-3 py-1 text-xs font-semibold">
          Phổ biến nhất
        </Badge>
      </div>
    );
  }

  if (props.tier === 'PRO') {
    return (
      <div className="absolute -top-3.5 right-6">
        <Badge variant="neutral" className="px-3 py-1 text-xs font-semibold">
          Đặc quyền tối đa
        </Badge>
      </div>
    );
  }

  return null;
};

/**
 * Renders a membership pricing card with quantitative entitlements and upgrade/trial actions.
 *
 * @param props - Plan catalog item, current/highlight states, trial eligibility, and action handlers.
 * @returns Pricing plan card element.
 */
export const PricingPlanCard = (props: {
  plan: SubscriptionPlanDto;
  isCurrentPlan: boolean;
  isHighlighted: boolean;
  canStartTrial: boolean;
  onUpgradePlan: (plan: SubscriptionPlanDto) => void;
  onOpenTrial: (plan: SubscriptionPlanDto) => void;
}) => {
  const isFreePlan = props.plan.tier === 'FREE' || props.plan.price <= 0;
  const isUpgradeDisabled = props.isCurrentPlan || isFreePlan;
  const showTrialButton = props.canStartTrial && !isUpgradeDisabled;
  const periodLabel = resolvePeriodLabel(props.plan.billingCycleDays, props.plan.tier);
  const featureItems = buildPlanFeatureItems(props.plan);

  let primaryCtaLabel = 'Nâng cấp gói này';
  if (props.isCurrentPlan) {
    primaryCtaLabel = 'Đang dùng';
  } else if (isFreePlan) {
    primaryCtaLabel = 'Miễn phí';
  }

  return (
    <Card
      variant={props.isHighlighted ? 'elevated' : 'default'}
      radius="lg"
      padding="lg"
      className="relative flex h-full min-w-0 flex-col justify-between gap-4"
    >
      <PlanRibbonBadge
        isCurrentPlan={props.isCurrentPlan}
        isHighlighted={props.isHighlighted}
        tier={props.plan.tier}
      />

      <div className="flex items-center justify-between gap-2">
        <Badge variant={resolveTierBadgeVariant(props.plan.tier)}>{props.plan.tier}</Badge>
        {props.plan.features.bonusCoins > 0 && (
          <CoinBadge amount={props.plan.features.bonusCoins} size="md" showPlus />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <h2 className="text-2xl font-bold tracking-tight text-gm-ink sm:text-3xl">
          {props.plan.name}
        </h2>
        {props.plan.description && (
          <p className="text-sm leading-relaxed font-medium text-gm-ink-muted">
            {props.plan.description}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-3xl font-semibold tracking-tight text-gm-ink tabular-nums sm:text-4xl">
            {formatCurrencyVnd(props.plan.price)}
          </span>
          {periodLabel && (
            <span className="text-base font-semibold text-gm-ink-muted sm:text-lg">
              {periodLabel}
            </span>
          )}
        </div>
        {!isFreePlan && (
          <span className="text-xs font-medium text-gm-ink-muted">
            {`Chưa gồm ${Math.round((props.plan.vatRate ?? DEFAULT_SUBSCRIPTION_VAT_RATE) * 100)}% thuế VAT`}
          </span>
        )}
      </div>

      <ul className="flex flex-col gap-3 py-2">
        {featureItems.map((featureText) => (
          <li key={featureText} className="flex items-start gap-2.5">
            <CheckIcon
              size={18}
              strokeWidth={2.5}
              className="mt-0.5 shrink-0 text-gm-primary-ink"
            />
            <span className="text-sm leading-6 font-medium text-gm-ink sm:text-base">
              {featureText}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 pt-4">
        <Button
          variant={props.isHighlighted ? 'primary' : 'secondary'}
          size="lg"
          fullWidth
          disabled={isUpgradeDisabled}
          onClick={() => {
            if (!isUpgradeDisabled) {
              props.onUpgradePlan(props.plan);
            }
          }}
        >
          {primaryCtaLabel}
        </Button>

        {showTrialButton && (
          <Button
            variant="accent"
            size="md"
            fullWidth
            leftIcon={<AppIcon name="sparkle" size={16} />}
            onClick={() => {
              props.onOpenTrial(props.plan);
            }}
          >
            Dùng thử miễn phí
          </Button>
        )}
      </div>
    </Card>
  );
};
