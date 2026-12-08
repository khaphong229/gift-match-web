'use client';

/**
 * SubscriptionManageView — Trang độc lập `/quan-ly-goi` cho liên kết trực tiếp,
 * tái sử dụng toàn bộ nội dung từ `SubscriptionManageContent`.
 */

import { BackButton, Button } from '@/components/ui';
import { UserPageHeader } from '@/components/user';
import { CLIENT_BILLING_CONTAINER_CLASS } from '@/features/billing/constants/clientLayout';
import { SubscriptionManageContent } from './SubscriptionManageModal';

/**
 * Renders the standalone subscription management, payOS QR renewal, and payment history screen.
 *
 * @returns Subscription management page view.
 */
export const SubscriptionManageView = () => (
  <div className={CLIENT_BILLING_CONTAINER_CLASS}>
    <BackButton fallbackHref="/tai-khoan" label="Quay lại · Tài khoản" />

    <UserPageHeader
      title="Quản lý gói thành viên & Gia hạn"
      description="Theo dõi hạn mức người nhận, trạng thái gia hạn và lịch sử thanh toán VietQR."
      actions={
        <Button href="/goi-cao-cap" variant="secondary" size="sm">
          So sánh các gói →
        </Button>
      }
    />

    <SubscriptionManageContent />
  </div>
);
