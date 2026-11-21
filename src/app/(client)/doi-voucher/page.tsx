import { redirect } from 'next/navigation';

/**
 * Redirects legacy `/doi-voucher` requests to the Coin Voucher Exchange modal on `/vi-xu`.
 */
export default function VoucherExchangeRedirectPage(): never {
  redirect('/vi-xu?modal=vouchers');
}
