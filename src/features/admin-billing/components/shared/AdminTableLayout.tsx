'use client';

/**
 * Giữ tương thích cho các màn Admin Billing. Màn mới import trực tiếp từ `@/components/admin`.
 */

export {
  ADMIN_FILTER_BAR_CLASS,
  ADMIN_FILTER_DATE_CLASS,
  ADMIN_FILTER_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_INPUT_CLASS,
  ADMIN_FILTER_SEARCH_WRAP_CLASS,
  ADMIN_FILTER_SELECT_CLASS,
  ADMIN_TABLE_CLASS,
  ADMIN_TABLE_HEAD_ROW_CLASS,
  ADMIN_TABLE_TD_CLASS,
  ADMIN_TABLE_TH_CLASS,
  AdminDataCard,
  AdminTableScroll,
  AdminTableStateBox,
} from '@/components/admin/AdminDataCard';

export const ADMIN_FILTER_GROUP_CLASS =
  'flex w-full flex-wrap items-center gap-2.5 sm:ml-auto sm:w-auto sm:justify-end';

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
        <span className="text-xs font-extrabold text-[#23272D]">
          {fullName || `#${props.userId}`}
        </span>
        {fullName && (
          <span className="font-mono text-[10px] font-semibold text-[#7D828A]">
            #{props.userId}
          </span>
        )}
      </div>
      {email && (
        <div className="mt-0.5 truncate text-[11px] font-medium text-[#7D828A]">{email}</div>
      )}
      {props.subText && <div className="mt-0.5 text-[11px] text-[#7D828A]">{props.subText}</div>}
    </div>
  );
};
