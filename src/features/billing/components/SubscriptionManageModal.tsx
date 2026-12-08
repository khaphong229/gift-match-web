'use client';

/**
 * SubscriptionManageModal & SubscriptionManageContent — Hộp thoại và nội dung dùng chung
 * cho Quản lý gói thành viên, hạn mức quyền lợi, gia hạn qua QR payOS và lịch sử thanh toán.
 *
 * Dùng trực tiếp trong `Modal` trên `/goi-cao-cap`, `/tai-khoan`, `/thanh-toan`,
 * đồng thời tái sử dụng cho trang `/quan-ly-goi` mà không nhân bản logic.
 */

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { AppIcon } from '@/components/icons';
import { Badge, Button, Card, EmptyState, IconButton, InlineAlert, Modal } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  cancelUserSubscription,
  clearBillingError,
  fetchMySubscription,
  fetchSubscriptionPlans,
} from '@/features/billing/slices/billingSlice';
import type {
  BillingPlanId,
  BillingTransaction,
  PaymentMethod,
  PaymentStatus,
  SubscriptionMeResponseDto,
  SubscriptionPlanDto,
  SubscriptionStatusView,
  SubscriptionTier,
  UserSubscription,
} from '@/features/billing/types';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

type PartialRecipientStoreState = {
  recipient?: {
    items?: unknown[];
  };
};

/**
 * Safely selects the current recipient count even when mounted with a partial Redux store in tests.
 *
 * @param state - Root or partial Redux state.
 * @returns Number of saved recipient profiles, defaulting to `0`.
 */
const selectRecipientUsedCount = (state: PartialRecipientStoreState): number =>
  state.recipient?.items?.length ?? 0;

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
 * @returns Paid plan code (`PLUS_MONTHLY`, `PRO_MONTHLY`, `PRO_YEARLY`, etc.).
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
 * Finds the next higher-priced subscription plan from the live backend catalog, if one exists.
 *
 * @param plans - Public subscription plans loaded from backend.
 * @param currentPlanCode - User's currently active plan code.
 * @returns Next higher-priced `SubscriptionPlanDto`, or `null` when already on the highest tier.
 */
const findHigherTierPlan = (
  plans: SubscriptionPlanDto[],
  currentPlanCode: string,
): SubscriptionPlanDto | null => {
  if (plans.length === 0) {
    return null;
  }

  const normalizedCurrent = currentPlanCode.toUpperCase();
  const currentPlan = plans.find((plan) => plan.code.toUpperCase() === normalizedCurrent);
  const currentPrice = currentPlan?.price ?? 0;

  let nextHigher: SubscriptionPlanDto | null = null;
  for (const plan of plans) {
    if (plan.code.toUpperCase() === normalizedCurrent || plan.price <= currentPrice) {
      continue;
    }
    if (!nextHigher || plan.price < nextHigher.price) {
      nextHigher = plan;
    }
  }

  return nextHigher;
};

/**
 * Resolves the effective subscription tier from server payload, catalog, or local user fallback.
 *
 * @param mySubscription - Server subscription status payload.
 * @param fallbackTier - Raw user tier from auth state.
 * @returns Normalized `SubscriptionTier`.
 */
const resolveEffectiveTier = (
  mySubscription: SubscriptionMeResponseDto | null,
  fallbackTier: string | undefined,
): SubscriptionTier => {
  if (mySubscription) {
    return mySubscription.entitlement.tier;
  }
  if (fallbackTier === 'PRO') {
    return 'PRO';
  }
  if (fallbackTier === 'PLUS') {
    return 'PLUS';
  }
  return 'FREE';
};

/**
 * Resolves the display subscription status for the active plan header badge.
 *
 * @param mySubscription - Server subscription status payload.
 * @param effectiveSubscription - Normalized client subscription snapshot.
 * @returns Normalized `SubscriptionStatusView`.
 */
const resolveDisplayStatus = (
  mySubscription: SubscriptionMeResponseDto | null,
  effectiveSubscription: UserSubscription,
): SubscriptionStatusView => {
  if (mySubscription) {
    return mySubscription.status;
  }
  if (effectiveSubscription.status === 'canceled') {
    return 'CANCELLED';
  }
  if (effectiveSubscription.status === 'expired') {
    return 'EXPIRED';
  }
  return effectiveSubscription.planId === 'free' ? 'FREE' : 'ACTIVE';
};

