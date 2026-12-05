'use client';

/**
 * PaymentSuccessModal — Hộp thoại chúc mừng thanh toán gói cao cấp thành công.
 *
 * Bảo mật: Chỉ được mở khi đối soát backend xác nhận `isVerifiedPaid === true`
 * (tuyệt đối không mở dựa trên query string của `returnUrl`).
 */

import Link from 'next/link';
import { CheckIcon, GigiMascot } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal } from '@/components/ui';
import type { VerifiedPaymentSummary } from '@/features/billing/types';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

/**
 * Builds the unlocked perk checklist displayed inside the payment success modal.
 *
 * @param summary - Verified payment summary from backend reconciliation.
 * @returns Ordered list of unlocked benefit strings.
 */
const buildSuccessPerkList = (summary: VerifiedPaymentSummary): string[] => {
  const { features, tier } = summary;
  const isUnlimited = features.maxRecipients < 0 || features.maxRecipients >= 9999;

  const items: string[] = [
    isUnlimited
      ? 'Hồ sơ người nhận không giới hạn'
      : `Tối đa ${features.maxRecipients} hồ sơ người nhận quà`,
    `${features.dailyFreeSpins} lượt Vòng quay may mắn miễn phí/ngày`,
  ];

  if (features.bonusCoins > 0) {
    items.push(`Tặng thêm ${formatCoinAmount(features.bonusCoins)} Gift Coin mỗi chu kỳ`);
  }

  items.push('Trải nghiệm không quảng cáo');

  if (tier === 'PRO' || features.prioritySupport === true) {
    items.push('Ưu tiên hỗ trợ thành viên VIP');
  }

  return items;
};

/**
 * Resolves the Vietnamese billing cycle label for the verified payment summary.
 *
 * @param billingCycleDays - Number of days in the subscription cycle.
 * @returns Vietnamese billing cycle label.
 */
const resolveBillingCycleLabel = (billingCycleDays: number): string => {
  if (billingCycleDays >= 365) {
    return '365 ngày / năm';
  }
  if (billingCycleDays === 30) {
    return '30 ngày / tháng';
  }
  return `${billingCycleDays} ngày`;
};

/**
 * Renders the verified payment celebration modal on `/thanh-toan`.
 *
 * @param props - Visibility state, verified payment summary, close handler, and optional manage handler.
 * @returns Accessible celebration modal with actions placed in the modal footer.
 */
export const PaymentSuccessModal = (props: {
  isOpen: boolean;
  summary: VerifiedPaymentSummary | null;
  onClose: () => void;
  onManageSubscription?: () => void;
}) => {
  if (!props.summary) {
    return null;
  }

  const cycleLabel = resolveBillingCycleLabel(props.summary.billingCycleDays);
  const renewalPolicyNote = 'không tự động trừ tiền (nhắc gia hạn trước 3 ngày)';
  const perkItems = buildSuccessPerkList(props.summary);

  const modalFooter = (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {props.onManageSubscription ? (
        <Button variant="secondary" size="md" fullWidth onClick={props.onManageSubscription}>
          Quản lý gói
        </Button>
      ) : (
        <Link
          href="/quan-ly-goi"
          onClick={props.onClose}
          className="inline-flex h-11 w-full items-center justify-center rounded-full border border-gm-outline bg-gm-surface px-5 text-sm font-bold text-gm-ink transition-colors hover:bg-gm-canvas"
        >
          Quản lý gói
        </Link>
      )}

      <Link
        href="/trang-chu"
        onClick={props.onClose}
        className="inline-flex h-11 w-full items-center justify-center rounded-full bg-gm-primary px-5 text-sm font-bold text-white transition-colors hover:bg-gm-primary-hover"
      >
        Bắt đầu dùng
      </Link>
    </div>
  );

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      size="md"
      closeOnBackdrop={false}
      footer={modalFooter}
    >
      <div className="flex flex-col gap-5 py-1">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <GigiMascot variant="happy" size={132} className="shrink-0" />

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-semibold text-gm-primary-ink">Thanh toán thành công</span>
            <Badge variant="success">{props.summary.tier}</Badge>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-gm-ink sm:text-3xl">
            {`Chào mừng bạn đến với ${props.summary.planName}`}
          </h2>

          <p className="text-sm font-medium text-gm-ink-muted">
            {props.summary.expiresAt
              ? `Chu kỳ ${cycleLabel} · hiệu lực đến ${formatDateTimeVi(props.summary.expiresAt)} · tự động gia hạn: ${renewalPolicyNote}`
              : `Chu kỳ ${cycleLabel} · tự động gia hạn: ${renewalPolicyNote}`}
          </p>
        </div>

        {props.summary.isPendingSync && (
          <InlineAlert
            variant="info"
            title="Quyền lợi gói đang được đồng bộ"
            message="Hệ thống đã ghi nhận gói mới và đang cập nhật hạn mức sang tài khoản của bạn trong giây lát."
          />
        )}

        <ul className="flex flex-col gap-2.5 rounded-2xl bg-gm-canvas p-4">
          {perkItems.map((perk) => (
            <li key={perk} className="flex items-center gap-2.5 text-sm font-semibold text-gm-ink">
              <CheckIcon size={18} className="shrink-0 text-gm-primary-ink" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-gm-ink-muted sm:text-sm">
          <span>
            {`Mã đơn ${props.summary.orderCode} · ${formatCurrencyVnd(props.summary.amount)}`}
          </span>
          {props.summary.paidAt && <span>{formatDateTimeVi(props.summary.paidAt)}</span>}
        </div>
      </div>
    </Modal>
  );
};
