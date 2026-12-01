/**
 * Resolves the base origin URL used by client-side reminder and notification API calls.
 * Falls back from explicit reminder/API URLs to the API Gateway origin, and finally localhost.
 *
 * @returns The base origin URL without a trailing slash or `/api/v1` suffix.
 */
export const resolveReminderApiUrl = (): string => {
  const gatewayOrigin = process.env.NEXT_PUBLIC_API_GATEWAY_URL?.trim()
    .replace(/\/+$/u, '')
    .replace(/\/api(?:\/v\d+)?$/u, '');

  const candidates = [
    process.env.NEXT_PUBLIC_REMINDER_API_URL,
    process.env.NEXT_PUBLIC_API_URL,
    gatewayOrigin,
  ];

  const matched = candidates.find(
    (value): value is string => typeof value === 'string' && value.trim() !== '',
  );

  return matched ? matched.trim().replace(/\/+$/u, '') : 'http://localhost:3004';
};
