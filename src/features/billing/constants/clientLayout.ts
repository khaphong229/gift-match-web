/**
 * Shared wide, responsive layout and visual scale constants for Client Billing & Wallet screens
 * (`/vi-xu`, `/goi-cao-cap`, `/thanh-toan`, `/quan-ly-goi`).
 *
 * Horizontal padding (`px-4 sm:px-8 lg:px-12`) aligns directly with `UserHeader` while allowing
 * content to expand cleanly up to `1600px` on wide desktop monitors without horizontal overflow.
 */

export const CLIENT_BILLING_CONTAINER_CLASS =
  'mx-auto flex w-full max-w-[1344px] min-w-0 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:gap-8 lg:px-8 lg:py-10';

export const CLIENT_BILLING_EYEBROW_CLASS = 'text-xs font-semibold text-gm-primary-ink sm:text-sm';

export const CLIENT_BILLING_PAGE_TITLE_CLASS =
  'mt-1 text-2xl font-bold tracking-tight text-gm-ink sm:text-3xl';
