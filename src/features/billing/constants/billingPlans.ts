/**
 * Hằng số danh mục gói thành viên mẫu cho phân hệ Billing & Subscription (SVC-5).
 *
 * Dùng cho cấu hình dự phòng thanh toán QR payOS ở luồng Checkout và dữ liệu mẫu kiểm thử.
 */

import type { SubscriptionPlanDto } from '@/features/billing/types';

/** Cấu hình cờ tính năng cho trang Gói thành viên (`/goi-cao-cap`) */
export const SUBSCRIPTION_FEATURE_FLAGS: {
  enableFreeTrial: boolean;
} = {
  enableFreeTrial: false,
};

/** Danh sách 3 gói thành viên chuẩn (FREE / PRO Tháng / PRO Năm) theo hợp đồng SVC-5 (M026) */
export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlanDto[] = [
  {
    id: 1,
    code: 'FREE',
    tier: 'FREE',
    name: 'Gói Miễn Phí',
    description: 'Tối đa 3 hồ sơ người nhận quà',
    price: 0,
    currency: 'VND',
    billingCycleDays: 0,
    features: {
      maxRecipients: 3,
      dailyFreeSpins: 1,
      bonusCoins: 0,
      adFree: false,
      aiDeepInsights: false,
      prioritySupport: false,
    },
  },
  {
    id: 2,
    code: 'PRO_MONTHLY',
    tier: 'PRO',
    name: 'Gói GiftMatch Pro (Tháng)',
    description: 'Mở khóa toàn bộ quyền lợi GiftMatch Pro theo chu kỳ 30 ngày',
    price: 49_000,
    vatRate: 0.1,
    currency: 'VND',
    billingCycleDays: 30,
    features: {
      maxRecipients: 50,
      dailyFreeSpins: 3,
      bonusCoins: 200,
      adFree: true,
      aiDeepInsights: true,
      prioritySupport: true,
    },
  },
  {
    id: 3,
    code: 'PRO_YEARLY',
    tier: 'PRO',
    name: 'Gói GiftMatch VIP Pro (Năm)',
    description: 'Mở khóa 100 hồ sơ người nhận & tặng 1000 Coin',
    price: 399_000,
    vatRate: 0.1,
    currency: 'VND',
    billingCycleDays: 365,
    features: {
      maxRecipients: 100,
      dailyFreeSpins: 5,
      bonusCoins: 1000,
      adFree: true,
      aiDeepInsights: true,
      prioritySupport: true,
    },
  },
];
