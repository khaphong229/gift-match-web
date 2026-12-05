/**
 * Hạn mức hồ sơ người nhận theo gói hiện tại của người dùng.
 */

import { formatTierLabel } from '@/features/profile/utils/profileFormatters';
import { useAppSelector } from '@/stores/hooks';

/**
 * Đọc gói đăng ký và số hồ sơ đã tạo để hiển thị thanh hạn mức.
 *
 * @returns Tên gói, số hồ sơ đã dùng, hạn mức; `null` khi chưa tải được gói.
 */
export const useRecipientQuota = () => {
  const subscription = useAppSelector((state) => state.billing.mySubscription);
  const used = useAppSelector((state) => state.recipient.items.length);

  if (!subscription) {
    return null;
  }

  return {
    isFree: subscription.tier === 'FREE',
    planLabel: formatTierLabel(subscription.tier),
    used,
    max: subscription.entitlement.maxRecipients,
  };
};
