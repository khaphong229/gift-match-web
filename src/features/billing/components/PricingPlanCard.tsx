'use client';

/**
 * PricingPlanCard — Thẻ hiển thị từng gói thành viên (FREE / PLUS / PRO).
 *
 * Dùng surface `Card` và nút `Button` theo token hệ thống `gm-*`:
 * - Hiển thị tier & trạng thái inline ở đầu thẻ, nhấn mạnh gói đề xuất (PLUS) bằng `Card` elevated và CTA `primary`
 * - Hiển thị giá theo chu kỳ kèm xu thưởng định kỳ, mô tả ngắn, danh sách quyền lợi và nút nâng cấp/dùng thử
 */

import { AppIcon, CheckIcon } from '@/components/icons';
import { Badge, Button, Card } from '@/components/ui';
import type { SubscriptionPlanDto, SubscriptionTier } from '@/features/billing/types';
import {
  DEFAULT_SUBSCRIPTION_VAT_RATE,
  formatCoinAmount,
} from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

type PlanFeatureRow = {
  text: string;
  isNegative?: boolean;
};

/**
 * Resolves the Vietnamese billing period suffix based on cycle days and tier.
 *
 * @param billingCycleDays - Number of days in one billing cycle (0, 30, 365, ...).
 * @param tier - Subscription tier of the plan.
 * @returns Period suffix string including `/ mãi mãi` for free plans.
 */
const resolvePeriodLabel = (billingCycleDays: number, tier: SubscriptionTier): string => {
  if (tier === 'FREE' || billingCycleDays <= 0) {
    return '/ mãi mãi';
  }
  if (billingCycleDays === 30) {
    return '/ tháng';
  }
  if (billingCycleDays === 365) {
    return '/ năm';
  }
  return `/ ${billingCycleDays} ngày`;
};

/**
 * Maps a subscription tier to its standardized `Badge` variant.
 *
 * @param tier - Subscription tier (`FREE` / `PLUS` / `PRO`).
 * @returns `Badge` variant name (`primary` for PLUS, `warning` for PRO, `neutral` for FREE).
 */
const resolveTierBadgeVariant = (tier: SubscriptionTier): 'primary' | 'warning' | 'neutral' => {
  if (tier === 'PLUS') {
    return 'primary';
  }
  if (tier === 'PRO') {
    return 'warning';
  }
  return 'neutral';
};

/**
 * Builds the ordered list of plan perk bullet rows for a pricing card.
 *
 * @param plan - Subscription plan DTO from backend catalog.
 * @returns Ordered feature rows distinguishing positive perks from negative limitations.
 */
const buildPlanFeatureItems = (plan: SubscriptionPlanDto): PlanFeatureRow[] => {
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

  const items: PlanFeatureRow[] = [
    { text: maxRecipientsText },
    { text: `${features.dailyFreeSpins} lượt Vòng quay may mắn miễn phí/ngày` },
    { text: bonusCoinsText },
    isAdFree
      ? { text: 'Trải nghiệm không quảng cáo' }
      : { text: 'Có hiển thị quảng cáo', isNegative: true },
  ];

  if (hasDeepAi) {
    items.push({ text: 'Gợi ý AI chuyên sâu theo lịch sử tặng quà' });
  }

  if (hasPrioritySupport) {
    items.push({ text: 'Ưu tiên hỗ trợ thành viên VIP' });
  }

  return items;
};

/**
 * Renders the inline status or popularity pill aligned to the right side of the top badge row.
 *
 * @param props - Current-plan flag, highlight flag, and plan tier.
 * @returns Inline `Badge` element or `null`.
 */
const PlanStatusPill = (props: {
  isCurrentPlan: boolean;
  isHighlighted: boolean;
  tier: SubscriptionTier;
}) => {
  if (props.isCurrentPlan) {
    return <Badge variant="success">Đang dùng</Badge>;
  }

  if (props.isHighlighted) {
    return <Badge variant="time">Phổ biến nhất</Badge>;
  }

  if (props.tier === 'PRO') {
    return <Badge variant="warning">Đặc quyền tối đa</Badge>;
  }

  return null;
};

/**
 * Resolves the primary CTA label based on active ownership and free-tier status.
 *
 * @param isCurrentPlan - Whether the user already holds this plan.
 * @param isFreePlan - Whether this plan is the free default tier.
 * @returns Localized CTA text.
 */
const resolvePrimaryCtaLabel = (isCurrentPlan: boolean, isFreePlan: boolean): string => {
  if (isCurrentPlan) {
    return 'Đang dùng';
  }
  if (isFreePlan) {
    return 'Miễn phí';
  }
  return 'Nâng cấp gói này';
};

