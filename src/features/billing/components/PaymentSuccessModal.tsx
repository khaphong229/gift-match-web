'use client';

/**
 * PaymentSuccessModal — Hộp thoại chúc mừng thanh toán gói cao cấp thành công (`V1-Payment-Success.html`).
 *
 * Bảo mật: Chỉ được mở khi đối soát backend xác nhận `isVerifiedPaid === true`
 * (tuyệt đối không mở dựa trên query string của `returnUrl`).
 */

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { CheckIcon, GigiMascot } from '@/components/icons';
import { Badge, InlineAlert, Modal } from '@/components/ui';
import type { VerifiedPaymentSummary } from '@/features/billing/types';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/**
 * Builds the unlocked perk checklist displayed inside the payment success modal.
 *
 * @param options - Verified payment summary and localized feature strings.
 * @returns Ordered list of unlocked benefit strings.
 */
const buildSuccessPerkList = (options: {
  summary: VerifiedPaymentSummary;
  labels: {
    recipientsUnlimited: string;
    recipientsCount: string;
    dailySpins: string;
    bonusCoins: string;
    adFree: string;
    prioritySupport: string;
  };
}): string[] => {
  const { features, tier } = options.summary;
  const isUnlimited = features.maxRecipients < 0 || features.maxRecipients >= 9999;

  const items: string[] = [
    isUnlimited ? options.labels.recipientsUnlimited : options.labels.recipientsCount,
    options.labels.dailySpins,
  ];

  if (features.bonusCoins > 0) {
    items.push(options.labels.bonusCoins);
  }

  items.push(options.labels.adFree);

  if (tier === 'PRO' || features.prioritySupport === true) {
    items.push(options.labels.prioritySupport);
  }

  return items;
};

/**
 * Resolves the localized billing cycle label without nested ternaries.
 *
 * @param billingCycleDays - Number of days in the subscription cycle.
 * @param labels - Localized strings for yearly, monthly, and custom day counts.
 * @returns Localized billing cycle label.
 */
const resolveBillingCycleLabel = (
  billingCycleDays: number,
  labels: { yearly: string; monthly: string; customDays: string },
): string => {
  if (billingCycleDays >= 365) {
    return labels.yearly;
  }
  if (billingCycleDays === 30) {
    return labels.monthly;
  }
  return labels.customDays;
};

/**
 * Renders the verified payment celebration modal on `/thanh-toan`.
 *
 * @param props - Visibility state, verified payment summary, and modal close handler.
 * @returns Accessible celebration modal matching `V1-Payment-Success.html`.
 */
export const PaymentSuccessModal = (props: {
  isOpen: boolean;
  summary: VerifiedPaymentSummary | null;
  onClose: () => void;
  onManageSubscription?: () => void;
}) => {
  const t = useTranslations('Billing');

  if (!props.summary) {
    return null;
  }

  const cycleLabel = resolveBillingCycleLabel(props.summary.billingCycleDays, {
    yearly: t('compare_cycle_365_days'),
    monthly: t('compare_cycle_30_days'),
    customDays: t('compare_cycle_days', { days: props.summary.billingCycleDays }),
  });

  const renewalPolicyNote = t('success_manual_renew_note');

  const perkItems = buildSuccessPerkList({
    summary: props.summary,
    labels: {
      recipientsUnlimited: t('feat_recipients_unlimited'),
      recipientsCount: t('feat_max_recipients', {
        count: props.summary.features.maxRecipients,
      }),
      dailySpins: t('feat_daily_spins', {
        count: props.summary.features.dailyFreeSpins,
      }),
      bonusCoins: t('feat_bonus_coins', {
        coins: formatCoinAmount(props.summary.features.bonusCoins),
      }),
      adFree: t('feat_ad_free'),
      prioritySupport: t('feat_priority_support'),
    },
  });

  return (
    <Modal isOpen={props.isOpen} onClose={props.onClose} size="md" closeOnBackdrop={false}>
      <div className="flex flex-col gap-5 py-1">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <GigiMascot variant="happy" size={132} className="shrink-0" />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-extrabold tracking-[0.12em] text-[#EF6B5B] uppercase">
              {t('success_eyebrow')}
            </span>
            <Badge variant="success">{props.summary.tier}</Badge>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-[#23272D] sm:text-[28px] sm:leading-9">
            {t('success_heading', { planName: props.summary.planName })}
          </h2>

          <p className="text-sm font-medium text-[#7D828A]">
            {props.summary.expiresAt
              ? t('success_meta_with_expiry', {
                  cycle: cycleLabel,
                  expiresAt: formatDateTimeVi(props.summary.expiresAt),
                  autoRenew: renewalPolicyNote,
                })
              : t('success_meta_without_expiry', {
                  cycle: cycleLabel,
                  autoRenew: renewalPolicyNote,
                })}
          </p>
        </div>

        {props.summary.isPendingSync && (
          <InlineAlert
            variant="info"
            title={t('sync_pending_title')}
            message={t('sync_pending_desc')}
          />
        )}

        <ul className="flex flex-col gap-2.5 rounded-2xl bg-[#FCF9F2] p-4">
          {perkItems.map((perk) => (
            <li
              key={perk}
              className="flex items-center gap-2.5 text-sm font-semibold text-[#23272D]"
            >
              <CheckIcon size={18} className="shrink-0 text-[#EF6B5B]" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#7D828A] sm:text-sm">
          <span>
            {t('success_order_summary', {
              code: props.summary.orderCode,
              amount: formatCurrencyVnd(props.summary.amount),
            })}
          </span>
          {props.summary.paidAt && <span>{formatDateTimeVi(props.summary.paidAt)}</span>}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {props.onManageSubscription ? (
            <button
              type="button"
              onClick={props.onManageSubscription}
              className="inline-flex h-11.5 cursor-pointer items-center justify-center rounded-full border border-[#ECE6DA] bg-white px-5 text-sm font-bold text-[#23272D] transition-colors hover:bg-[#FCF9F2]"
            >
              {t('success_cta_manage')}
            </button>
          ) : (
            <Link
              href="/quan-ly-goi"
              onClick={props.onClose}
              className="inline-flex h-11.5 items-center justify-center rounded-full border border-[#ECE6DA] bg-white px-5 text-sm font-bold text-[#23272D] transition-colors hover:bg-[#FCF9F2]"
            >
              {t('success_cta_manage')}
            </Link>
          )}

          <Link
            href="/trang-chu"
            onClick={props.onClose}
            className="inline-flex h-11.5 items-center justify-center rounded-full bg-[#EF6B5B] px-5 text-sm font-bold text-white transition-colors hover:bg-[#D95D4C]"
          >
            {t('success_cta_start')}
          </Link>
        </div>
      </div>
    </Modal>
  );
};
