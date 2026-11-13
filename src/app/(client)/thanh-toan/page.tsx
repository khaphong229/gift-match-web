import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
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
 * @returns Localized title and description metadata for `/thanh-toan`.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('BillingCheckoutPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Renders the Premium subscription checkout and reconciliation page (`/thanh-toan`).
 * Supports `planCode`, legacy `plan`, `orderId`, `paymentId`, `mandateId`, and `providerRequestId`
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
    mandateId?: string | string[];
    providerRequestId?: string | string[];
  }>;
}) {
  const resolvedSearchParams = await props.searchParams;
  const rawPlan = pickFirstParam(resolvedSearchParams.plan);
  const initialLegacyPlan: PaidBillingPlanId = rawPlan === 'yearly' ? 'yearly' : 'monthly';

  return (
    <UserLayout>
      <BillingCheckoutView
        initialPlanCode={pickFirstParam(resolvedSearchParams.planCode)}
        initialLegacyPlan={initialLegacyPlan}
        initialOrderId={pickFirstParam(resolvedSearchParams.orderId)}
        initialPaymentId={pickFirstParam(resolvedSearchParams.paymentId)}
        initialMandateId={pickFirstParam(resolvedSearchParams.mandateId)}
        initialProviderRequestId={pickFirstParam(resolvedSearchParams.providerRequestId)}
      />
    </UserLayout>
  );
}
