'use client';

/**
 * Shared full-width table card, responsive filter bar, and cell alignment primitives
 * for Admin Billing & Gift Coin views (`M09` & `M10`).
 */

import type * as React from 'react';

export const ADMIN_FILTER_BAR_CLASS = 'flex flex-wrap items-center gap-2.5';

export const ADMIN_FILTER_GROUP_CLASS =
  'flex w-full flex-wrap items-center gap-2.5 sm:ml-auto sm:w-auto sm:justify-end';

export const ADMIN_FILTER_SEARCH_WRAP_CLASS =
  'w-full min-w-0 sm:min-w-[240px] sm:flex-1 sm:max-w-md';

export const ADMIN_FILTER_SEARCH_INPUT_CLASS =
  'h-10 w-full border border-[#DAD6CE] bg-white hover:bg-[#FAF8F4]';

export const ADMIN_FILTER_INPUT_CLASS =
  'h-10 w-full min-w-0 rounded-full border border-[#DAD6CE] bg-white px-3.5 text-xs font-semibold text-[#1C1F26] outline-none transition-colors placeholder:text-[#5B6170] focus:border-[#0E7C6B] sm:w-auto sm:min-w-[144px]';

export const ADMIN_FILTER_SELECT_CLASS =
  'h-10 w-full min-w-0 cursor-pointer rounded-full border border-[#DAD6CE] bg-white px-3.5 text-xs font-bold text-[#1C1F26] outline-none transition-colors focus:border-[#0E7C6B] sm:w-auto sm:min-w-[152px]';

export const ADMIN_FILTER_DATE_CLASS =
  'h-10 w-full min-w-0 rounded-full border border-[#DAD6CE] bg-white px-3.5 text-xs font-semibold text-[#1C1F26] outline-none transition-colors focus:border-[#0E7C6B] sm:w-auto';

export const ADMIN_TABLE_CLASS = 'w-full border-collapse text-left text-sm';

export const ADMIN_TABLE_HEAD_ROW_CLASS =
  'border-b border-[#E2DED6] bg-[#F7F5F0]/85 text-[11px] font-bold tracking-wider text-[#5B6170] uppercase';

export const ADMIN_TABLE_TH_CLASS = 'whitespace-nowrap px-4 py-3 first:pl-5 last:pr-5';

export const ADMIN_TABLE_TD_CLASS = 'px-4 py-3 align-middle first:pl-5 last:pr-5';

/**
 * Renders a full-width, overflow-safe card unifying filter toolbar, data table, and pagination footer.
 *
 * @param props - Optional toolbar, body content, optional footer, and extra classes.
 * @returns Standardized Admin Billing data card.
 */
export const AdminDataCard = (props: {
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) => (
  <section
    className={`w-full min-w-0 overflow-hidden rounded-3xl border border-[#DAD6CE] bg-white shadow-xs ${
      props.className ?? ''
    }`}
  >
    {props.toolbar && (
      <div className="border-b border-[#E2DED6] bg-[#FAF8F4]/60 px-4 py-3.5 sm:px-5">
        {props.toolbar}
      </div>
    )}
    <div className="min-w-0">{props.children}</div>
    {props.footer}
  </section>
);

/**
 * Provides horizontal scrolling for wide tables without causing page-level overflow.
 *
 * @param props - Table element children.
 * @returns Full-width horizontal scroll container.
 */
export const AdminTableScroll = (props: { children: React.ReactNode }) => (
  <div className="w-full overflow-x-auto">{props.children}</div>
);

/**
 * Provides consistent inner padding for loading skeletons and empty states inside `AdminDataCard`.
 *
 * @param props - State content children.
 * @returns Padded state wrapper.
 */
export const AdminTableStateBox = (props: { children: React.ReactNode }) => (
  <div className="p-5 sm:p-6">{props.children}</div>
);

/**
 * Formats an enriched Admin user identity into a concise single-line label for modal subtitles.
 *
 * @param params - Numeric `userId` and optional `user` / `userFullName` / `userEmail`.
 * @returns Formatted user summary string (e.g. `Phúc Mai (maidinhphuc2005@gmail.com)` or `#2`).
 */
export const formatAdminUserLabel = (params: {
  userId: number;
  user?: { fullName?: string | null; email?: string | null } | null;
  userFullName?: string | null;
  userEmail?: string | null;
}): string => {
  const fullName = (params.userFullName ?? params.user?.fullName ?? '').trim();
  const email = (params.userEmail ?? params.user?.email ?? '').trim();
  if (fullName && email) {
    return `${fullName} (${email})`;
  }
  if (fullName) {
    return `${fullName} (#${params.userId})`;
  }
  if (email) {
    return `${email} (#${params.userId})`;
  }
  return `#${params.userId}`;
};

/**
 * Renders a standardized enriched user identity cell (real full name + email + `#userId` fallback)
 * across all Admin Billing tables.
 *
 * @param props - Numeric `userId`, enriched profile fields, and optional secondary timestamp/subtext.
 * @returns Compact user identity block.
 */
export const AdminEnrichedUserCell = (props: {
  userId: number;
  user?: { fullName?: string | null; email?: string | null } | null;
  userFullName?: string | null;
  userEmail?: string | null;
  subText?: string | null;
}) => {
  const fullName = (props.userFullName ?? props.user?.fullName ?? '').trim();
  const email = (props.userEmail ?? props.user?.email ?? '').trim();

  return (
    <div className="min-w-0 leading-tight">
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span className="text-xs font-extrabold text-[#1C1F26]">
          {fullName || `#${props.userId}`}
        </span>
        {fullName && (
          <span className="font-mono text-[10px] font-semibold text-[#8A8F9B]">
            #{props.userId}
          </span>
        )}
      </div>
      {email && (
        <div className="mt-0.5 truncate text-[11px] font-medium text-[#5B6170]">{email}</div>
      )}
      {props.subText && <div className="mt-0.5 text-[11px] text-[#7A808D]">{props.subText}</div>}
    </div>
  );
};
