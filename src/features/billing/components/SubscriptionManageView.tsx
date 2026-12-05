'use client';

/**
 * SubscriptionManageView — Trang độc lập `/quan-ly-goi` cho liên kết trực tiếp,
 * tái sử dụng toàn bộ nội dung từ `SubscriptionManageContent`.
 */

import { BackButton } from '@/components/ui';
import {
  CLIENT_BILLING_CONTAINER_CLASS,
  CLIENT_BILLING_EYEBROW_CLASS,
  CLIENT_BILLING_PAGE_TITLE_CLASS,
} from '@/features/billing/constants/clientLayout';
import { SubscriptionManageContent } from './SubscriptionManageModal';

/**
 * Renders the standalone subscription management, payOS QR renewal, and payment history screen.
 *
 * @returns Subscription management page view.
 */
export const SubscriptionManageView = () => (
  <div className={CLIENT_BILLING_CONTAINER_CLASS}>
    <BackButton fallbackHref="/tai-khoan" label="Quay lại · Tài khoản" />

    <div>
      <span className={CLIENT_BILLING_EYEBROW_CLASS}>Tài khoản</span>
      <h1 className={CLIENT_BILLING_PAGE_TITLE_CLASS}>Quản lý gói &amp; gia hạn</h1>
    </div>

    <SubscriptionManageContent />
  </div>
);
