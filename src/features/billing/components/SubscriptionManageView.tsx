'use client';

/**
 * SubscriptionManageView — Trang độc lập `/quan-ly-goi` cho liên kết trực tiếp,
 * tái sử dụng toàn bộ nội dung từ `SubscriptionManageContent`.
 */

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { ArrowLeftIcon } from '@/components/icons';
import {
  CLIENT_BILLING_CONTAINER_CLASS,
  CLIENT_BILLING_EYEBROW_CLASS,
  CLIENT_BILLING_PAGE_TITLE_CLASS,
} from '@/features/billing/constants/clientLayout';
import { SubscriptionManageContent } from './SubscriptionManageModal';

/**
 * Hiển thị trang quản lý gói thành viên hiện tại, gia hạn chủ động qua QR payOS và lịch sử thanh toán.
 *
 * @returns Phần tử giao diện Quản lý gói & gia hạn.
 */
export const SubscriptionManageView = () => {
  const t = useTranslations('Billing');

  return (
    <div className={CLIENT_BILLING_CONTAINER_CLASS}>
      <Link
        href="/dashboard/user-profile"
        className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-[#E2DED6] bg-white pr-4 pl-3 text-sm font-semibold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
      >
        <ArrowLeftIcon size={18} />
        <span>{t('sub_back_account')}</span>
      </Link>

      <div>
        <span className={CLIENT_BILLING_EYEBROW_CLASS}>{t('sub_eyebrow')}</span>
        <h1 className={CLIENT_BILLING_PAGE_TITLE_CLASS}>{t('sub_title')}</h1>
      </div>

      <SubscriptionManageContent />
    </div>
  );
};