/**
 * Computes a bounded percentage width for quota progress bars.
 *
 * @param used - Current used count or quota value.
 * @param limit - Maximum capacity or benchmark value.
 * @param minimumPercent - Minimum visible bar width percentage.
 * @returns Clamped integer percentage between `minimumPercent` and `100`.
 */
const calculateBarPercent = (used: number, limit: number, minimumPercent: number): number => {
  if (limit <= 0) {
    return minimumPercent;
  }
  const raw = Math.round((used / limit) * 100);
  if (raw < minimumPercent) {
    return minimumPercent;
  }
  if (raw > 100) {
    return 100;
  }
  return raw;
};

/**
 * Renders the status badge for the user's current subscription status.
 *
 * @param props - Normalized subscription status view.
 * @returns Styled `Badge` element.
 */
const SubscriptionStatusBadge = (props: { status: SubscriptionStatusView }) => {
  if (props.status === 'ACTIVE') {
    return <Badge variant="success">Đang hoạt động</Badge>;
  }
  if (props.status === 'CANCELLED') {
    return <Badge variant="warning">Đã hủy gia hạn</Badge>;
  }
  if (props.status === 'EXPIRED') {
    return <Badge variant="error">Đã hết hạn</Badge>;
  }
  if (props.status === 'PENDING_PAYMENT') {
    return <Badge variant="warning">Chờ thanh toán</Badge>;
  }
  if (props.status === 'PAID_PENDING_SYNC') {
    return <Badge variant="primary">Đang đồng bộ quyền lợi</Badge>;
  }
  return <Badge variant="neutral">Gói miễn phí</Badge>;
};

/**
 * Renders the status badge for a subscription payment transaction row.
 *
 * @param props - Normalized billing payment status.
 * @returns Styled `Badge` element.
 */
const PaymentStatusBadge = (props: { paymentStatus: PaymentStatus }) => {
  if (props.paymentStatus === 'completed') {
    return <Badge variant="success">Thành công</Badge>;
  }
  if (props.paymentStatus === 'pending') {
    return <Badge variant="warning">Chờ thanh toán</Badge>;
  }
  if (props.paymentStatus === 'reconciling') {
    return <Badge variant="warning">Chờ đối soát</Badge>;
  }
  if (props.paymentStatus === 'invalid_content') {
    return <Badge variant="error">Sai nội dung</Badge>;
  }
  if (props.paymentStatus === 'rejected') {
    return <Badge variant="error">Từ chối</Badge>;
  }
  return <Badge variant="neutral">Hết hạn QR</Badge>;
};

/**
 * Builds the concise cycle and expiry subtitle for the active subscription card.
 *
 * @param options - Formatted expiry timestamp, expired flag, and cycle days.
 * @returns Localized description copy.
 */
const buildSubscriptionCycleCopy = (options: {
  formattedExpiresAt: string | null;
  isExpiredForRenewal: boolean;
  billingCycleDays: number;
}): string => {
  if (options.formattedExpiresAt && options.isExpiredForRenewal) {
    return `Đã hết hạn vào ${options.formattedExpiresAt} · Gia hạn qua VietQR để khôi phục trọn bộ quyền lợi.`;
  }
  if (options.formattedExpiresAt) {
    let cyclePrefix = '';
    if (options.billingCycleDays >= 365) {
      cyclePrefix = 'Chu kỳ năm · ';
    } else if (options.billingCycleDays === 30) {
      cyclePrefix = 'Chu kỳ tháng · ';
    }
    return `${cyclePrefix}Hiệu lực đến ${options.formattedExpiresAt}`;
  }
  return 'Nâng cấp lên Premium để tắt quảng cáo, mở khóa gợi ý AI chuyên sâu và nhận thêm Gift Coin thưởng mỗi chu kỳ.';
};

/**
 * Renders the active subscription plan card with renewal, dynamic upgrade, cancel confirmation, and reminder strip.
 *
 * @param props - Active subscription state, dynamic higher-tier plan, confirmation flags, and action handlers.
 * @returns Active subscription summary card section.
 */
