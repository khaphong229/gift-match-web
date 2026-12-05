'use client';

/**
 * BillingOrderSummaryCard — Cột phải hiển thị bảng tính tiền chi tiết đơn hàng
 * (Tiền gốc, Mã giảm giá, Thuế VAT, Giá cuối cùng) và nút nhập/đổi mã giảm giá trên `/thanh-toan`.
 */

import { AppIcon } from '@/components/icons';
import { Badge, Button, Card } from '@/components/ui';
import { CLIENT_BILLING_EYEBROW_CLASS } from '@/features/billing/constants/clientLayout';
import type { AppliedCheckoutVoucherDto, SubscriptionTier } from '@/features/billing/types';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/** Itemized pricing breakdown displayed in the right-hand checkout order summary card. */
export type ResolvedCheckoutPricing = {
  planName: string;
  planTier: SubscriptionTier;
  billingCycleDays: number;
  originalAmount: number;
  discountAmount: number;
  vatRate: number;
  taxAmount: number;
  finalAmount: number;
  originalTotalWithVat: number;
  appliedVoucher: AppliedCheckoutVoucherDto | null;
};

/**
 * Resolves the Vietnamese billing cycle label for the pricing summary card.
 *
 * @param billingCycleDays - Number of days in the billing cycle.
 * @returns Human-readable billing cycle text.
 */
const resolveCycleLabel = (billingCycleDays: number): string => {
  if (billingCycleDays >= 365) {
    return '365 ngày / năm';
  }
  if (billingCycleDays === 30) {
    return '30 ngày / tháng';
  }
  return `${billingCycleDays} ngày`;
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

  return (
    <Card
      as="section"
      radius="lg"
      padding="lg"
      className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:col-span-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className={CLIENT_BILLING_EYEBROW_CLASS}>Đơn hàng</span>
        <div className="flex items-center gap-1.5">
          {props.isRenewal && <Badge variant="primary">Gia hạn gói</Badge>}
          <Badge variant={props.pricing.planTier === 'PLUS' ? 'primary' : 'neutral'}>
            {props.pricing.planTier}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
          <AppIcon name="crown" size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-gm-ink sm:text-xl">
            {props.pricing.planName}
          </p>
          <p className="mt-0.5 text-sm font-medium text-gm-ink-muted">{cycleLabel}</p>
        </div>
      </div>

      <div className="h-px bg-gm-outline" />

      {/* Bảng tính tiền: Tiền gốc -> Mã giảm giá -> Thuế -> Giá cuối cùng */}
      <div className="flex flex-col gap-3.5 text-sm sm:text-base">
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
        <span className="text-lg font-semibold text-gm-ink">Giá cuối cùng</span>
        <div className="flex items-baseline gap-2.5">
          {hasDiscount && (
            <span className="text-base font-medium text-gm-ink-muted tabular-nums line-through">
              {formatCurrencyVnd(props.pricing.originalTotalWithVat)}
            </span>
          )}
          <span className="text-2xl font-semibold text-gm-primary-ink tabular-nums sm:text-3xl">
            {formatCurrencyVnd(props.pricing.finalAmount)}
          </span>
        </div>
      </div>

      {props.canEditVoucher && (
        <Button variant="secondary" size="md" fullWidth onClick={props.onOpenVoucherModal}>
          Nhập / đổi mã giảm giá
        </Button>
      )}
    </Card>
  );
};
