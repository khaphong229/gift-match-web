'use client';

/**
 * Khung thẻ dữ liệu, thanh lọc và các class bảng dùng chung cho mọi màn Admin.
 */

import type * as React from 'react';

export const ADMIN_FILTER_BAR_CLASS = 'flex flex-wrap items-center gap-2.5';

export const ADMIN_FILTER_SEARCH_WRAP_CLASS =
  'w-full min-w-0 sm:min-w-[240px] sm:flex-1 sm:max-w-md';

export const ADMIN_FILTER_SEARCH_INPUT_CLASS =
  'h-10 w-full border border-gm-outline bg-gm-surface hover:bg-gm-canvas';

export const ADMIN_FILTER_INPUT_CLASS =
  'h-10 w-full min-w-0 rounded-full border border-gm-outline bg-gm-surface px-3.5 text-base font-semibold text-gm-ink outline-none transition-colors placeholder:text-gm-ink-muted focus:border-gm-primary sm:w-auto sm:min-w-[144px] sm:text-xs';

export const ADMIN_FILTER_SELECT_CLASS =
  'h-10 w-full min-w-0 cursor-pointer rounded-full border border-gm-outline bg-gm-surface px-3.5 text-base font-semibold text-gm-ink outline-none transition-colors focus:border-gm-primary sm:w-auto sm:min-w-[152px] sm:text-xs';

export const ADMIN_FILTER_DATE_CLASS =
  'h-10 w-full min-w-0 rounded-full border border-gm-outline bg-gm-surface px-3.5 text-base font-semibold text-gm-ink outline-none transition-colors focus:border-gm-primary sm:w-auto sm:text-xs';

export const ADMIN_TABLE_CLASS = 'w-full border-collapse text-left text-sm';

export const ADMIN_TABLE_HEAD_ROW_CLASS =
  'border-b border-gm-outline bg-gm-canvas/85 text-xs font-semibold text-gm-ink-muted';

export const ADMIN_TABLE_TH_CLASS = 'whitespace-nowrap px-4 py-3 first:pl-5 last:pr-5';

export const ADMIN_TABLE_TD_CLASS = 'px-4 py-3 align-middle first:pl-5 last:pr-5';

/**
 * Renders a full-width, overflow-safe card unifying filter toolbar, data table, and pagination footer.
 *
 * @param props - Optional toolbar, body content, optional footer, and extra classes.
 * @returns Standardized Admin data card.
 */
export const AdminDataCard = (props: {
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) => (
  <section
    className={`w-full min-w-0 overflow-hidden rounded-gm-card-lg border border-gm-outline bg-gm-surface shadow-gm-card-sm ${
      props.className ?? ''
    }`}
  >
    {props.toolbar && (
      <div className="border-b border-gm-outline bg-gm-canvas/60 px-4 py-3.5 sm:px-5">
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