const CurrentSubscriptionCard = (props: {
  tier: SubscriptionTier;
  displayStatus: SubscriptionStatusView;
  effectiveSubscription: UserSubscription;
  planHeading: string;
  cycleCopy: string;
  isExpiredForRenewal: boolean;
  isPaidActive: boolean;
  higherTierPlan: SubscriptionPlanDto | null;
  isCancelConfirmOpen: boolean;
  isLoading: boolean;
  isModal: boolean;
  onRenewNow: () => void;
  onUpgradePlan: (planCode: string) => void;
  onExplorePlans: () => void;
  onRequestCancel: () => void;
  onDismissCancel: () => void;
  onConfirmCancel: () => void;
}) => {
  const canRenewNow = props.isExpiredForRenewal || props.isPaidActive;
  const canCancel = props.isPaidActive && props.effectiveSubscription.status === 'active';
  const isReminderEnabled = props.isPaidActive && props.effectiveSubscription.status !== 'canceled';

  return (
    <Card
      as="section"
      variant={props.isModal ? 'muted' : 'default'}
      radius="lg"
      padding={props.isModal ? 'md' : 'lg'}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-start gap-4 sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gm-primary-soft text-gm-primary-ink">
            <AppIcon name="crown" size={22} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={resolveTierBadgeVariant(props.tier)}>{props.tier}</Badge>
              <SubscriptionStatusBadge status={props.displayStatus} />
            </div>
            <h3 className="mt-1.5 text-xl font-bold tracking-tight text-gm-ink sm:text-2xl">
              {props.planHeading}
            </h3>
            <p className="mt-1 text-sm font-medium text-gm-ink-secondary">{props.cycleCopy}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
          {canRenewNow ? (
            <Button variant="primary" size="sm" onClick={props.onRenewNow}>
              Gia hạn ngay (VietQR)
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={props.onExplorePlans}>
              Xem các gói Premium
            </Button>
          )}

          {props.higherTierPlan && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (props.higherTierPlan) {
                  props.onUpgradePlan(props.higherTierPlan.code);
                }
              }}
            >
              {`Nâng cấp ${props.higherTierPlan.name}`}
            </Button>
          )}

          {canCancel && !props.isCancelConfirmOpen && (
            <Button variant="ghost" size="sm" onClick={props.onRequestCancel}>
              Hủy gia hạn
            </Button>
          )}
        </div>
      </div>

      {props.isCancelConfirmOpen && (
        <div
          role="alertdialog"
          aria-label="Xác nhận hủy gia hạn gói"
          className="flex flex-col justify-between gap-3 rounded-xl border border-gm-error/30 bg-gm-error-soft px-4 py-3 sm:flex-row sm:items-center"
        >
          <p className="text-xs leading-relaxed font-medium text-gm-ink sm:text-sm">
            Bạn chắc chắn muốn hủy gia hạn gói hiện tại? Quyền lợi đã thanh toán vẫn được giữ đầy đủ
            cho đến hết chu kỳ.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={props.isLoading}
              onClick={props.onDismissCancel}
            >
              Giữ lại gói
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={props.isLoading}
              onClick={props.onConfirmCancel}
            >
              Xác nhận hủy
            </Button>
          </div>
        </div>
      )}

      {/* Renewal reminder strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gm-outline bg-gm-surface-muted px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-gm-ink">Nhắc gia hạn chu kỳ:</span>
          <Badge variant={isReminderEnabled ? 'success' : 'neutral'}>
            {isReminderEnabled ? 'Đang bật' : 'Đã tắt'}
          </Badge>
        </div>
        <span className="text-xs font-medium text-gm-ink-muted">
          Hệ thống nhắc trước 3 ngày qua Email &amp; Thông báo trước khi hết hạn.
        </span>
      </div>
    </Card>
  );
};

/**
 * Renders the 3 entitlement quota progress cards (Recipients, Lucky Spins, Cycle Bonus Coins).
 *
 * @param props - Current recipient count, entitlement limits, and modal surface mode.
 * @returns 3-column responsive quota card grid.
 */
const EntitlementQuotaCards = (props: {
  recipientUsed: number;
  maxRecipients: number;
  dailyFreeSpins: number;
  bonusCoins: number;
  isModal: boolean;
}) => {
  const isUnlimitedRecipients = props.maxRecipients < 0 || props.maxRecipients >= 9999;
  const maxRecipientsLabel = isUnlimitedRecipients ? 'Không giới hạn' : String(props.maxRecipients);
  const recipientPercent = isUnlimitedRecipients
    ? calculateBarPercent(props.recipientUsed, 50, 12)
    : calculateBarPercent(props.recipientUsed, props.maxRecipients, 6);
  const recipientHint = isUnlimitedRecipients
    ? 'Mở rộng không giới hạn hồ sơ người nhận'
    : `Còn lại ${Math.max(0, props.maxRecipients - props.recipientUsed)} hồ sơ khả dụng`;

  const spinPercent = calculateBarPercent(props.dailyFreeSpins, 5, 20);
  const coinPercent = props.bonusCoins > 0 ? 100 : 12;
  const coinHint =
    props.bonusCoins > 0
      ? 'Tự động cộng vào ví xu khi kích hoạt hoặc gia hạn'
      : 'Nâng cấp gói trả phí để nhận xu thưởng mỗi kỳ';
  const cardVariant = props.isModal ? 'muted' : 'default';

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* 1. Hồ sơ người nhận */}
      <Card variant={cardVariant} radius="md" padding="md" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-gm-ink-muted">Hồ sơ người nhận</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gm-primary-soft text-gm-primary-ink">
            <AppIcon name="users" size={16} />
          </span>
        </div>
        <p className="text-xl font-bold tracking-tight text-gm-ink tabular-nums">
          {`${props.recipientUsed} / ${maxRecipientsLabel}`}
        </p>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gm-surface-muted">
          <div
            className="h-full rounded-full bg-gm-primary transition-all"
            style={{ width: `${recipientPercent}%` }}
          />
        </div>
        <p className="text-xs font-medium text-gm-ink-muted">{recipientHint}</p>
      </Card>

      {/* 2. Vòng quay may mắn */}
      <Card variant={cardVariant} radius="md" padding="md" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-gm-ink-muted">Vòng quay may mắn</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gm-primary-soft text-gm-primary-ink">
            <AppIcon name="wheel" size={16} />
          </span>
        </div>
        <p className="text-xl font-bold tracking-tight text-gm-ink tabular-nums">
          {`${props.dailyFreeSpins} lượt / ngày`}
        </p>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gm-surface-muted">
          <div
            className="h-full rounded-full bg-gm-primary transition-all"
            style={{ width: `${spinPercent}%` }}
          />
        </div>
        <p className="text-xs font-medium text-gm-ink-muted">Làm mới lúc 00:00 mỗi ngày</p>
      </Card>

      {/* 3. Gift Coin thưởng chu kỳ */}
      <Card variant={cardVariant} radius="md" padding="md" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-gm-ink-muted">Gift Coin thưởng chu kỳ</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gm-coin-soft text-gm-coin-ink">
            <AppIcon name="coin" size={16} />
          </span>
        </div>
        <p className="text-xl font-bold tracking-tight text-gm-ink tabular-nums">
          {`+${formatCoinAmount(props.bonusCoins)} xu / kỳ`}
        </p>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gm-surface-muted">
          <div
            className="h-full rounded-full bg-gm-primary transition-all"
            style={{ width: `${coinPercent}%` }}
          />
        </div>
        <p className="text-xs font-medium text-gm-ink-muted">{coinHint}</p>
      </Card>
    </div>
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
}) => (
  <Card
    as="section"
    variant={props.isModal ? 'muted' : 'default'}
    radius="lg"
    padding="none"
    className="w-full min-w-0 overflow-hidden"
  >
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gm-outline bg-gm-surface px-5 py-4 sm:px-6">
      <h3 className="text-lg font-bold tracking-tight text-gm-ink">Lịch sử thanh toán</h3>
      <span className="text-xs font-medium text-gm-ink-muted">
        Đối soát tự động qua Webhook payOS
      </span>
    </div>

    {props.transactions.length === 0 ? (
      <div className="bg-gm-surface p-6 sm:p-8">
        <EmptyState
          title="Chưa có giao dịch thanh toán"
          description="Lịch sử nâng cấp gói Premium và hóa đơn đối soát sẽ hiển thị tại đây."
          mascotVariant="coin"
          mascotSize={120}
          actionLabel="Xem các gói Premium"
          onActionClick={props.onExplorePlans}
          className="border-dashed py-8 shadow-none"
        />
      </div>
    ) : (
      <div className="w-full overflow-x-auto bg-gm-surface">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-gm-outline bg-gm-surface-muted text-xs font-semibold text-gm-ink-muted">
              <th scope="col" className="px-4 py-3.5 whitespace-nowrap first:pl-5 sm:first:pl-6">
                Ngày
              </th>
              <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                Gói
              </th>
              <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                Phương thức
              </th>
              <th scope="col" className="px-4 py-3.5 text-right whitespace-nowrap">
                Số tiền
              </th>
              <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                Trạng thái
              </th>
              <th
                scope="col"
                className="px-4 py-3.5 text-right whitespace-nowrap last:pr-5 sm:last:pr-6"
              >
                <span className="sr-only">Hóa đơn</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gm-outline">
            {props.transactions.map((tx) => (
              <tr key={tx.id} className="hover:bg-gm-canvas">
                <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-gm-ink first:pl-5 sm:first:pl-6">
                  {tx.createdAt}
                </td>
                <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-gm-ink">
                  {props.resolvePlanHeading(tx.planId)}
                </td>
                <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-gm-ink-muted">
                  {props.resolveMethodLabel(tx.method)}
                </td>
                <td className="px-4 py-3.5 text-right align-middle font-semibold whitespace-nowrap text-gm-ink tabular-nums">
                  {formatCurrencyVnd(tx.amountVnd)}
                </td>
                <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                  <PaymentStatusBadge paymentStatus={tx.status} />
                </td>
                <td className="px-4 py-3.5 text-right align-middle text-xs font-semibold whitespace-nowrap last:pr-5 sm:last:pr-6">
                  {tx.invoiceUrl ? (
                    <div className="flex items-center justify-end">
                      <IconButton
                        icon="file-text"
                        variant="primary"
                        label="Hóa đơn"
                        href={tx.invoiceUrl}
                        target="_blank"
                      />
                    </div>
                  ) : (
                    <span className="text-gm-ink-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </Card>
);

/**
 * Maps payment method code to its Vietnamese display label.
 *
 * @param method - Payment method enum value.
 * @returns Vietnamese payment method label.
 */
const resolveMethodLabel = (method: PaymentMethod) => {
  if (method === 'ewallet') {
    return 'Ví điện tử';
  }
  if (method === 'card') {
    return 'Thẻ ngân hàng';
  }
  return 'Chuyển khoản VietQR';
};

/**
 * Resolves a human-readable plan heading for the active plan or a historical transaction row.
 *
 * @param effectiveSubscription - Current normalized subscription snapshot.
 * @param planId - Target billing cycle identifier.
 * @returns Localized plan display name.
 */
const resolvePlanHeadingForId = (
  effectiveSubscription: UserSubscription,
  planId: BillingPlanId,
): string => {
  if (effectiveSubscription.planName && effectiveSubscription.planId === planId) {
    return effectiveSubscription.planName;
  }
  if (planId === 'monthly') {
    return 'GiftMatch Premium · Tháng';
  }
  if (planId === 'yearly') {
    return 'GiftMatch Premium · Năm';
  }
  return 'GiftMatch Miễn phí';
};

/**
 * Builds the effective client subscription snapshot from Redux cache, server payload, or user tier.
 *
 * @param options - Cached subscription, server subscription payload, and fallback auth tier.
 * @returns Normalized `UserSubscription`.
 */
const buildEffectiveSubscription = (options: {
  subscription: UserSubscription | null;
  mySubscription: SubscriptionMeResponseDto | null;
  fallbackTier: string | undefined;
}): UserSubscription => {
  if (options.subscription) {
    return options.subscription;
  }
  return {
    planId: options.fallbackTier === 'PRO' ? 'monthly' : 'free',
    planCode: options.mySubscription?.planCode,
    planName: options.mySubscription?.planName,
    status: 'active',
    expiresAt: options.mySubscription?.expiresAt ?? null,
    paymentMethod: 'vietqr',
  };
};

/**
 * Extracts quantitative entitlement limits with default Free-tier fallbacks.
 *
 * @param mySubscription - Server subscription payload.
 * @returns Max recipients, daily free spins, and cycle bonus coins.
 */
const resolveEntitlementQuotas = (mySubscription: SubscriptionMeResponseDto | null) => {
  const entitlement = mySubscription?.entitlement;
  return {
    maxRecipients: entitlement?.maxRecipients ?? 5,
    dailyFreeSpins: entitlement?.dailyFreeSpins ?? 1,
    bonusCoins: entitlement?.bonusCoins ?? 0,
  };
};

/**
 * Derives display-ready subscription metadata, renewal state, quotas, and upgrade option.
 *
 * @param options - Server subscription, cached subscription, catalog plans, auth tier, and clock timestamp.
 * @returns Normalized view model for `SubscriptionManageContent`.
 */
const deriveManageViewModel = (options: {
  mySubscription: SubscriptionMeResponseDto | null;
  subscription: UserSubscription | null;
  plans: SubscriptionPlanDto[];
  fallbackTier: string | undefined;
  referenceTimeMs: number;
}) => {
  const effectiveSubscription = buildEffectiveSubscription(options);
  const isExpiredForRenewal = resolveIsExpiredForRenewal({
    mySubscription: options.mySubscription,
    effectiveSubscription,
    referenceTimeMs: options.referenceTimeMs,
  });
  const isPaidActive =
    !isExpiredForRenewal &&
    effectiveSubscription.planId !== 'free' &&
    effectiveSubscription.status !== 'expired';
  const renewPlanCode = resolveRenewPlanCode({
    mySubscription: options.mySubscription,
    effectiveSubscription,
  });
  const formattedExpiresAt = effectiveSubscription.expiresAt
    ? formatDateTimeVi(effectiveSubscription.expiresAt)
    : null;
  const currentPlanCode =
    options.mySubscription?.planCode ?? effectiveSubscription.planCode ?? 'FREE';
  const billingCycleDays = options.mySubscription
    ? options.mySubscription.period.billingCycleDays
    : 0;
  const quotas = resolveEntitlementQuotas(options.mySubscription);

  return {
    effectiveSubscription,
    isExpiredForRenewal,
    isPaidActive,
    renewPlanCode,
    effectiveTier: resolveEffectiveTier(options.mySubscription, options.fallbackTier),
    displayStatus: resolveDisplayStatus(options.mySubscription, effectiveSubscription),
    higherTierPlan: findHigherTierPlan(options.plans, currentPlanCode),
    cycleCopy: buildSubscriptionCycleCopy({
      formattedExpiresAt,
      isExpiredForRenewal,
      billingCycleDays,
    }),
    maxRecipients: quotas.maxRecipients,
    dailyFreeSpins: quotas.dailyFreeSpins,
    bonusCoins: quotas.bonusCoins,
  };
};

/**
 * Renders the shared subscription management, entitlement quotas, renewal, and payment history body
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
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();

  const billing = useAppSelector((state) => state.billing);
  const recipientUsed = useSelector(selectRecipientUsedCount);
  const [referenceTimeMs, setReferenceTimeMs] = useState<number>(() => Date.now());
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);

  const isLoading = billing.status === 'loading';
  const isModal = Boolean(props.isModal);

  useEffect(() => {
    let isActive = true;
    const loadSubscription = async () => {
      await Promise.all([dispatch(fetchMySubscription()), dispatch(fetchSubscriptionPlans())]);
      if (isActive) {
        setReferenceTimeMs(Date.now());
      }
    };
    void loadSubscription();
    return () => {
      isActive = false;
    };
  }, [dispatch]);

  const viewModel = deriveManageViewModel({
    mySubscription: billing.mySubscription,
    subscription: billing.subscription,
    plans: billing.plans,
    fallbackTier: user?.subscriptionTier ?? user?.tier,
    referenceTimeMs,
  });

  const resolvePlanHeading = (planId: BillingPlanId) =>
    resolvePlanHeadingForId(viewModel.effectiveSubscription, planId);

  const handleConfirmCancelPlan = async () => {
    const result = await dispatch(cancelUserSubscription());
    if (result.meta.requestStatus === 'fulfilled') {
      setIsCancelConfirmOpen(false);
      void dispatch(fetchMySubscription());
    }
  };

  const handleRenewNow = () => {
    props.onCloseModal?.();
    router.push(`/thanh-toan?planCode=${encodeURIComponent(viewModel.renewPlanCode)}&renew=1`);
  };

  const handleUpgradeToPlan = (planCode: string) => {
    props.onCloseModal?.();
    router.push(`/thanh-toan?planCode=${encodeURIComponent(planCode)}`);
  };

  const handleExplorePlans = () => {
    if (props.onExplorePlans) {
      props.onExplorePlans();
      return;
    }
    props.onCloseModal?.();
    router.push('/goi-cao-cap');
  };

  const showErrorAlert = billing.status === 'failed' && Boolean(billing.errorMessage);

  return (
    <div className="flex flex-col gap-5">
      {showErrorAlert && (
        <InlineAlert
          variant="error"
          title="Thông báo đồng bộ thanh toán"
          message={billing.errorMessage ?? ''}
          onClose={() => {
            dispatch(clearBillingError());
          }}
        />
      )}

      <CurrentSubscriptionCard
        tier={viewModel.effectiveTier}
        displayStatus={viewModel.displayStatus}
        effectiveSubscription={viewModel.effectiveSubscription}
        planHeading={resolvePlanHeading(viewModel.effectiveSubscription.planId)}
        cycleCopy={viewModel.cycleCopy}
        isExpiredForRenewal={viewModel.isExpiredForRenewal}
        isPaidActive={viewModel.isPaidActive}
        higherTierPlan={viewModel.higherTierPlan}
        isCancelConfirmOpen={isCancelConfirmOpen}
        isLoading={isLoading}
        isModal={isModal}
        onRenewNow={handleRenewNow}
        onUpgradePlan={handleUpgradeToPlan}
        onExplorePlans={handleExplorePlans}
        onRequestCancel={() => {
          setIsCancelConfirmOpen(true);
        }}
        onDismissCancel={() => {
          setIsCancelConfirmOpen(false);
        }}
        onConfirmCancel={() => {
          void handleConfirmCancelPlan();
        }}
      />

      <EntitlementQuotaCards
        recipientUsed={recipientUsed}
        maxRecipients={viewModel.maxRecipients}
        dailyFreeSpins={viewModel.dailyFreeSpins}
        bonusCoins={viewModel.bonusCoins}
        isModal={isModal}
      />

      <PaymentHistoryTableCard
        transactions={billing.transactions}
        isModal={isModal}
        resolvePlanHeading={resolvePlanHeading}
        resolveMethodLabel={resolveMethodLabel}
        onExplorePlans={handleExplorePlans}
      />

      <Card
        as="section"
        variant={isModal ? 'muted' : 'default'}
        radius="lg"
        padding={isModal ? 'sm' : 'lg'}
      >
        <div className="flex items-start gap-3">
          <AppIcon name="info" size={19} className="mt-0.5 shrink-0 text-gm-ink-muted" />
          <p className="text-sm leading-relaxed font-medium text-gm-ink-muted">
            <b className="font-semibold text-gm-ink">Chính sách hết hạn &amp; hủy gói:</b>
            {
              ' GiftMatch không tự động trích nợ. Bạn vẫn dùng đầy đủ quyền lợi đến hết chu kỳ đã thanh toán và nhận email nhắc gia hạn trước 3 ngày; nếu chưa gia hạn khi hết hạn, tài khoản sẽ tự chuyển về gói FREE. Gift Coin đã nhận vẫn được giữ nguyên.'
            }
          </p>
        </div>
      </Card>
    </div>
  );
};

/**
 * Renders the Subscription Management & Payment History dialog (`Quản lý gói & gia hạn`).
 *
 * @param props - Visibility state, close handler, and optional explore-plans handler.
 * @returns Accessible `Modal` containing current subscription controls, entitlement quotas, and payment history.
 */
export const SubscriptionManageModal = (props: {
  isOpen: boolean;
  onClose: () => void;
  onExplorePlans?: () => void;
}) => (
  <Modal isOpen={props.isOpen} onClose={props.onClose} size="xl" title="Quản lý gói & gia hạn">
    <SubscriptionManageContent
      isModal
      onCloseModal={props.onClose}
      onExplorePlans={props.onExplorePlans}
    />
  </Modal>
);
