import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { BillingCheckoutView } from '@/features/billing/components';
import type { PaidBillingPlanId } from '@/features/billing/types';

/**
 * Sinh metadata SEO cho trang thanh toán gói thành viên GiftMatch Premium.
 *
 * @returns Cấu hình tiêu đề và mô tả trang Checkout theo ngôn ngữ hiện tại.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('BillingCheckoutPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Trang thanh toán nâng cấp gói thành viên (/thanh-toan?plan=monthly|yearly).
 *
 * @param props - Tham số truy vấn bất đồng bộ chuẩn Next.js 16 App Router.
 * @returns Giao diện trang Thanh toán gói nằm trong bố cục người dùng chuẩn.
 */
export default async function BillingCheckoutPage(props: {
  searchParams: Promise<{ plan?: string | string[] }>;
}) {
  const resolvedSearchParams = await props.searchParams;
  const rawPlan = Array.isArray(resolvedSearchParams.plan)
    ? resolvedSearchParams.plan[0]
    : resolvedSearchParams.plan;
  const initialPlanId: PaidBillingPlanId = rawPlan === 'yearly' ? 'yearly' : 'monthly';

  return (
    <UserLayout>
      <BillingCheckoutView initialPlanId={initialPlanId} />
    </UserLayout>
  );
}
