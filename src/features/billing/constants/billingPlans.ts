/**
 * Hằng số danh mục gói thành viên mặc định cho phân hệ Billing (M09).
 *
 * Khớp đặc tả thiết kế tại docs/user/V1-Premium.html & V1-Checkout.html,
 * giúp giao diện hiển thị ngay lập tức trước hoặc trong khi đồng bộ API Gateway.
 */

import type { BillingPlan, PaidBillingPlanId, VietQrTransferInfo } from '@/features/billing/types';

/** Danh sách 3 gói thành viên chuẩn của GiftMatch */
export const DEFAULT_BILLING_PLANS: BillingPlan[] = [
  {
    id: 'free',
    code: 'FREE',
    priceVnd: 0,
  },
  {
    id: 'monthly',
    code: 'PREMIUM_MONTHLY',
    priceVnd: 79_000,
    hasTrial: true,
    isHighlighted: true,
  },
  {
    id: 'yearly',
    code: 'PREMIUM_YEARLY',
    priceVnd: 629_000,
    savingsPercent: 33,
  },
];

/**
 * Sinh thông tin chuyển khoản VietQR mặc định theo gói đang chọn khi chưa có phiên từ server.
 *
 * @param planId - Mã gói trả phí được chọn ('monthly' hoặc 'yearly').
 * @returns Cấu hình thông tin chuyển khoản ngân hàng chuẩn VietQR.
 */
export const buildDefaultVietQrInfo = (planId: PaidBillingPlanId): VietQrTransferInfo => {
  const targetPlan = DEFAULT_BILLING_PLANS.find((plan) => plan.id === planId);
  const amountVnd = targetPlan?.priceVnd ?? 79_000;
  const planSuffix = planId === 'yearly' ? 'PRE1Y' : 'PRE1M';

  return {
    bankName: 'Vietcombank',
    accountNumber: '1031 2345 678',
    accountHolder: 'CONG TY GIFTMATCH',
    amountVnd,
    transferContent: `GM USER ${planSuffix}`,
    qrExpiresInMinutes: 15,
  };
};
