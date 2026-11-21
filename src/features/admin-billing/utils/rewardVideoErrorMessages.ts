import type { BillingApiErrorInfo } from '@/features/billing/utils/billingHttp';

const REWARD_VIDEO_ERROR_MESSAGES: Record<string, string> = {
  INVALID_VIDEO_ASPECT_RATIO:
    'Video nhận xu phải là video dọc hoặc vuông (chiều rộng ≤ chiều cao). Vui lòng chọn video khác.',
  INVALID_VIDEO_DURATION: 'Thời lượng video không hợp lệ (1–3600 giây).',
};

/**
 * Replaces the message of a reward video API error with its Vietnamese mapping when the code is known.
 *
 * @param err - Normalized Billing API error.
 * @returns Error with localized `message`.
 */
export const localizeAdminRewardVideoError = (err: BillingApiErrorInfo): BillingApiErrorInfo => {
  const mapped = REWARD_VIDEO_ERROR_MESSAGES[err.errorCode.trim().toUpperCase()];
  return mapped ? { ...err, message: mapped } : err;
};
