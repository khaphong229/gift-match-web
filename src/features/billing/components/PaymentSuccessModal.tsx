'use client';

/**
 * PaymentSuccessModal — Hộp thoại chúc mừng thanh toán gói cao cấp thành công (Bước 3 / 3).
 *
 * Bảo mật: Chỉ được mở khi đối soát backend xác nhận `isVerifiedPaid === true`
 * (tuyệt đối không mở dựa trên query string của `returnUrl`).
 */

import { CheckIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal } from '@/components/ui';
import type { VerifiedPaymentSummary } from '@/features/billing/types';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';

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
 * Renders the verified payment receipt & celebration modal on `/thanh-toan`.
 *
 * @param props - Visibility state, verified payment summary, close handler, and optional manage handler.
 * @returns Accessible celebration modal with structured receipt and footer actions.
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

  const modalFooter = (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {props.onManageSubscription ? (
        <Button variant="secondary" size="md" fullWidth onClick={props.onManageSubscription}>
          Quản lý gói của tôi
        </Button>
      ) : (
        <Button variant="secondary" size="md" fullWidth href="/quan-ly-goi">
          Quản lý gói của tôi
        </Button>
      )}

      <Button variant="primary" size="md" fullWidth href="/goi-y-qua">
        Tìm quà với GiGi →
      </Button>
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
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-gm-success bg-gm-success-soft text-gm-success">
            <CheckIcon size={28} strokeWidth={2.5} />
          </div>

          <Badge variant="success" className="border border-gm-outline">
            Bước 3 / 3 · Kích hoạt hoàn tất
          </Badge>

          <h2 className="text-2xl font-bold tracking-tight text-gm-ink">Thanh toán thành công!</h2>

          <p className="max-w-md text-sm leading-relaxed font-medium text-gm-ink-secondary">
            {`Gói ${props.summary.planName} đã được kích hoạt tự động và đồng bộ quyền lợi vào tài khoản của bạn.`}
          </p>
        </div>

        {props.summary.isPendingSync && (
          <InlineAlert
            variant="info"
            title="Quyền lợi gói đang được đồng bộ"
            message="Hệ thống đã ghi nhận gói mới và đang cập nhật hạn mức sang tài khoản của bạn trong giây lát."
          />
        )}

        <div className="flex flex-col gap-3 rounded-2xl border border-gm-outline bg-gm-surface-muted p-5 text-[13px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-gm-ink-muted">Gói dịch vụ</span>
            <span className="text-right font-semibold text-gm-ink">
              {`${props.summary.planName} · Chu kỳ ${cycleLabel}`}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-gm-ink-muted">Số tiền đã thanh toán</span>
            <span className="text-right font-semibold text-gm-primary-ink tabular-nums">
              {`${formatCurrencyVnd(props.summary.amount)} (VietQR payOS)`}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-gm-ink-muted">Mã giao dịch</span>
            <span className="text-right font-mono font-semibold text-gm-ink">
              {`#${props.summary.orderCode}`}
            </span>
          </div>

          {props.summary.features.bonusCoins > 0 && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-gm-ink-muted">Quà tặng kèm</span>
              <span className="text-right font-semibold text-gm-success">
                {`+${formatCoinAmount(props.summary.features.bonusCoins)} Gift Coin đã cộng vào ví`}
              </span>
            </div>
          )}

          {props.summary.expiresAt && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-gm-ink-muted">Hiệu lực đến</span>
              <span className="text-right font-semibold text-gm-ink">
                {formatDateTimeVi(props.summary.expiresAt)}
              </span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
