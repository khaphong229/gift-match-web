/**
 * Hằng số danh mục gói thành viên mẫu cho phân hệ Billing & Subscription (SVC-5).
 *
 * Dùng cho cấu hình dự phòng VietQR ở luồng Checkout và dữ liệu mẫu kiểm thử.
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
 * Sinh thông tin chuyển khoản VietQR mặc định theo gói đang chọn khi chưa có phiên từ server.
 *
 * @param planId - Mã gói trả phí được chọn ('monthly' hoặc 'yearly').
 * @returns Cấu hình thông tin chuyển khoản ngân hàng chuẩn VietQR.
 */
export const buildDefaultVietQrInfo = (planId: PaidBillingPlanId): VietQrTransferInfo => {
  const plusPlan = DEFAULT_SUBSCRIPTION_PLANS.find((plan) => plan.tier === 'PLUS');
  const monthlyPrice = plusPlan?.price ?? 79_000;
  const amountVnd = planId === 'yearly' ? 629_000 : monthlyPrice;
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
