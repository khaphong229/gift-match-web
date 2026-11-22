import { redirect } from 'next/navigation';

/**
 * Redirects legacy `/kho-voucher` requests to the Personal Voucher Vault modal on `/vi-xu`,
 * preserving an optional `source` query filter when present.
 *
 * @param props - Route props with async URL search parameters.
 */
export default async function VoucherVaultRedirectPage(props: {
  searchParams: Promise<{ source?: string | string[] }>;
}): Promise<never> {
  const params = await props.searchParams;
  const rawSource = Array.isArray(params.source) ? params.source[0] : params.source;
  const trimmedSource = rawSource?.trim();

  if (trimmedSource) {
    redirect(`/vi-xu?modal=voucher-vault&source=${encodeURIComponent(trimmedSource)}`);
  }

  redirect('/vi-xu?modal=voucher-vault');
}
