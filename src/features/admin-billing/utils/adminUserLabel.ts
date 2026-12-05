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
