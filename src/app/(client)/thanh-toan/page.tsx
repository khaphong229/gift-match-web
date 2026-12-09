import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { BillingCheckoutView } from '@/features/billing/components';
import type { PaidBillingPlanId } from '@/features/billing/types';

/**
 * Extracts the first non-empty string value from a Next.js search parameter entry.
 *
 * @param value - Raw query parameter string or string array.
 * @returns Trimmed string when present, otherwise `undefined`.
 */
const pickFirstParam = (value: string | string[] | undefined): string | undefined => {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();

  return trimmed && trimmed.length > 0 ? trimmed : undefined;
};

/**
 * Generates SEO metadata for the GiftMatch Premium checkout page.
 *
 * @returns Title and description metadata for `/thanh-toan`.
 */
export function generateMetadata(): Metadata {
  return {
    title: 'Thanh toán gói Premium',
    description:
      'Hoàn tất nâng cấp hoặc gia hạn gói thành viên GiftMatch Premium qua mã VietQR payOS.',
  };
}

/**
 * Renders the Premium subscription payOS QR checkout and reconciliation page (`/thanh-toan`).
 * Supports `planCode`, legacy `plan`, `orderId`, `paymentId`, and `renew`
 * query parameters without granting entitlement until backend verification succeeds.
 *
 * @param props - Asynchronous Next.js App Router search parameters.
 * @returns Checkout view wrapped in the standard client user layout.
 */
export default async function BillingCheckoutPage(props: {
  searchParams: Promise<{
    planCode?: string | string[];
    plan?: string | string[];
    orderId?: string | string[];
    paymentId?: string | string[];
    renew?: string | string[];
  }>;
}) {
  const resolvedSearchParams = await props.searchParams;
  const rawPlan = pickFirstParam(resolvedSearchParams.plan);
  const rawRenew = pickFirstParam(resolvedSearchParams.renew)?.toLowerCase();
  const initialLegacyPlan: PaidBillingPlanId = rawPlan === 'yearly' ? 'yearly' : 'monthly';
  const initialIsRenewal = rawRenew === '1' || rawRenew === 'true';

  const initialPlanCode = pickFirstParam(resolvedSearchParams.planCode);
  const initialOrderId = pickFirstParam(resolvedSearchParams.orderId);
  const initialPaymentId = pickFirstParam(resolvedSearchParams.paymentId);
  const hasExplicitRouteTarget = Boolean(
    initialPlanCode ?? rawPlan ?? initialOrderId ?? initialPaymentId,
  );

  return (
    <UserLayout>
      <BillingCheckoutView
        initialPlanCode={initialPlanCode}
        initialLegacyPlan={initialLegacyPlan}
        initialOrderId={initialOrderId}
        initialPaymentId={initialPaymentId}
        initialIsRenewal={initialIsRenewal}
        hasExplicitRouteTarget={hasExplicitRouteTarget}
      />
    </UserLayout>
  );
}
