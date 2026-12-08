import { redirect } from 'next/navigation';

/**
 * Redirects legacy `/kho-voucher` requests to `/doi-voucher?tab=vault`,
 * preserving an optional `source` query filter when present.
 *
 * @param props - Route props with async URL search parameters.
 * @returns Never returns; triggers a Next.js redirect.
 */
export default async function VoucherVaultRedirectPage(props: {
  searchParams: Promise<{ source?: string | string[] }>;
}): Promise<never> {
  const params = await props.searchParams;
  const rawSource = Array.isArray(params.source) ? params.source[0] : params.source;
  const trimmedSource = rawSource?.trim();

  if (trimmedSource) {
    redirect(`/doi-voucher?tab=vault&source=${encodeURIComponent(trimmedSource)}`);
  }

  redirect('/doi-voucher?tab=vault');
}
