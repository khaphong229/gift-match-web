/**
 * Shared wide, responsive layout and visual scale constants for Client Billing & Wallet screens
 * (`/vi-xu`, `/goi-cao-cap`, `/thanh-toan`, `/quan-ly-goi`).
 *
 * Horizontal padding (`px-4 sm:px-8 lg:px-12`) aligns directly with `UserHeader` while allowing
 * content to expand cleanly up to `1600px` on wide desktop monitors without horizontal overflow.
 */

export const CLIENT_BILLING_CONTAINER_CLASS =
  'mx-auto flex w-full max-w-[1600px] min-w-0 flex-col gap-7 px-4 py-7 sm:px-8 sm:py-8 lg:gap-8 lg:px-12 lg:py-10';

export const CLIENT_BILLING_EYEBROW_CLASS =
  'text-xs font-extrabold tracking-[0.12em] text-[#0E7C6B] uppercase sm:text-[13px]';

export const CLIENT_BILLING_PAGE_TITLE_CLASS =
  'mt-1 text-3xl font-extrabold tracking-tight text-[#1C1F26] sm:text-4xl lg:text-[44px] lg:leading-[1.15]';

export const CLIENT_BILLING_CARD_CLASS =
  'rounded-[28px] border border-[#DAD6CE] bg-white p-6 shadow-[0_8px_28px_rgba(28,31,38,0.06)] sm:p-7 lg:p-8';
