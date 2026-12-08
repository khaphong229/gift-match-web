'use client';

/**
 * BillingOrderSummaryCard — Cột phải hiển thị bảng tính tiền chi tiết đơn hàng
 * (Tiền gốc, Mã giảm giá, Thuế VAT, Giá cuối cùng) và nút nhập/đổi mã giảm giá trên `/thanh-toan`.
 */

import { AppIcon, CheckIcon } from '@/components/icons';
import { Badge, Button, Card } from '@/components/ui';
import type {
  AppliedCheckoutVoucherDto,
  SubscriptionPlanFeaturesDto,
  SubscriptionTier,
} from '@/features/billing/types';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/** Itemized pricing breakdown displayed in the right-hand checkout order summary card. */
export type ResolvedCheckoutPricing = {
  planName: string;
  planTier: SubscriptionTier;
  billingCycleDays: number;
  bonusCoins: number;
  features?: SubscriptionPlanFeaturesDto;
  originalAmount: number;
  discountAmount: number;
  vatRate: number;
  taxAmount: number;
  finalAmount: number;
  originalTotalWithVat: number;
  appliedVoucher: AppliedCheckoutVoucherDto | null;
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
 * Resolves the Vietnamese billing cycle label for the pricing summary card.
 *
 * @param billingCycleDays - Number of days in the billing cycle.
 * @returns Human-readable billing cycle text.
 */
const resolveCycleLabel = (billingCycleDays: number): string => {
  if (billingCycleDays >= 365) {
    return 'Chu kỳ 365 ngày / năm';
  }
  if (billingCycleDays === 30) {
    return 'Chu kỳ 30 ngày / tháng';
  }
  return `Chu kỳ ${billingCycleDays} ngày`;
};

/**
 * Builds up to 3 concise perk highlights for the selected plan box.
 *
 * @param features - Optional subscription plan feature entitlements.
 * @returns Concise Vietnamese perk highlight strings.
 */
const buildConcisePerkHighlights = (features?: SubscriptionPlanFeaturesDto): string[] => {
  if (!features) {
    return [];
  }
  const isUnlimited = features.maxRecipients < 0 || features.maxRecipients >= 9999;
  const recipientPerk = isUnlimited
    ? 'Hồ sơ người nhận không giới hạn'
    : `Tối đa ${features.maxRecipients} hồ sơ người nhận quà`;

  return [
    recipientPerk,
    `${features.dailyFreeSpins} lượt Vòng quay may mắn/ngày`,
    'Trải nghiệm không quảng cáo · Gợi ý AI chuyên sâu',
  ];
};

/**
 * Renders the right-hand itemized price breakdown panel (original price, discount, VAT, final price).
 *
 * @param props - Resolved pricing breakdown, renewal flag, editability, and voucher modal trigger.
 * @returns Right column order summary card section.
 */
export const BillingOrderSummaryCard = (props: {
  pricing: ResolvedCheckoutPricing;
  isRenewal: boolean;
  canEditVoucher: boolean;
  onOpenVoucherModal: () => void;
}) => {
  const hasDiscount = props.pricing.discountAmount > 0;
  const cycleLabel = resolveCycleLabel(props.pricing.billingCycleDays);
  const perkHighlights = buildConcisePerkHighlights(props.pricing.features);

  return (
    <Card
      as="section"
      radius="lg"
      padding="lg"
      className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:col-span-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-gm-ink">Tóm tắt đơn hàng</h2>
        {props.isRenewal && <Badge variant="primary">Gia hạn gói</Badge>}
      </div>

      {/* SelectedPlanBox */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gm-outline bg-gm-canvas p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={resolveTierBadgeVariant(props.pricing.planTier)}>
            {props.pricing.planTier}
          </Badge>
          {props.pricing.bonusCoins > 0 && (
            <Badge variant="warning">
              {`+${formatCoinAmount(props.pricing.bonusCoins)} Gift Coin`}
            </Badge>
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-base font-bold text-gm-ink">{props.pricing.planName}</p>
          <p className="mt-0.5 text-xs font-medium text-gm-ink-muted">{cycleLabel}</p>
        </div>

        {perkHighlights.length > 0 && (
          <ul className="flex flex-col gap-1.5 border-t border-gm-outline pt-2.5 text-xs font-medium text-gm-ink-secondary">
            {perkHighlights.map((perk) => (
              <li key={perk} className="flex items-center gap-2">
                <CheckIcon size={14} strokeWidth={2.5} className="shrink-0 text-gm-primary-ink" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Bảng tính tiền: Tiền gốc -> Mã giảm giá -> Thuế -> Giá cuối cùng */}
      <div className="flex flex-col gap-3 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-gm-ink-muted">Tiền gốc</span>
          <span className="font-semibold text-gm-ink tabular-nums">
            {formatCurrencyVnd(props.pricing.originalAmount)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-gm-ink-muted">Mã giảm giá</span>
            {props.pricing.appliedVoucher && (
              <Badge variant="primary">{props.pricing.appliedVoucher.code}</Badge>
            )}
          </div>
          <span
            className={`shrink-0 font-semibold tabular-nums ${
              hasDiscount ? 'text-gm-primary-ink' : 'text-gm-ink'
            }`}
          >
            {hasDiscount
              ? `-${formatCurrencyVnd(props.pricing.discountAmount)}`
              : formatCurrencyVnd(0)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-gm-ink-muted">
            {`Thuế VAT (${Math.round(props.pricing.vatRate * 100)}%)`}
          </span>
          <span className="font-semibold text-gm-ink tabular-nums">
            {formatCurrencyVnd(props.pricing.taxAmount)}
          </span>
        </div>
      </div>

      <div className="h-px bg-gm-outline" />

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-base font-bold text-gm-ink">Giá cuối cùng</span>
        <div className="flex items-baseline gap-2.5">
          {hasDiscount && (
            <span className="text-sm font-medium text-gm-ink-muted tabular-nums line-through">
              {formatCurrencyVnd(props.pricing.originalTotalWithVat)}
            </span>
          )}
          <span className="text-2xl font-extrabold text-gm-primary-ink tabular-nums">
            {formatCurrencyVnd(props.pricing.finalAmount)}
          </span>
        </div>
      </div>

      {props.canEditVoucher && (
        <Button variant="secondary" size="md" fullWidth onClick={props.onOpenVoucherModal}>
          Nhập / đổi mã giảm giá
        </Button>
      )}

      {/* SecurityNote */}
      <div className="flex items-start gap-2.5 rounded-xl bg-gm-canvas px-3.5 py-3 text-xs leading-relaxed text-gm-ink-secondary">
        <AppIcon name="lock" size={16} className="mt-0.5 shrink-0 text-gm-primary-ink" />
        <span>
          Thanh toán bảo mật qua payOS &amp; Napas 247. Hóa đơn điện tử gửi về email đăng ký ngay
          sau khi đối soát.
        </span>
      </div>
    </Card>
  );
};