/**
 * Renders a membership pricing card with inline status pills, quantitative perks, and upgrade/trial actions.
 *
 * @param props - Plan catalog item, current/highlight states, trial eligibility, and action handlers.
 * @returns Pricing plan card element.
 */
export const PricingPlanCard = (props: {
  plan: SubscriptionPlanDto;
  isCurrentPlan: boolean;
  isHighlighted: boolean;
  canStartTrial: boolean;
  onUpgradePlan?: (plan: SubscriptionPlanDto) => void;
  onOpenTrial?: (plan: SubscriptionPlanDto) => void;
  ctaHref?: string;
  ctaLabel?: string;
}) => {
  const isFreePlan = props.plan.tier === 'FREE' || props.plan.price <= 0;
  const isLinkCta = Boolean(props.ctaHref);
  const isUpgradeDisabled = isLinkCta ? false : props.isCurrentPlan || isFreePlan;
  const showTrialButton = props.canStartTrial && !isUpgradeDisabled && Boolean(props.onOpenTrial);
  const periodLabel = resolvePeriodLabel(props.plan.billingCycleDays, props.plan.tier);
  const featureItems = buildPlanFeatureItems(props.plan);
  const primaryCtaLabel = props.ctaLabel ?? resolvePrimaryCtaLabel(props.isCurrentPlan, isFreePlan);
  const cardClasses = props.isHighlighted
    ? 'flex h-full min-w-0 flex-col gap-4 border-gm-primary/40'
    : 'flex h-full min-w-0 flex-col gap-4';

  return (
    <Card
      variant={props.isHighlighted ? 'elevated' : 'default'}
      radius="lg"
      padding="lg"
      className={cardClasses}
    >
      {/* BadgeRow */}
      <div className="flex items-center justify-between gap-2">
        <Badge variant={resolveTierBadgeVariant(props.plan.tier)}>{props.plan.tier}</Badge>
        <PlanStatusPill
          isCurrentPlan={props.isCurrentPlan}
          isHighlighted={props.isHighlighted}
          tier={props.plan.tier}
        />
      </div>

      {/* Plan Name */}
      <h2 className="text-lg font-bold tracking-tight text-gm-ink">{props.plan.name}</h2>

      {/* PriceRow */}
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
          <span
            className={`text-[28px] leading-9 font-extrabold tracking-tight tabular-nums ${
              props.isHighlighted ? 'text-gm-primary-ink' : 'text-gm-ink'
            }`}
          >
            {formatCurrencyVnd(props.plan.price)}
          </span>
          <span className="text-sm font-semibold text-gm-ink-muted">{periodLabel}</span>
          {props.plan.features.bonusCoins > 0 && (
            <Badge variant="warning" className="ml-auto">
              {`+${formatCoinAmount(props.plan.features.bonusCoins)} xu/kỳ`}
            </Badge>
          )}
        </div>
        {!isFreePlan && (
          <span className="text-xs font-medium text-gm-ink-muted">
            {`Chưa gồm ${Math.round((props.plan.vatRate ?? DEFAULT_SUBSCRIPTION_VAT_RATE) * 100)}% thuế VAT`}
          </span>
        )}
      </div>

      {/* Description */}
      {props.plan.description && (
        <p className="text-[13px] leading-relaxed font-medium text-gm-ink-secondary">
          {props.plan.description}
        </p>
      )}

      {/* Divider */}
      <div className="h-px bg-gm-outline" />

      {/* Features list */}
      <ul className="flex flex-col gap-2.5">
        {featureItems.map((item) => (
          <li key={item.text} className="flex items-start gap-2.5">
            {item.isNegative ? (
              <AppIcon name="minus" size={16} className="mt-0.5 shrink-0 text-gm-ink-muted" />
            ) : (
              <CheckIcon
                size={16}
                strokeWidth={2.5}
                className="mt-0.5 shrink-0 text-gm-primary-ink"
              />
            )}
            <span
              className={`text-[13px] leading-5 font-medium ${
                item.isNegative ? 'text-gm-ink-muted' : 'text-gm-ink'
              }`}
            >
              {item.text}
            </span>
          </li>
        ))}
      </ul>

      {/* Bottom CTAs */}
      <div className="mt-auto flex flex-col gap-2.5 pt-3">
        <Button
          variant={props.isHighlighted ? 'primary' : 'secondary'}
          size="md"
          fullWidth
          disabled={isUpgradeDisabled}
          href={isLinkCta ? props.ctaHref : undefined}
          onClick={
            isLinkCta
              ? undefined
              : () => {
                  if (!isUpgradeDisabled) {
                    props.onUpgradePlan?.(props.plan);
                  }
                }
          }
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
              props.onOpenTrial?.(props.plan);
            }}
          >
            Dùng thử miễn phí
          </Button>
        )}
      </div>
    </Card>
  );
};
