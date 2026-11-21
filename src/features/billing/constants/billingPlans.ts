/**
 * Hằng số danh mục gói thành viên mẫu cho phân hệ Billing & Subscription (SVC-5).
 *
 * Dùng cho cấu hình dự phòng VietQR Tingee ở luồng Checkout và dữ liệu mẫu kiểm thử.
 */

import type {
  PaidBillingPlanId,
  SubscriptionPlanDto,
  VietQrTransferInfo,
} from '@/features/billing/types';

/** Cấu hình cờ tính năng cho trang Gói thành viên (`/goi-cao-cap`) */
export const SUBSCRIPTION_FEATURE_FLAGS: {
  enableFreeTrial: boolean;
} = {
  enableFreeTrial: false,
};

/** Danh sách 3 gói thành viên chuẩn (FREE / PLUS / PRO) theo hợp đồng SVC-5 */
export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlanDto[] = [
  {
    id: 1,
    code: 'FREE',
    tier: 'FREE',
    name: 'GiftMatch Miễn phí',
    description: 'Khám phá gợi ý quà cơ bản và lưu hồ sơ người nhận thiết yếu.',
    price: 0,
    currency: 'VND',
    billingCycleDays: 0,
    features: {
      maxRecipients: 5,
      dailyFreeSpins: 1,
      bonusCoins: 0,
      adFree: false,
      aiDeepInsights: false,
      prioritySupport: false,
    },
  },
  {
    id: 2,
    code: 'PLUS_MONTHLY',
    tier: 'PLUS',
    name: 'GiftMatch Plus',
    description: 'Không quảng cáo, mở rộng hồ sơ người nhận và nhận xu thưởng hàng tháng.',
    price: 79_000,
    currency: 'VND',
    billingCycleDays: 30,
    features: {
      maxRecipients: 30,
      dailyFreeSpins: 3,
      bonusCoins: 300,
      adFree: true,
      aiDeepInsights: true,
      prioritySupport: false,
    },
  },
  {
    id: 3,
    code: 'PRO_MONTHLY',
    tier: 'PRO',
    name: 'GiftMatch Pro',
    description: 'Trải nghiệm trọn vẹn cho người tặng quà chuyên nghiệp với đặc quyền tối đa.',
    price: 149_000,
    currency: 'VND',
    billingCycleDays: 30,
    features: {
      maxRecipients: 100,
      dailyFreeSpins: 5,
      bonusCoins: 800,
      adFree: true,
      aiDeepInsights: true,
      prioritySupport: true,
    },
  },
];

/**
 * Sinh thông tin chuyển khoản VietQR dự phòng theo gói hoặc đơn hàng đang mở.
 *
 * @param planId - Mã chu kỳ trả phí ('monthly' hoặc 'yearly').
 * @param overrides - Ghi đè số tiền hoặc mã đơn chuyển khoản thực tế từ server (nếu có).
 * @returns Cấu hình thông tin chuyển khoản ngân hàng chuẩn VietQR.
 */
export const buildDefaultVietQrInfo = (
  planId: PaidBillingPlanId,
  overrides?: { amountVnd?: number; orderCode?: string; planCode?: string },
): VietQrTransferInfo => {
  const matchedPlan = overrides?.planCode
    ? DEFAULT_SUBSCRIPTION_PLANS.find((plan) => plan.code === overrides.planCode)
    : DEFAULT_SUBSCRIPTION_PLANS.find((plan) => plan.tier === 'PLUS');
  const fallbackPrice = planId === 'yearly' ? 629_000 : (matchedPlan?.price ?? 79_000);
  const amountVnd = overrides?.amountVnd ?? fallbackPrice;
  const planSuffix = overrides?.planCode ?? (planId === 'yearly' ? 'PRE1Y' : 'PLUS_MONTHLY');
  const transferContent = overrides?.orderCode ?? `GM ${planSuffix}`;

  return {
    bankName: 'Tingee VietQR',
    accountNumber: '1031 2345 678',
    accountHolder: 'CONG TY GIFTMATCH',
    amountVnd,
    transferContent,
    qrExpiresInMinutes: 15,
  };
};
