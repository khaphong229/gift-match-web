'use client';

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
        <span className="text-sm font-semibold text-gm-ink">{fullName || `#${props.userId}`}</span>
        {fullName && (
          <span className="font-mono text-xs font-medium text-gm-ink-muted">#{props.userId}</span>
        )}
      </div>
      {email && <div className="mt-0.5 truncate text-xs text-gm-ink-muted">{email}</div>}
      {props.subText && <div className="mt-0.5 text-xs text-gm-ink-muted">{props.subText}</div>}
    </div>
  );
};
